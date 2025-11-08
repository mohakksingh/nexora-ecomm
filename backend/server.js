
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';

const app = express();
const PORT = process.env.PORT || 4000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

let db;
async function initDB() {
  db = await open({ filename: './data.sqlite', driver: sqlite3.Database });
  await db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS products (id INTEGER PRIMARY KEY, name TEXT NOT NULL, price REAL NOT NULL, image TEXT);
    CREATE TABLE IF NOT EXISTS carts (id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE IF NOT EXISTS cart_items (id INTEGER PRIMARY KEY, cart_id INTEGER NOT NULL, product_id INTEGER NOT NULL, qty INTEGER NOT NULL CHECK(qty > 0),
      FOREIGN KEY(cart_id) REFERENCES carts(id) ON DELETE CASCADE,
      FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE CASCADE);
    CREATE INDEX IF NOT EXISTS idx_cart_items_cart ON cart_items(cart_id);
    CREATE TABLE IF NOT EXISTS orders (id INTEGER PRIMARY KEY, user_id TEXT NOT NULL, receipt_id TEXT NOT NULL, name TEXT, email TEXT, total REAL NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_receipt ON orders(receipt_id);
    CREATE TABLE IF NOT EXISTS order_items (id INTEGER PRIMARY KEY, order_id INTEGER NOT NULL, product_id INTEGER NOT NULL, name TEXT NOT NULL, price REAL NOT NULL, qty INTEGER NOT NULL,
      FOREIGN KEY(order_id) REFERENCES orders(id) ON DELETE CASCADE);
    CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
  `);
  const userId = 'mock-user-1';
  let cart = await db.get('SELECT * FROM carts WHERE user_id = ?', userId);
  if (!cart) await db.run('INSERT INTO carts (user_id) VALUES (?)', userId);
}
async function getCartId() {
  const userId = 'mock-user-1';
  let cart = await db.get('SELECT * FROM carts WHERE user_id = ?', userId);
  if (!cart) { const r = await db.run('INSERT INTO carts (user_id) VALUES (?)', userId); return r.lastID; }
  return cart.id;
}
const USER_ID = 'mock-user-1';

app.get('/api/products', async (req, res) => {
  const products = await db.all('SELECT * FROM products ORDER BY id');
  res.json(products);
});
app.get('/api/cart', async (req, res) => {
  const cartId = await getCartId();
  const items = await db.all(`SELECT ci.id, ci.product_id, ci.qty, p.name, p.price, p.image
    FROM cart_items ci JOIN products p ON p.id = ci.product_id WHERE ci.cart_id = ? ORDER BY ci.id`, cartId);
  const total = items.reduce((s,it)=>s+it.price*it.qty,0);
  res.json({ items, total });
});
app.post('/api/cart', async (req,res)=>{
  try {
    const {productId, qty}=req.body||{};
    if(!productId||!qty||qty<=0) return res.status(400).json({error:'productId and positive qty are required'});
    const cartId = await getCartId();
    const product = await db.get('SELECT * FROM products WHERE id=?', productId);
    if(!product) return res.status(404).json({error:'Product not found'});
    const ex = await db.get('SELECT * FROM cart_items WHERE cart_id=? AND product_id=?', cartId, productId);
    if(ex){ await db.run('UPDATE cart_items SET qty=qty+? WHERE id=?', qty, ex.id); const up = await db.get('SELECT * FROM cart_items WHERE id=?', ex.id); return res.status(201).json(up); }
    const r = await db.run('INSERT INTO cart_items (cart_id, product_id, qty) VALUES (?,?,?)', cartId, productId, qty);
    const cr = await db.get('SELECT * FROM cart_items WHERE id=?', r.lastID);
    return res.status(201).json(cr);
  } catch(e){ console.error(e); res.status(500).json({error:'Internal error'}); }
});
app.patch('/api/cart/:id', async (req,res)=>{
  try {
    const {qty}=req.body||{}; const id=req.params.id;
    if(qty==null||qty<=0) return res.status(400).json({error:'qty must be > 0'});
    const cartId = await getCartId();
    const item = await db.get('SELECT * FROM cart_items WHERE id=? AND cart_id=?', id, cartId);
    if(!item) return res.status(404).json({error:'Item not found'});
    await db.run('UPDATE cart_items SET qty=? WHERE id=?', qty, id);
    const up = await db.get('SELECT * FROM cart_items WHERE id=?', id);
    res.json(up);
  } catch(e){ console.error(e); res.status(500).json({error:'Internal error'}); }
});
app.delete('/api/cart/:id', async (req,res)=>{
  try {
    const id=req.params.id; const cartId = await getCartId();
    const item = await db.get('SELECT * FROM cart_items WHERE id=? AND cart_id=?', id, cartId);
    if(!item) return res.status(404).json({error:'Item not found'});
    await db.run('DELETE FROM cart_items WHERE id=?', id);
    res.status(204).end();
  } catch(e){ console.error(e); res.status(500).json({error:'Internal error'}); }
});
app.get('/api/orders', async (req,res)=>{
  try {
    const orders = await db.all('SELECT * FROM orders WHERE user_id=? ORDER BY datetime(created_at) DESC', USER_ID);
    const out=[]; for(const o of orders){ const items = await db.all('SELECT * FROM order_items WHERE order_id=?', o.id); out.push({ ...o, items }); }
    res.json(out);
  } catch(e){ console.error(e); res.status(500).json({error:'Internal error'}); }
});
app.post('/api/checkout', async (req,res)=>{
  try {
    const {name, email} = req.body||{}; const cartId = await getCartId();
    const items = await db.all(`SELECT ci.id, ci.product_id, ci.qty, p.name, p.price FROM cart_items ci JOIN products p ON p.id=ci.product_id WHERE ci.cart_id=?`, cartId);
    if(items.length===0) return res.status(400).json({error:'Cart is empty'});
    const total = items.reduce((s,it)=>s+it.price*it.qty,0); const receiptId='rcpt_'+Math.random().toString(36).slice(2,10); const now=new Date().toISOString();
    await db.exec('BEGIN');
    const or = await db.run('INSERT INTO orders (user_id, receipt_id, name, email, total, created_at) VALUES (?,?,?,?,?,?)', 'mock-user-1', receiptId, name||null, email||null, total, now);
    const orderId = or.lastID;
    const stmt = await db.prepare('INSERT INTO order_items (order_id, product_id, name, price, qty) VALUES (?,?,?,?,?)');
    for(const it of items) await stmt.run(orderId, it.product_id, it.name, it.price, it.qty);
    await stmt.finalize();
    await db.run('DELETE FROM cart_items WHERE cart_id=?', cartId);
    await db.exec('COMMIT');
    res.json({ receiptId, total, timestamp: now, name: name||null, email: email||null });
  } catch(e){ console.error(e); try{ await db.exec('ROLLBACK'); }catch{} res.status(500).json({error:'Internal error'}); }
});
app.use((req,res)=>res.status(404).json({error:'Not found'}));
initDB().then(()=>app.listen(PORT,()=>console.log('API running on http://localhost:'+PORT))).catch(e=>{console.error('DB init failed',e);process.exit(1);});
