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
                แก้ไข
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