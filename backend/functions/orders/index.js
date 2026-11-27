const mysql = require("mysql2/promise");
const { randomUUID } = require("crypto");

const {
  BatchGetCommand,
} = require("@aws-sdk/lib-dynamodb");

const {
  SQSClient,
  SendMessageCommand,
} = require("@aws-sdk/client-sqs");

const dynamodb = require("../shared/dynamodb");
const response = require("../shared/response");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const ORDERS_QUEUE_URL = process.env.ORDERS_QUEUE_URL;

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
});

let pool;

function getDatabasePool() {
  if (!pool) {
    pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      port: Number(process.env.DB_PORT || 3306),
      waitForConnections: true,
      connectionLimit: 5,
      queueLimit: 0,
      ssl: process.env.DB_SSL === "true"
        ? { rejectUnauthorized: true }
        : undefined,
    });
  }

  return pool;
}

exports.handler = async (event) => {
  let connection;

  try {
    if (!PRODUCTS_TABLE || !ORDERS_QUEUE_URL) {
      return response(500, {
        success: false,
        message: "Required environment variables are missing",
      });
    }

    const method =
      event.requestContext?.http?.method ||
      event.httpMethod ||
      "POST";

    if (method === "OPTIONS") {
      return response(200, { success: true });
    }

    if (method !== "POST") {
      return response(405, {
        success: false,
        message: "Method not allowed",
      });
    }

    const claims = event.requestContext?.authorizer?.jwt?.claims;
    const userId = claims?.sub;

    if (!userId) {
      return response(401, {
        success: false,
        message: "Authentication required",
      });
    }

    const body = JSON.parse(event.body || "{}");
    const { customerName, email, items, idempotencyKey } = body;

    if (
      !customerName ||
      !email ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !idempotencyKey ||
      typeof idempotencyKey !== "string" ||
      idempotencyKey.length > 128
    ) {
      return response(400, {
        success: false,
        message: "Customer details, items and a valid idempotencyKey are required",
      });
    }

    const quantities = new Map();

    for (const item of items) {
      if (
        !item.productId ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        Number(item.quantity) > 100
      ) {
        return response(400, {
          success: false,
          message: "Every item needs a productId and quantity between 1 and 100",
        });
      }

      const productId = String(item.productId);

      quantities.set(
        productId,
        (quantities.get(productId) || 0) + Number(item.quantity)
      );
    }

    const productIds = [...quantities.keys()];

    const productResult = await dynamodb.send(
      new BatchGetCommand({
        RequestItems: {
          [PRODUCTS_TABLE]: {
            Keys: productIds.map((productId) => ({ productId })),
          },
        },
      })
    );

    const products = productResult.Responses?.[PRODUCTS_TABLE] || [];
    const productMap = new Map(
      products.map((product) => [product.productId, product])
    );

    if (products.length !== productIds.length) {
      return response(400, {
        success: false,
        message: "One or more products do not exist",
      });
    }

    const orderItems = productIds.map((productId) => {
      const product = productMap.get(productId);
      const quantity = quantities.get(productId);
      const unitPrice = Number(product.price);

      if (!Number.isFinite(unitPrice) || unitPrice < 0) {
        throw new Error(`Invalid price for product ${productId}`);
      }

      return {
        productId,
        productName: product.name,
        quantity,
        unitPrice,
        lineTotal: Number((unitPrice * quantity).toFixed(2)),
      };
    });

    const totalAmount = Number(
      orderItems
        .reduce((total, item) => total + item.lineTotal, 0)
        .toFixed(2)
    );

    const db = getDatabasePool();
    connection = await db.getConnection();

    await connection.beginTransaction();

    // Reuse an existing order if this request was already submitted.
    const [existingRows] = await connection.execute(
      "SELECT order_id, user_id, total_amount, status, created_at FROM orders WHERE idempotency_key = ? FOR UPDATE",
      [idempotencyKey]
    );

    if (existingRows.length > 0) {
      const existing = existingRows[0];

      if (existing.user_id !== userId) {
        await connection.rollback();

        return response(409, {
          success: false,
          message: "Idempotency key already belongs to another user",
        });
      }

      await connection.commit();

      // Safe to send again: SQS Standard queues may deliver duplicates.
      await sqs.send(
        new SendMessageCommand({
          QueueUrl: ORDERS_QUEUE_URL,
          MessageBody: JSON.stringify({
            orderId: existing.order_id,
            userId,
            totalAmount: Number(existing.total_amount),
            createdAt: existing.created_at,
          }),
        })
      );

      return response(200, {
        success: true,
        message: "Existing order returned",
        order: {
          orderId: existing.order_id,
          userId,
          totalAmount: Number(existing.total_amount),
          status: existing.status,
        },
      });
    }

    const orderId = randomUUID();

    await connection.execute(
      `INSERT INTO orders
       (order_id, user_id, customer_name, email, total_amount, status, created_at, idempotency_key)
       VALUES (?, ?, ?, ?, ?, ?, NOW(3), ?)`,
      [
        orderId,
        userId,
        String(customerName).trim(),
        String(email).trim().toLowerCase(),
        totalAmount,
        "PENDING",
        idempotencyKey,
      ]
    );

    for (const item of orderItems) {
      await connection.execute(
        `INSERT INTO order_items
         (order_id, product_id, product_name, quantity, unit_price, line_total)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          orderId,
          item.productId,
          item.productName,
          item.quantity,
          item.unitPrice,
          item.lineTotal,
        ]
      );
    }

    await connection.commit();

    // If SQS fails, the client can retry with the SAME idempotencyKey.
    // The existing order is reused and its message is sent again.
    await sqs.send(
      new SendMessageCommand({
        QueueUrl: ORDERS_QUEUE_URL,
        MessageBody: JSON.stringify({
          orderId,
          userId,
          totalAmount,
        }),
      })
    );

    return response(201, {
      success: true,
      message: "Order created and sent for processing",
      order: {
        orderId,
        userId,
        items: orderItems,
        totalAmount,
        status: "PENDING",
      },
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("Order rollback error:", rollbackError);
      }
    }

    console.error("Orders Lambda error:", error);

    return response(500, {
      success: false,
      message: "Unable to process order. Retry with the same idempotencyKey.",
    });
  } finally {
    if (connection) {
      connection.release();
    }
  }
};
