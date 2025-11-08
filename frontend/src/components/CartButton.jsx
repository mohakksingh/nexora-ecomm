import React from 'react'
export default function CartButton({ count = 0, onClick }){
  return (
    <button onClick={onClick} aria-label="Open cart" className="relative p-2 rounded-xl hover:bg-gray-200 transition">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-slate-800">
        <path d="M6 6h14l-1.5 9h-11L5 3H2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/>
        <circle cx="9" cy="20" r="1.6" fill="currentColor"/>
        <circle cx="17" cy="20" r="1.6" fill="currentColor"/>
      </svg>
      {count > 0 && (
        <span className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white text-xs px-2 py-0.5 rounded-full">{count}</span>
      )}
    </button>
  );
}
