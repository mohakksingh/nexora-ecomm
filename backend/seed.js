
import sqlite3 from 'sqlite3';
import { open } from 'sqlite';
const products = [
  { id: 1, name: 'MacBook Air 13.6\"', price: 119900, image: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ-g6ZWExP8t8Xl2bG0E4cM4mxjJYZ525ZrLQ&s' },
  { id: 2, name: 'AirPods Max', price: 24900, image: 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/airpods-max-select-202409-blue_FV1_FMT_WHH?wid=752&hei=636&fmt=jpeg&qlt=90&.v=azQxRkVJKzd6V3J0aGNqWFhLMzBmaVZsckZUTTZZd1pFb3lRTGNlYkF0ZlNUZEVteXB4OGtOTGhSTmh3RHRTQ3dQTEIyc09DUm9TWDdZcEFPT0ZaeFlKWlgzZzdyUXEzcGE2bUxYbWVvdG80S0tTQUJUZml1aUtXL21qMVFpaXQ' },
  { id: 3, name: 'iPhone Case', price: 1999, image: 'https://www.bare-cases.com/cdn/shop/files/TheBareCase-ThinnestClearMagSafeCaseforiPhone15ProMax_b7e3d2c7-eb4a-47a0-8a8d-070f3478c1c4.jpg?v=1719224643&width=2048' },
  { id: 4, name: 'USB‑C Cable', price: 799, image: 'https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/MQKJ3?wid=6800&hei=5130&fmt=jpeg&qlt=90&.v=1701898734502' },
  { id: 5, name: 'Magic Keyboard', price: 9999, image: 'https://in.static.webuy.com/product_images/Computing/Tablets%20Accessories/195949483431A_l.jpg' },
  { id: 6, name: 'USB-C Charger', price: 2599, image: 'https://rukminim2.flixcart.com/image/480/640/xif0q/battery-charger/w/y/x/-original-imagwcbp7gdh9q5q.jpeg?q=90' },
  { id: 7, name: 'Screen Protector', price: 799, image: 'https://casefly.in/cdn/shop/files/IP131_c68ec5dc-f13b-4317-9870-30c25e5d7bd0.png?v=1741872298&width=3000' }
];
async function run(){ const db = await open({ filename: './data.sqlite', driver: sqlite3.Database });
  await db.exec('DELETE FROM products');
  const stmt = await db.prepare('INSERT INTO products (id, name, price, image) VALUES (?,?,?,?)');
  for(const p of products) await stmt.run(p.id,p.name,p.price,p.image);
  await stmt.finalize();
  console.log('Seeded products INR:', products.length);
  await db.close();
}
run().catch(console.error);
