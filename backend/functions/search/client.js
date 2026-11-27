
const { Client } = require("@opensearch-project/opensearch");
const { AwsSigv4Signer } = require("@opensearch-project/opensearch/aws");
const { defaultProvider } = require("@aws-sdk/credential-provider-node");

let client;

function getOpenSearchClient() {
  if (client) return client;

  const endpoint = process.env.OPENSEARCH_ENDPOINT;
  const region = process.env.AWS_REGION || "us-east-1";

  if (!endpoint) {
    throw new Error("OPENSEARCH_ENDPOINT environment variable is missing");
  }

  const credentialsProvider = defaultProvider();

  client = new Client({
    ...AwsSigv4Signer({
      region,
      service: "es",
      getCredentials: () => credentialsProvider(),
    }),
    node: endpoint,
  });

  return client;
}

module.exports = getOpenSearchClient;
