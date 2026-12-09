const express = require('express');
const db = require('../config/db');
const { verifyToken, optionalToken, authorizeRoles } = require('../middlewares/auth');

const router = express.Router();

// สร้างออเดอร์
router.post('/', optionalToken, async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { items, table_code, session_code, order_source, note, is_paid_immediately, payment_method } = req.body;
    if (!items || items.length === 0) throw new Error('ไม่มีรายการอาหาร');

    let targetTableCode = table_code || null;

    if (order_source === 'qr_table') {
      if (!session_code) throw new Error('ไม่พบรหัส Order Session');
      const [tRows] = await conn.query('SELECT * FROM dining_tables WHERE active_session_code = ?', [session_code]);
      if (tRows.length === 0) {
        throw new Error('QR Code นี้หมดอายุหรือปิดบิลไปแล้ว ไม่สามารถสั่งอาหารได้');
      }
      targetTableCode = tRows[0].table_code;
    }

    const total_amount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const order_number = 'ORD-' + Date.now().toString().slice(-6);
    const userId = req.user ? req.user.id : null;
    const payStatus = is_paid_immediately ? 'paid' : 'unpaid';
    const payMethod = is_paid_immediately ? (payment_method || 'cash') : 'none';

    const [orderResult] = await conn.query(
      'INSERT INTO orders (order_number, session_code, user_id, table_code, order_source, total_amount, payment_status, payment_method, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [order_number, session_code || null, userId, targetTableCode, order_source || 'qr_table', total_amount, payStatus, payMethod, note || '']
    );

    for (const item of items) {
      await conn.query(
        'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [orderResult.insertId, item.id, item.quantity, item.price]
      );
    }

    await conn.commit();
    res.status(201).json({ message: 'สั่งอาหารสำเร็จ', order_number, total_amount });
  } catch (err) {
    await conn.rollback();
    res.status(400).json({ message: err.message });
  } finally {
    conn.release();
  }
});

// ดึงออเดอร์ทั้งหมดใน Session Code รอบปัจจุบัน
router.get('/session/:sessionCode', async (req, res) => {
  try {
    const [orders] = await db.query(
      "SELECT * FROM orders WHERE session_code = ? AND payment_status = 'unpaid' AND status != 'cancelled' ORDER BY created_at DESC",
      [req.params.sessionCode]
    );
    for (const order of orders) {
      const [items] = await db.query(
        'SELECT oi.*, p.name AS product_name, p.category_id, c.name AS category_name FROM order_items oi JOIN products p ON oi.product_id = p.id LEFT JOIN categories c ON p.category_id = c.id WHERE oi.order_id = ?',
        [order.id]
      );
      order.items = items;
    }
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ดูรายการสั่งซื้อทั้งหมด (สำหรับครัว KDS - แนบ category_id และ category_name)
router.get('/', verifyToken, async (req, res) => {
  try {
    const [orders] = await db.query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 50');
    for (const order of orders) {
      const [items] = await db.query(
        `SELECT oi.*, p.name AS product_name, p.category_id, c.name AS category_name 
         FROM order_items oi 
         JOIN products p ON oi.product_id = p.id 
         LEFT JOIN categories c ON p.category_id = c.id 
         WHERE oi.order_id = ?`,
        [order.id]
      );
      order.items = items;
    }
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id/status', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    await db.query('UPDATE orders SET status = ? WHERE id = ?', [req.body.status, req.params.id]);
    res.json({ message: 'อัปเดตสถานะแล้ว' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;