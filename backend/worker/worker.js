const {
  SQSClient,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} = require("@aws-sdk/client-sqs");

const {
  DynamoDBClient,
} = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  GetCommand,
  UpdateCommand,
} = require("@aws-sdk/lib-dynamodb");

const region = process.env.AWS_REGION || "us-east-1";
const QUEUE_URL = process.env.ORDERS_QUEUE_URL;
const ORDERS_TABLE = process.env.ORDERS_TABLE;

const sqs = new SQSClient({ region });

const dynamodb = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region })
);

async function processOrder(message) {
  const body = JSON.parse(message.Body || "{}");
  const orderId = body.orderId;

  if (!orderId) {
    throw new Error("SQS message does not contain orderId");
  }

  try {
    await dynamodb.send(
      new UpdateCommand({
        TableName: ORDERS_TABLE,
        Key: { orderId },
        UpdateExpression: "SET #status = :processing, updatedAt = :updatedAt",
        ConditionExpression: "#status = :pending",
        ExpressionAttributeNames: {
          "#status": "status",
        },
        ExpressionAttributeValues: {
          ":pending": "PENDING",
          ":processing": "PROCESSING",
          ":updatedAt": new Date().toISOString(),
        },
      })
    );

    console.log(`Order ${orderId} moved to PROCESSING`);
  } catch (error) {
    if (error.name !== "ConditionalCheckFailedException") {
      throw error;
    }

    const result = await dynamodb.send(
      new GetCommand({
        TableName: ORDERS_TABLE,
        Key: { orderId },
        ConsistentRead: true,
      })
    );

    if (!result.Item) {
      throw new Error(`Order ${orderId} does not exist`);
    }

    console.log(
      `Order ${orderId} already has status ${result.Item.status}. Skipping duplicate.`
    );
  }
}

async function pollQueue() {
  if (!QUEUE_URL || !ORDERS_TABLE) {
    throw new Error("ORDERS_QUEUE_URL and ORDERS_TABLE are required");
  }

  console.log("NOVA STORE DynamoDB order worker started");

  while (true) {
    try {
      const result = await sqs.send(
        new ReceiveMessageCommand({
          QueueUrl: QUEUE_URL,
          MaxNumberOfMessages: 5,
          WaitTimeSeconds: 20,
          VisibilityTimeout: 60,
        })
      );

      for (const message of result.Messages || []) {
        try {
          await processOrder(message);

          await sqs.send(
            new DeleteMessageCommand({
              QueueUrl: QUEUE_URL,
              ReceiptHandle: message.ReceiptHandle,
            })
          );

          console.log("SQS message deleted successfully");
        } catch (error) {
          console.error("Order processing failed:", error.message);
          // Do not delete failed messages. SQS can retry them.
        }
      }
    } catch (error) {
      console.error("Queue polling error:", error.message);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

pollQueue().catch((error) => {
  console.error("Worker stopped:", error);
  process.exit(1);
});
