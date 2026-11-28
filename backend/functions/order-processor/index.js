const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");
const {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const db = DynamoDBDocumentClient.from(new DynamoDBClient({}));
const TABLE = process.env.ORDERS_TABLE || "nova-orders";

exports.handler = async (event) => {
  const failures = [];

  for (const record of event.Records || []) {
    try {
      const message = JSON.parse(record.body);
      const orderId = message.orderId;

      if (!orderId) {
        throw new Error("Queue message has no orderId");
      }

      const result = await db.send(new GetCommand({
        TableName: TABLE,
        Key: { orderId }
      }));

      if (!result.Item) {
        throw new Error(`Order not found: ${orderId}`);
      }

      if (result.Item.status === "PENDING") {
        const now = new Date().toISOString();

        await db.send(new UpdateCommand({
          TableName: TABLE,
          Key: { orderId },
          UpdateExpression:
            "SET #status = :processing, processedAt = :now, updatedAt = :now",
          ConditionExpression: "#status = :pending",
          ExpressionAttributeNames: {
            "#status": "status"
          },
          ExpressionAttributeValues: {
            ":processing": "PROCESSING",
            ":pending": "PENDING",
            ":now": now
          }
        }));

        console.log("Order moved to PROCESSING:", orderId);
      } else {
        console.log("Order already processed or has another status:", orderId);
      }
    } catch (error) {
      console.error("Order processing failed:", error.message);
      failures.push({ itemIdentifier: record.messageId });
    }
  }

  return { batchItemFailures: failures };
};
