const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

const router = express.Router();

router.get('/', async (req, res) => {
  try {
    const [tables] = await db.query(`
      SELECT t.*, 
        COALESCE((
          SELECT SUM(total_amount) 
          FROM orders o 
          WHERE o.session_code = t.active_session_code 
            AND o.payment_status = 'unpaid' 
            AND o.status != 'cancelled'
        ), 0) AS unpaid_total
      FROM dining_tables t
      ORDER BY t.table_code ASC
    `);
    res.json(tables);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    const { table_code, table_name } = req.body;
    await db.query('INSERT INTO dining_tables (table_code, table_name) VALUES (?, ?)', [table_code.toUpperCase(), table_name]);
    res.status(201).json({ message: 'เพิ่มโต๊ะสำเร็จ' });
  } catch (err) {
    res.status(400).json({ message: 'รหัสโต๊ะซ้ำหรือข้อมูลไม่ถูกต้อง' });
  }
});

router.put('/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    const { table_code, table_name } = req.body;
    await db.query(
      'UPDATE dining_tables SET table_code = ?, table_name = ? WHERE id = ?',
      [table_code.toUpperCase(), table_name, req.params.id]
    );
    res.json({ message: 'แก้ไขข้อมูลโต๊ะสำเร็จ' });
  } catch (err) {
    res.status(400).json({ message: 'รหัสโต๊ะซ้ำหรือข้อมูลไม่ถูกต้อง' });
  }
});

router.delete('/:id', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  try {
    await db.query('DELETE FROM dining_tables WHERE id = ?', [req.params.id]);
    res.json({ message: 'ลบโต๊ะเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:tableCode/open', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  try {
    const tableCode = req.params.tableCode;
    const sessionCode = `${tableCode}-${Date.now().toString().slice(-6)}`;
    await db.query(
      "UPDATE dining_tables SET status = 'occupied', active_session_code = ? WHERE table_code = ?",
      [sessionCode, tableCode]
    );
    res.json({ message: 'เปิดโต๊ะและสร้าง QR Code ใหม่สำเร็จ', session_code: sessionCode });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.get('/session/:sessionCode', async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT * FROM dining_tables WHERE active_session_code = ?',
      [req.params.sessionCode]
    );
    if (rows.length === 0) {
      return res.status(404).json({ valid: false, message: 'QR Code นี้หมดอายุหรือปิดบิลเรียบร้อยแล้ว กรุณาติดต่อพนักงาน' });
    }
    res.json({ valid: true, table: rows[0] });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/session/:sessionCode/call-bill', async (req, res) => {
  try {
    await db.query("UPDATE dining_tables SET status = 'billing' WHERE active_session_code = ?", [req.params.sessionCode]);
    res.json({ message: 'แจ้งพนักงานเรียกเช็กบิลเรียบร้อยแล้ว' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.post('/:tableCode/checkout', verifyToken, authorizeRoles('SuperAdmin', 'Admin', 'staff'), async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const { payment_method } = req.body;
    const tableCode = req.params.tableCode;

    const [tables] = await conn.query('SELECT active_session_code FROM dining_tables WHERE table_code = ?', [tableCode]);
    const sessionCode = tables[0]?.active_session_code;

    if (sessionCode) {
      await conn.query(
        "UPDATE orders SET payment_status = 'paid', payment_method = ?, status = 'completed' WHERE session_code = ? AND payment_status = 'unpaid' AND status != 'cancelled'",
        [payment_method || 'cash', sessionCode]
      );
    }

    await conn.query("UPDATE dining_tables SET status = 'available', active_session_code = NULL WHERE table_code = ?", [tableCode]);

    await conn.commit();
    res.json({ message: `ปิดโต๊ะ ${tableCode} และเคลียร์เป็นโต๊ะว่างเรียบร้อยแล้ว` });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ message: err.message });
  } finally {
    conn.release();
  }
});

module.exports = router;