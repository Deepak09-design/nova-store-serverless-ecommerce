const {
  DynamoDBDocumentClient,
  ScanCommand,
  GetCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");

const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const { SQSClient, SendMessageCommand } = require("@aws-sdk/client-sqs");
const { randomUUID } = require("crypto");

const REGION = process.env.AWS_REGION || "us-east-1";
const TABLE = process.env.PRODUCTS_TABLE || "nova-products";
const QUEUE_URL = process.env.PRODUCT_INDEX_QUEUE_URL;

const db = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: REGION })
);
const sqs = new SQSClient({ region: REGION });

const headers = {
  "Content-Type": "application/json",
  "Access-Control-Allow-Origin": "http://localhost:5173",
  "Access-Control-Allow-Headers": "content-type,authorization",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
};

function response(statusCode, body) {
  return {
    statusCode,
    headers,
    body: JSON.stringify(body),
  };
}

exports.handler = async event => {
  try {
    const method =
      event.requestContext?.http?.method ||
      event.httpMethod ||
      "GET";

    if (method === "OPTIONS") {
      return { statusCode: 204, headers, body: "" };
    }

    const id =
      event.pathParameters?.productId ||
      event.pathParameters?.id;

    if (method === "GET" && id) {
      const result = await db.send(new GetCommand({
        TableName: TABLE,
        Key: { productId: id },
      }));

      if (!result.Item) {
        return response(404, { message: "Product not found" });
      }

      return response(200, result.Item);
    }

    if (method === "GET") {
      const result = await db.send(new ScanCommand({
        TableName: TABLE,
      }));

      const products = (result.Items || []).sort((a, b) =>
        String(a.name || "").localeCompare(String(b.name || ""))
      );

      return response(200, {
        count: products.length,
        products,
      });
    }

    if (method === "POST") {
      const claims = event.requestContext?.authorizer?.jwt?.claims || {};
      const groups = claims["cognito:groups"] || [];
      const groupList = Array.isArray(groups)
        ? groups
        : String(groups).replace(/[\[\]"']/g, "").split(",");

      if (!groupList.map(x => String(x).trim()).includes("admin")) {
        return response(403, { message: "Admin group membership required" });
      }

      const body = JSON.parse(event.body || "{}");

      if (!body.name || body.price === undefined) {
        return response(400, { message: "Product name and price are required" });
      }

      const product = {
        productId: body.productId || randomUUID(),
        name: String(body.name),
        category: body.category || "General",
        price: Number(body.price),
        oldPrice: body.oldPrice ? Number(body.oldPrice) : null,
        rating: Number(body.rating || 4.5),
        tag: body.tag || "NEW",
        image: body.image || "",
        description: body.description || "",
        createdAt: new Date().toISOString(),
      };

      await db.send(new PutCommand({
        TableName: TABLE,
        Item: product,
      }));

      if (QUEUE_URL) {
        await sqs.send(new SendMessageCommand({
          QueueUrl: QUEUE_URL,
          MessageBody: JSON.stringify({
            action: "index",
            productId: product.productId,
          }),
        }));
      }

      return response(201, {
        message: "Product created",
        product,
      });
    }

    return response(405, { message: "Method not allowed" });
  } catch (error) {
    console.error("Products Lambda error:", error);
    return response(500, { message: "Internal server error" });
  }
};
