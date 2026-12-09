const express = require('express');
const db = require('../db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// สั่งอาหาร (Customer หรือผู้ใช้ที่ล็อกอิน)
router.post('/', verifyToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { items, delivery_address, note } = req.body;
    if (!items || items.length === 0) throw new Error('ไม่มีรายการอาหารในตะกร้า');

    const total_amount = items.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0);

    const [orderRes] = await conn.query(
      'INSERT INTO orders (user_id, customer_name, delivery_address, note, total_amount) VALUES (?, ?, ?, ?, ?)',
      [req.user.id, req.user.full_name, delivery_address, note || '', total_amount]
    );
    const orderId = orderRes.insertId;

    for (const item of items) {
      await conn.query(
        'INSERT INTO order_items (order_id, menu_item_id, menu_name, quantity, price, option_note) VALUES (?, ?, ?, ?, ?, ?)',
        [orderId, item.id, item.name, item.quantity, item.price, item.option_note || 'ปกติ']
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'ส่งคำสั่งซื้อเข้าครัวเรียบร้อย!', orderId });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ดูรายการออเดอร์ (ลูกค้าเห็นเฉพาะของตัวเอง, พนักงาน/แอดมินเห็นทั้งหมด)
router.get('/', verifyToken, async (req, res) => {
  try {
    const isStaff = ['SuperAdmin', 'Admin', 'staff'].includes(req.user.role);
    const query = isStaff
      ? 'SELECT * FROM orders ORDER BY id DESC'
      : 'SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC';
    const params = isStaff ? [] : [req.user.id];

    const [orders] = await db.query(query, params);
    const [orderItems] = await db.query('SELECT * FROM order_items');

    const result = orders.map(o => ({
      ...o,
      items: orderItems.filter(i => i.order_id === o.id)
    }));
    res.json(result);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// อัปเดตสถานะออเดอร์ (SuperAdmin, Admin, staff)
router.patch('/:id/status', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    const { status } = req.body;
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'อัปเดตสถานะออเดอร์เรียบร้อย' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
