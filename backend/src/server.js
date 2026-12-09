const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('./config/db');
const { verifyToken, authorizeRoles } = require('./middlewares/auth');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'food_shop_super_secret_key_2026';

// สร้าง User ตั้งต้นทั้ง 4 สิทธิ์อัตโนมัติเมื่อเริ่มระบบ (รหัสผ่าน: 123456)
async function seedDefaultUsers() {
  try {
    const [rows] = await db.query('SELECT COUNT(*) as count FROM users');
    if (rows[0].count === 0) {
      const hashed = await bcrypt.hash('123456', 10);
      await db.query(
        `INSERT INTO users (username, password, full_name, phone, address, role) VALUES 
        ('superadmin', ?, 'ผู้ดูแลสูงสุด (SuperAdmin)', '080-000-0001', 'สำนักงานใหญ่', 'SuperAdmin'),
        ('admin', ?, 'ผู้จัดการร้าน (Admin)', '080-000-0002', 'สาขาหลัก', 'Admin'),
        ('staff', ?, 'พนักงานครัว/จัดส่ง (Staff)', '080-000-0003', 'สาขาหลัก', 'staff'),
        ('customer', ?, 'คุณลูกค้า ใจดี', '089-999-9999', '123 ถ.สุขุมวิท กรุงเทพฯ', 'customer')`,
        [hashed, hashed, hashed, hashed]
      );
      console.log('Seeded 4 default users successfully (password: 123456)');
    }
  } catch (err) {
    console.error('Seed user error:', err.message);
  }
}

// --- AUTH ROUTES ---
app.post('/api/auth/register', async (req, res) => {
  try {
    const { username, password, full_name, phone, address } = req.body;
    const hashed = await bcrypt.hash(password, 10);
    await db.query(
      'INSERT INTO users (username, password, full_name, phone, address, role) VALUES (?, ?, ?, ?, ?, ?)',
      [username, hashed, full_name, phone || '', address || '', 'customer']
    );
    res.status(201).json({ message: 'สมัครสมาชิกสำเร็จ' });
  } catch (err) {
    res.status(400).json({ message: 'ชื่อผู้ใช้นี้มีในระบบแล้ว หรือข้อมูลไม่ถูกต้อง' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const [users] = await db.query('SELECT * FROM users WHERE username = ?', [username]);
    if (users.length === 0) return res.status(401).json({ message: 'ไม่พบชื่อผู้ใช้งาน' });

    const user = users[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ message: 'รหัสผ่านไม่ถูกต้อง' });

    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, full_name: user.full_name },
      JWT_SECRET,
      { expiresIn: '24h' }
    );
    res.json({
      token,
      user: { id: user.id, username: user.username, full_name: user.full_name, role: user.role, address: user.address }
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- FOODS ROUTES ---
app.get('/api/foods', async (req, res) => {
  try {
    const [foods] = await db.query(`
      SELECT f.*, c.name AS category_name 
      FROM foods f 
      LEFT JOIN categories c ON f.category_id = c.id 
      ORDER BY f.id DESC
    `);
    res.json(foods);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.get('/api/categories', async (req, res) => {
  const [cats] = await db.query('SELECT * FROM categories');
  res.json(cats);
});

app.post('/api/foods', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    const { category_id, name, description, price, image_url } = req.body;
    await db.query(
      'INSERT INTO foods (category_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)',
      [category_id || 1, name, description, price, image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500']
    );
    res.status(201).json({ message: 'เพิ่มเมนูอาหารสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.delete('/api/foods/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    await db.query('DELETE FROM foods WHERE id = ?', [req.params.id]);
    res.json({ message: 'ลบเมนูอาหารเรียบร้อย' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- ORDERS ROUTES ---
app.post('/api/orders', verifyToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { items, delivery_address, note } = req.body;
    const total_amount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const [orderResult] = await conn.query(
      'INSERT INTO orders (user_id, total_amount, delivery_address, note) VALUES (?, ?, ?, ?)',
      [req.user.id, total_amount, delivery_address, note || '']
    );
    const orderId = orderResult.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO order_items (order_id, food_id, quantity, price) VALUES (?, ?, ?, ?)',
        [orderId, item.id, item.quantity, item.price]
      );
    }
    await conn.commit();
    res.status(201).json({ message: 'สั่งอาหารเรียบร้อยแล้ว!', orderId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

app.get('/api/orders', verifyToken, async (req, res) => {
  try {
    let query = `
      SELECT o.*, u.full_name, u.phone 
      FROM orders o 
      JOIN users u ON o.user_id = u.id
    `;
    const params = [];
    if (req.user.role === 'customer') {
      query += ' WHERE o.user_id = ?';
      params.push(req.user.id);
    }
    query += ' ORDER BY o.created_at DESC';

    const [orders] = await db.query(query, params);
    for (const order of orders) {
      const [items] = await db.query(
        'SELECT oi.*, f.name FROM order_items oi JOIN foods f ON oi.food_id = f.id WHERE oi.order_id = ?',
        [order.id]
      );
      order.items = items;
    }
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

app.patch('/api/orders/:id/status', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'อัปเดตสถานะออเดอร์สำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// --- USERS MANAGEMENT (SuperAdmin Only) ---
app.get('/api/users', verifyToken, authorizeRoles('SuperAdmin'), async (req, res) => {
  const [users] = await db.query('SELECT id, username, full_name, phone, role, created_at FROM users');
  res.json(users);
});

app.patch('/api/users/:id/role', verifyToken, authorizeRoles('SuperAdmin'), async (req, res) => {
  const { role } = req.body;
  await db.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
  res.json({ message: 'เปลี่ยนสิทธิ์ผู้ใช้งานสำเร็จ' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  await seedDefaultUsers();
  console.log(`Backend server running on port ${PORT}`);
});
