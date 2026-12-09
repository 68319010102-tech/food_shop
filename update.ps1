# 1. เขียนไฟล์ backend\src\index.js
@'
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const db = require('./config/db');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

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
'@ | Set-Content -Path "backend\src\index.js" -Encoding UTF8

# 2. เขียนไฟล์ backend\src\routes\menu.routes.js
@'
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
'@ | Set-Content -Path "backend\src\routes\menu.routes.js" -Encoding UTF8

# 3. เขียนไฟล์ backend\src\routes\table.routes.js
@'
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
'@ | Set-Content -Path "backend\src\routes\table.routes.js" -Encoding UTF8

# 4. เขียนไฟล์ frontend\src\views\AdminView.vue
@'
<template>
  <div class="row g-4">
    <div class="col-md-5">
      <div class="card shadow-sm border-0">
        <div class="card-header text-white fw-bold d-flex justify-content-between align-items-center"
             :class="editingId ? 'bg-warning text-dark' : 'bg-danger'">
          <span>{{ editingId ? 'แก้ไขข้อมูลเมนูอาหาร' : 'เพิ่มเมนูอาหารใหม่' }}</span>
          <button v-if="editingId" @click="cancelEdit" type="button" class="btn btn-sm btn-dark">ยกเลิกแก้ไข</button>
        </div>
        <div class="card-body">
          <form @submit.prevent="saveProduct">
            <div class="mb-2">
              <label class="form-label">ชื่อเมนู</label>
              <input v-model="form.name" class="form-control" required />
            </div>
            <div class="mb-2">
              <label class="form-label">หมวดหมู่</label>
              <select v-model="form.category_id" class="form-select">
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="mb-2">
              <label class="form-label">ราคา (บาท)</label>
              <input v-model="form.price" type="number" step="0.01" class="form-control" required />
            </div>
            <div class="mb-2">
              <label class="form-label">รายละเอียด</label>
              <input v-model="form.description" class="form-control" />
            </div>
            <div class="mb-3">
              <label class="form-label fw-bold">รูปภาพสินค้า (เลือกไฟล์จากเครื่อง)</label>
              <input ref="fileInput" type="file" accept="image/*" @change="handleImageUpload" class="form-control mb-2" />
              <input v-model="form.image_url" class="form-control form-control-sm text-muted" placeholder="หรือวางลิงก์ URL รูปภาพ..." />
              <div v-if="form.image_url" class="mt-2 text-center border rounded p-2 bg-light">
                <img :src="form.image_url" alt="Preview" style="max-height: 150px; object-fit: cover;" class="rounded shadow-sm" />
              </div>
            </div>
            <button type="submit" class="btn w-100 fw-bold" :class="editingId ? 'btn-warning' : 'btn-danger'">
              {{ editingId ? 'บันทึกการแก้ไขเมนู' : 'บันทึกเมนูใหม่' }}
            </button>
          </form>
        </div>
      </div>
    </div>

    <div class="col-md-7">
      <div class="card shadow-sm border-0 mb-4">
        <div class="card-header bg-primary text-white fw-bold">รายการเมนูอาหารทั้งหมด ({{ products.length }} รายการ)</div>
        <div class="card-body table-responsive" style="max-height: 420px; overflow-y: auto;">
          <table class="table table-hover align-middle">
            <thead>
              <tr>
                <th>รูป</th>
                <th>ชื่อเมนู</th>
                <th>ราคา</th>
                <th class="text-end">จัดการ</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="p in products" :key="p.id">
                <td>
                  <img :src="p.image_url" alt="" style="width: 50px; height: 50px; object-fit: cover;" class="rounded border" />
                </td>
                <td>
                  <div class="fw-bold">{{ p.name }}</div>
                  <small class="text-muted">{{ p.category_name }}</small>
                </td>
                <td class="text-danger fw-bold">฿{{ Number(p.price).toFixed(2) }}</td>
                <td class="text-end text-nowrap">
                  <button @click="startEdit(p)" class="btn btn-sm btn-outline-warning me-1">แก้ไข</button>
                  <button @click="deleteProduct(p)" class="btn btn-sm btn-outline-danger">ลบ</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card shadow-sm border-0">
        <div class="card-header bg-dark text-white fw-bold">จัดการสิทธิ์ผู้ใช้งาน (4 ระดับ)</div>
        <div class="card-body table-responsive">
          <table class="table align-middle">
            <thead><tr><th>Username</th><th>ชื่อ</th><th>สิทธิ์</th><th>เปลี่ยนสิทธิ์</th></tr></thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td>{{ u.username }}</td>
                <td>{{ u.full_name }}</td>
                <td><span class="badge bg-primary">{{ u.role }}</span></td>
                <td>
                  <select :value="u.role" @change="changeRole(u.id, $event.target.value)" class="form-select form-select-sm"
                          :disabled="auth.role === 'Admin' && ['SuperAdmin', 'Admin'].includes(u.role)">
                    <option value="SuperAdmin" :disabled="auth.role !== 'SuperAdmin'">SuperAdmin</option>
                    <option value="Admin" :disabled="auth.role !== 'SuperAdmin'">Admin</option>
                    <option value="staff">staff</option>
                    <option value="customer">customer</option>
                  </select>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth.store'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const auth = useAuthStore()
const categories = ref([])
const products = ref([])
const users = ref([])
const fileInput = ref(null)
const editingId = ref(null)

const form = ref({ name: '', category_id: 1, price: '', description: '', image_url: '' })

const loadData = async () => {
  const m = await axios.get(`${API_URL}/menu`)
  categories.value = m.data.categories
  products.value = m.data.products
  const u = await axios.get(`${API_URL}/users`, auth.authHeader)
  users.value = u.data
}

const handleImageUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const MAX_WIDTH = 600
      const scale = MAX_WIDTH / img.width
      canvas.width = img.width > MAX_WIDTH ? MAX_WIDTH : img.width
      canvas.height = img.width > MAX_WIDTH ? img.height * scale : img.height

      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      form.value.image_url = canvas.toDataURL('image/jpeg', 0.8)
    }
    img.src = e.target.result
  }
  reader.readAsDataURL(file)
}

const saveProduct = async () => {
  if (editingId.value) {
    await axios.put(`${API_URL}/menu/${editingId.value}`, form.value, auth.authHeader)
    alert('แก้ไขเมนูสำเร็จ')
  } else {
    await axios.post(`${API_URL}/menu`, form.value, auth.authHeader)
    alert('เพิ่มเมนูสำเร็จ')
  }
  cancelEdit()
  loadData()
}

const startEdit = (product) => {
  editingId.value = product.id
  form.value = {
    name: product.name,
    category_id: product.category_id || 1,
    price: product.price,
    description: product.description || '',
    image_url: product.image_url || ''
  }
  if (fileInput.value) fileInput.value.value = ''
}

const cancelEdit = () => {
  editingId.value = null
  form.value = { name: '', category_id: 1, price: '', description: '', image_url: '' }
  if (fileInput.value) fileInput.value.value = ''
}

const deleteProduct = async (product) => {
  if (!confirm(`ยืนยันการลบเมนู "${product.name}" ?`)) return
  await axios.delete(`${API_URL}/menu/${product.id}`, auth.authHeader)
  loadData()
}

const changeRole = async (id, role) => {
  await axios.patch(`${API_URL}/users/${id}/role`, { role }, auth.authHeader)
  loadData()
}

onMounted(loadData)
</script>
'@ | Set-Content -Path "frontend\src\views\AdminView.vue" -Encoding UTF8

# 5. เขียนไฟล์ frontend\src\views\TablesQrView.vue
@'
<template>
  <div>
    <div class="d-flex justify-content-between align-items-center mb-3 no-print flex-wrap gap-2">
      <div>
        <h4 class="fw-bold mb-0"><i class="bi bi-qr-code-scan text-primary"></i> เปิดโต๊ะ & พิมพ์ QR Code ตามรอบออเดอร์</h4>
        <small class="text-muted">กด "เปิดโต๊ะ / สร้าง QR ใหม่" เมื่อมีลูกค้าเข้ามานั่ง — QR Code จะเปลี่ยนใหม่ทุกรอบและหมดอายุทันทีเมื่อเช็กบิล</small>
      </div>
      <form v-if="['Admin', 'SuperAdmin'].includes(auth.role)" @submit.prevent="addTable" class="d-flex gap-2">
        <input v-model="newCode" type="text" class="form-control form-control-sm" placeholder="รหัสโต๊ะ เช่น T05" required />
        <input v-model="newName" type="text" class="form-control form-control-sm" placeholder="ชื่อโต๊ะ เช่น โต๊ะ 5" required />
        <button type="submit" class="btn btn-sm btn-primary text-nowrap">+ เพิ่มโต๊ะ</button>
      </form>
    </div>

    <div class="row g-3">
      <div class="col-md-3 col-sm-6" v-for="t in tables" :key="t.id">
        <div class="card shadow-sm border-0 text-center h-100">
          <div class="card-header fw-bold d-flex justify-content-between align-items-center"
               :class="tableHeaderClass(t.status)">
            <span class="text-truncate">{{ t.table_name }} ({{ t.table_code }})</span>
            <div class="d-flex align-items-center gap-1">
              <span class="badge bg-light text-dark">{{ statusLabel(t.status) }}</span>
              <button v-if="['Admin', 'SuperAdmin'].includes(auth.role)" @click="openEditModal(t)"
                      class="btn btn-sm btn-light py-0 px-1 no-print" title="แก้ไขชื่อ/รหัสโต๊ะ">
                ✏️
              </button>
            </div>
          </div>

          <div class="card-body d-flex flex-column align-items-center justify-content-center">
            <template v-if="t.active_session_code">
              <img :src="qrImages[t.active_session_code]" alt="QR Code" class="img-fluid mb-2 border p-1 rounded" style="width: 170px; height: 170px;" />
              <div class="badge bg-dark mb-1">Order Session: {{ t.active_session_code }}</div>
              <div class="fw-bold text-danger mb-2">
                ยอดสั่งปัจจุบัน: ฿{{ Number(t.unpaid_total || 0).toFixed(2) }}
              </div>

              <div class="d-flex gap-1 w-100 mt-auto mb-2 no-print">
                <router-link :to="`/order/session/${t.active_session_code}`" target="_blank" class="btn btn-sm btn-outline-primary flex-grow-1">
                  <i class="bi bi-phone"></i> สั่งอาหาร
                </router-link>
                <button @click="printQr(t)" class="btn btn-sm btn-dark">
                  <i class="bi bi-printer"></i> พิมพ์ใบ QR
                </button>
              </div>

              <button @click="closeTable(t)" class="btn btn-sm btn-danger w-100 fw-bold no-print">
                ปิดโต๊ะ / เช็คบิล (เคลียร์เป็นโต๊ะว่าง)
              </button>
            </template>

            <template v-else>
              <div class="py-4 text-muted">
                <i class="bi bi-qr-code fs-1 d-block mb-2 opacity-25"></i>
                <div>โต๊ะว่าง ยังไม่มีรอบออเดอร์</div>
              </div>
              <button @click="openTable(t)" class="btn btn-success w-100 fw-bold mt-auto no-print">
                <i class="bi bi-plus-circle"></i> เปิดโต๊ะ / สร้าง QR ใหม่
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>

    <div v-if="editingTable" class="modal d-block" tabindex="-1" style="background: rgba(0,0,0,0.5);">
      <div class="modal-dialog modal-dialog-centered">
        <div class="modal-content">
          <div class="modal-header bg-dark text-white">
            <h5 class="modal-title">แก้ไขข้อมูลโต๊ะ</h5>
            <button type="button" class="btn-close btn-close-white" @click="editingTable = null"></button>
          </div>
          <form @submit.prevent="saveEditTable">
            <div class="modal-body">
              <div class="mb-2">
                <label class="form-label">รหัสโต๊ะ</label>
                <input v-model="editForm.table_code" class="form-control" required />
              </div>
              <div class="mb-2">
                <label class="form-label">ชื่อโต๊ะ / โซน</label>
                <input v-model="editForm.table_name" class="form-control" required />
              </div>
            </div>
            <div class="modal-footer justify-content-between">
              <button type="button" @click="deleteTable(editingTable)" class="btn btn-outline-danger btn-sm">ลบโต๊ะนี้</button>
              <div>
                <button type="button" @click="editingTable = null" class="btn btn-secondary me-1">ยกเลิก</button>
                <button type="submit" class="btn btn-primary">บันทึก</button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import QRCode from 'qrcode'
import { useAuthStore } from '../stores/auth.store'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const auth = useAuthStore()

const tables = ref([])
const qrImages = ref({})
const newCode = ref('')
const newName = ref('')

const editingTable = ref(null)
const editForm = ref({ table_code: '', table_name: '' })

const loadTables = async () => {
  const res = await axios.get(`${API_URL}/tables`)
  tables.value = res.data
  const origin = window.location.origin
  for (const t of tables.value) {
    if (t.active_session_code) {
      const url = `${origin}/order/session/${t.active_session_code}`
      qrImages.value[t.active_session_code] = await QRCode.toDataURL(url, { width: 300, margin: 1 })
    }
  }
}

const openTable = async (table) => {
  await axios.post(`${API_URL}/tables/${table.table_code}/open`, {}, auth.authHeader)
  await loadTables()
}

const closeTable = async (table) => {
  const msg = Number(table.unpaid_total) > 0
    ? `ยืนยันเช็คบิลและปิดโต๊ะ ${table.table_name} (ยอด ฿${Number(table.unpaid_total).toFixed(2)}) และเคลียร์เป็นโต๊ะว่าง?`
    : `ยืนยันปิดโต๊ะ ${table.table_name} และเคลียร์สถานะเป็น "ว่าง"?`
  if (!confirm(msg)) return

  await axios.post(`${API_URL}/tables/${table.table_code}/checkout`, { payment_method: 'cash' }, auth.authHeader)
  await loadTables()
}

const addTable = async () => {
  try {
    await axios.post(`${API_URL}/tables`, { table_code: newCode.value, table_name: newName.value }, auth.authHeader)
    newCode.value = ''
    newName.value = ''
    loadTables()
  } catch (err) {
    alert(err.response?.data?.message || 'เกิดข้อผิดพลาด')
  }
}

const openEditModal = (table) => {
  editingTable.value = table
  editForm.value = { table_code: table.table_code, table_name: table.table_name }
}

const saveEditTable = async () => {
  try {
    await axios.put(`${API_URL}/tables/${editingTable.value.id}`, editForm.value, auth.authHeader)
    editingTable.value = null
    loadTables()
  } catch (err) {
    alert(err.response?.data?.message || 'เกิดข้อผิดพลาด')
  }
}

const deleteTable = async (table) => {
  if (!confirm(`ยืนยันการลบโต๊ะ ${table.table_name} (${table.table_code}) ?`)) return
  await axios.delete(`${API_URL}/tables/${table.id}`, auth.authHeader)
  editingTable.value = null
  loadTables()
}

const printQr = (table) => {
  const sessionCode = table.active_session_code
  const win = window.open('', '_blank', 'width=400,height=520')
  win.document.write(`
    <html><body style="text-align:center; font-family:sans-serif; padding:20px;">
      <h2 style="margin-bottom:5px;">${table.table_name}</h2>
      <div style="font-size:14px; color:#555; margin-bottom:10px;">Order Session: <strong>${sessionCode}</strong></div>
      <img src="${qrImages.value[sessionCode]}" style="width:240px; border:1px solid #ddd; padding:5px;" />
      <p style="font-weight:bold; margin-top:10px;">สแกน QR Code เพื่อสั่งอาหาร</p>
      <small style="color:#888;">*QR Code นี้ใช้ได้เฉพาะรอบบิลปัจจุบันเท่านั้น</small>
      <script>window.print(); window.close();<\/script>
    </body></html>
  `)
}

const statusLabel = (s) => ({ available: 'ว่าง', occupied: 'กำลังใช้งาน', billing: 'เรียกเช็กบิล!' }[s] || s)
const tableHeaderClass = (s) => ({
  available: 'bg-success text-white',
  occupied: 'bg-warning text-dark',
  billing: 'bg-danger text-white'
}[s] || 'bg-secondary text-white')

onMounted(loadTables)
</script>
'@ | Set-Content -Path "frontend\src\views\TablesQrView.vue" -Encoding UTF8

# 6. รีสตาร์ท Docker เพื่อโหลดโค้ดใหม่ทั้งหมดทันที
docker-compose up -d --build