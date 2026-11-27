const {
  GetCommand,
  ScanCommand,
  PutCommand,
} = require("@aws-sdk/lib-dynamodb");

const { randomUUID } = require("crypto");
const dynamodb = require("../shared/dynamodb");
const response = require("../shared/response");
const { publishProductEvent } = require("../shared/product-queue");

const PRODUCTS_TABLE = process.env.PRODUCTS_TABLE;

exports.handler = async (event) => {
  try {
    if (!PRODUCTS_TABLE) {
      return response(500, {
        success: false,
        message: "PRODUCTS_TABLE environment variable is missing",
      });
    }

    const method =
      event.requestContext?.http?.method ||
      event.httpMethod ||
      "GET";

    if (method === "OPTIONS") {
      return response(200, { success: true });
    }

    // GET /products/{productId}
    if (method === "GET" && event.pathParameters?.productId) {
      const result = await dynamodb.send(
        new GetCommand({
          TableName: PRODUCTS_TABLE,
          Key: {
            productId: event.pathParameters.productId,
          },
        })
      );

      if (!result.Item) {
        return response(404, {
          success: false,
          message: "Product not found",
        });
      }

      return response(200, {
        success: true,
        product: result.Item,
      });
    }

    // GET /products
    if (method === "GET") {
      const result = await dynamodb.send(
        new ScanCommand({
          TableName: PRODUCTS_TABLE,
        })
      );

      return response(200, {
        success: true,
        count: result.Items?.length || 0,
        products: result.Items || [],
      });
    }

    // POST /products - Admin only
    if (method === "POST") {
      const claims = event.requestContext?.authorizer?.jwt?.claims;
      const groups = claims?.["cognito:groups"];

      const adminGroups = Array.isArray(groups)
        ? groups
        : typeof groups === "string"
          ? groups.split(",").map((group) => group.trim())
          : [];

      if (!adminGroups.includes("admin")) {
        return response(403, {
          success: false,
          message: "Administrator access required",
        });
      }

      const body = JSON.parse(event.body || "{}");

      const {
        name,
        category,
        price,
        oldPrice,
        rating,
        tag,
        image,
        description,
      } = body;

      if (
        !name ||
        !category ||
        !Number.isFinite(Number(price)) ||
        Number(price) < 0
      ) {
        return response(400, {
          success: false,
          message: "Valid name, category and price are required",
        });
      }

      const product = {
        productId: randomUUID(),
        name: String(name).trim(),
        category: String(category).trim(),
        price: Number(price),
        oldPrice: Number(oldPrice || price),
        rating: Number(rating || 0),
        tag: String(tag || ""),
        image: String(image || ""),
        description: String(description || ""),
        createdAt: new Date().toISOString(),
      };

      await dynamodb.send(
        new PutCommand({
          TableName: PRODUCTS_TABLE,
          Item: product,
          ConditionExpression: "attribute_not_exists(productId)",
        })
      );

      // Publish product to SQS for OpenSearch indexing.
      let indexingQueued = false;

      try {
        await publishProductEvent("index", product);
        indexingQueued = true;
      } catch (queueError) {
        console.error(
          "Product saved, but search indexing message failed:",
          queueError
        );
      }

      return response(201, {
        success: true,
        message: indexingQueued
          ? "Product created and search indexing queued"
          : "Product created, but search indexing could not be queued",
        indexingQueued,
        product,
      });
    }

    return response(405, {
      success: false,
      message: "Method not allowed",
    });
  } catch (error) {
    console.error("Products Lambda error:", error);

    return response(500, {
      success: false,
      message: "Unable to process product request",
    });
  }
};
