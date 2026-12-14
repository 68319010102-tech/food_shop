<template>
  <div class="row g-4">
    <!-- คอลัมน์ซ้าย: สถานะโต๊ะ + เมนูอาหาร -->
    <div class="col-lg-8">
      <!-- แบนเนอร์ต้อนรับโทนสดใส -->
      <div class="p-3 mb-3 rounded-4 shadow-sm text-white d-flex flex-wrap justify-content-between align-items-center gap-2"
           style="background: linear-gradient(135deg, #ff7e29 0%, #ffb347 100%);">
        <div>
          <h4 class="fw-bold mb-1"><i class="bi bi-stars"></i> {{ lang.t.onlineOrderHeader }}</h4>
          <div>{{ lang.t.welcomeUser }} <strong>{{ auth.user?.full_name }}</strong> — {{ lang.t.chooseMenuHint }}</div>
        </div>
        <select v-model="selectedCat" class="form-select w-auto border-0 shadow-sm fw-bold text-dark rounded-pill px-3">
          <option value="">{{ lang.t.allCategories }}</option>
          <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
        </select>
      </div>

      <!-- กล่องเช็กสถานะโต๊ะในร้านแบบเรียลไทม์ -->
      <div class="card border-0 shadow-sm rounded-4 mb-4">
        <div class="card-header bg-white border-0 pt-3 pb-1 d-flex justify-content-between align-items-center">
          <span class="fw-bold text-dark fs-6">
            <i class="bi bi-grid-3x3-gap-fill text-warning me-1"></i> {{ lang.t.tableStatusTitle }}
          </span>
          <span class="badge bg-success rounded-pill px-3 py-2">
            {{ lang.t.availableTablesCount }}: {{ availableCount }} / {{ tables.length }}
          </span>
        </div>
        <div class="card-body pt-2">
          <div class="row g-2">
            <div class="col-6 col-sm-4 col-md-3" v-for="t in tables" :key="t.id">
              <div @click="selectTableNote(t)"
                   class="p-2 rounded-3 border text-center h-100 transition-all"
                   :style="t.status === 'available' ? 'cursor:pointer; background-color:#e9fbf0; border-color:#28a745 !important;' : 'background-color:#fff2f2; border-color:#f5c2c7 !important; opacity:0.85;'">
                <div class="fw-bold" :class="t.status === 'available' ? 'text-success' : 'text-danger'">
                  <i class="bi" :class="t.status === 'available' ? 'bi-check-circle-fill' : 'bi-person-fill-lock'"></i>
                  {{ t.table_code }}
                </div>
                <div class="small text-dark text-truncate">{{ t.table_name }}</div>
                <span class="badge mt-1" :class="t.status === 'available' ? 'bg-success' : 'bg-danger'">
                  {{ t.status === 'available' ? lang.t.tableAvailable : lang.t.tableOccupied }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- รายการเมนูอาหาร -->
      <div class="row g-3">
        <div class="col-md-6" v-for="p in filteredProducts" :key="p.id">
          <div class="card h-100 border-0 shadow-sm rounded-4 overflow-hidden">
            <div class="card-body p-2 d-flex gap-3 align-items-center">
              <img :src="p.image_url"
                   class="rounded-3 flex-shrink-0 border"
                   style="width: 95px; height: 95px; object-fit: cover;" />
              <div class="flex-grow-1 overflow-hidden">
                <div class="d-flex justify-content-between align-items-start gap-1">
                  <h6 class="fw-bold mb-1 text-truncate text-dark">{{ p.name }}</h6>
                  <span class="badge bg-warning-subtle text-dark border border-warning flex-shrink-0">{{ p.category_name }}</span>
                </div>
                <p class="text-muted small mb-2 text-truncate">{{ p.description || lang.t.defaultDesc }}</p>
                <div class="d-flex justify-content-between align-items-center">
                  <span class="fw-bold fs-5" style="color: #ff6b00;">฿{{ Number(p.price).toFixed(2) }}</span>
                  <button v-if="p.is_available" @click="cart.addItem(p)"
                          class="btn btn-sm px-3 py-1 fw-bold text-white rounded-pill shadow-sm"
                          style="background-color: #ff6b00;">
                    <i class="bi bi-plus-lg"></i> {{ lang.t.addShort }}
                  </button>
                  <span v-else class="badge bg-secondary rounded-pill">{{ lang.t.soldOut }}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- คอลัมน์ขวา: ตะกร้าสินค้า + ช่องทางชำระเงิน + ประวัติออเดอร์ -->
    <div class="col-lg-4">
      <!-- กล่องตะกร้าและชำระเงิน -->
      <div class="card shadow-sm border-0 rounded-4 mb-4 overflow-hidden">
        <div class="card-header text-white fw-bold py-3" style="background: linear-gradient(90deg, #ff512f 0%, #f09819 100%);">
          <i class="bi bi-cart3 me-1"></i> {{ lang.t.myCartTitle }} ({{ cart.totalItems }} {{ lang.t.itemsCount }})
        </div>
        <div class="card-body">
          <div v-if="cart.items.length === 0" class="text-center text-muted py-4">
            <i class="bi bi-basket fs-1 text-warning d-block mb-2 opacity-50"></i>
            {{ lang.t.emptyCart }}
          </div>
          <div v-else>
            <ul class="list-group list-group-flush mb-3">
              <li v-for="c in cart.items" :key="c.id" class="list-group-item px-0 d-flex justify-content-between align-items-center">
                <div>
                  <div class="fw-bold small">{{ c.name }}</div>
                  <small class="text-muted">฿{{ c.price }} x {{ c.quantity }}</small>
                </div>
                <div class="d-flex align-items-center gap-1">
                  <button @click="cart.decreaseItem(c.id)" class="btn btn-sm btn-outline-secondary py-0 px-2 rounded-circle">-</button>
                  <button @click="cart.addItem(c)" class="btn btn-sm btn-outline-secondary py-0 px-2 rounded-circle">+</button>
                  <button @click="cart.removeItem(c.id)" class="btn btn-sm btn-outline-danger py-0 px-2 ms-1 rounded-circle"><i class="bi bi-trash"></i></button>
                </div>
              </li>
            </ul>

            <div class="mb-2">
              <label class="form-label small fw-bold">{{ lang.t.deliveryLabel }}</label>
              <input v-model="deliveryNote" type="text" class="form-control form-control-sm rounded-3" :placeholder="lang.t.deliveryPlaceholder" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-bold">{{ lang.t.kitchenNoteLabel }}</label>
              <input v-model="kitchenNote" type="text" class="form-control form-control-sm rounded-3" :placeholder="lang.t.notePlaceholder" />
            </div>

            <!-- เลือกช่องทางการชำระเงิน -->
            <div class="mb-3 p-2 rounded-3 bg-light border">
              <label class="form-label small fw-bold d-block mb-2">
                <i class="bi bi-wallet2 text-primary"></i> {{ lang.t.paymentMethodLabel }}
              </label>
              <div class="d-grid gap-2">
                <button type="button" @click="paymentMethod = 'cash'"
                        class="btn btn-sm text-start fw-bold d-flex align-items-center justify-content-between"
                        :class="paymentMethod === 'cash' ? 'btn-success' : 'btn-outline-secondary bg-white'">
                  <span><i class="bi bi-cash-stack me-2"></i>{{ lang.t.payCashStore }}</span>
                  <i v-if="paymentMethod === 'cash'" class="bi bi-check-circle-fill"></i>
                </button>
                <button type="button" @click="paymentMethod = 'qr_promptpay'"
                        class="btn btn-sm text-start fw-bold d-flex align-items-center justify-content-between"
                        :class="paymentMethod === 'qr_promptpay' ? 'btn-primary' : 'btn-outline-secondary bg-white'">
                  <span><i class="bi bi-qr-code-scan me-2"></i>{{ lang.t.payPromptPay }}</span>
                  <i v-if="paymentMethod === 'qr_promptpay'" class="bi bi-check-circle-fill"></i>
                </button>
              </div>

              <!-- แสดง QR Code PromptPay อัตโนมัติตามยอดเงินจริงเมื่อลูกค้าเลือกสแกนจ่าย -->
              <div v-if="paymentMethod === 'qr_promptpay'" class="mt-3 p-3 bg-white rounded-3 border text-center shadow-sm">
                <div class="badge bg-primary mb-2 px-3 py-1">Thai QR Payment / PromptPay</div>
                <div class="small text-muted mb-2">{{ lang.t.scanPromptPayHint }}</div>
                <img :src="promptPayQrUrl" alt="PromptPay QR" class="img-fluid border p-1 rounded-3 mb-2" style="width: 170px; height: 170px;" />
                <div class="fw-bold text-primary">ร้านอาหารนายฮ้อย (PromptPay: 089-999-9999)</div>
                <div class="fw-bold text-danger fs-5">฿{{ cart.totalPrice.toFixed(2) }}</div>
              </div>
            </div>

            <div class="d-flex justify-content-between fw-bold fs-5 mb-3">
              <span>{{ lang.t.totalAmount }}</span>
              <span class="text-danger">฿{{ cart.totalPrice.toFixed(2) }}</span>
            </div>

            <button @click="placeOnlineOrder" class="btn btn-success w-100 fw-bold py-2 rounded-pill shadow-sm">
              <i class="bi bi-check-circle-fill me-1"></i> {{ lang.t.confirmOrderBtn }}
            </button>
          </div>
        </div>
      </div>

      <!-- ประวัติการสั่งซื้อของฉัน -->
      <div class="card shadow-sm border-0 rounded-4 overflow-hidden">
        <div class="card-header text-white fw-bold d-flex justify-content-between align-items-center"
             style="background-color: #2c3e50;">
          <span><i class="bi bi-clock-history"></i> {{ lang.t.myRecentOrders }}</span>
          <button @click="loadMyOrders" class="btn btn-sm btn-outline-light py-0 rounded-pill">{{ lang.t.refreshBtn }}</button>
        </div>
        <div class="card-body p-2" style="max-height: 350px; overflow-y: auto;">
          <div v-if="myOrders.length === 0" class="text-center text-muted small py-3">{{ lang.t.noOrderHistory }}</div>
          <div v-for="o in myOrders" :key="o.id" class="border rounded-3 p-2 mb-2 bg-white shadow-sm">
            <div class="d-flex justify-content-between small fw-bold mb-1">
              <span class="text-primary">#{{ o.order_number }}</span>
              <div>
                <span class="badge me-1" :class="o.payment_status === 'paid' ? 'bg-success' : 'bg-warning text-dark'">
                  {{ o.payment_status === 'paid' ? lang.t.paidBadge : lang.t.unpaidBadge }}
                </span>
                <span class="badge" :class="statusBadge(o.status)">{{ lang.t['status_' + o.status] || o.status }}</span>
              </div>
            </div>
            <div v-for="item in o.items" :key="item.id" class="small d-flex justify-content-between">
              <span>{{ item.product_name }} x{{ item.quantity }}</span>
              <span>฿{{ (item.unit_price * item.quantity).toFixed(2) }}</span>
            </div>
            <div class="border-top mt-1 pt-1 d-flex justify-content-between small fw-bold">
              <span>{{ lang.t.totalShort }} ({{ o.payment_method === 'qr_promptpay' ? 'PromptPay' : 'Cash' }})</span>
              <span class="text-danger">฿{{ Number(o.total_amount).toFixed(2) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth.store'
import { useCartStore } from '../stores/cart.store'
import { useLangStore } from '../stores/lang.store'

const API_URL = import.meta.env.VITE_API_URL || `http://localhost:5000/api`
const auth = useAuthStore()
const cart = useCartStore()
const lang = useLangStore()

// เบอร์พร้อมเพย์ของร้านอาหารนายฮ้อย (เปลี่ยนเป็นเบอร์จริงของร้านได้)
const PROMPTPAY_ID = '0899999999'

const tables = ref([])
const products = ref([])
const categories = ref([])
const selectedCat = ref('')
const deliveryNote = ref('')
const kitchenNote = ref('')
const paymentMethod = ref('cash')
const myOrders = ref([])
let tableTimer = null

const availableCount = computed(() => tables.value.filter(t => t.status === 'available').length)

// สร้างลิงก์ QR Code PromptPay อัตโนมัติตามยอดเงินในตะกร้า (promptpay.io)
const promptPayQrUrl = computed(() => {
  const amount = cart.totalPrice.toFixed(2)
  return `https://promptpay.io/${PROMPTPAY_ID}/${amount}.png`
})

const filteredProducts = computed(() => {
  if (!selectedCat.value) return products.value
  return products.value.filter(p => p.category_id === selectedCat.value)
})

const selectTableNote = (table) => {
  if (table.status === 'available') {
    deliveryNote.value = `นั่งทานที่ร้าน (${table.table_code} - ${table.table_name})`
  }
}

const loadTables = async () => {
  try {
    const res = await axios.get(`${API_URL}/tables`)
    tables.value = res.data
  } catch (e) {}
}

const loadMenu = async () => {
  const res = await axios.get(`${API_URL}/menu`)
  products.value = res.data.products
  categories.value = res.data.categories
}

const loadMyOrders = async () => {
  const res = await axios.get(`${API_URL}/orders`, auth.authHeader)
  myOrders.value = res.data.filter(o => o.user_id === auth.user?.id)
}

const placeOnlineOrder = async () => {
  try {
    const pickupText = deliveryNote.value || lang.t.deliveryDefault
    const combinedNote = `[${pickupText}] ${kitchenNote.value}`.trim()
    const isPaid = paymentMethod.value === 'qr_promptpay'

    const res = await axios.post(`${API_URL}/orders`, {
      items: cart.items,
      order_source: 'online',
      note: combinedNote,
      is_paid_immediately: isPaid,
      payment_method: paymentMethod.value
    }, auth.authHeader)

    alert(`${lang.t.orderSentSuccess} (#${res.data.order_number})`)
    cart.clearCart()
    kitchenNote.value = ''
    await loadMyOrders()
  } catch (err) {
    alert(err.response?.data?.message || 'Error')
  }
}

const statusBadge = (s) => ({
  pending: 'bg-secondary',
  preparing: 'bg-warning text-dark',
  ready: 'bg-info text-dark',
  completed: 'bg-success',
  cancelled: 'bg-danger'
}[s] || 'bg-secondary')

onMounted(() => {
  loadTables()
  loadMenu()
  loadMyOrders()
  tableTimer = setInterval(loadTables, 10000)
})

onUnmounted(() => {
  clearInterval(tableTimer)
})
</script>