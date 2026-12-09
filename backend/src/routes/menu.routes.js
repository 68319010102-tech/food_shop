const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const [products] = await db.query(`
      SELECT p.*, c.name AS category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      ORDER BY p.id DESC
    `);
    const [categories] = await db.query('SELECT * FROM categories');
    res.json({ products, categories });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    const { category_id, name, description, price, image_url } = req.body;
    await db.query(
      'INSERT INTO products (category_id, name, description, price, image_url) VALUES (?, ?, ?, ?, ?)',
      [category_id || 1, name, description, price, image_url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500']
    );
    res.status(201).json({ message: 'เพิ่มเมนูสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    const { category_id, name, description, price, image_url } = req.body;
    await db.query(
      'UPDATE products SET category_id = ?, name = ?, description = ?, price = ?, image_url = ? WHERE id = ?',
      [category_id || 1, name, description, price, image_url, req.params.id]
    );
    res.json({ message: 'แก้ไขเมนูสำเร็จ' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.patch('/:id/toggle', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    await db.query('UPDATE products SET is_available = NOT is_available WHERE id = ?', [req.params.id]);
    res.json({ message: 'อัปเดตสถานะเมนูแล้ว' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.delete('/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    await db.query('DELETE FROM products WHERE id = ?', [req.params.id]);
    res.json({ message: 'ลบเมนูอาหารเรียบร้อย' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;