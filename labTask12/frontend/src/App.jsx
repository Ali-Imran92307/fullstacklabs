import React, { useEffect, useState } from 'react';
import { AuthForm, Account } from './Account.jsx';
import { placeOrder, requestProducts, request } from './products.js';

const fallbackImage =
  'https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?auto=format&fit=crop&w=800&q=85';

const categories = [
  { id: 'all', label: 'All pieces' },
  { id: 'home', label: 'Home' },
  { id: 'wear', label: 'Wear' },
  { id: 'paper', label: 'Paper & gifts' },
];

const categoryLabels = {
  home: 'Home',
  wear: 'Wear',
  paper: 'Paper & gifts',
};

const money = (amount) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(amount);

function Header({ cartCount, onOpenCart, user, onAccount, onAuth, onShop, inAccount }) {
  return (
    <header className="site-header">
      <a className="wordmark" href="#home" onClick={onShop} aria-label="Atelier home">
        ATELIER <span>/ GOODS</span>
      </a>
      <nav onClick={onShop} className="main-nav" aria-label="Main navigation">
        <a href="#shop">Shop</a>
        <a href="#story">Our story</a>
        <a href="#reviews">Reviews</a>
      </nav>
      <div className="account-actions">
        {import.meta.env.VITE_PUBLIC_DEMO !== 'true' && (inAccount ?
          <button onClick={onShop}>Shop</button> : user ?
          <button onClick={onAccount}>{user.role === 'admin' ? 'Admin dashboard' : 'My orders'}</button> :
          <>
            <button onClick={() => onAuth('login')}>Log in</button>
            <button onClick={() => onAuth('signup')}>Sign up</button>
          </>)}
      <button className="cart-button" onClick={onOpenCart}>
        Your cart <span className="cart-count">{cartCount}</span>
      </button>
      </div>
    </header>
  );
}

function ProductCard({ product, quantity, onAddToCart }) {
  return (
    <article className="product-card">
      <div className="product-image-wrap">
        <img className="product-image" src={product.image || fallbackImage} alt={product.name} />
        <button
          className="add-button"
          disabled={quantity >= product.stock || quantity >= 1000}
          onClick={() => onAddToCart(product.id)}
          aria-label={`Add ${product.name} to cart`}
        >
          +
        </button>
      </div>
      <div className="product-details">
        <div>
          <p className="product-category">{categoryLabels[product.category]}</p>
          <h3>{product.name}</h3>
          {product.stock === 0 && <small>Sold out</small>}
          {product.stock > 0 && quantity >= product.stock && <small>All available units in cart</small>}
        </div>
        <span className="product-price">{money(product.price)}</span>
      </div>
    </article>
  );
}

function ProductForm({ product, onClose, onPublish }) {
  const [name, setName] = useState(product?.name ?? '');
  const [price, setPrice] = useState(product?.price ?? '');
  const [category, setCategory] = useState(product?.category ?? 'home');
  const [image, setImage] = useState(product?.image ?? '');

  const [stock, setStock] = useState(product?.stock ?? '1');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError('');
    try {
      await onPublish({
        name: name.trim(),
        price: Number(price),
        category,
        stock: Number(stock),
        image: image.trim() || null,
      });
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={saving ? undefined : onClose}>
      <section
        className="product-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <p className="eyebrow">Product management</p>
            <h2 id="product-modal-title">{product ? 'Edit product' : 'Add a product'}</h2>
          </div>
          <button className="icon-button" disabled={saving} onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <form className="product-form" onSubmit={handleSubmit}>
          <label>
            Product name
            <input
              autoFocus
              maxLength={120}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Hand-thrown stoneware bowl"
            />
          </label>
          <div className="form-row">
            <label>
              Price (USD)
              <input
                type="number"
                min="0.01"
                max="99999999.99"
                step="0.01"
                required
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                placeholder="32.00"
              />
            </label>
            <label>
              Category
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
              >
                <option value="home">Home</option>
                <option value="wear">Wear</option>
                <option value="paper">Paper &amp; gifts</option>
              </select>
            </label>
          </div>
          <label>
            Units in stock
            <input type="number" required min="0" max="2147483647" value={stock}
              onChange={(event) => setStock(event.target.value)} />
          </label>
          <label>
            Image URL <span className="optional">(optional)</span>
            <input
              type="url"
              value={image}
              onChange={(event) => setImage(event.target.value)}
              placeholder="https://..."
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <div className="modal-actions">
            <button type="button" disabled={saving} className="button button-muted" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="button button-dark">
              {saving ? 'Saving…' : product ? 'Save changes' : 'Publish product'}
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}

function CartPanel({ items, products, onClose, onChangeQuantity, onRemove, onCheckout, saving, error, user }) {
  const cartCount = items.reduce((count, item) => count + item.quantity, 0);
  const subtotal = items.reduce((total, item) => {
    const product = products.find((entry) => entry.id === item.id);
    return total + (product ? product.price * item.quantity : 0);
  }, 0);

  return (
    <div className="cart-backdrop" onMouseDown={saving ? undefined : onClose}>
      <aside
        className="cart-panel"
        aria-label="Shopping cart"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="cart-heading">
          <div>
            <p className="eyebrow">A good choice</p>
            <h2>Your cart <span>({cartCount})</span></h2>
          </div>
          <button className="icon-button" disabled={saving} onClick={onClose} aria-label="Close cart">
            ×
          </button>
        </div>
        <div className="cart-items">
          {items.length === 0 ? (
            <div className="empty-cart">
              <span aria-hidden="true">✳</span>
              <p>Your cart is waiting for something lovely.</p>
              <button className="text-button" onClick={onClose}>
                Browse the collection
              </button>
            </div>
          ) : (
            items.map((item) => {
              const product = products.find((entry) => entry.id === item.id);
              if (!product) return null;

              return (
                <article className="cart-item" key={product.id}>
                  <img src={product.image || fallbackImage} alt="" />
                  <div className="cart-item-info">
                    <div className="cart-item-top">
                      <div>
                        <h3>{product.name}</h3>
                        <p>{money(product.price)}</p>
                      </div>
                      <button
                        className="remove-button"
                        disabled={saving}
                        onClick={() => onRemove(product.id, item.quantity)}
                        aria-label={`Remove ${product.name}`}
                      >
                        Remove
                      </button>
                    </div>
                    <div className="quantity-control" aria-label="Quantity">
                      <button
                        disabled={saving}
                        onClick={() => onChangeQuantity(product.id, -1)}
                        aria-label={`Decrease ${product.name} quantity`}
                      >
                        −
                      </button>
                      <span>{item.quantity}</span>
                      <button
                        disabled={saving || item.quantity >= product.stock || item.quantity >= 1000}
                        onClick={() => onChangeQuantity(product.id, 1)}
                        aria-label={`Increase ${product.name} quantity`}
                      >
                        +
                      </button>
                    </div>
                  </div>
                </article>
              );
            })
          )}
        </div>
        <div className="cart-footer">
          <div className="subtotal-row">
            <span>Subtotal</span>
            <strong>{money(subtotal)}</strong>
          </div>
          {error ? <p role="alert">{error}</p> : <p>No payment will be collected.</p>}
          <button
            className="button button-dark checkout-button"
            disabled={saving || items.length === 0 || import.meta.env.VITE_PUBLIC_DEMO === 'true'}
            onClick={onCheckout}
          >
            {saving ? 'Saving order…' : user ? 'Place your order →' : 'Log in to check out →'}
          </button>
        </div>
      </aside>
    </div>
  );
}

function App() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setLoadError('');
    requestProducts({ signal: controller.signal })
      .then(setProducts)
      .catch((err) => {
        if (!controller.signal.aborted) setLoadError(err.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt]);
  const [activeCategory, setActiveCategory] = useState('all');
  const [cart, setCart] = useState([]);
  const [checkoutId, setCheckoutId] = useState('');
  const [savingOrder, setSavingOrder] = useState(false);
  const [orderError, setOrderError] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isProductFormOpen, setIsProductFormOpen] = useState(false);
  const [notice, setNotice] = useState('');
  const [email, setEmail] = useState('');

  const [user, setUser] = useState(null);
  const [authMode, setAuthMode] = useState('');
  const [inAccount, setInAccount] = useState(false);
  const [editing, setEditing] = useState(null);
  const [resumeCart, setResumeCart] = useState(false);

  function leaveAccount() {
    setUser(null);
    setInAccount(false);
    setIsProductFormOpen(false);
    setIsCartOpen(false);
    setCart([]);
    setCheckoutId('');
    setOrderError('');
  }

  useEffect(() => {
    function expired() {
      leaveAccount();
      setNotice('Your session expired. Please log in again.');
    }
    window.addEventListener('session-expired', expired);
    const controller = new AbortController();
    if (sessionStorage.getItem('atelier-session') && import.meta.env.VITE_PUBLIC_DEMO !== 'true') {
      request('auth/me', { signal: controller.signal })
        .then(setUser).catch(err => { if (!controller.signal.aborted) setNotice(err.message); });
    }
    return () => {
      controller.abort();
      window.removeEventListener('session-expired', expired);
    };
  }, []);

  async function logout() {
    try {
      await request('auth/logout', { method: 'POST' });
      sessionStorage.removeItem('atelier-session');
      leaveAccount();
      setNotice('Logged out.');
    } catch (err) { setNotice(err.message); }
  }

  function showAccount(open) {
    setNotice('');
    setInAccount(open);
    window.scrollTo(0, 0);
  }

  const visibleProducts =
    activeCategory === 'all'
      ? products
      : products.filter((product) => product.category === activeCategory);
  const cartCount = cart.reduce((count, item) => count + item.quantity, 0);

  function addToCart(productId) {
    setCheckoutId('');
    setOrderError('');
    setCart((currentCart) => {
      const existingItem = currentCart.find((item) => item.id === productId);
      if (existingItem) {
        return currentCart.map((item) =>
          item.id === productId ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }
      return [...currentCart, { id: productId, quantity: 1 }];
    });
    setNotice('Added to your cart.');
  }

  function changeQuantity(productId, change) {
    setCheckoutId('');
    setOrderError('');
    setCart((currentCart) =>
      currentCart
        .map((item) =>
          item.id === productId
            ? { ...item, quantity: item.quantity + change }
            : item,
        )
        .filter((item) => item.quantity > 0),
    );
  }

  async function publishProduct(productDetails) {
    const saved = await request(editing ? 'products/' + editing.id : 'products', {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(productDetails),
    });
    setProducts(list => editing ? list.map(p => p.id === saved.id ? saved : p) : [...list, saved]);
    setActiveCategory('all');
    setIsProductFormOpen(false);
    setNotice(editing ? 'Product updated.' : 'Product published.');
  }

  async function removeProduct(id) {
    await request('products/' + id, { method: 'DELETE' });
    setProducts(list => list.filter(product => product.id !== id));
    setCart(list => list.filter(item => item.id !== id));
    setCheckoutId('');
  }

  async function checkout() {
    if (!user) {
      setIsCartOpen(false);
      setNotice('');
      setResumeCart(true);
      setAuthMode('login');
      return;
    }
    if (savingOrder || !cart.length) return;
    const key = checkoutId || crypto.randomUUID();
    setCheckoutId(key);
    setSavingOrder(true);
    setOrderError('');
    setNotice('');
    try {
      const order = await placeOrder(key, cart);
      setCart([]);
      setCheckoutId('');
      setIsCartOpen(false);
      setNotice(`Order #${order.id} saved · ${money(order.totalCents / 100)}`);
      setInAccount(false);
      setAttempt(value => value + 1);
    } catch (err) {
      setOrderError(err.message);
    } finally {
      setSavingOrder(false);
    }
  }

  function subscribe(event) {
    event.preventDefault();
    setEmail('');
    setNotice('You are on the list. Thanks for being here.');
  }

  return (
    <>
      <Header cartCount={cartCount} user={user} inAccount={inAccount}
        onOpenCart={() => { setNotice(''); setIsCartOpen(true); }}
        onShop={() => showAccount(false)} onAccount={() => showAccount(true)}
        onAuth={mode => { setNotice(''); setAuthMode(mode); }} />
      {authMode && <AuthForm initialMode={authMode}
        onClose={() => { setAuthMode(''); setResumeCart(false); }}
        onSuccess={account => {
          setUser(account);
          setAuthMode('');
          if (resumeCart) setIsCartOpen(true);
          else if (account.role === 'admin') showAccount(true);
          setResumeCart(false);
        }} />}
      {inAccount && user ? <Account user={user} products={products} money={money}
        catalogStatus={loading ? 'Loading…' : loadError}
        onEdit={product => { setEditing(product); setIsProductFormOpen(true); setNotice(''); }}
        onRemove={removeProduct} onBack={() => showAccount(false)} onLogout={logout} /> : <>
      <main id="home">
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">Objects with a point of view</p>
            <h1>Make room for the good stuff.</h1>
            <p className="hero-description">
              Small-batch essentials, made by independent makers and chosen to
              last beyond the season.
            </p>
            <a className="button button-dark hero-button" href="#shop">
              Explore the collection <span aria-hidden="true">→</span>
            </a>
            <div className="hero-stats">
              <div><strong>48h</strong><span>dispatch time</span></div>
              <div><strong>4.9/5</strong><span>maker rated</span></div>
            </div>
          </div>
          <div
            className="hero-image"
            role="img"
            aria-label="Thoughtful everyday objects arranged on a table"
          />
        </section>

        <section className="shop-section section-wrap" id="shop">
          <div className="section-heading">
            <div>
              <p className="eyebrow">The edit</p>
              <h2>Find your everyday favorite.</h2>
            </div>

          </div>
          <div className="category-filters" aria-label="Filter products by category">
            {categories.map((category) => (
              <button
                className={`filter-button${activeCategory === category.id ? ' active' : ''}`}
                key={category.id}
                onClick={() => setActiveCategory(category.id)}
                aria-pressed={activeCategory === category.id}
              >
                {category.label}
              </button>
            ))}
          </div>
          {loading && <p role="status">Loading products…</p>}
          {loadError && (
            <p role="alert">
              {loadError}{' '}
              <button className="text-button" onClick={() => setAttempt(attempt + 1)}>Retry</button>
            </p>
          )}
          {!loading && !loadError && !visibleProducts.length && <p>No products here yet.</p>}
          <div className="product-grid">
            {visibleProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                quantity={cart.find((item) => item.id === product.id)?.quantity ?? 0}
                onAddToCart={addToCart}
              />
            ))}
          </div>
        </section>

        <section className="story-section section-wrap" id="story">
          <div>
            <p className="eyebrow">Why Atelier</p>
            <h2>Less stuff.<br />More meaning.</h2>
          </div>
          <div className="story-copy">
            <p>
              We believe shopping can be a vote for considered design, fair work,
              and the pleasure of using something beautiful every day.
            </p>
            <span>
              Every item is selected for its story, its material, and the people
              behind it. No endless scroll required.
            </span>
          </div>
        </section>

        <section className="reviews-section section-wrap" id="reviews">
          <div className="reviews-heading">
            <div>
              <p className="eyebrow">Kind words</p>
              <h2>Loved by good company.</h2>
            </div>
            <p className="review-score"><span>★★★★★</span><br />4.9 average from 380+ reviews</p>
          </div>
          <div className="review-grid">
            <blockquote>
              <span>★★★★★</span>
              <p>“The quality is even better in person. My new favorite corner of the house.”</p>
              <cite>— Maya R., verified buyer</cite>
            </blockquote>
            <blockquote>
              <span>★★★★★</span>
              <p>“Beautifully packed, quickly shipped, and the maker's note was such a lovely touch.”</p>
              <cite>— Daniel K., verified buyer</cite>
            </blockquote>
            <blockquote>
              <span>★★★★★</span>
              <p>“Finally a store where I can find gifts that don't feel like an afterthought.”</p>
              <cite>— Priya S., verified buyer</cite>
            </blockquote>
          </div>
        </section>


      </main>

      <footer className="site-footer">
        <div className="footer-main">
          <div>
            <a className="wordmark footer-wordmark" href="#home">ATELIER</a>
            <p>Considered goods for the way you live.</p>
          </div>
          <div className="footer-links">
            <span>Explore</span>
            <a href="#shop">Shop all</a>
            <a href="#story">Our story</a>
            <a href="#reviews">Reviews</a>
          </div>
          <form className="newsletter-form" onSubmit={subscribe}>
            <label htmlFor="newsletter-email">Stay in the loop</label>
            <div>
              <input
                id="newsletter-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="Your email"
                required
              />
              <button type="submit">Join</button>
            </div>
          </form>
        </div>
        <div className="footer-bottom">© 2026 Atelier Goods. Made with intention.</div>
      </footer>
      </>}

      {user?.role === 'admin' && isProductFormOpen && (
        <ProductForm product={editing}
          onClose={() => setIsProductFormOpen(false)}
          onPublish={publishProduct}
        />
      )}
      {isCartOpen && (
        <CartPanel user={user}
          items={cart}
          products={products}
          onClose={() => setIsCartOpen(false)}
          onChangeQuantity={changeQuantity}
          onRemove={(productId, quantity) => changeQuantity(productId, -quantity)}
          saving={savingOrder}
          error={orderError}
          onCheckout={checkout}
        />
      )}
      {notice && (
        <div className="toast-message" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice('')} aria-label="Dismiss notification">
            ×
          </button>
        </div>
      )}
    </>
  );
}

export default App;
