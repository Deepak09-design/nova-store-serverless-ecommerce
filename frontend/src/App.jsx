
import React, { useEffect, useMemo, useState } from "react";
import {
  signIn,
  signOut,
  getCurrentUser,
  fetchAuthSession,
  fetchUserAttributes,
} from "aws-amplify/auth";
import { api } from "./api";

const DEFAULT_IMAGE =
  "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=900";

const PRODUCT_IMAGES = {
  headphones: "https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=900",
  watch: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900",
  sneakers: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900",
  leatherShoes: "https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?w=900",
  backpack: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900",
  camera: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900",
  sunglasses: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=900",
  speaker: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900",
};

function productImage(product) {
  const name = String(
    product?.name || product?.title || product?.productName || ""
  ).toLowerCase();

  if (name.includes("headphone") || name.includes("headset")) return PRODUCT_IMAGES.headphones;
  if (name.includes("watch")) return PRODUCT_IMAGES.watch;
  if (name.includes("classic") && (name.includes("leather") || name.includes("shoe"))) return PRODUCT_IMAGES.leatherShoes;
  if (name.includes("sneaker") || name.includes("shoe")) return PRODUCT_IMAGES.sneakers;
  if (name.includes("backpack") || name.includes("bag")) return PRODUCT_IMAGES.backpack;
  if (name.includes("camera")) return PRODUCT_IMAGES.camera;
  if (name.includes("sunglass") || name.includes("glasses")) return PRODUCT_IMAGES.sunglasses;
  if (name.includes("speaker")) return PRODUCT_IMAGES.speaker;

  return product?.image || product?.imageUrl || DEFAULT_IMAGE;
}

const css = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Playfair+Display:wght@500;600;700&display=swap');

*{box-sizing:border-box}
:root{font-family:'DM Sans',Arial,sans-serif;color:#202820;background:#fff;--green:#263f34;--gold:#b08a5b}
html{scroll-behavior:smooth}
body{margin:0;min-width:320px;background:#fff;color:#202820}
button,input{font:inherit}
button{cursor:pointer}
.nav{min-height:76px;padding:12px 7%;display:flex;align-items:center;justify-content:space-between;gap:20px;background:#fff;border-bottom:1px solid #ecece7;position:sticky;top:0;z-index:50}
.logo{font-size:27px;font-weight:900;letter-spacing:-1.5px;color:var(--green)}
.logo:before{content:"✦ ";color:var(--gold)}
.navright{display:flex;align-items:center;gap:12px}
.nav a{font-size:13px;font-weight:700;color:var(--green)}
.btn{border:0;background:var(--green);color:white;padding:13px 20px;font-size:12px;font-weight:800;letter-spacing:.3px;transition:.2s;border-radius:3px}
.btn:hover{background:#3b5a49;transform:translateY(-1px)}
.btn.light{background:#f0eee7;color:var(--green);border:1px solid #e5e1d7}
.btn.dark{background:#202820;color:white}
.btn:disabled{opacity:.5;cursor:not-allowed;transform:none}
.wrap{max-width:1440px;margin:auto;padding:30px 7% 80px}
.hero{position:relative;overflow:hidden;min-height:370px;padding:65px 7%;display:flex;align-items:center;justify-content:space-between;gap:25px;background:linear-gradient(110deg,#253e33,#344d3e 58%,#69765c);color:#fff;margin:12px 0 55px;border-radius:4px}
.hero:after{content:"N";position:absolute;right:8%;top:-100px;font-family:Georgia,serif;font-size:440px;line-height:1;color:#ffffff0c;pointer-events:none}
.hero h1{position:relative;z-index:1;max-width:650px;font-family:'Playfair Display',Georgia,serif;font-size:clamp(38px,5.2vw,68px);font-weight:500;line-height:1.06;letter-spacing:-2px;margin:0 0 18px}
.hero p{position:relative;z-index:1;color:#e1e7dc;font-size:14px;line-height:1.9;max-width:470px}
.hero .btn{position:relative;z-index:1;background:#f5f3ed;color:#263f34;margin-top:14px;padding:15px 25px}
.hero-symbol{font-size:100px;position:relative;z-index:1;color:#e3d4b8}
.toolbar{display:flex;justify-content:space-between;align-items:center;gap:18px;flex-wrap:wrap;margin:35px 0 25px;padding-bottom:18px;border-bottom:1px solid #e9e9e4}
.toolbar h2,.panel h2{font-family:'Playfair Display',Georgia,serif;font-weight:500;font-size:32px;letter-spacing:-.7px;margin:0;color:#253d32}
.search{width:min(100%,360px);padding:14px 16px;border:1px solid #deded5;background:#faf9f6;color:#263f34;border-radius:3px;outline:none}
.search:focus,.field:focus{border-color:var(--gold);box-shadow:0 0 0 3px #a17b5215}
.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:34px 22px}
.card{min-width:0;background:#fff;border:1px solid #efeee9;border-radius:4px;overflow:hidden;display:flex;flex-direction:column;transition:transform .25s,box-shadow .25s}
.card:hover{transform:translateY(-5px);box-shadow:0 15px 35px #263f3415}
.photo{height:285px;background:#f3f1eb;overflow:hidden;position:relative}
.photo img{width:100%;height:100%;object-fit:cover;transition:transform .5s}
.card:hover .photo img{transform:scale(1.055)}
.cardbody{padding:17px 15px 15px;display:flex;flex-direction:column;flex:1}
.cardbody h3{font-size:14px;font-weight:700;margin:0 0 8px;color:#253d32}
.desc{font-size:11px;color:#898b81;line-height:1.7;min-height:35px}
.price{font-size:18px;font-weight:800;color:#263f34;margin:13px 0}
.price small{font-size:11px;color:#9b9b91;text-decoration:line-through;font-weight:400}
.cardbody .btn{width:100%;margin-top:auto;padding:13px}
.panel{background:#fff;border:1px solid #e9e7df;padding:25px;margin:22px 0;box-shadow:0 8px 28px #263f3408}
.row{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.field{width:100%;padding:14px;border:1px solid #deded5;background:#faf9f6;color:#263f34;border-radius:3px;margin:7px 0 14px;outline:none}
.auth{max-width:440px;margin:55px auto;background:#fff;padding:35px;border:1px solid #e9e7df;box-shadow:0 15px 45px #263f3410;border-radius:4px}
.auth h2{font-family:'Playfair Display',Georgia,serif;font-size:30px;font-weight:500;color:#263f34;margin-top:0}
.auth p{font-size:13px;color:#85877f;line-height:1.7}
.auth label{font-size:12px;font-weight:700;color:#263f34}
.auth small{display:block;margin-top:16px;color:#888;font-size:11px;line-height:1.6}
.cartitem{display:grid;grid-template-columns:75px 1fr auto;gap:15px;align-items:center;padding:16px 0;border-bottom:1px solid #eeede8}
.cartitem img{width:75px;height:75px;object-fit:cover;background:#f3f1eb}
.message{padding:14px 17px;background:#edf3ed;color:#315a40;border-left:3px solid #527b5e;margin:15px 0;font-size:13px;overflow-wrap:anywhere}
.error{background:#fff0ed;color:#a33224;border-color:#bd5a48}
footer{text-align:center;background:#263f34;color:#dce4dc;padding:35px 20px;font-size:11px;letter-spacing:1px;margin-top:50px}
@media(max-width:1050px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))}.wrap{padding-left:5%;padding-right:5%}.photo{height:250px}}
@media(max-width:700px){.nav{min-height:66px;padding:10px 5%}.logo{font-size:22px}.wrap{padding:16px 5% 55px}.hero{padding:38px 25px;min-height:300px;margin:8px 0 38px}.hero h1{font-size:40px}.hero p{font-size:12px}.hero-symbol{font-size:55px}.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:25px 13px}.photo{height:190px}.cardbody{padding:12px}.cardbody h3{font-size:12px}.desc{font-size:10px}.price{font-size:16px}.btn{padding:11px 13px}.toolbar h2{font-size:27px}.panel{padding:17px}.auth{padding:25px 20px;margin:35px auto}.cartitem{grid-template-columns:55px 1fr auto;gap:10px}.cartitem img{width:55px;height:55px}}
@media(max-width:380px){.photo{height:155px}.hero h1{font-size:34px}.navright{gap:6px}}
`;

export default function App() {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showCart, setShowCart] = useState(false);
  const [customerName, setCustomerName] = useState("");

  async function refreshToken() {
    const session = await fetchAuthSession();
    const idToken = session.tokens?.idToken?.toString();
    setToken(idToken || null);
    return idToken || null;
  }

  async function loadProducts() {
    try {
      const result = await api.getProducts();
      const list = Array.isArray(result)
        ? result
        : result.products || result.items || [];

      setProducts(list.map((p, i) => ({
        ...p,
        id: String(p.productId || p.id || i),
        name: p.name || p.title || "NOVA Product",
        image: productImage(p),
      })));
    } catch (e) {
      setError("Unable to load products: " + e.message);
    } finally {
      setLoading(false);
    }
  }

  async function loadCart(currentToken = token) {
    if (!currentToken) return;

    try {
      const result = await api.getCart(currentToken);
      const items = Array.isArray(result)
        ? result
        : result.items || result.cart || result.cartItems || [];
      setCart(items);
    } catch (e) {
      setError("Cart: " + e.message);
    }
  }

  useEffect(() => {
    loadProducts();

    getCurrentUser()
      .then(async (current) => {
        setUser(current);
        const currentToken = await refreshToken();
        if (currentToken) await loadCart(currentToken);
      })
      .catch(() => {
        setUser(null);
        setToken(null);
      });
  }, []);

  const visibleProducts = useMemo(() => {
    const q = query.toLowerCase().trim();
    return products.filter((p) =>
      !q || `${p.name} ${p.category || ""} ${p.description || ""}`
        .toLowerCase().includes(q)
    );
  }, [products, query]);

  const cartCount = cart.reduce(
    (sum, item) => sum + Number(item.quantity || 1), 0
  );

  const total = cart.reduce((sum, item) => {
    const id = String(item.productId || item.id || "");
    const catalogProduct = products.find((p) => p.id === id);
    const price = Number(
      item.price ?? item.product?.price ?? catalogProduct?.price ?? 0
    );
    return sum + price * Number(item.quantity || 1);
  }, 0);

  async function handleLogin(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await signIn({ username: email.trim(), password });
      const current = await getCurrentUser();
      setUser(current);
      const currentToken = await refreshToken();
      if (currentToken) await loadCart(currentToken);
      setMessage("Welcome to NOVA STORE!");
      setPassword("");
    } catch (e) {
      setError(e.message || "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    try {
      await signOut();
      setUser(null);
      setToken(null);
      setCart([]);
      setMessage("You have signed out.");
      setError("");
    } catch (e) {
      setError(e.message || "Sign out failed.");
    }
  }

  async function addProduct(product) {
    if (!user || !token) {
      setError("Please sign in before adding products to your cart.");
      return;
    }

    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.addToCart(token, product.id, 1);
      await loadCart(token);
      setMessage(`${product.name} added to your cart.`);
    } catch (e) {
      setError("Unable to add product: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeProduct(productId) {
    setBusy(true);
    setError("");
    setMessage("");

    try {
      await api.removeCartItem(token, productId);
      await loadCart(token);
      setMessage("Product removed from your bag.");
    } catch (e) {
      setError("Unable to remove product: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function changeQuantity(item, amount) {
    const id = String(item.productId || item.id);
    const quantity = Number(item.quantity || 1) + amount;

    if (quantity < 1) {
      await removeProduct(id);
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api.updateCartItem(token, id, quantity);
      await loadCart(token);
    } catch (e) {
      setError("Unable to update quantity: " + e.message);
    } finally {
      setBusy(false);
    }
  }

  async function checkout() {
    if (busy) return;

    setError("");
    setMessage("");

    if (!user || !token) {
      setError("Please sign in again before placing your order.");
      return;
    }

    if (!cart.length) {
      setError("Your cart is empty.");
      return;
    }

    const fullName = customerName.trim();

    if (fullName.length < 2 || fullName.length > 120) {
      setError("Please enter your full name (2–120 characters).");
      return;
    }

    setBusy(true);

    try {
      let attributes = {};

      try {
        attributes = await fetchUserAttributes();
      } catch (error) {
        console.warn("Could not retrieve Cognito attributes:", error);
      }

      const customerEmail = String(
        attributes.email || user.signInDetails?.loginId || email || ""
      ).trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        throw new Error("A valid registered email address is required.");
      }

      const items = cart.map((item) => ({
        productId: String(item.productId || item.id || ""),
        quantity: Number(item.quantity || 1),
      }));

      if (items.some(item =>
        !item.productId ||
        !Number.isInteger(item.quantity) ||
        item.quantity < 1
      )) {
        throw new Error("Your cart contains an invalid item. Refresh and try again.");
      }

      const orderPayload = {
        customerName: fullName,
        email: customerEmail,
        items,
        idempotencyKey: crypto.randomUUID(),
      };

      const result = await api.createOrder(orderPayload, token);

      if (!result || result.success !== true) {
        throw new Error(result?.message || "The server did not confirm your order.");
      }

      const orderId = result.order?.orderId || "Created";
      setMessage(`Order placed successfully! Order ID: ${orderId}`);
      setCustomerName("");
      setShowCart(false);
      await loadCart(token);
    } catch (error) {
      console.error("Checkout error:", error);
      setError(error.message || "Checkout failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <style>{css}</style>

      <header className="nav">
        <div className="logo">NOVA STORE</div>
        <div className="navright">
          {user ? (
            <>
              <button className="btn light" onClick={() => {
                setShowCart(!showCart);
                setError("");
                setMessage("");
              }}>
                Bag ({cartCount})
              </button>
              <button className="btn dark" onClick={handleLogout}>
                Sign out
              </button>
            </>
          ) : (
            <a href="#login">Sign in</a>
          )}
        </div>
      </header>

      <main className="wrap">
        <section className="hero">
          <div>
            <h1>Discover your next favourite.</h1>
            <p>
              Explore thoughtfully selected technology, fashion and everyday
              essentials at NOVA STORE.
            </p>
            <button className="btn" onClick={() =>
              document.getElementById("catalog")?.scrollIntoView({ behavior: "smooth" })
            }>
              Explore collection
            </button>
          </div>
          <div className="hero-symbol">✦</div>
        </section>

        {message && <div className="message">{message}</div>}
        {error && <div className="message error">{error}</div>}

        {!user && (
          <section className="auth" id="login">
            <h2>Welcome back</h2>
            <p>Sign in with your NOVA Cognito account to use your cart and checkout.</p>

            <form onSubmit={handleLogin}>
              <label>Email / username</label>
              <input
                className="field"
                type="text"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />

              <label>Password</label>
              <input
                className="field"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />

              <button className="btn" style={{ width: "100%" }} disabled={busy}>
                {busy ? "Signing in..." : "Sign in"}
              </button>
            </form>

            <small>
              Your existing Cognito user account is used. New registration is
              not enabled in this screen.
            </small>
          </section>
        )}

        {user && (
          <div className="panel row">
            <div>
              <strong>Signed in</strong>
              <div style={{ color: "#7b8495", fontSize: 13 }}>
                {user.signInDetails?.loginId || user.username}
              </div>
            </div>
            <button className="btn light" onClick={() => loadCart()}>
              Refresh cart
            </button>
          </div>
        )}

        {showCart && user && (
          <section className="panel">
            <div className="row">
              <h2>Your shopping bag</h2>
              <button className="btn light" onClick={() => setShowCart(false)}>
                Close
              </button>
            </div>

            {!cart.length && <p>Your cart is empty.</p>}

            {cart.map((item, i) => {
              const id = String(item.productId || item.id || i);
              const product = products.find((p) => p.id === id) || item;
              const itemPrice = Number(
                item.price ?? item.product?.price ?? product.price ?? 0
              );

              return (
                <div className="cartitem" key={id}>
                  <img
                    src={product.image || productImage(product)}
                    alt={product.name || "Product"}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = DEFAULT_IMAGE;
                    }}
                  />

                  <div>
                    <strong>{product.name || item.name || "Product"}</strong>
                    <div>₹{itemPrice.toLocaleString("en-IN")}</div>

                    <button className="btn light" disabled={busy}
                      onClick={() => changeQuantity(item, -1)}>
                      -
                    </button>
                    <span style={{ padding: "0 12px" }}>
                      {item.quantity || 1}
                    </span>
                    <button className="btn light" disabled={busy}
                      onClick={() => changeQuantity(item, 1)}>
                      +
                    </button>
                  </div>

                  <button className="btn dark" disabled={busy}
                    onClick={() => removeProduct(id)}>
                    Remove
                  </button>
                </div>
              );
            })}

            {cart.length > 0 && (
              <>
                <label>Customer name</label>
                <input
                  className="field"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                />

                <div className="row">
                  <h3>Estimated total: ₹{total.toLocaleString("en-IN")}</h3>
                  <button className="btn" disabled={busy} onClick={checkout}>
                    {busy ? "Placing order..." : "Place order"}
                  </button>
                </div>

                <small>
                  Payment gateway is not connected. This submits an order to
                  the backend; it does not charge a payment method.
                </small>
              </>
            )}
          </section>
        )}

        <section id="catalog">
          <div className="toolbar">
            <div>
              <h2 style={{ margin: "0 0 5px" }}>Our collection</h2>
              <span style={{ color: "#7b8495" }}>
                {visibleProducts.length} products
              </span>
            </div>
            <input
              className="search"
              placeholder="Search products..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {loading ? (
            <div className="panel">Loading products...</div>
          ) : visibleProducts.length === 0 ? (
            <div className="panel">No products found.</div>
          ) : (
            <div className="grid">
              {visibleProducts.map((product) => (
                <article className="card" key={product.id}>
                  <div className="photo">
                    <img
                      src={product.image || productImage(product)}
                      alt={product.name}
                      loading="lazy"
                      onError={(e) => {
                        e.currentTarget.onerror = null;
                        e.currentTarget.src = DEFAULT_IMAGE;
                      }}
                    />
                  </div>

                  <div className="cardbody">
                    <h3>{product.name}</h3>
                    <div className="desc">
                      {product.description || product.category || "Selected by NOVA STORE"}
                    </div>
                    <div className="price">
                      ₹{Number(product.price || 0).toLocaleString("en-IN")}
                      {product.oldPrice ? (
                        <small> ₹{Number(product.oldPrice).toLocaleString("en-IN")}</small>
                      ) : null}
                    </div>
                    <button className="btn" disabled={busy}
                      onClick={() => addProduct(product)}>
                      Add to bag
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <footer>NOVA STORE · Serverless E-Commerce · AWS</footer>
    </>
  );
}
