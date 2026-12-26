import React, { useEffect, useState } from 'react';
import { request } from './products.js';

export function AuthForm({ initialMode, onSuccess, onClose }) {
  const [mode, setMode] = useState(initialMode);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(event) {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError('');
    try {
      const { user, token } = await request('auth/' + mode, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      sessionStorage.setItem('atelier-session', token);
      onSuccess(user);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="modal-backdrop" onMouseDown={busy ? undefined : onClose}>
      <section className="product-modal" role="dialog" aria-modal="true" aria-labelledby="auth-title"
        onMouseDown={event => event.stopPropagation()}>
        <div className="modal-heading">
          <div>
            <p className="eyebrow">Atelier / Goods</p>
            <h2 id="auth-title">{signup ? 'Create account' : 'Log in'}</h2>
          </div>
          <button className="icon-button" aria-label="Close" disabled={busy} onClick={onClose}>×</button>
        </div>
        <form className="product-form" onSubmit={submit}>
          <label>Email address<input autoFocus type="email" name="email" autoComplete="email" required maxLength={254} /></label>
          <label>Password<input type="password" name="password" minLength={10} maxLength={128}
            placeholder="At least 10 characters" required autoComplete={signup ? 'new-password' : 'current-password'} /></label>
          {error && <p role="alert">{error}</p>}
          <button className="button button-dark" disabled={busy}>{busy ? 'Please wait…' : signup ? 'Sign up' : 'Log in'}</button>
          <button type="button" className="text-button" disabled={busy}
            onClick={() => { setMode(signup ? 'login' : 'signup'); setError(''); }}>
            {signup ? 'Already have an account? Log in' : 'New to Atelier? Sign up'}
          </button>
        </form>
      </section>
    </div>
  );
}

function OrderList({ admin, money }) {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setOrders(null);
    request(admin ? 'orders' : 'orders/mine', { signal: controller.signal })
      .then(setOrders).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [admin, refresh]);
  return (
    <section>
      <div className="account-row">
        <h3>{admin ? 'All orders' : 'Order history'}</h3>
        <button className="text-button" onClick={() => setRefresh(x => x + 1)}>Refresh</button>
      </div>
      {error ? <p role="alert">{error}</p> : !orders ? <p>Loading orders…</p> :
        orders.length === 0 ? <p>No orders yet.</p> : orders.map(order => (
          <article key={order.id} className="order-entry">
            <div className="account-row">
              <div><strong>Order #{order.id}</strong>
                <p>{new Date(order.createdAt).toLocaleString()}</p>
                {admin && <p>{order.customerEmail || 'Guest · before accounts'}</p>}
              </div>
              <strong>{money(order.totalCents / 100)}</strong>
            </div>
            {order.items.map(item => (
              <div key={item.id} className="account-row">
                <span>{item.quantity} × {item.name}</span>
                <span>{money(item.quantity * item.unitPriceCents / 100)}</span>
              </div>
            ))}
          </article>
        ))}
    </section>
  );
}

export function Account({ user, products, onEdit, onRemove, onBack, onLogout, money, catalogStatus }) {
  const admin = user.role === 'admin';
  const [inventory, setInventory] = useState(admin);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState('');
  async function remove(product) {
    if (!window.confirm('Delete “' + product.name + '” from the catalog?')) return;
    setDeleting(product.id);
    setError('');
    try { await onRemove(product.id); }
    catch (err) { setError(err.message); }
    finally { setDeleting(null); }
  }

  return (
    <main className="account-page section-wrap">
      <div className="account-row">
        <button className="text-button" onClick={onBack}>← Back to shop</button>
        <button className="text-button" onClick={onLogout}>Log out</button>
      </div>
      <p className="eyebrow">{user.email}</p>
      <h2>{admin ? 'Admin dashboard' : 'My orders'}</h2>
      {admin && <div className="category-filters">
        <button className={'filter-button' + (inventory ? ' active' : '')} onClick={() => setInventory(true)}>Products</button>
        <button className={'filter-button' + (!inventory ? ' active' : '')} onClick={() => setInventory(false)}>All orders</button>
      </div>}
      {inventory && admin ? <>
        <div className="account-row">
          <h3>Products ({products.length})</h3>
          <button className="button button-dark" onClick={() => onEdit(null)}>+ Add a product</button>
        </div>
        {catalogStatus && <p role="status">{catalogStatus}</p>}
        {error && <p role="alert">{error}</p>}
        {products.map(product => (
          <article className="inventory-row" key={product.id}>
            <div><strong>{product.name}</strong><p>{product.category} · {money(product.price)} · {product.stock} in stock</p></div>
            <button className="text-button" disabled={!!deleting} onClick={() => onEdit(product)}>Edit</button>
            <button className="text-button danger" disabled={!!deleting} onClick={() => remove(product)}>
              {deleting === product.id ? 'Deleting…' : 'Delete'}
            </button>
          </article>
        ))}
      </> : <OrderList admin={admin} money={money} />}
    </main>
  );
}
