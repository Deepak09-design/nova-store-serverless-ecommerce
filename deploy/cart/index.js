const {
  QueryCommand,
  UpdateCommand,
  DeleteCommand,
} = require("@aws-sdk/lib-dynamodb");

const dynamodb = require("../shared/dynamodb");
const response = require("../shared/response");
const { publishCartEvent } = require("../shared/events");

const CART_TABLE = process.env.CART_TABLE;

async function sendCartEvent(eventName, detail) {
  try {
    await publishCartEvent(eventName, detail);
  } catch (error) {
    // The cart operation is already saved in DynamoDB.
    // EventBridge failures must not make the API report a false failure.
    console.error("EventBridge publishing failed:", error);
  }
}

exports.handler = async (event) => {
  try {
    if (!CART_TABLE) {
      return response(500, {
        success: false,
        message: "CART_TABLE environment variable is not configured",
      });
    }

    const method =
      event.requestContext?.http?.method || event.httpMethod || "GET";

    if (method === "OPTIONS") {
      return response(200, { success: true });
    }

    // Get the authenticated user from the Cognito JWT.
    // Never accept userId from the URL or request body.
    const userId =
      event.requestContext?.authorizer?.jwt?.claims?.sub;

    if (!userId) {
      return response(401, {
        success: false,
        message: "Unauthorized: valid Cognito authentication is required",
      });
    }

    const productId = event.pathParameters?.productId;

    let body = {};

    if (event.body) {
      try {
        body = JSON.parse(event.body);
      } catch {
        return response(400, {
          success: false,
          message: "Request body must contain valid JSON",
        });
      }
    }

    // GET /cart - Retrieve the authenticated user's cart.
    if (method === "GET") {
      const result = await dynamodb.send(
        new QueryCommand({
          TableName: CART_TABLE,
          KeyConditionExpression: "userId = :userId",
          ExpressionAttributeValues: {
            ":userId": userId,
          },
        })
      );

      const items = result.Items || [];

      const totalItems = items.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
      );

      return response(200, {
        success: true,
        totalItems,
        count: items.length,
        items,
      });
    }

    // POST /cart - Add a product to the authenticated user's cart.
    if (method === "POST") {
      const requestedProductId = body.productId;
      const quantity = Number(body.quantity);

      if (
        typeof requestedProductId !== "string" ||
        !requestedProductId.trim() ||
        !Number.isInteger(quantity) ||
        quantity <= 0
      ) {
        return response(400, {
          success: false,
          message: "productId and positive integer quantity are required",
        });
      }

      const result = await dynamodb.send(
        new UpdateCommand({
          TableName: CART_TABLE,
          Key: {
            userId,
            productId: requestedProductId,
          },
          UpdateExpression:
            "SET updatedAt = :updatedAt ADD quantity :quantity",
          ExpressionAttributeValues: {
            ":updatedAt": new Date().toISOString(),
            ":quantity": quantity,
          },
          ReturnValues: "ALL_NEW",
        })
      );

      await sendCartEvent("CartItemAdded", {
        userId,
        productId: requestedProductId,
        quantity,
      });

      return response(200, {
        success: true,
        message: "Product added to cart",
        item: result.Attributes,
      });
    }

    // PUT /cart/{productId} - Set an exact product quantity.
    if (method === "PUT") {
      if (
        typeof productId !== "string" ||
        !productId.trim()
      ) {
        return response(400, {
          success: false,
          message: "productId is required in the API path",
        });
      }

      const quantity = Number(body.quantity);

      if (!Number.isInteger(quantity) || quantity <= 0) {
        return response(400, {
          success: false,
          message: "A positive integer quantity is required",
        });
      }

      const result = await dynamodb.send(
        new UpdateCommand({
          TableName: CART_TABLE,
          Key: {
            userId,
            productId,
          },
          UpdateExpression:
            "SET quantity = :quantity, updatedAt = :updatedAt",
          ExpressionAttributeValues: {
            ":quantity": quantity,
            ":updatedAt": new Date().toISOString(),
          },
          ReturnValues: "ALL_NEW",
        })
      );

      await sendCartEvent("CartItemUpdated", {
        userId,
        productId,
        quantity,
      });

      return response(200, {
        success: true,
        message: "Cart quantity updated",
        item: result.Attributes,
      });
    }

    // DELETE /cart/{productId} - Remove a product from the user's cart.
    if (method === "DELETE") {
      if (
        typeof productId !== "string" ||
        !productId.trim()
      ) {
        return response(400, {
          success: false,
          message: "productId is required in the API path",
        });
      }

      await dynamodb.send(
        new DeleteCommand({
          TableName: CART_TABLE,
          Key: {
            userId,
            productId,
          },
        })
      );

      await sendCartEvent("CartItemRemoved", {
        userId,
        productId,
      });

      return response(200, {
        success: true,
        message: "Product removed from cart",
      });
    }

    return response(405, {
      success: false,
      message: "Method not allowed",
    });
  } catch (error) {
    console.error("Cart Lambda error:", error);

    return response(500, {
      success: false,
      message: "Cart operation failed",
    });
  }
};
