import React, { useEffect, useState, useMemo } from 'react'
import CartButton from './components/CartButton.jsx'
import CartModal from './components/CartModal.jsx'

const api = {
  async products(){ const r = await fetch('/api/products'); return r.json(); },
  async cart(){ const r = await fetch('/api/cart'); return r.json(); },
  async add(productId, qty=1){ const r = await fetch('/api/cart', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ productId, qty })}); if(!r.ok) throw new Error('add failed'); return r.json(); },
  async update(id, qty){ const r = await fetch(`/api/cart/${id}`, { method:'PATCH', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ qty })}); if(!r.ok) throw new Error('update failed'); return r.json(); },
  async remove(id){ const r = await fetch(`/api/cart/${id}`, { method:'DELETE' }); if(!r.ok && r.status !== 204) throw new Error('remove failed'); },
  async checkout(name, email){ const r = await fetch('/api/checkout', { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ name, email })}); return r.json(); },
};

const formatINR = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

function useCart(){
  const [state, setState] = useState({ items:[], total:0 });
  const refresh = async () => setState(await api.cart());
  const add = async (productId, qty=1) => { await api.add(productId, qty); await refresh(); };
  const update = async (id, qty) => { await api.update(id, qty); await refresh(); };
  const remove = async (id) => { await api.remove(id); await refresh(); };
  useEffect(() => { refresh(); }, []);
  const itemCount = useMemo(() => state.items.reduce((n, it) => n + it.qty, 0), [state.items]);
  return { ...state, refresh, add, update, remove, itemCount };
}

function Products({ onAdd }){
  const [products, setProducts] = useState([]);
  useEffect(()=>{ api.products().then(setProducts); },[]);
  return (
    <div className="grid [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))] gap-4">
      {products.map(p => (
        <div className="bg-white rounded-2xl p-3 shadow-sm ring-1 ring-slate-200 flex flex-col gap-2" key={p.id}>
          <img src={p.image} alt={p.name} className="w-full h-40 object-cover rounded-xl bg-gray-100" />
          <div className="flex items-center justify-between">
            <div>
              <div className="font-semibold">{p.name}</div>
              <div className="text-slate-500 text-sm">{formatINR(p.price)}</div>
            </div>
            <button className="px-3 py-2 rounded-lg bg-slate-900 text-white hover:bg-slate-800" onClick={() => onAdd(p.id, 1)}>Add</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function App(){
  const cart = useCart();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [receipt, setReceipt] = useState(null);
  const [error, setError] = useState('');
  const [cartOpen, setCartOpen] = useState(false);

  const onCheckout = async () => {
    setError('');
    if(!name || !email) { setError('Please fill your name and email'); return; }
    const rcpt = await api.checkout(name, email).catch(e => ({ error: 'Checkout failed' }));
    if (rcpt.error) { setError(rcpt.error); return; }
    setReceipt(rcpt);
    await cart.refresh();
  };

  return (
    <div className="max-w-6xl mx-auto p-6">
      <header className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Vibe Cart</h1>
        <div className="flex items-center gap-3">
          <CartButton count={cart.itemCount} onClick={() => { setReceipt(null); setCartOpen(true); }} />
        </div>
      </header>

      <h2 className="text-lg font-semibold mb-3">Products</h2>
      <Products onAdd={cart.add} />

      <CartModal
        open={cartOpen}
        items={cart.items}
        name={name} setName={setName}
        email={email} setEmail={setEmail}
        error={error}
        onUpdate={cart.update}
        onRemove={cart.remove}
        onCheckout={onCheckout}
        receipt={receipt}
        onClose={() => { setCartOpen(false); setError(''); }}
      />
    </div>
  );
}
