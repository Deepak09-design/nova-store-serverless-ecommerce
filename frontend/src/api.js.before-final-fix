import { fetchAuthSession } from "aws-amplify/auth";

const BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  "https://199cckssc8.execute-api.us-east-1.amazonaws.com"
).replace(/\/$/, "");

async function request(path, options = {}, token = null) {
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  if (token) {
    try {
      const session = await fetchAuthSession({ forceRefresh: true });
      const fresh = session.tokens?.idToken?.toString();
      headers.Authorization = `Bearer ${fresh || token}`;
    } catch {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(BASE + path, { ...options, headers });
  const raw = await response.text();

  let data = {};
  try {
    data = raw ? JSON.parse(raw) : {};
  } catch {
    data = { message: raw };
  }

  if (!response.ok) {
    throw new Error(
      data.message ||
      (response.status === 401
        ? "Your login is not authorized. Please sign in again."
        : `API error ${response.status}`)
    );
  }

  return data;
}

export const api = {
  getProducts: () => request("/products"),
  getProduct: id => request(`/products/${encodeURIComponent(id)}`),

  searchProducts: async query => {
    const products = await request("/products");
    const list = Array.isArray(products) ? products : products.products || [];
    const q = (query || "").toLowerCase();

    return list.filter(p =>
      [p.name, p.title, p.description, p.category]
        .filter(Boolean)
        .some(v => String(v).toLowerCase().includes(q))
    );
  },

  getCart: token => request("/cart", {}, token),

  addToCart: (token, productId, quantity = 1) =>
    request("/cart", {
      method: "POST",
      body: JSON.stringify({ productId, quantity }),
    }, token),

  updateCartItem: (token, productId, quantity) =>
    request(`/cart/${encodeURIComponent(productId)}`, {
      method: "PUT",
      body: JSON.stringify({ quantity }),
    }, token),

  removeCartItem: (token, productId) =>
    request(`/cart/${encodeURIComponent(productId)}`, {
      method: "DELETE",
    }, token),

  deleteCartItem: (token, productId) =>
    request(`/cart/${encodeURIComponent(productId)}`, {
      method: "DELETE",
    }, token),

  createOrder: (order, token) =>
    request("/orders", {
      method: "POST",
      body: JSON.stringify(order),
    }, token),

  getOrders: token => request("/orders", {}, token),

  getOrder: (token, orderId) =>
    request(`/orders/${encodeURIComponent(orderId)}`, {}, token),
};
