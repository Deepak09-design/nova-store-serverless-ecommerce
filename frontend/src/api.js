const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "";

async function request(endpoint, options = {}, accessToken = null) {
  if (!API_BASE_URL) {
    throw new Error("Backend API is not configured yet.");
  }

  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };

  // Protected API requests must include a Cognito JWT.
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `API request failed: ${response.status}`);
  }

  return data;
}

export const api = {
  // Public product APIs
  getProducts() {
    return request("/products");
  },

  getProduct(productId) {
    return request(`/products/${encodeURIComponent(productId)}`);
  },

  // Protected cart APIs
  // accessToken must be the authenticated Cognito JWT.
  getCart(accessToken) {
    return request("/cart", {}, accessToken);
  },

  addToCart(accessToken, productId, quantity = 1) {
    return request(
      "/cart",
      {
        method: "POST",
        body: JSON.stringify({ productId, quantity }),
      },
      accessToken
    );
  },

  updateCartItem(accessToken, productId, quantity) {
    return request(
      `/cart/${encodeURIComponent(productId)}`,
      {
        method: "PUT",
        body: JSON.stringify({ quantity }),
      },
      accessToken
    );
  },

  removeCartItem(accessToken, productId) {
    return request(
      `/cart/${encodeURIComponent(productId)}`,
      { method: "DELETE" },
      accessToken
    );
  },

  // Protected order API
  createOrder(orderDetails, accessToken) {
    return request(
      "/orders",
      {
        method: "POST",
        body: JSON.stringify(orderDetails),
      },
      accessToken
    );
  },

  // Public OpenSearch API
  searchProducts(query = "", category = "All", page = 1, limit = 12) {
    const params = new URLSearchParams({
      q: query,
      page: String(page),
      limit: String(limit),
    });

    if (category && category !== "All") {
      params.set("category", category);
    }

    return request(`/search?${params.toString()}`);
  },
};
