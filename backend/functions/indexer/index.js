const { Client } = require("@opensearch-project/opensearch");
const { AwsSigv4Signer } = require("@opensearch-project/opensearch/aws");
const { defaultProvider } = require("@aws-sdk/credential-provider-node");

const REGION = process.env.AWS_REGION || "us-east-1";
const ENDPOINT = process.env.OPENSEARCH_ENDPOINT;
const INDEX_NAME = process.env.OPENSEARCH_INDEX || "nova-products";

if (!ENDPOINT) {
  throw new Error("OPENSEARCH_ENDPOINT environment variable is required");
}

const client = new Client({
  ...AwsSigv4Signer({
    region: REGION,
    service: "es",
    getCredentials: defaultProvider(),
  }),
  node: ENDPOINT,
});

exports.handler = async (event) => {
  for (const record of event.Records || []) {
    const message = JSON.parse(record.body);
    const action = message.action || "index";
    const product = message.product;

    if (!product || !product.productId) {
      throw new Error("Message must contain a product with productId");
    }

    if (action === "delete") {
      try {
        await client.delete({
          index: INDEX_NAME,
          id: String(product.productId),
        });
      } catch (error) {
        if (error.statusCode !== 404) throw error;
      }

      console.log(`Deleted product ${product.productId} from OpenSearch`);
      continue;
    }

    if (action !== "index") {
      throw new Error(`Unsupported product action: ${action}`);
    }

    await client.index({
      index: INDEX_NAME,
      id: String(product.productId),
      body: {
        productId: String(product.productId),
        name: product.name,
        category: product.category,
        description: product.description || "",
        price: Number(product.price),
        rating: Number(product.rating || 0),
        tag: product.tag || "",
      },
      refresh: true,
    });

    console.log(`Indexed product ${product.productId}`);
  }

  return {
    statusCode: 200,
    body: "Product indexing completed",
  };
};
