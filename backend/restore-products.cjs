const {
  DynamoDBClient,
} = require("@aws-sdk/client-dynamodb");

const {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
} = require("@aws-sdk/lib-dynamodb");

const {
  SQSClient,
  SendMessageCommand,
} = require("@aws-sdk/client-sqs");

const REGION = "us-east-1";
const TABLE = "nova-products";
const QUEUE = "https://sqs.us-east-1.amazonaws.com/548830423068/nova-product-index-queue";

const db = DynamoDBDocumentClient.from(
  new DynamoDBClient({ region: REGION })
);
const sqs = new SQSClient({ region: REGION });

const products = [
  {
    productId: "1",
    name: "Studio Wireless Headphones",
    category: "Electronics",
    price: 129,
    oldPrice: 169,
    rating: 4.8,
    tag: "BESTSELLER",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900",
    description: "Premium wireless headphones with immersive sound."
  },
  {
    productId: "2",
    name: "Minimal Everyday Watch",
    category: "Accessories",
    price: 89,
    oldPrice: 119,
    rating: 4.7,
    tag: "POPULAR",
    image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900",
    description: "A minimalist everyday wristwatch."
  },
  {
    productId: "3",
    name: "Classic Leather Sneakers",
    category: "Fashion",
    price: 74,
    oldPrice: 99,
    rating: 4.9,
    tag: "NEW",
    image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
    description: "Comfortable classic sneakers for everyday wear."
  },
  {
    productId: "4",
    name: "Everyday Travel Backpack",
    category: "Accessories",
    price: 59,
    oldPrice: 79,
    rating: 4.6,
    tag: "",
    image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900",
    description: "A practical backpack for daily travel."
  },
  {
    productId: "5",
    name: "Premium Camera",
    category: "Electronics",
    price: 499,
    oldPrice: 549,
    rating: 4.9,
    tag: "FEATURED",
    image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900",
    description: "Capture detailed photos with this premium camera."
  },
  {
    productId: "6",
    name: "Modern Sunglasses",
    category: "Fashion",
    price: 45,
    oldPrice: 60,
    rating: 4.5,
    tag: "",
    image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=900",
    description: "Modern sunglasses for everyday style."
  },
  {
    productId: "7",
    name: "Portable Bluetooth Speaker",
    category: "Electronics",
    price: 65,
    oldPrice: 85,
    rating: 4.7,
    tag: "POPULAR",
    image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900",
    description: "Portable speaker with rich Bluetooth audio."
  },
  {
    productId: "8",
    name: "Essential Daily Sneakers",
    category: "Fashion",
    price: 82,
    oldPrice: 105,
    rating: 4.8,
    tag: "",
    image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900",
    description: "Versatile sneakers designed for daily comfort."
  }
];

async function main() {
  for (const product of products) {
    const existing = await db.send(new GetCommand({
      TableName: TABLE,
      Key: { productId: product.productId }
    }));

    if (!existing.Item) {
      await db.send(new PutCommand({
        TableName: TABLE,
        Item: {
          ...product,
          createdAt: new Date().toISOString()
        },
        ConditionExpression: "attribute_not_exists(productId)"
      }));
      console.log("Created:", product.name);
    } else {
      console.log("Already exists, preserving:", product.name);
    }

    await sqs.send(new SendMessageCommand({
      QueueUrl: QUEUE,
      MessageBody: JSON.stringify({
        action: "index",
        product,
        occurredAt: new Date().toISOString()
      })
    }));

    console.log("Queued for search indexing:", product.productId);
  }

  console.log("Product restoration completed.");
}

main().catch((error) => {
  console.error("RESTORE FAILED:", error);
  process.exit(1);
});
