<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()
const foods = ref([])
const address = ref(auth.user?.address || '')
const note = ref('')
const loading = ref(false)

const fetchFoods = async () => {
  const res = await axios.get('http://localhost:3000/api/foods')
  foods.value = res.data
}

const submitOrder = async () => {
  if (!auth.isAuthenticated) return router.push('/login')
  if (!address.value) return alert('กรุณาระบุที่อยู่จัดส่ง')
  loading.value = true
  try {
    await axios.post('http://localhost:3000/api/orders', {
      items: auth.cart,
      delivery_address: address.value,
      note: note.value
    }, {
      headers: { Authorization: `Bearer ${auth.token}` }
    })
    auth.clearCart()
    alert('สั่งอาหารสำเร็จ! กำลังพาท่านไปหน้ารายการสั่งซื้อ')
    router.push('/orders')
  } catch (err) {
    alert(err.response?.data?.message || 'เกิดข้อผิดพลาด')
  } finally {
    loading.value = false
  }
}

onMounted(fetchFoods)
</script>

<template>
  <div class="row g-4">
    <div class="col-lg-8">
      <h4 class="fw-bold mb-3"><i class="bi bi-fire text-danger me-2"></i>เมนูอาหารแนะนำ</h4>
      <div class="row row-cols-1 row-cols-md-2 g-3">
        <div class="col" v-for="food in foods" :key="food.id">
          <div class="card h-100 shadow-sm border-0">
            <img :src="food.image_url" class="card-img-top" style="height: 180px; object-fit: cover;" alt="food">
            <div class="card-body d-flex flex-column">
              <span class="badge bg-secondary align-self-start mb-2">{{ food.category_name }}</span>
              <h5 class="card-title fw-bold">{{ food.name }}</h5>
              <p class="card-text text-muted small flex-grow-1">{{ food.description }}</p>
              <div class="d-flex justify-content-between align-items-center mt-2">
                <span class="fs-5 fw-bold text-danger">฿{{ food.price }}</span>
                <button @click="auth.addToCart(food)" class="btn btn-danger btn-sm">
                  <i class="bi bi-cart-plus me-1"></i>ใส่ตะกร้า
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-lg-4">
      <div class="card shadow-sm border-0 sticky-top" style="top: 80px;">
        <div class="card-header bg-dark text-white fw-bold">
          <i class="bi bi-bag-check me-2"></i>ตะกร้าสินค้า ({{ auth.cartCount }})
        </div>
        <div class="card-body">
          <div v-if="auth.cart.length === 0" class="text-center text-muted py-4">
            ยังไม่มีรายการอาหารในตะกร้า
          </div>
          <div v-else>
            <ul class="list-group list-group-flush mb-3">
              <li v-for="item in auth.cart" :key="item.id" class="list-group-item d-flex justify-content-between align-items-center px-0">
                <div>
                  <div class="fw-semibold">{{ item.name }}</div>
                  <small class="text-muted">฿{{ item.price }} x {{ item.quantity }}</small>
                </div>
                <div class="d-flex align-items-center gap-2">
                  <span class="fw-bold">฿{{ item.price * item.quantity }}</span>
                  <button @click="auth.removeFromCart(item.id)" class="btn btn-outline-danger btn-sm py-0 px-1">
                    <i class="bi bi-trash"></i>
                  </button>
                </div>
              </li>
            </ul>
            <div class="d-flex justify-content-between fs-5 fw-bold border-top pt-2 mb-3">
              <span>ยอดรวมทั้งหมด</span>
              <span class="text-danger">฿{{ auth.cartTotal }}</span>
            </div>
            <div class="mb-2">
              <label class="form-label small fw-bold">ที่อยู่จัดส่ง</label>
              <textarea v-model="address" class="form-control form-control-sm" rows="2" placeholder="ระบุที่อยู่จัดส่ง..."></textarea>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-bold">หมายเหตุถึงร้านค้า</label>
              <input v-model="note" type="text" class="form-control form-control-sm" placeholder="เช่น ไม่ใส่ผัก, เผ็ดน้อย">
            </div>
            <button @click="submitOrder" :disabled="loading" class="btn btn-success w-100 fw-bold">
              <i class="bi bi-check-circle me-1"></i>ยืนยันการสั่งอาหาร
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
