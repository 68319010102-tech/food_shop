<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAppStore } from '../stores/app'
import { useRouter } from 'vue-router'

const menuList = ref([])
const selectedOption = ref({})
const address = ref('บ้านเลขที่ 99/9 หมู่ 4 ต.สว่างแดนดิน')
const orderNote = ref('')
const loading = ref(false)

const store = useAppStore()
const router = useRouter()
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

onMounted(async () => {
  const res = await axios.get(`${API_URL}/menu`)
  menuList.value = res.data
  res.data.forEach(m => { selectedOption.value[m.id] = 'ปกติ' })
})

const addItem = (item) => {
  store.addToCart(item, selectedOption.value[item.id] || 'ปกติ')
}

const checkout = async () => {
  if (!store.isAuthenticated) {
    alert('กรุณาเข้าสู่ระบบก่อนกดสั่งอาหาร')
    return router.push('/login')
  }
  if (!address.value.trim()) return alert('กรุณาระบุที่อยู่จัดส่ง')

  try {
    loading.value = true
    await axios.post(`${API_URL}/orders`, {
      items: store.cart,
      delivery_address: address.value,
      note: orderNote.value
    }, {
      headers: { Authorization: `Bearer ${store.token}` }
    })
    store.clearCart()
    alert('ส่งออเดอร์เข้าครัวเรียบร้อยแล้ว!')
    router.push('/orders')
  } catch (err) {
    alert(err.response?.data?.message || 'เกิดข้อผิดพลาดในการสั่งอาหาร')
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="row g-4">
    <!-- ฝั่งซ้าย: รายการเมนูอาหาร -->
    <div class="col-lg-8">
      <div class="p-4 mb-4 bg-dark text-white rounded-3 shadow-sm">
        <h2 class="fw-bold mb-1">หิวเมื่อไหร่ก็แวะมา 🍲</h2>
        <p class="mb-0 text-white-50">ปรุงสดใหม่จานต่อจาน ส่งตรงถึงหน้าบ้านคุณ</p>
      </div>

      <div class="row g-3">
        <div v-for="item in menuList" :key="item.id" class="col-md-6">
          <div class="card h-100 shadow-sm border-0">
            <img :src="item.image_url" class="card-img-top" style="height: 180px; object-fit: cover;" />
            <div class="card-body d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start mb-1">
                <span class="badge bg-warning text-dark">{{ item.category }}</span>
                <span v-if="item.is_available" class="badge bg-success">พร้อมเสิร์ฟ</span>
                <span v-else class="badge bg-secondary">หมดชั่วคราว</span>
              </div>
              <h5 class="card-title fw-bold mt-1">{{ item.name }}</h5>
              <p class="card-text text-muted small flex-grow-1">{{ item.description }}</p>

              <div class="mb-2">
                <select v-model="selectedOption[item.id]" class="form-select form-select-sm" :disabled="!item.is_available">
                  <option value="ปกติ">ระดับความเผ็ด/ตัวเลือก: ปกติ</option>
                  <option value="เผ็ดน้อย">เผ็ดน้อย</option>
                  <option value="เผ็ดมาก">เผ็ดมาก</option>
                  <option value="พิเศษเพิ่มเครื่อง">พิเศษเพิ่มเครื่อง</option>
                </select>
              </div>

              <div class="d-flex justify-content-between align-items-center mt-2">
                <span class="fs-5 fw-bold text-danger">฿{{ Number(item.price).toLocaleString() }}</span>
                <button @click="addItem(item)" :disabled="!item.is_available" class="btn btn-danger btn-sm">
                  <i class="bi bi-plus-circle me-1"></i>เพิ่มลงตะกร้า
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- ฝั่งขวา: ตะกร้าสั่งอาหาร -->
    <div class="col-lg-4">
      <div class="card shadow border-0 sticky-top" style="top: 80px;">
        <div class="card-header bg-dark text-white fw-bold d-flex justify-content-between">
          <span><i class="bi bi-bag-check me-2"></i>ตะกร้าอาหารของคุณ</span>
          <span class="badge bg-warning text-dark">{{ store.cartCount }} รายการ</span>
        </div>
        <div class="card-body">
          <div v-if="store.cart.length === 0" class="text-center text-muted py-4">
            <i class="bi bi-cart-x fs-1 d-block mb-2"></i>
            ยังไม่มีอาหารในตะกร้า
          </div>

          <div v-else>
            <ul class="list-group list-group-flush mb-3">
              <li v-for="(c, idx) in store.cart" :key="idx" class="list-group-item px-0 d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-bold">{{ c.name }} <span class="text-danger">x{{ c.quantity }}</span></div>
                  <small class="text-muted">ตัวเลือก: {{ c.option_note }}</small>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <span class="fw-bold">฿{{ (c.price * c.quantity).toLocaleString() }}</span>
                  <button @click="store.removeFromCart(idx)" class="btn btn-outline-danger btn-sm py-0 px-1">
                    <i class="bi bi-x"></i>
                  </button>
                </div>
              </li>
            </ul>

            <div class="mb-2">
              <label class="form-label small fw-bold">ที่อยู่จัดส่ง</label>
              <textarea v-model="address" rows="2" class="form-control form-control-sm" required></textarea>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-bold">หมายเหตุถึงร้าน</label>
              <input v-model="orderNote" type="text" class="form-control form-control-sm" placeholder="เช่น ไม่ใส่ผักชี, ขอช้อนส้อม" />
            </div>

            <div class="d-flex justify-content-between fs-5 fw-bold border-top pt-2 mb-3">
              <span>ยอดรวมทั้งหมด</span>
              <span class="text-danger">฿{{ store.cartTotal.toLocaleString() }}</span>
            </div>

            <button @click="checkout" :disabled="loading" class="btn btn-success w-100 fw-bold">
              <i class="bi bi-send-check me-1"></i>{{ loading ? 'กำลังส่งออเดอร์...' : 'ยืนยันสั่งอาหาร' }}
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
