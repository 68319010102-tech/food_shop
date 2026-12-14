<template>
  <div class="row g-4">
    <!-- ฟอร์มเพิ่ม / แก้ไขเมนูอาหาร -->
    <div class="col-lg-5">
      <div class="card shadow-sm border-0">
        <div class="card-header fw-bold d-flex justify-content-between align-items-center"
             :class="isEditing ? 'bg-warning text-dark' : 'bg-danger text-white'">
          <span>{{ isEditing ? 'แก้ไขข้อมูลเมนูอาหาร' : 'เพิ่มเมนูอาหารใหม่' }}</span>
          <button v-if="isEditing" @click="cancelEdit" type="button" class="btn btn-dark btn-sm">ยกเลิกแก้ไข</button>
        </div>
        <div class="card-body">
          <form @submit.prevent="saveProduct">
            <div class="mb-2">
              <label class="form-label fw-bold small">ชื่อเมนู</label>
              <input v-model="form.name" type="text" class="form-control" required />
            </div>
            <div class="mb-2">
              <label class="form-label fw-bold small">หมวดหมู่</label>
              <select v-model="form.category_id" class="form-select" required>
                <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </div>
            <div class="mb-2">
              <label class="form-label fw-bold small">ราคา (บาท)</label>
              <input v-model.number="form.price" type="number" step="0.01" class="form-control" required />
            </div>
            <div class="mb-2">
              <label class="form-label fw-bold small">รายละเอียด</label>
              <input v-model="form.description" type="text" class="form-control" />
            </div>
            <div class="mb-2">
              <label class="form-label fw-bold small">รูปภาพสินค้า (เลือกไฟล์จากเครื่อง หรือใส่ URL)</label>
              <input type="file" accept="image/*" @change="handleFileUpload" class="form-control mb-2" />
              <input v-model="form.image_url" type="text" class="form-control form-control-sm text-muted" placeholder="URL รูปภาพ หรือ Base64..." />
            </div>

            <!-- พรีวิวรูปภาพ -->
            <div v-if="form.image_url" class="border rounded p-2 text-center mb-3 bg-light">
              <img :src="form.image_url" class="rounded shadow-sm" style="max-height: 150px; object-fit: cover;" />
            </div>

            <button type="submit" class="btn w-100 fw-bold" :class="isEditing ? 'btn-warning' : 'btn-danger'" :disabled="isSaving">
              {{ isSaving ? 'กำลังบันทึก...' : (isEditing ? 'บันทึกการแก้ไขเมนู' : 'บันทึกเมนูใหม่') }}
            </button>
          </form>
        </div>
      </div>
    </div>

    <!-- รายการเมนูอาหารทั้งหมด & จัดการสิทธิ์ -->
    <div class="col-lg-7">
      <!-- ตารางรายการเมนู -->
      <div class="card shadow-sm border-0 mb-4">
        <div class="card-header bg-primary text-white fw-bold">
          รายการเมนูอาหารทั้งหมด ({{ products.length }} รายการ)
        </div>
        <div class="card-body table-responsive p-0" style="max-height: 400px;">
          <table class="table table-hover align-middle mb-0">
            <thead class="table-light sticky-top">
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
                  <img :src="p.image_url" class="rounded" style="width: 48px; height: 48px; object-fit: cover;" />
                </td>
                <td>
                  <div class="fw-bold">{{ p.name }}</div>
                  <small class="text-muted">{{ p.category_name }}</small>
                </td>
                <td class="fw-bold text-danger">฿{{ Number(p.price).toFixed(2) }}</td>
                <td class="text-end text-nowrap">
                  <button @click="editProduct(p)" class="btn btn-sm btn-outline-warning me-1">แก้ไข</button>
                  <button @click="deleteProduct(p.id)" class="btn btn-sm btn-outline-danger">ลบ</button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- จัดการสิทธิ์ผู้ใช้งาน -->
      <div class="card shadow-sm border-0">
        <div class="card-header bg-dark text-white fw-bold">จัดการสิทธิ์ผู้ใช้งาน (4 ระดับ)</div>
        <div class="card-body table-responsive p-0">
          <table class="table align-middle mb-0">
            <thead class="table-light">
              <tr><th>Username</th><th>ชื่อ</th><th>สิทธิ์</th><th>เปลี่ยนสิทธิ์</th></tr>
            </thead>
            <tbody>
              <tr v-for="u in users" :key="u.id">
                <td class="fw-bold">{{ u.username }}</td>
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

const API_URL = import.meta.env.VITE_API_URL || `http://localhost:5000/api`
const auth = useAuthStore()

const products = ref([])
const categories = ref([])
const users = ref([])
const isEditing = ref(false)
const editingId = ref(null)
const isSaving = ref(false)

const form = ref({ name: '', category_id: 1, price: '', description: '', image_url: '' })

const loadData = async () => {
  try {
    const m = await axios.get(`${API_URL}/menu`)
    products.value = m.data.products
    categories.value = m.data.categories
    const u = await axios.get(`${API_URL}/users`, auth.authHeader)
    users.value = u.data
  } catch (err) {
    console.error('Load admin data error:', err)
  }
}

// ย่อขนาดรูปภาพอัตโนมัติ (Max 600px) ก่อนแปลงเป็น Base64 เพื่อให้บันทึกเร็วและไม่หนักฐานข้อมูล
const handleFileUpload = (event) => {
  const file = event.target.files[0]
  if (!file) return
  const reader = new FileReader()
  reader.onload = (e) => {
    const img = new Image()
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const MAX_WIDTH = 600
      const scale = Math.min(1, MAX_WIDTH / img.width)
      canvas.width = img.width * scale
      canvas.height = img.height * scale
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
      form.value.image_url = canvas.toDataURL('image/jpeg', 0.8)
    }
    img.src = e.target.result
  }
  reader.readAsDataURL(file)
}

const editProduct = (product) => {
  isEditing.value = true
  editingId.value = product.id
  form.value = {
    name: product.name,
    category_id: product.category_id,
    price: Number(product.price),
    description: product.description || '',
    image_url: product.image_url || ''
  }
}

const cancelEdit = () => {
  isEditing.value = false
  editingId.value = null
  form.value = { name: '', category_id: 1, price: '', description: '', image_url: '' }
}

const saveProduct = async () => {
  isSaving.value = true
  try {
    if (isEditing.value) {
      await axios.put(`${API_URL}/menu/${editingId.value}`, form.value, auth.authHeader)
      alert('บันทึกการแก้ไขเมนูเรียบร้อยแล้ว!')
    } else {
      await axios.post(`${API_URL}/menu`, form.value, auth.authHeader)
      alert('เพิ่มเมนูใหม่เรียบร้อยแล้ว!')
    }
    cancelEdit()
    await loadData()
  } catch (err) {
    alert('เกิดข้อผิดพลาดในการบันทึก: ' + (err.response?.data?.message || err.message))
  } finally {
    isSaving.value = false
  }
}

const deleteProduct = async (id) => {
  if (!confirm('ยืนยันลบเมนูอาหารนี้?')) return
  try {
    await axios.delete(`${API_URL}/menu/${id}`, auth.authHeader)
    await loadData()
  } catch (err) {
    alert('ไม่สามารถลบเมนูได้: ' + (err.response?.data?.message || err.message))
  }
}

const changeRole = async (id, role) => {
  try {
    await axios.patch(`${API_URL}/users/${id}/role`, { role }, auth.authHeader)
    await loadData()
  } catch (err) {
    alert(err.response?.data?.message || 'ไม่มีสิทธิ์ดำเนินการ')
    await loadData()
  }
}

onMounted(loadData)
</script>