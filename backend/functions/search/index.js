const getOpenSearchClient = require("./client");
const response = require("../shared/response");

const INDEX_NAME = process.env.OPENSEARCH_INDEX || "nova-products";

exports.handler = async (event) => {
  try {
    const method =
      event.requestContext?.http?.method || event.httpMethod || "GET";

    if (method === "OPTIONS") {
      return response(200, { success: true });
    }

    if (method !== "GET") {
      return response(405, {
        success: false,
        message: "Method not allowed",
      });
    }

    const params = event.queryStringParameters || {};

    // Support both ?search= and ?q=
    const search = String(params.search || params.q || "").trim();
    const category = String(params.category || "").trim();

    const page = Math.max(
      1,
      Number.parseInt(params.page || "1", 10) || 1
    );

    const size = Math.min(
      50,
      Math.max(1, Number.parseInt(params.limit || "12", 10) || 12)
    );

    const must = [];
    const filter = [];

    if (search) {
      must.push({
        multi_match: {
          query: search,
          fields: ["name^3", "description", "category"],
          fuzziness: "AUTO",
        },
      });
    }

    if (category && category.toLowerCase() !== "all") {
      filter.push({
        term: {
          "category.keyword": category,
        },
      });
    }

    const query =
      must.length || filter.length
        ? {
            bool: {
              ...(must.length ? { must } : {}),
              ...(filter.length ? { filter } : {}),
            },
          }
        : { match_all: {} };

    const openSearch = getOpenSearchClient();

    const result = await openSearch.search({
      index: INDEX_NAME,
      body: {
        from: (page - 1) * size,
        size,
        query,
      },
    });

    const hits = result.body.hits.hits || [];

    return response(200, {
      success: true,
      search,
      category,
      page,
      limit: size,
      total:
        typeof result.body.hits.total === "number"
          ? result.body.hits.total
          : result.body.hits.total?.value || 0,
      products: hits.map((hit) => ({
        id: hit._id,
        ...hit._source,
      })),
    });
  } catch (error) {
    console.error("OpenSearch Lambda error:", error);

    return response(500, {
      success: false,
      message: "Product search failed",
    });
  }
};
