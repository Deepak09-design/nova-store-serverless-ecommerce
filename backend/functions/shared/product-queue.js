const {
  SQSClient,
  SendMessageCommand,
} = require("@aws-sdk/client-sqs");

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
});

async function publishProductEvent(action, product) {
  const queueUrl = process.env.PRODUCT_INDEX_QUEUE_URL;

  if (!queueUrl) {
    throw new Error("PRODUCT_INDEX_QUEUE_URL is not configured");
  }

  if (!["index", "delete"].includes(action)) {
    throw new Error(`Unsupported product action: ${action}`);
  }

  if (!product || !product.productId) {
    throw new Error("A product with productId is required");
  }

  await sqs.send(
    new SendMessageCommand({
      QueueUrl: queueUrl,
      MessageBody: JSON.stringify({
        action,
        product,
        occurredAt: new Date().toISOString(),
      }),
    })
  );

  console.log(`Published ${action} event for product ${product.productId}`);
}

module.exports = { publishProductEvent };
