const path = require('node:path');
const bcrypt = require('bcryptjs');
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const User = require('./model/user');
const Product = require('./model/Product');
const Order = require('./model/Order');

require('dotenv').config({ path: path.join(__dirname, '.env'), quiet: true });

const catalog = [
  ['Wireless Headphones', 'Electronics', 2499, 'Over-ear headphones with padded ear cups.', '1505740420928-5e560c06d30e'],
  ['Running Shoes', 'Footwear', 1999, 'Lightweight trainers with cushioned soles.', '1542291026-7eec264c27ff'],
  ['Classic Watch', 'Accessories', 1499, 'Minimal dial with a leather strap.', '1524805444758-089113d48a6d'],
  ['Travel Backpack', 'Bags', 1299, 'Everyday backpack with a padded laptop sleeve.', '1553062407-98eeb64c6a62'],
  ['Cotton T-Shirt', 'Clothing', 499, 'Soft cotton crew neck with a relaxed fit.', '1521572163474-6864f9cf17ab'],
  ['Digital Camera', 'Electronics', 29999, 'Compact camera for travel photography.', '1516035069371-29a1b244cc32'],
];

// Development logins only.
const admin = {
  name: 'ShopNest Admin',
  email: 'admin@shopnest.com',
  password: 'Admin@123',
  role: 'admin',
  verified: true,
};

const customer = {
  name: 'Aarav Sharma',
  email: 'shopnest.demo0@example.com',
  password: 'User@123',
  role: 'user',
  verified: true,
};

function seedId(group, index) {
  return '5eed5eed5eed5eed' + group + String(index).padStart(6, '0');
}

async function seed() {
  const preview = process.argv.includes('--dry-run');
  if (!preview && process.env.NODE_ENV === 'production') {
    throw new Error('Demo credentials are for development only.');
  }
  if (!preview) {
    require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
    await connectDB();
  }

  // Keep IDs stable across runs so existing records retain any edits.
  async function add(Model, group, index, data) {
    const id = seedId(group, index);
    const doc = new Model({ _id: id, ...data });
    await doc.validate();
    if (preview) return 1;
    const result = await Model.updateOne(
      { _id: doc._id },
      { $setOnInsert: doc.toObject() },
      { upsert: true, timestamps: false }
    );
    return result.upsertedCount;
  }

  const products = [];

  let productCount = 0, userCount = 0, orderCount = 0;
  const now = new Date();
  const joined = new Date(now.getTime() - 14 * 86400000);

  for (const [i, [name, category, price, description, photo]] of catalog.entries()) {
    productCount += await add(Product, '01', i, {
      name, category, price, description,
      createdAt: joined, imageUrl: 'https://images.unsplash.com/photo-' + photo + '?w=800&fit=crop',
      stock: 15 + i * 4, rating: 4 + i / 10, numReviews: 12 + i * 7,
    });
    products.push({ productId: seedId('01', i), price });
  }

  async function addAccount(index, account) {
    const inserted = await add(User, '02', index, {
      ...account,
      password: await bcrypt.hash(account.password, 10),
      createdAt: joined, updatedAt: joined,
    });
    if (!preview && inserted) {
      console.log(account.role, account.email, account.password);
    }
    return inserted;
  }

  userCount += await addAccount(0, customer);
  userCount += await addAccount(3, admin);

  const address = {
    fullName: customer.name, street: '10 Example Road',
    city: 'Delhi', postalCode: '110001', country: 'India',
  };

  for (let i = 0; i < 12; i++) {
    const items = [{ ...products[i % products.length], qty: 1 + i % 2 }];
    if (i % 3 === 0) items.push({ ...products[(i + 1) % products.length], qty: 1 });
    const createdAt = new Date(now.getTime() - i * 86400000);
    orderCount += await add(Order, '03', i, {
      user: seedId('02', 0), address, items,
      totalAmount: items.reduce((sum, item) => sum + item.price * item.qty, 0),
      status: i < 2 ? 'pending' : i < 5 ? 'shipped' : 'delivered',
      createdAt, updatedAt: createdAt,
    });
  }

  console.log(preview ? 'Validated' : 'Inserted', { productCount, userCount, orderCount });
}

seed()
  .finally(() => mongoose.disconnect())
  .catch(error => {
    console.error('Seed failed:', error.message);
    process.exitCode = 1;
  });

