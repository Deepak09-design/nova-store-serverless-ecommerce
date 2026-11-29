const { createHash } = require("crypto");

const {
  BatchGetCommand,
  GetCommand,
  PutCommand,
  ScanCommand,
} = require("@aws-sdk/lib-dynamodb");

const {
  SQSClient,
  SendMessageCommand,
} = require("@aws-sdk/client-sqs");

const dynamodb = require("./shared/dynamodb");
const response = require("./shared/response");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;
const ORDERS_TABLE = process.env.ORDERS_TABLE;
const ORDERS_QUEUE_URL = process.env.ORDERS_QUEUE_URL;

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
});

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createOrderId(userId, idempotencyKey) {
  return createHash("sha256")
    .update(`${userId}:${idempotencyKey}`)
    .digest("hex");
}

async function getProducts(productIds) {
  let pendingKeys = productIds.map((productId) => ({ productId }));
  const products = [];

  for (let attempt = 0; attempt < 5 && pendingKeys.length > 0; attempt++) {
    const result = await dynamodb.send(
      new BatchGetCommand({
        RequestItems: {
          [PRODUCTS_TABLE]: {
            Keys: pendingKeys,
          },
        },
      })
    );

    products.push(...(result.Responses?.[PRODUCTS_TABLE] || []));

    pendingKeys =
      result.UnprocessedKeys?.[PRODUCTS_TABLE]?.Keys || [];

    if (pendingKeys.length > 0) {
      await sleep(100 * (attempt + 1));
    }
  }

  if (pendingKeys.length > 0) {
    throw new Error("Could not retrieve all products from DynamoDB");
  }

  return products;
}

async function sendOrderMessage(order) {
  await sqs.send(
    new SendMessageCommand({
      QueueUrl: ORDERS_QUEUE_URL,
      MessageBody: JSON.stringify({
        orderId: order.orderId,
        userId: order.userId,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt,
      }),
    })
  );
}

exports.handler = async (event) => {
  try {
    if (!PRODUCTS_TABLE || !ORDERS_TABLE || !ORDERS_QUEUE_URL) {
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

    const claims = event.requestContext?.authorizer?.jwt?.claims;
    const userId = claims?.sub;

    if (!userId) {
      return response(401, {
        success: false,
        message: "Authentication required",
      });
    }

    // List orders belonging to the authenticated user.
    if (method === "GET" && !event.pathParameters?.orderId) {
      let items = [];
      let lastKey;

      do {
        const result = await dynamodb.send(
          new ScanCommand({
            TableName: ORDERS_TABLE,
            FilterExpression: "userId = :userId",
            ExpressionAttributeValues: {
              ":userId": userId,
            },
            ExclusiveStartKey: lastKey,
          })
        );

        items.push(...(result.Items || []));
        lastKey = result.LastEvaluatedKey;
      } while (lastKey);

      items.sort((a, b) =>
        String(b.createdAt || "").localeCompare(String(a.createdAt || ""))
      );

      return response(200, {
        success: true,
        orders: items,
        count: items.length,
      });
    }

    // Retrieve one order belonging to the authenticated user.
    if (method === "GET") {
      const orderId = event.pathParameters?.orderId;

      if (!orderId) {
        return response(400, {
          success: false,
          message: "orderId is required",
        });
      }

      const result = await dynamodb.send(
        new GetCommand({
          TableName: ORDERS_TABLE,
          Key: { orderId },
        })
      );

      const order = result.Item;

      if (!order || order.userId !== userId) {
        return response(404, {
          success: false,
          message: "Order not found",
        });
      }

      return response(200, {
        success: true,
        order,
      });
    }

    if (method !== "POST") {
      return response(405, {
        success: false,
        message: "Method not allowed",
      });
    }

    let body;

    try {
      body = JSON.parse(event.body || "{}");
    } catch {
      return response(400, {
        success: false,
        message: "Request body must contain valid JSON",
      });
    }

    const {
      customerName,
      email,
      items,
      idempotencyKey,
    } = body;

    if (
      typeof customerName !== "string" ||
      !customerName.trim() ||
      customerName.trim().length > 120 ||
      typeof email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      !Array.isArray(items) ||
      items.length === 0 ||
      items.length > 100 ||
      typeof idempotencyKey !== "string" ||
      !idempotencyKey.trim() ||
      idempotencyKey.length > 128
    ) {
      return response(400, {
        success: false,
        message: "Valid customer details, items and idempotencyKey are required",
      });
    }

    const quantities = new Map();

    for (const item of items) {
      if (
        !item ||
        typeof item.productId !== "string" ||
        !item.productId.trim() ||
        !Number.isInteger(Number(item.quantity)) ||
        Number(item.quantity) < 1 ||
        Number(item.quantity) > 100
      ) {
        return response(400, {
          success: false,
          message: "Each item needs a productId and quantity between 1 and 100",
        });
      }

      const productId = item.productId.trim();
      const quantity =
        (quantities.get(productId) || 0) + Number(item.quantity);

      if (quantity > 100) {
        return response(400, {
          success: false,
          message: "Maximum quantity per product is 100",
        });
      }

      quantities.set(productId, quantity);
    }

    const productIds = [...quantities.keys()];

    if (productIds.length > 100) {
      return response(400, {
        success: false,
        message: "An order can contain at most 100 different products",
      });
    }

    const products = await getProducts(productIds);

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

    const customer = {
      customerName: customerName.trim(),
      email: email.trim().toLowerCase(),
    };

    const requestHash = createHash("sha256")
      .update(
        JSON.stringify({
          customer,
          items: orderItems,
        })
      )
      .digest("hex");

    const orderId = createOrderId(userId, idempotencyKey);

    const existingResult = await dynamodb.send(
      new GetCommand({
        TableName: ORDERS_TABLE,
        Key: { orderId },
        ConsistentRead: true,
      })
    );

    if (existingResult.Item) {
      const existing = existingResult.Item;

      if (existing.requestHash !== requestHash) {
        return response(409, {
          success: false,
          message: "This idempotencyKey was already used for a different order",
        });
      }

      // Retry queue delivery if the original SQS send failed.
      await sendOrderMessage(existing);

      return response(200, {
        success: true,
        message: "Existing order returned",
        order: existing,
      });
    }

    const createdAt = new Date().toISOString();

    const order = {
      orderId,
      userId,
      ...customer,
      items: orderItems,
      totalAmount,
      status: "PENDING",
      paymentStatus: "NOT_PAID",
      fulfillmentStatus: "NOT_STARTED",
      idempotencyKey,
      requestHash,
      createdAt,
      updatedAt: createdAt,
    };

    try {
      await dynamodb.send(
        new PutCommand({
          TableName: ORDERS_TABLE,
          Item: order,
          ConditionExpression: "attribute_not_exists(orderId)",
        })
      );
    } catch (error) {
      if (error.name !== "ConditionalCheckFailedException") {
        throw error;
      }

      // Another retry may have created the order simultaneously.
      const retryResult = await dynamodb.send(
        new GetCommand({
          TableName: ORDERS_TABLE,
          Key: { orderId },
          ConsistentRead: true,
        })
      );

      const existing = retryResult.Item;

      if (!existing || existing.requestHash !== requestHash) {
        return response(409, {
          success: false,
          message: "Order already exists with different request details",
        });
      }

      await sendOrderMessage(existing);

      return response(200, {
        success: true,
        message: "Existing order returned",
        order: existing,
      });
    }

    // The order is saved first. If SQS fails, retry using the same key.
    await sendOrderMessage(order);

    return response(201, {
      success: true,
      message: "Order created and sent for processing",
      order,
    });
  } catch (error) {
    console.error("Orders Lambda error:", error);

    return response(500, {
      success: false,
      message: "Unable to process order. Retry with the same idempotencyKey.",
    });
  }
};
