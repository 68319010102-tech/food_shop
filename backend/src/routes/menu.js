const express = require('express');
const db = require('../db');
const { verifyToken, authorizeRoles } = require('../middleware/auth');
const router = express.Router();

// ดึงเมนูอาหารทั้งหมด (Public)
router.get('/', async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM menu_items ORDER BY id DESC');
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// เพิ่มเมนูใหม่ (SuperAdmin, Admin, staff)
router.post('/', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    const { name, category, description, price, image_url } = req.body;
    const [result] = await db.query(
      'INSERT INTO menu_items (name, category, description, price, image_url) VALUES (?, ?, ?, ?, ?)',
      [name, category, description, price, image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600']
    );
    res.status(201).json({ message: 'เพิ่มเมนูอาหารสำเร็จ', id: result.insertId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// สลับสถานะพร้อมเสิร์ฟ / หมด (SuperAdmin, Admin, staff)
router.patch('/:id/toggle', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    await db.query('UPDATE menu_items SET is_available = NOT is_available WHERE id = ?', [req.params.id]);
    res.json({ message: 'อัปเดตสถานะเมนูสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ลบเมนูอาหาร (เฉพาะ SuperAdmin, Admin)
router.delete('/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    await db.query('DELETE FROM menu_items WHERE id = ?', [req.params.id]);
    res.json({ message: 'ลบเมนูอาหารเรียบร้อย' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
