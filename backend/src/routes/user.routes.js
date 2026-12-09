const express = require('express');
const db = require('../config/db');
const { verifyToken, authorizeRoles } = require('../middlewares/auth');

const router = express.Router();

router.get('/', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  const [users] = await db.query('SELECT id, username, full_name, role, is_active FROM users ORDER BY id ASC');
  res.json(users);
});

router.patch('/:id/role', verifyToken, authorizeRoles('SuperAdmin', 'Admin'), async (req, res) => {
  const { role } = req.body;
  if (req.user.role === 'Admin' && (role === 'SuperAdmin' || role === 'Admin')) {
    return res.status(403).json({ message: 'Admin ไม่สามารถแต่งตั้ง Admin/SuperAdmin ได้' });
  }
  await db.query('UPDATE users SET role = ? WHERE id = ?', [role, req.params.id]);
  res.json({ message: 'อัปเดตสิทธิ์สำเร็จ' });
});

module.exports = router;