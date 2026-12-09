<template>
  <div class="bg-light min-vh-100 pb-5">
    <!-- กรณี QR Code หมดอายุหรือปิดบิลไปแล้ว -->
    <div v-if="isExpired" class="container py-5 text-center" style="max-width: 500px;">
      <div class="card shadow border-0 p-4">
        <i class="bi bi-x-circle-fill text-danger" style="font-size: 4rem;"></i>
        <h4 class="fw-bold mt-3">QR Code นี้หมดอายุแล้ว</h4>
        <p class="text-muted">โต๊ะนี้ได้ทำการปิดบิลเรียบร้อยแล้ว หรือยังไม่ได้เปิดรอบสั่งอาหารใหม่ กรุณาติดต่อพนักงานเพื่อขอ QR Code ใบใหม่ครับ</p>
      </div>
    </div>

    <!-- กรณี QR Code ใช้งานได้ตามปกติ -->
    <template v-else-if="tableInfo">
      <div class="bg-danger text-white p-3 sticky-top shadow-sm d-flex justify-content-between align-items-center">
        <div>
          <h5 class="mb-0 fw-bold"><i class="bi bi-shop"></i> อร่อยสั่งได้</h5>
          <small>{{ tableInfo.table_name }} | บิล: <strong>{{ sessionCode }}</strong></small>
        </div>
        <button @click="showMyOrders = !showMyOrders" class="btn btn-sm btn-light text-danger fw-bold">
          <i class="bi bi-receipt"></i> รายการที่สั่ง ({{ activeOrders.length }})
        </button>
      </div>

      <div class="container py-3" style="max-width: 650px;">
        <div v-if="showMyOrders" class="card shadow-sm border-0 mb-3">
          <div class="card-header bg-dark text-white fw-bold d-flex justify-content-between">
            <span>รายการอาหารรอบบิล {{ sessionCode }}</span>
            <button @click="showMyOrders = false" class="btn-close btn-close-white btn-sm"></button>
          </div>
          <div class="card-body">
            <div v-if="activeOrders.length === 0" class="text-muted text-center py-2">ยังไม่มีรายการที่สั่ง</div>
            <div v-else>
              <div v-for="o in activeOrders" :key="o.id" class="border-bottom pb-2 mb-2">
                <div class="d-flex justify-content-between small text-muted">
                  <span>ออเดอร์ #{{ o.order_number }}</span>
                  <span class="badge bg-info text-dark">{{ o.status }}</span>
                </div>
                <div v-for="item in o.items" :key="item.id" class="d-flex justify-content-between">
                  <span>{{ item.product_name }} x{{ item.quantity }}</span>
                  <span>฿{{ (item.unit_price * item.quantity).toFixed(2) }}</span>
                </div>
              </div>
              <div class="d-flex justify-content-between fw-bold fs-5 text-danger my-2">
                <span>ยอดรวมทั้งหมด:</span>
                <span>฿{{ totalUnpaid.toFixed(2) }}</span>
              </div>
              <button @click="callBill" class="btn btn-warning w-100 fw-bold">
                <i class="bi bi-bell-fill"></i> เรียกพนักงานเช็กบิล
              </button>
            </div>
          </div>
        </div>

        <div class="row g-2">
          <div class="col-12" v-for="p in products" :key="p.id">
            <div class="card border-0 shadow-sm">
              <div class="card-body d-flex gap-3 align-items-center p-2">
                <img :src="p.image_url" class="rounded" style="width: 85px; height: 85px; object-fit: cover;" />
                <div class="flex-grow-1">
                  <h6 class="fw-bold mb-1">{{ p.name }}</h6>
                  <p class="small text-muted mb-1 text-truncate" style="max-width: 220px;">{{ p.description }}</p>
                  <div class="fw-bold text-danger">฿{{ Number(p.price).toFixed(2) }}</div>
                </div>
                <div>
                  <button v-if="p.is_available" @click="cart.addItem(p)" class="btn btn-danger btn-sm rounded-pill px-3">
                    + เพิ่ม
                  </button>
                  <span v-else class="badge bg-secondary">หมด</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div v-if="cart.totalItems > 0" class="fixed-bottom bg-white border-top shadow-lg p-3">
        <div class="container" style="max-width: 650px;">
          <div class="mb-2">
            <input v-model="note" type="text" class="form-control form-control-sm" placeholder="หมายเหตุถึงครัว (เช่น ไม่เผ็ด, ไม่ใส่ผัก)" />
          </div>
          <div class="d-flex justify-content-between align-items-center">
            <div>
              <span class="badge bg-danger me-2">{{ cart.totalItems }} รายการ</span>
              <span class="fw-bold fs-5">฿{{ cart.totalPrice.toFixed(2) }}</span>
            </div>
            <div class="d-flex gap-2">
              <button @click="cart.clearCart()" class="btn btn-outline-secondary btn-sm">ล้าง</button>
              <button @click="submitOrder" class="btn btn-success fw-bold px-4">
                <i class="bi bi-send"></i> สั่งอาหารเข้าครัว
              </button>
            </div>
          </div>
        </div>
      </div>
    </template>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import axios from 'axios'
import { useCartStore } from '../stores/cart.store'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const route = useRoute()
const cart = useCartStore()

const sessionCode = route.params.sessionCode
const tableInfo = ref(null)
const isExpired = ref(false)
const products = ref([])
const activeOrders = ref([])
const showMyOrders = ref(false)
const note = ref('')

const totalUnpaid = computed(() => activeOrders.value.reduce((sum, o) => sum + Number(o.total_amount), 0))

const loadData = async () => {
  try {
    const sRes = await axios.get(`${API_URL}/tables/session/${sessionCode}`)
    tableInfo.value = sRes.data.table

    const menuRes = await axios.get(`${API_URL}/menu`)
    products.value = menuRes.data.products

    const ordRes = await axios.get(`${API_URL}/orders/session/${sessionCode}`)
    activeOrders.value = ordRes.data
  } catch (err) {
    isExpired.value = true
  }
}

const submitOrder = async () => {
  try {
    await axios.post(`${API_URL}/orders`, {
      items: cart.items,
      session_code: sessionCode,
      order_source: 'qr_table',
      note: note.value
    })
    alert('ส่งรายการอาหารเข้าครัวเรียบร้อยแล้ว!')
    cart.clearCart()
    note.value = ''
    loadData()
  } catch (err) {
    alert(err.response?.data?.message || 'QR Code นี้หมดอายุแล้ว')
    isExpired.value = true
  }
}

const callBill = async () => {
  await axios.post(`${API_URL}/tables/session/${sessionCode}/call-bill`)
  alert('แจ้งพนักงานเรียบร้อย กรุณารอสักครู่ครับ')
}

onMounted(loadData)
</script>