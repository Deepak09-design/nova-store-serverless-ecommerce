# NOVA STORE - Amazon SQS Configuration

## 1. Product Index Queue

Queue name: nova-product-index-queue

Purpose:
- Receive product creation and update messages.
- Trigger the Product Indexer Lambda.
- Keep OpenSearch product data synchronized.

Configuration:
- Queue type: Standard
- Visibility timeout: 60 seconds
- Message retention: 4 days
- Receive message wait time: 20 seconds
- Dead-letter queue: nova-product-index-dlq
- Maximum receives before DLQ: 5

Consumer:
- Lambda: backend/functions/indexer/index.js

Message format:
{
  "action": "index",
  "product": {
    "productId": "PRODUCT_ID",
    "name": "Product Name",
    "category": "Category",
    "price": 999,
    "description": "Product description"
  }
}

Supported actions:
- index
- delete

## 2. Orders Queue

Queue name: nova-orders-queue

Purpose:
- Receive new order messages from the Orders Lambda.
- Allow the Docker worker to process orders asynchronously.

Configuration:
- Queue type: Standard
- Visibility timeout: 60 seconds
- Message retention: 4 days
- Receive message wait time: 20 seconds
- Dead-letter queue: nova-orders-dlq
- Maximum receives before DLQ: 5

Consumer:
- Docker worker: backend/worker/worker.js
- Container image stored in Amazon ECR
- Container runs on Amazon ECS with AWS Fargate

Message format:
{
  "orderId": "ORDER_ID"
}

## 3. Security

- Use IAM roles for Lambda and ECS access.
- Allow only required SendMessage, ReceiveMessage,
  DeleteMessage and GetQueueAttributes permissions.
- Keep queues private.
- Do not expose queue URLs or AWS credentials in frontend code.
