
import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import AuthPanel from "./AuthPanel";
import { getCurrentUser, fetchAuthSession, signOut } from "aws-amplify/auth";
import "./index.css";

const demoProducts = [
  { id: "1", name: "Studio Wireless Headphones", category: "Electronics", price: 129, oldPrice: 169, rating: 4.8, tag: "BESTSELLER", image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900" },
  { id: "2", name: "Minimal Everyday Watch", category: "Accessories", price: 89, oldPrice: 119, rating: 4.7, tag: "POPULAR", image: "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=900" },
  { id: "3", name: "Classic Leather Sneakers", category: "Fashion", price: 74, oldPrice: 99, rating: 4.9, tag: "NEW", image: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=900" },
  { id: "4", name: "Everyday Travel Backpack", category: "Accessories", price: 59, oldPrice: 79, rating: 4.6, tag: "", image: "https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=900" },
  { id: "5", name: "Premium Camera", category: "Electronics", price: 499, oldPrice: 549, rating: 4.9, tag: "FEATURED", image: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=900" },
  { id: "6", name: "Modern Sunglasses", category: "Fashion", price: 45, oldPrice: 60, rating: 4.5, tag: "", image: "https://images.unsplash.com/photo-1511499767150-a48a237f0083?w=900" },
  { id: "7", name: "Portable Bluetooth Speaker", category: "Electronics", price: 65, oldPrice: 85, rating: 4.7, tag: "POPULAR", image: "https://images.unsplash.com/photo-1608043152269-423dbba4e7e1?w=900" },
  { id: "8", name: "Essential Daily Sneakers", category: "Fashion", price: 82, oldPrice: 105, rating: 4.8, tag: "", image: "https://images.unsplash.com/photo-1549298916-b41d501d3772?w=900" },
];

const categories = ["All", "Electronics", "Fashion", "Accessories"];

const API_CONFIGURED =
  Boolean(import.meta.env.VITE_API_BASE_URL) &&
  !import.meta.env.VITE_API_BASE_URL.includes("YOUR-API-GATEWAY-URL");

function normalizeProduct(product, index) {
  return {
    id: String(product.productId ?? product.id ?? index + 1),
    name: product.name ?? product.title ?? "NOVA Product",
    category: product.category ?? "Other",
    price: Number(product.price ?? 0),
    oldPrice: Number(product.oldPrice ?? product.price ?? 0),
    rating: Number(product.rating ?? 4.5),
    tag: product.tag ?? "",
    image:
      product.image ??
      product.imageUrl ??
      product.imageURL ??
      "https://images.unsplash.com/photo-1491553895911-0055eca6402d?w=900",
  };
}

function App() {
  const [products, setProducts] = useState(demoProducts);
  const [cart, setCart] = useState([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [loadingProducts, setLoadingProducts] = useState(false);
  const [searchResults, setSearchResults] = useState(null);
  const [searchLoading, setSearchLoading] = useState(false);
  const [authUser, setAuthUser] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const user = await getCurrentUser();
        const session = await fetchAuthSession();
        const token = session.tokens?.idToken?.toString();

        if (!cancelled && token) {
          setAuthUser({ email: user.signInDetails?.loginId || user.username });
          setAccessToken(token);
        }
      } catch {
        if (!cancelled) {
          setAuthUser(null);
          setAccessToken(null);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    try {
      await signOut();
      setAuthUser(null);
      setAccessToken(null);
      setCart([]);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  useEffect(() => {
    if (!API_CONFIGURED || !accessToken) return;

    let cancelled = false;

    async function restoreSavedCart() {
      try {
        const result = await api.getCart(accessToken);
        const savedItems = result.items ?? result.cart ?? result.data?.items ?? [];

        if (!Array.isArray(savedItems)) {
          throw new Error("Unexpected cart API response");
        }

        const restoredItems = await Promise.all(
          savedItems.map(async (savedItem) => {
            const productId = String(savedItem.productId);
            let product = products.find((item) => item.id === productId)
              ?? demoProducts.find((item) => item.id === productId);

            if (!product) {
              const productResult = await api.getProduct(productId);
              product = normalizeProduct(productResult.product ?? productResult);
            }

            return {
              ...product,
              id: productId,
              quantity: Number(savedItem.quantity) || 1,
            };
          })
        );

        if (!cancelled) setCart(restoredItems);
      } catch (error) {
        console.error("Unable to restore saved cart:", error);
      }
    }

    restoreSavedCart();

    return () => {
      cancelled = true;
    };
  }, [accessToken, products]);

  useEffect(() => {
    if (!API_CONFIGURED) return;

    let cancelled = false;

    async function loadProducts() {
      try {
        setLoadingProducts(true);

        const result = await api.getProducts();

        const productList = Array.isArray(result)
          ? result
          : result.products ?? result.items ?? result.data?.items ?? [];

        if (!Array.isArray(productList)) {
          throw new Error("Unexpected products API response");
        }

        if (!cancelled) {
          setProducts(productList.map(normalizeProduct));
        }
      } catch (error) {
        console.error("Unable to load products from API:", error);
        if (!cancelled) {
          setProducts(demoProducts);
        }
      } finally {
        if (!cancelled) {
          setLoadingProducts(false);
        }
      }
    }

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  // Search OpenSearch when the backend is configured.
  // Keep local filtering as a fallback if the API is unavailable.
  useEffect(() => {
    if (!API_CONFIGURED) {
      setSearchResults(null);
      return;
    }

    let cancelled = false;

    setSearchLoading(true);
    setSearchResults(null);

    const timer = setTimeout(async () => {
      try {
        const result = await api.searchProducts(search, category);

        const productList = Array.isArray(result.products)
          ? result.products
          : [];

        if (!cancelled) {
          setSearchResults(productList.map(normalizeProduct));
        }
      } catch (error) {
        console.error("OpenSearch request failed. Using local search:", error);

        if (!cancelled) {
          setSearchResults(null);
        }
      } finally {
        if (!cancelled) {
          setSearchLoading(false);
        }
      }
    }, 350);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [search, category]);

  const filteredProducts = useMemo(() => {
    if (searchResults !== null) {
      return searchResults;
    }

    return products.filter((product) => {
      const matchesCategory =
        category === "All" || product.category === category;

      const matchesSearch = product.name
        .toLowerCase()
        .includes(search.toLowerCase());

      return matchesCategory && matchesSearch;
    });
  }, [products, category, search, searchResults]);

  const cartCount = cart.reduce(
    (sum, item) => sum + item.quantity,
    0
  );

  const cartTotal = cart.reduce(
    (sum, item) => sum + item.price * item.quantity,
    0
  );

  async function loadSavedCart(token) {
    const result = await api.getCart(token);
    const savedItems = result.items ?? result.cart ?? result.data?.items ?? [];

    if (!Array.isArray(savedItems)) {
      throw new Error("Unexpected cart API response");
    }

    const restoredItems = await Promise.all(
      savedItems.map(async (savedItem) => {
        const productId = String(savedItem.productId);
        let product = products.find((item) => item.id === productId)
          ?? demoProducts.find((item) => item.id === productId);

        if (!product) {
          const productResult = await api.getProduct(productId);
          const productData = productResult.product ?? productResult;
          product = normalizeProduct(productData);
        }

        return {
          ...product,
          id: productId,
          quantity: Number(savedItem.quantity) || 1,
        };
      })
    );

    setCart(restoredItems);
  }

  async function addToCart(product) {
    if (API_CONFIGURED && !accessToken) {
      setAuthOpen(true);
      alert("Please sign in before adding products to your saved cart.");
      return;
    }

    if (API_CONFIGURED && accessToken) {
      try {
        await api.addToCart(accessToken, product.id, 1);
        await loadSavedCart(accessToken);
      } catch (error) {
        console.error("Unable to add item to saved cart:", error);
        alert(error.message || "Unable to add this product to your cart.");
      }
      return;
    }

    setCart((current) => {
      const existing = current.find((item) => item.id === product.id);

      if (existing) {
        return current.map((item) =>
          item.id === product.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }

      return [...current, { ...product, quantity: 1 }];
    });
  }

  async function updateQuantity(id, change) {
    if (API_CONFIGURED && !accessToken) {
      setAuthOpen(true);
      return;
    }

    if (API_CONFIGURED && accessToken) {
      try {
        const item = cart.find((entry) => entry.id === id);
        if (!item) return;

        const nextQuantity = item.quantity + change;

        if (nextQuantity <= 0) {
          await api.removeCartItem(accessToken, id);
        } else {
          await api.updateCartItem(accessToken, id, nextQuantity);
        }

        await loadSavedCart(accessToken);
      } catch (error) {
        console.error("Unable to update saved cart:", error);
        alert(error.message || "Unable to update your cart.");
      }
      return;
    }

    setCart((current) =>
      current
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity + change }
            : item
        )
        .filter((item) => item.quantity > 0)
    );
  }

  function checkout() {
    if (!cart.length) return;

    alert(
      "Your NOVA STORE demo checkout is ready. Real order processing will be connected after backend and authentication setup."
    );
  }

  return (
    <div className="app">
      <div className="announcement">
        ✦ FREE SHIPPING ON ORDERS OVER $100 <span> • </span> 30-DAY EASY RETURNS
      </div>

      <header className="header">
        <a className="logo" href="#home">
          NOVA<span>.</span>
        </a>

        <button
          className="mobile-toggle"
          onClick={() => setMobileMenu(!mobileMenu)}
          aria-label="Toggle menu"
        >
          ☰
        </button>

        <nav className={mobileMenu ? "nav nav-open" : "nav"}>
          <a href="#home" onClick={() => setMobileMenu(false)}>Home</a>
          <a href="#shop" onClick={() => setMobileMenu(false)}>Shop</a>
          <a href="#story" onClick={() => setMobileMenu(false)}>Our story</a>
        </nav>

        <div className="header-actions">
          {authUser ? (
            <button className="auth-header-button" onClick={handleLogout}>
              Sign out
            </button>
          ) : (
            <button
              className="auth-header-button"
              onClick={() => setAuthOpen(true)}
            >
              Sign in
            </button>
          )}

          <label className="search-box">
            <span>⌕</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products..."
            />
          </label>

          <button className="cart-button" onClick={() => setCartOpen(true)}>
            Bag <span className="cart-count">{cartCount}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero" id="home">
          <div className="hero-content">
            <p className="eyebrow">THE EVERYDAY EDIT · 2026 COLLECTION</p>
            <h1>
              Find your next
              <br />
              favorite <em>thing.</em>
            </h1>
            <p className="hero-description">
              Thoughtfully selected essentials for better everyday living.
              Discover pieces you'll love, made to fit your lifestyle.
            </p>
            <a className="primary-button" href="#shop">
              Explore collection <span>→</span>
            </a>
            <div className="hero-note">
              <span>✦</span> Curated for the way you live.
            </div>
          </div>

          <div className="hero-image">
            <img
              src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1400"
              alt="Modern fashion and lifestyle store"
            />
            <div className="hero-image-label">
              <span>THE NOVA EDIT</span>
              <strong>Simple. Better. Everyday.</strong>
            </div>
          </div>
        </section>

        <section className="benefits">
          <div>
            <span>✧</span>
            <p><strong>Thoughtful quality</strong><small>Selected with care</small></p>
          </div>
          <div>
            <span>↗</span>
            <p><strong>Fast delivery</strong><small>Right to your door</small></p>
          </div>
          <div>
            <span>♡</span>
            <p><strong>Easy returns</strong><small>Shop with confidence</small></p>
          </div>
          <div>
            <span>✓</span>
            <p><strong>Secure shopping</strong><small>Your trust matters</small></p>
          </div>
        </section>

        <section className="shop-section" id="shop">
          <div className="section-heading">
            <div>
              <p className="eyebrow">MADE FOR EVERY DAY</p>
              <h2>Explore our collection<span>.</span></h2>
              <p className="section-subtitle">
                Good finds. Great design. Just for you.
              </p>
            </div>

            <span className="product-total">
              {loadingProducts || searchLoading ? "SEARCHING..." : `${filteredProducts.length} PRODUCTS`}
            </span>
          </div>

          <div className="shop-controls">
            <div className="category-list">
              {categories.map((item) => (
                <button
                  key={item}
                  className={category === item ? "category active" : "category"}
                  onClick={() => setCategory(item)}
                >
                  {item}
                </button>
              ))}
            </div>
            <span className="sort-label">CURATED FOR YOU ↘</span>
          </div>

          <div className="product-grid">
            {filteredProducts.map((product) => (
              <article className="product-card" key={product.id}>
                <div className="product-image">
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                  />
                  {product.tag && (
                    <span className="product-tag">{product.tag}</span>
                  )}
                  <button
                    className="quick-add"
                    onClick={() => addToCart(product)}
                  >
                    + Add to bag
                  </button>
                </div>

                <div className="product-info">
                  <div className="product-category">{product.category}</div>
                  <h3>{product.name}</h3>
                  <div className="product-bottom">
                    <div>
                      <strong>${product.price.toFixed(2)}</strong>{" "}
                      {product.oldPrice > product.price && (
                        <del>${product.oldPrice.toFixed(2)}</del>
                      )}
                    </div>
                    <span className="rating">★ {product.rating}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="empty-search">
              No products found. Try another search.
            </div>
          )}
        </section>

        <section className="story-section" id="story">
          <div className="story-image">
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?w=1100"
              alt="Carefully curated everyday fashion"
              loading="lazy"
            />
          </div>

          <div className="story-content">
            <p className="eyebrow">A LITTLE ABOUT NOVA</p>
            <h2>
              Less noise.
              <br />
              <em>More good things.</em>
            </h2>
            <p>
              We believe the best things in life are the ones you reach for
              every day. NOVA brings together useful, thoughtful and
              beautifully designed essentials.
            </p>
            <a href="#shop" className="text-link">
              Discover the collection →
            </a>
          </div>
        </section>

        <section className="newsletter">
          <p className="eyebrow">STAY IN THE LOOP</p>
          <h2>Good things are on the way.</h2>
          <p>New arrivals, fresh finds and a little inspiration. No noise.</p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              alert("Thanks for joining NOVA!");
            }}
          >
            <input type="email" placeholder="Your email address" required />
            <button type="submit">Join us →</button>
          </form>
        </section>
      </main>

      <footer className="footer">
        <a className="logo" href="#home">
          NOVA<span>.</span>
        </a>
        <p>Thoughtful finds for everyday life.</p>
        <span>© 2026 NOVA STORE. DEMO STOREFRONT.</span>
      </footer>

      {authOpen && (
        <AuthPanel
          onClose={() => setAuthOpen(false)}
          onAuthenticated={({ email, accessToken: token }) => {
            setAuthUser({ email });
            setAccessToken(token);
            setAuthOpen(false);
          }}
        />
      )}

      {cartOpen && (
        <div
          className="drawer-overlay"
          onClick={() => setCartOpen(false)}
        >
          <aside
            className="cart-drawer"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="drawer-header">
              <div>
                <p className="eyebrow">YOUR SELECTION</p>
                <h2>Your bag ({cartCount})</h2>
              </div>
              <button
                className="close-button"
                onClick={() => setCartOpen(false)}
              >
                ✕
              </button>
            </div>

            {cart.length === 0 ? (
              <div className="empty-cart">
                <span>♡</span>
                <h3>Your bag is waiting.</h3>
                <p>Find something you'll love.</p>
                <button
                  className="primary-button"
                  onClick={() => setCartOpen(false)}
                >
                  Explore products →
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {cart.map((item) => (
                    <div className="cart-item" key={item.id}>
                      <img src={item.image} alt={item.name} />

                      <div className="cart-item-info">
                        <h3>{item.name}</h3>
                        <strong>
                          ${(item.price * item.quantity).toFixed(2)}
                        </strong>

                        <div className="quantity-control">
                          <button
                            onClick={() => updateQuantity(item.id, -1)}
                            aria-label="Decrease quantity"
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, 1)}
                            aria-label="Increase quantity"
                          >
                            +
                          </button>
                        </div>
                      </div>

                      <button
                        className="remove-item"
                        onClick={() =>
                          updateQuantity(item.id, -item.quantity)
                        }
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>

                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <strong>${cartTotal.toFixed(2)}</strong>
                  </div>
                  <small>Shipping and taxes calculated at checkout.</small>
                  <button className="checkout-button" onClick={checkout}>
                    Continue to checkout →
                  </button>
                </div>
              </>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

export default App;
