import React from 'react'
const formatINR = (v) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(v);

function QtyStepper({ value, onChange }){
  return (
    <div className="inline-flex items-center rounded-lg border border-slate-300 overflow-hidden">
      <button className="px-3 py-2 hover:bg-gray-100" onClick={() => onChange(Math.max(1, value - 1))}>—</button>
      <div className="px-4 py-2 border-x border-slate-300">{value}</div>
      <button className="px-3 py-2 hover:bg-gray-100" onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

export default function CartModal({
  open,
  items,
  name, setName,
  email, setEmail,
  error,
  onUpdate,
  onRemove,
  onCheckout,
  onClose,
  receipt
}){
  React.useEffect(() => {
    function onKey(e){ if (e.key === 'Escape') onClose?.(); }
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const subtotal = items.reduce((s, it) => s + it.price * it.qty, 0);
  const shipping = items.length ? 99 : 0;
  const vat = Math.round(subtotal * 0.18);
  const grandTotal = subtotal + shipping + vat;

  return (
    <div className="fixed inset-0 bg-black/40 flex items-start justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-white shadow-2xl mt-6">
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-200">
          <h2 className="text-2xl font-semibold">Shopping Cart</h2>
          <button aria-label="Close" className="p-2 rounded-lg hover:bg-gray-100" onClick={onClose}>✕</button>
        </div>

        <div className="px-6 py-4 space-y-8">
          {!receipt && items.map(it => (
            <div className="flex items-start gap-4" key={it.id}>
              <img src={it.image} alt={it.name} className="w-28 h-24 rounded-xl object-cover bg-gray-100" />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="text-lg font-semibold">{it.name}</div>
                    <div className="mt-1 flex items-center gap-2">
                      <span className="text-xs px-2 py-0.5 rounded-md bg-green-100 text-green-700 font-medium">In Stock</span>
                    </div>
                    <div className="mt-2 flex items-center gap-4 text-slate-500">
                      <span className="inline-flex items-center gap-2 cursor-pointer hover:text-slate-700" onClick={() => onRemove(it.id)}>🗑 Remove</span>
                    </div>
                  </div>
                  <div className="text-right font-semibold text-slate-800">{formatINR(it.price)}</div>
                </div>
                <div className="mt-3">
                  <QtyStepper value={it.qty} onChange={(q) => onUpdate(it.id, q)} />
                </div>
              </div>
            </div>
          ))}

          {receipt && (
            <div className="space-y-2">
              <div className="flex items-center justify-between"><span>Receipt ID</span><span className="font-medium">{receipt.receiptId}</span></div>
              <div className="flex items-center justify-between"><span>Time</span><span className="font-medium">{new Date(receipt.timestamp).toLocaleString()}</span></div>
              {receipt.name && <div className="flex items-center justify-between"><span>Name</span><span className="font-medium">{receipt.name}</span></div>}
              {receipt.email && <div className="flex items-center justify-between"><span>Email</span><span className="font-medium">{receipt.email}</span></div>}
            </div>
          )}

          {!receipt && (
            <>
              <div className="border-t border-slate-200"></div>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-slate-600"><span>Subtotal</span><span>{formatINR(subtotal)}</span></div>
                <div className="flex items-center justify-between text-slate-600"><span>Shipping</span><span>{formatINR(shipping)}</span></div>
                <div className="flex items-center justify-between text-slate-600"><span>GST (18%)</span><span>{formatINR(vat)}</span></div>
              </div>
              <div className="border-t border-slate-200"></div>
              <div className="flex items-center justify-between text-xl font-semibold">
                <span>Total</span>
                <span>{formatINR(grandTotal)}</span>
              </div>
              <div className="mt-3 grid grid-cols-1 gap-2">
                <input placeholder="Name" value={name} onChange={e=>setName(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300"/>
                <input placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-300"/>
                {error && <div className="text-rose-600 text-sm">{error}</div>}
                <button className="w-full px-4 py-3 rounded-xl bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-50" onClick={onCheckout} disabled={!items.length}>Checkout</button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
