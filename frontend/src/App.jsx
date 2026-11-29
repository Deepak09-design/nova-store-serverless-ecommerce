import React, { useEffect, useMemo, useState } from "react";
import {
  signIn, signOut, getCurrentUser, fetchAuthSession,
  signUp, confirmSignUp, resendSignUpCode
} from "aws-amplify/auth";
import { api } from "./api";

const photos = {
  headphone: "/products/headphones.svg",
  speaker: "/products/speaker.svg",
  mouse: "/products/mouse.svg",
  backpack: "/products/backpack.svg",
  keyboard: "/products/keyboard.svg",
  phone: "/products/stand.svg",
  powerbank: "/products/powerbank.svg",
  watch: "/products/watch.svg",
  hub: "/products/hub.svg",
  earbuds: "/products/earbuds.svg",
  default: "/products/headphones.svg"
};

function productImage(product) {
  const id = String(product.productId || product.id || "").toLowerCase();
  const byId = {
    "nova-001": photos.headphone,
    "nova-002": photos.watch,
    "nova-003": photos.speaker,
    "nova-004": photos.backpack,
    "nova-005": photos.mouse,
    "nova-006": photos.keyboard,
    "nova-007": photos.hub,
    "nova-008": photos.phone,
    "nova-009": photos.powerbank,
    "nova-010": photos.earbuds
  };
  return byId[id] || photos.default;
}

const styles = `
@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=Playfair+Display:wght@500;600;700&display=swap');

*{box-sizing:border-box}
body{margin:0;background:#f8f7f3;color:#252b26;font-family:'DM Sans',sans-serif}
button,input{font:inherit}
button{cursor:pointer}
a{text-decoration:none;color:inherit}

.topbar{
background:#233c32;color:#fff;text-align:center;padding:9px;
font-size:11px;letter-spacing:1.3px
}

.nav{
height:76px;padding:0 7%;background:#fff;
display:flex;align-items:center;justify-content:space-between;
position:sticky;top:0;z-index:30;border-bottom:1px solid #eee
}

.logo{font-size:23px;font-weight:800;letter-spacing:2px;color:#243d33}
.logo span{color:#a17b52}

.navlinks{display:flex;gap:28px;font-size:12px;color:#6c716b}
.navlinks a:hover{color:#9b7957}
.navright{display:flex;gap:12px;align-items:center}

.btn{
border:0;background:#263f34;color:white;padding:13px 20px;
font-weight:600;font-size:12px;transition:.2s
}
.btn:hover{background:#466252;transform:translateY(-1px)}
.btn.light{background:#f2f1ec;color:#263f34;border:1px solid #e6e4dc}
.btn.gold{background:#a17b52;color:white}
.btn:disabled{opacity:.5;cursor:not-allowed}

.wrap{max-width:1440px;margin:auto;padding:0 6%}

.hero{
display:grid;grid-template-columns:1fr 1.2fr;
min-height:560px;margin:28px 0 35px;background:#eeece4
}
.hero-content{
padding:80px 10% 65px 12%;display:flex;flex-direction:column;
justify-content:center
}
.eyebrow{font-size:10px;letter-spacing:2.5px;color:#a17b52;font-weight:700}
.hero h1{
font-family:'Playfair Display',serif;
font-size:clamp(44px,5.5vw,75px);font-weight:500;
line-height:1.08;letter-spacing:-2px;margin:20px 0
}
.hero h1 em{color:#a17b52}
.hero p{max-width:440px;color:#77776e;font-size:14px;line-height:1.9}
.hero-buttons{display:flex;gap:12px;margin-top:25px;flex-wrap:wrap}
.hero-image{position:relative;min-height:500px;overflow:hidden}
.hero-image img{height:100%;width:100%;object-fit:cover}
.hero-label{
position:absolute;bottom:25px;right:25px;background:white;padding:20px 25px
}
.hero-label small{color:#a17b52;letter-spacing:1px}
.hero-label strong{display:block;font-family:'Playfair Display',serif;font-size:22px;margin-top:7px}

.benefits{
display:grid;grid-template-columns:repeat(4,1fr);
padding:25px 0;border-top:1px solid #e7e5dd;border-bottom:1px solid #e7e5dd;
gap:15px
}
.benefit{display:flex;align-items:center;justify-content:center;gap:13px}
.benefit-icon{font-size:23px;color:#a17b52}
.benefit strong{font-size:12px;display:block}
.benefit small{font-size:10px;color:#888;display:block;margin-top:5px}

.shop{padding:75px 0 90px}
.shop-heading{display:flex;justify-content:space-between;align-items:end;gap:20px}
.shop-heading h2{font-family:'Playfair Display',serif;font-weight:500;font-size:44px;margin:10px 0}
.shop-heading h2 em{color:#a17b52}
.shop-sub{color:#888;font-size:12px;margin-top:10px}
.toolbar{display:flex;justify-content:space-between;align-items:center;gap:15px;flex-wrap:wrap;margin:35px 0 28px}
.categories{display:flex;gap:10px;flex-wrap:wrap}
.category{
border:1px solid #deddd6;background:white;padding:10px 18px;
font-size:11px;color:#555;border-radius:30px
}
.category.active{background:#263f34;color:white;border-color:#263f34}
.search{
width:min(340px,100%);padding:13px 15px;border:1px solid #deddd6;
background:white;outline:none;font-size:12px
}
.search:focus{border-color:#a17b52}

.grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px}
.card{background:white;min-width:0;transition:.3s}
.card:hover{transform:translateY(-5px)}
.photo{height:320px;position:relative;overflow:hidden;background:#f0efeb}
.photo img{height:100%;width:100%;object-fit:cover;transition:.5s}
.card:hover .photo img{transform:scale(1.06)}
.tag{
position:absolute;top:12px;left:12px;background:white;
padding:7px 10px;font-size:9px;letter-spacing:1px
}
.cardbody{padding:17px 4px 5px}
.cardbody h3{font-size:13px;font-weight:600;margin:8px 0}
.desc{font-size:11px;color:#888;line-height:1.6;min-height:35px}
.cardbottom{display:flex;justify-content:space-between;align-items:center;margin-top:12px}
.price{font-size:14px;font-weight:700}
.cardbody .btn{width:100%;margin-top:14px}
.cardbody .btn:hover{letter-spacing:.5px}

.auth{
max-width:450px;margin:35px auto;padding:30px;
background:white;border:1px solid #e9e7df
}
.auth h2{font-family:'Playfair Display',serif;font-size:27px;font-weight:500}
.auth p{font-size:12px;color:#777;line-height:1.7}
.auth label{display:block;font-size:11px;margin-top:15px}
.field{
width:100%;padding:13px;margin-top:7px;
border:1px solid #ddd;background:#fff;outline:none
}
.auth .btn{width:100%;margin-top:18px}
.auth small{display:block;color:#888;font-size:10px;margin-top:15px;line-height:1.7}

.panel{padding:25px;margin:25px 0;background:white;border:1px solid #e8e6df}
.row{display:flex;align-items:center;justify-content:space-between;gap:15px;flex-wrap:wrap}
.cartitem{
display:flex;align-items:center;justify-content:space-between;
gap:15px;padding:17px 0;border-bottom:1px solid #eee
}
.cartitem img{width:90px;height:90px;object-fit:cover}
.cartitem button{margin:4px}
.message{padding:15px;background:#e8f1e8;color:#36533e;margin:15px 0;font-size:13px}
.error{background:#fff0ed;color:#a33}
footer{background:#233c32;color:white;padding:45px 6%;margin-top:40px}
.footerinner{max-width:1440px;margin:auto;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap}
footer p{font-size:11px;color:#c4cec5}

@media(max-width:1000px){
.grid{grid-template-columns:repeat(3,minmax(0,1fr))}
.hero{grid-template-columns:1fr 1fr}
.photo{height:270px}
}
@media(max-width:700px){
.nav{height:65px;padding:0 4%}
.navlinks{display:none}
.logo{font-size:19px}
.hero{grid-template-columns:1fr}
.hero-content{padding:45px 7%}
.hero h1{font-size:48px}
.hero-image{min-height:300px}
.benefits{grid-template-columns:repeat(2,1fr)}
.shop{padding:50px 0}
.shop-heading h2{font-size:35px}
.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:15px}
.photo{height:210px}
.cardbody{padding:12px 3px}
.toolbar{align-items:flex-start}
.search{width:100%}
.wrap{padding:0 4%}
}
@media(max-width:430px){
.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.photo{height:170px}
.cardbody h3{font-size:12px}
.cardbody .btn{padding:10px 5px;font-size:10px}
.hero h1{font-size:42px}
}
`;

export default function App() {
  const [user,setUser] = useState(null);
  const [token,setToken] = useState(null);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [customerName,setCustomerName] = useState("");
  const [products,setProducts] = useState([]);
  const [cart,setCart] = useState([]);
  const [query,setQuery] = useState("");
  const [category,setCategory] = useState("All");
  const [loading,setLoading] = useState(true);
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  const [error,setError] = useState("");
  const [showCart,setShowCart] = useState(false);
  const [authMode,setAuthMode] = useState("login");
  const [confirmationCode,setConfirmationCode] = useState("");
  const [registrationName,setRegistrationName] = useState("");
  const [orders,setOrders] = useState([]);
  const [ordersLoading,setOrdersLoading] = useState(false);


  async function refreshToken(){
    const session = await fetchAuthSession();
    const t = session.tokens?.idToken?.toString();
    setToken(t || null);
    return t || null;
  }

  async function loadProducts(){
    try{
      const result = await api.getProducts();
      const list = Array.isArray(result) ? result : result.products || result.items || [];
      setProducts(list.map((p,i)=>({
        ...p,
        id:String(p.productId || p.id || i),
        name:p.name || p.title || "NOVA Product",
        image:productImage(p)
      })));
    }catch(e){
      setError("Unable to load products: "+e.message);
    }finally{
      setLoading(false);
    }
  }

  async function loadCart(currentToken=token){
    if(!currentToken)return;
    try{
      const result=await api.getCart(currentToken);
      setCart(result.items || result.cart || result.cartItems || []);
      setError("");
    }catch(e){
      setError("Cart: "+e.message);
    }
  }

  async function loadOrders(currentToken=token){
    if(!currentToken)return;
    setOrdersLoading(true);
    try{
      const result=await api.getOrders(currentToken);
      setOrders(result.orders || result.items || []);
    }catch(e){
      setError("Orders: "+e.message);
    }finally{
      setOrdersLoading(false);
    }
  }

  useEffect(()=>{
    loadProducts();
    getCurrentUser().then(async current=>{
      setUser(current);
      const t=await refreshToken();
      if(t){loadCart(t);loadOrders(t);}
    }).catch(()=>{setUser(null);setToken(null);});
  },[]);

  const visibleProducts=useMemo(()=>{
    return products.filter(p=>{
      const q=query.toLowerCase().trim();
      const matchQuery=!q || `${p.name} ${p.category||""} ${p.description||""}`.toLowerCase().includes(q);
      const matchCategory=category==="All" || String(p.category||"").toLowerCase()===category.toLowerCase();
      return matchQuery&&matchCategory;
    });
  },[products,query,category]);

  const categories=["All",...new Set(products.map(p=>p.category).filter(Boolean))];
  const cartCount=cart.reduce((s,i)=>s+Number(i.quantity||1),0);


  async function handleRegister(e){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      const cleanEmail=email.trim().toLowerCase();
      await signUp({
        username:cleanEmail,
        password,
        options:{userAttributes:{email:cleanEmail,name:registrationName.trim()}}
      });
      setAuthMode("confirm");
      setMessage("Account created. Check your email for the verification code.");
      setPassword("");
    }catch(err){setError(err.message||"Registration failed.");}
    finally{setBusy(false);}
  }

  async function handleConfirm(e){
    e.preventDefault();setBusy(true);setError("");setMessage("");
    try{
      await confirmSignUp({
        username:email.trim().toLowerCase(),
        confirmationCode:confirmationCode.trim()
      });
      setAuthMode("login");
      setConfirmationCode("");
      setMessage("Email verified. Please sign in.");
    }catch(err){setError(err.message||"Verification failed.");}
    finally{setBusy(false);}
  }

  async function handleResendCode(){
    setBusy(true);setError("");setMessage("");
    try{
      await resendSignUpCode({username:email.trim().toLowerCase()});
      setMessage("Verification code sent again.");
    }catch(err){setError(err.message||"Resending code failed.");}
    finally{setBusy(false);}
  }

  async function handleLogin(e){
    e.preventDefault();setBusy(true);setError("");
    try{
      await signIn({username:email.trim(),password});
      const current=await getCurrentUser();
      setUser(current);
      const t=await refreshToken();
      if(t){await loadCart(t);await loadOrders(t);}
      setMessage("Welcome to NOVA STORE!");
      setPassword("");
    }catch(e){setError(e.message||"Sign in failed");}
    finally{setBusy(false);}
  }

  async function handleLogout(){
    await signOut();setUser(null);setToken(null);setCart([]);
    setMessage("You have signed out.");
  }

  async function addProduct(product){
    if(!user||!token){setError("Please sign in before adding products to your bag.");return;}
    setBusy(true);setError("");
    try{
      await api.addToCart(token,String(product.id),1);
      await loadCart(token);
      setMessage(product.name+" added to your bag.");
    }catch(e){setError(e.message);}
    finally{setBusy(false);}
  }

  async function removeProduct(id){
    setBusy(true);
    try{await api.removeCartItem(token,id);await loadCart(token);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  }

  async function changeQuantity(item,amount){
    const id=String(item.productId||item.id);
    const quantity=Number(item.quantity||1)+amount;
    if(quantity<1)return removeProduct(id);
    setBusy(true);
    try{await api.updateCartItem(token,id,quantity);await loadCart(token);}
    catch(e){setError(e.message);}
    finally{setBusy(false);}
  }

  async function checkout(){
    if(!user||!token){setError("Please sign in before checkout.");return;}
    if(!cart.length){setError("Your bag is empty.");return;}
    setBusy(true);setError("");
    try{
      const items=cart.map(item=>({
        productId:String(item.productId||item.id),
        quantity:Number(item.quantity||1)
      }));
      await api.createOrder({
        customerName:customerName||user.username||email,
        email:user.signInDetails?.loginId||email,
        items,
        idempotencyKey:crypto.randomUUID()
      },token);
      for(const item of cart)await api.removeCartItem(token,String(item.productId||item.id));
      await loadCart(token);
      await loadOrders(token);
      setMessage("Order placed successfully! Your order is pending processing.");
      setShowCart(false);
    }catch(e){setError("Checkout failed: "+e.message);}
    finally{setBusy(false);}
  }

  const cartWithProducts=cart.map(item=>{
    const id=String(item.productId||item.id||"");
    const product=products.find(p=>String(p.id||p.productId)===id)||{};
    const price=Number(product.price??item.price??item.product?.price??0);
    return {
      ...item,
      productId:id,
      product,
      name:product.name||item.name||item.product?.name||"NOVA Product",
      image:product.image||productImage(product),
      price
    };
  });

  const total=cartWithProducts.reduce(
    (sum,item)=>sum+item.price*Number(item.quantity||1),0
  );

  return (
    <>
      <style>{styles}</style>

      <div className="topbar">
        COMPLIMENTARY SHIPPING ON ORDERS OVER ₹2,999 &nbsp; · &nbsp; DISCOVER THE NOVA COLLECTION
      </div>

      <header className="nav">
        <a href="#" className="logo">NOVA<span>.</span>STORE</a>

        <nav className="navlinks">
          <a href="#home">Home</a>
          <a href="#catalog">Collection</a>
          <a href="#benefits">Our values</a>
        </nav>

        <div className="navright">
          {user&&<button className="btn light" onClick={()=>setShowCart(!showCart)}>Bag ({cartCount})</button>}
          {user?
            <button className="btn" onClick={handleLogout}>Sign out</button>:
            <a href="#login" className="btn">Sign in</a>
          }
        </div>
      </header>

      <main className="wrap">
        <section className="hero" id="home">
          <div className="hero-content">
            <div className="eyebrow">THE NOVA EDIT · 2026</div>
            <h1>Elevate your <em>everyday.</em></h1>
            <p>
              Discover thoughtful essentials, modern technology and
              timeless favourites designed to make every day a little better.
            </p>
            <div className="hero-buttons">
              <button className="btn" onClick={()=>document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"})}>Explore collection →</button>
              <button className="btn light" onClick={()=>document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"})}>Discover more</button>
            </div>
          </div>
          <div className="hero-image">
            <img src="https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=1600" alt="Modern fashion boutique"/>
            <div className="hero-label">
              <small>CURATED FOR YOU</small>
              <strong>Designed for everyday.</strong>
            </div>
          </div>
        </section>

        <section className="benefits" id="benefits">
          <div className="benefit"><span className="benefit-icon">✧</span><div><strong>Curated products</strong><small>Quality in every detail</small></div></div>
          <div className="benefit"><span className="benefit-icon">◇</span><div><strong>Modern essentials</strong><small>Made for daily living</small></div></div>
          <div className="benefit"><span className="benefit-icon">↗</span><div><strong>Easy shopping</strong><small>Simple and convenient</small></div></div>
          <div className="benefit"><span className="benefit-icon">♡</span><div><strong>Made with care</strong><small>Thoughtful choices</small></div></div>
        </section>

        {message&&<div className="message">{message}</div>}
        {error&&<div className="message error">{error}</div>}

        {!user&&(
          <section className="auth" id="login">
            <div className="eyebrow">YOUR NOVA ACCOUNT</div>

            {authMode==="confirm" ? (
              <>
                <h2>Verify your email.</h2>
                <p>Enter the code sent to {email}.</p>
                <form onSubmit={handleConfirm}>
                  <label>Verification code</label>
                  <input className="field" value={confirmationCode}
                    onChange={e=>setConfirmationCode(e.target.value)}
                    autoComplete="one-time-code" required/>
                  <button className="btn" disabled={busy}>
                    {busy?"Verifying...":"Verify email"}
                  </button>
                </form>
                <button type="button" className="btn light"
                  disabled={busy} onClick={handleResendCode}>Resend code</button>
                <button type="button" className="btn light"
                  onClick={()=>setAuthMode("login")}>Back to sign in</button>
              </>
            ) : authMode==="register" ? (
              <>
                <h2>Create your account.</h2>
                <p>Join NOVA STORE.</p>
                <form onSubmit={handleRegister}>
                  <label>Full name</label>
                  <input className="field" value={registrationName}
                    onChange={e=>setRegistrationName(e.target.value)}
                    autoComplete="name" required/>
                  <label>Email address</label>
                  <input className="field" type="email" value={email}
                    onChange={e=>setEmail(e.target.value)}
                    autoComplete="email" required/>
                  <label>Password</label>
                  <input className="field" type="password" value={password}
                    onChange={e=>setPassword(e.target.value)}
                    autoComplete="new-password" minLength={8} required/>
                  <small>Use at least 8 characters, including uppercase, lowercase and a number.</small>
                  <button className="btn" disabled={busy}>
                    {busy?"Creating...":"Create account"}
                  </button>
                </form>
                <button type="button" className="btn light"
                  onClick={()=>setAuthMode("login")}>Already registered? Sign in</button>
              </>
            ) : (
              <>
                <h2>Welcome back.</h2>
                <p>Sign in to save your bag and enjoy your shopping experience.</p>
                <form onSubmit={handleLogin}>
                  <label>Email address</label>
                  <input className="field" type="email" value={email}
                    onChange={e=>setEmail(e.target.value)}
                    autoComplete="username" required/>
                  <label>Password</label>
                  <input className="field" type="password" value={password}
                    onChange={e=>setPassword(e.target.value)}
                    autoComplete="current-password" required/>
                  <button className="btn" disabled={busy}>
                    {busy?"Signing in...":"Sign in to NOVA"}
                  </button>
                </form>
                <button type="button" className="btn light"
                  onClick={()=>{setAuthMode("register");setError("");setMessage("");}}>
                  Create a new account
                </button>
              </>
            )}
          </section>
        )}

        {user&&(
          <div className="panel row">
            <div><strong>Welcome, {user.signInDetails?.loginId||user.username}</strong><div style={{fontSize:12,color:"#888",marginTop:5}}>Enjoy exploring the NOVA collection.</div></div>
            <button className="btn light" onClick={()=>loadCart()}>Refresh bag</button>
          </div>
        )}

        {showCart&&user&&(
          <section className="panel">
            <div className="row"><h2>Your shopping bag</h2><button className="btn light" onClick={()=>setShowCart(false)}>Close</button></div>
            {!cart.length&&<p>Your bag is empty.</p>}
            {cartWithProducts.map((item,i)=>{
              const id=item.productId||i;
              return <div className="cartitem" key={id}>
                <img src={item.image} alt={item.name}/>
                <div>
                  <strong>{item.name}</strong>
                  <div>₹{item.price.toLocaleString("en-IN")}</div>
                  <button className="btn light" onClick={()=>changeQuantity(item,-1)}>-</button>
                  {item.quantity||1}
                  <button className="btn light" onClick={()=>changeQuantity(item,1)}>+</button>
                </div>
                <button className="btn light" onClick={()=>removeProduct(id)}>Remove</button>
              </div>;
            })}
            {cart.length>0&&<>
              <label>Customer name</label>
              <input className="field" value={customerName} onChange={e=>setCustomerName(e.target.value)} placeholder="Your name"/>
              <div className="row"><h3>Total: ₹{total.toLocaleString("en-IN")}</h3><button className="btn" disabled={busy} onClick={checkout}>{busy?"Processing...":"Place order"}</button></div>
              <small>Payment gateway is not connected. This submits an order to your backend.</small>
            </>}
          </section>
        )}

        {user&&(
          <section className="panel" id="orders">
            <div className="row">
              <h2>Your orders</h2>
              <button className="btn light" disabled={ordersLoading}
                onClick={()=>loadOrders(token)}>
                {ordersLoading?"Loading...":"Refresh orders"}
              </button>
            </div>
            {ordersLoading&&!orders.length&&<p>Loading orders...</p>}
            {!ordersLoading&&!orders.length&&<p>You have no orders yet.</p>}
            {orders.map(order=>(
              <div key={order.orderId} style={{
                padding:"18px 0",borderBottom:"1px solid #eee"
              }}>
                <strong>Order #{String(order.orderId).slice(0,12)}</strong>
                <div style={{fontSize:12,color:"#777",marginTop:6}}>
                  {order.createdAt?new Date(order.createdAt).toLocaleString():""}
                </div>
                <div style={{marginTop:8}}>
                  Status: <strong>{order.status||"PENDING"}</strong>
                  {" · "}
                  Payment: {order.paymentStatus||"NOT_PAID"}
                </div>
                <div style={{marginTop:8}}>
                  Total: ₹{Number(order.totalAmount||0).toLocaleString("en-IN")}
                </div>
                <div style={{marginTop:8,fontSize:12}}>
                  {(order.items||[]).map(item=>(
                    <div key={item.productId}>
                      {item.productName||item.name||item.productId}
                      {" × "}{item.quantity}
                      {" — ₹"}{Number(item.lineTotal||item.unitPrice*item.quantity||0).toLocaleString("en-IN")}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        <section className="shop" id="catalog">
          <div className="shop-heading">
            <div>
              <div className="eyebrow">MADE FOR YOUR MOMENTS</div>
              <h2>Find your <em>favourite.</em></h2>
              <div className="shop-sub">Explore our collection of everyday essentials.</div>
            </div>
            <div style={{fontSize:11,color:"#888"}}>{visibleProducts.length} PRODUCTS</div>
          </div>

          <div className="toolbar">
            <div className="categories">
              {categories.map(c=><button key={c} className={`category ${category===c?"active":""}`} onClick={()=>setCategory(c)}>{c}</button>)}
            </div>
            <input className="search" placeholder="Search the collection..." value={query} onChange={e=>setQuery(e.target.value)}/>
          </div>

          {loading?<div className="panel">Loading collection...</div>:
            !visibleProducts.length?<div className="panel">No products found.</div>:
            <div className="grid">
              {visibleProducts.map((p,i)=>(
                <article className="card" key={p.id}>
                  <div className="photo">
                    <img src={p.image} alt={p.name} onError={e=>{e.currentTarget.src=photos.default;}}/>
                    <div className="tag">{p.category||"NOVA EDIT"}</div>
                  </div>
                  <div className="cardbody">
                    <h3>{p.name}</h3>
                    <div className="desc">{p.description||"A thoughtful everyday essential from NOVA STORE."}</div>
                    <div className="cardbottom"><div className="price">₹{Number(p.price||0).toLocaleString("en-IN")}</div></div>
                    <button className="btn" disabled={busy} onClick={()=>addProduct(p)}>Add to bag</button>
                  </div>
                </article>
              ))}
            </div>
          }
        </section>
      </main>

      <footer>
        <div className="footerinner">
          <div><div className="logo" style={{color:"white"}}>NOVA<span>.</span>STORE</div><p>Elevate your everyday.</p></div>
          <div><p>Thoughtfully selected · Modern essentials · Everyday living</p><p>Serverless E-Commerce · Powered by AWS</p></div>
        </div>
      </footer>
    </>
  );
}
