const {
  SQSClient,
  ReceiveMessageCommand,
  DeleteMessageCommand,
} = require("@aws-sdk/client-sqs");

const mysql = require("mysql2/promise");

const sqs = new SQSClient({
  region: process.env.AWS_REGION || "us-east-1",
});

const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  database: process.env.DB_NAME || "nova_store",
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  ssl:
    process.env.DB_SSL === "true"
      ? { rejectUnauthorized: true }
      : undefined,
  waitForConnections: true,
  connectionLimit: 5,
});

const QUEUE_URL = process.env.ORDERS_QUEUE_URL;

async function processOrder(message) {
  const body = JSON.parse(message.Body);
  const orderId = body.orderId;

  if (!orderId) {
    throw new Error("SQS message does not contain orderId");
  }

  const connection = await db.getConnection();

  try {
    const [result] = await connection.execute(
      `UPDATE orders
       SET status = 'PROCESSING'
       WHERE order_id = ?
       AND status = 'PENDING'`,
      [orderId]
    );

    if (result.affectedRows === 1) {
      console.log(`Order ${orderId} moved to PROCESSING`);
      return;
    }

    const [rows] = await connection.execute(
      "SELECT status FROM orders WHERE order_id = ?",
      [orderId]
    );

    if (rows.length === 0) {
      throw new Error(`Order ${orderId} does not exist`);
    }

    console.log(
      `Order ${orderId} already has status: ${rows[0].status}. Skipping duplicate message.`
    );
  } finally {
    connection.release();
  }
}

async function pollQueue() {
  if (!QUEUE_URL) {
    throw new Error("ORDERS_QUEUE_URL environment variable is required");
  }

  console.log("NOVA STORE order worker started");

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
          // Keep the message in SQS so it can be retried.
        }
      }
    } catch (error) {
      console.error("Queue polling error:", error.message);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
}

async function shutdown() {
  console.log("Stopping NOVA STORE worker...");
  await db.end();
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

pollQueue().catch((error) => {
  console.error("Worker stopped:", error);
  process.exit(1);
});
