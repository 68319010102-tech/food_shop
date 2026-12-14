const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const app = express();
app.use(cors());
// ขยายขนาดรับข้อมูล JSON เป็น 20MB เพื่อรองรับรูปภาพ Base64
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ limit: '20mb', extended: true }));

async function seedDefaultUsers() {
  try {
    const hashed = await bcrypt.hash('123456', 10);
    const defaultUsers = [
      ['superadmin', hashed, 'ผู้ดูแลระบบสูงสุด (SuperAdmin)', 'SuperAdmin'],
      ['admin', hashed, 'ผู้จัดการร้าน (Admin)', 'Admin'],
      ['staff', hashed, 'แคชเชียร์ / พนักงานครัว (Staff)', 'staff'],
      ['customer', hashed, 'ลูกค้าทั่วไป (Customer)', 'customer']
    ];
    for (const [username, pass, full_name, role] of defaultUsers) {
      await db.query(
        'INSERT IGNORE INTO users (username, password, full_name, role) VALUES (?, ?, ?, ?)',
        [username, pass, full_name, role]
      );
    }
    console.log('✅ Default users initialized (Password: 123456)');
  } catch (err) {
    console.error('Seed error:', err.message);
  }
}

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/menu', require('./routes/menu.routes'));
app.use('/api/tables', require('./routes/table.routes'));
app.use('/api/orders', require('./routes/order.routes'));
app.use('/api/users', require('./routes/user.routes'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, async () => {
  await seedDefaultUsers();
  console.log(`🚀 POS & QR Food Backend running on port ${PORT}`);
});