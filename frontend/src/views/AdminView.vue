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