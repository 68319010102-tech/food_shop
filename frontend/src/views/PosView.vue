<template>
  <div class="row g-3">
    <div class="col-lg-3">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-header bg-dark text-white fw-bold">
          <i class="bi bi-grid-3x3-gap"></i> เลือกโต๊ะ / Walk-in
        </div>
        <div class="card-body p-2">
          <button @click="selectMode('walkin', null)"
                  class="btn w-100 mb-2 text-start fw-bold"
                  :class="mode === 'walkin' ? 'btn-primary' : 'btn-outline-primary'">
            <i class="bi bi-person-walking"></i> ลูกค้าหน้าร้าน (Walk-in / กลับบ้าน)
          </button>
          <hr class="my-2" />
          <div class="row g-2">
            <div class="col-6" v-for="t in tables" :key="t.id">
              <button @click="selectMode('table', t)"
                      class="btn w-100 p-2 text-center"
                      :class="selectedTable?.table_code === t.table_code ? 'btn-dark' : tableBtnClass(t.status)">
                <div class="fw-bold">{{ t.table_code }}</div>
                <small class="d-block text-truncate">{{ t.table_name }}</small>
                <span v-if="Number(t.unpaid_total) > 0" class="badge bg-light text-dark mt-1">
                  ฿{{ Number(t.unpaid_total).toFixed(0) }}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-lg-5">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-header bg-white fw-bold d-flex justify-content-between align-items-center">
          <span><i class="bi bi-menu-button-wide text-danger"></i> กดเลือกเมนูอาหาร</span>
          <select v-model="selectedCat" class="form-select form-select-sm w-auto">
            <option value="">ทุกหมวดหมู่</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select>
        </div>
        <div class="card-body">
          <div class="row g-2">
            <div class="col-md-6" v-for="p in filteredProducts" :key="p.id">
              <div @click="p.is_available && cart.addItem(p)"
                   class="card border h-100"
                   :style="p.is_available ? 'cursor:pointer;' : 'opacity:0.5;'">
                <div class="card-body p-2 d-flex align-items-center gap-2">
                  <img :src="p.image_url" class="rounded" style="width: 55px; height: 55px; object-fit: cover;" />
                  <div>
                    <div class="fw-bold small">{{ p.name }}</div>
                    <div class="text-danger fw-bold">฿{{ Number(p.price).toFixed(2) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="col-lg-4">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-header bg-warning text-dark fw-bold d-flex justify-content-between">
          <span>
            <i class="bi bi-receipt"></i> 
            {{ mode === 'walkin' ? 'บิลหน้าร้าน (Walk-in)' : `${selectedTable?.table_name} (${selectedTable?.active_session_code || 'โต๊ะว่าง'})` }}
          </span>
        </div>
        <div class="card-body d-flex flex-column">
          <!-- กรณีเลือกโต๊ะที่ยังว่าง -> มีปุ่มกดเปิดโต๊ะสร้าง QR Session ได้จากหน้า POS ทันที -->
          <div v-if="mode === 'table' && !selectedTable?.active_session_code" class="alert alert-info text-center">
            <div class="mb-2">โต๊ะนี้ยังว่างอยู่ (ยังไม่มีรหัส Order Session)</div>
            <button @click="openTableFromPos" class="btn btn-success btn-sm fw-bold">
              <i class="bi bi-qr-code"></i> เปิดโต๊ะ & สร้าง QR Code รอบนี้
            </button>
          </div>

          <div v-if="mode === 'table' && tableOrders.length > 0" class="mb-3 bg-light p-2 rounded border">
            <div class="fw-bold small text-primary mb-1">รายการที่สั่งในรอบบิล {{ selectedTable.active_session_code }}:</div>
            <div v-for="o in tableOrders" :key="o.id" class="small border-bottom pb-1 mb-1">
              <div v-for="item in o.items" :key="item.id" class="d-flex justify-content-between">
                <span>{{ item.product_name }} x{{ item.quantity }}</span>
                <span>฿{{ (item.unit_price * item.quantity).toFixed(2) }}</span>
              </div>
            </div>
            <div class="d-flex justify-content-between fw-bold text-danger mt-1">
              <span>ยอดรวมที่ต้องชำระ:</span>
              <span>฿{{ Number(selectedTable.unpaid_total).toFixed(2) }}</span>
            </div>

            <div class="mt-2 pt-2 border-top">
              <div class="d-flex gap-2 mb-2">
                <select v-model="paymentMethod" class="form-select form-select-sm">
                  <option value="cash">เงินสด (Cash)</option>
                  <option value="qr_promptpay">โอนเงิน / QR PromptPay</option>
                </select>
                <button @click="checkoutTable" class="btn btn-success btn-sm fw-bold text-nowrap">
                  <i class="bi bi-cash-coin"></i> รับเงิน & ปิดโต๊ะ
                </button>
              </div>
            </div>
          </div>

          <div class="fw-bold small mb-1">รายการสั่งเพิ่มใหม่:</div>
          <div class="flex-grow-1 overflow-auto mb-2" style="max-height: 220px;">
            <div v-if="cart.items.length === 0" class="text-muted small text-center py-3">ยังไม่ได้เลือกรายการใหม่</div>
            <div v-for="c in cart.items" :key="c.id" class="d-flex justify-content-between align-items-center border-bottom py-1">
              <div class="small">
                <div class="fw-bold">{{ c.name }}</div>
                <span class="text-muted">฿{{ c.price }} x {{ c.quantity }}</span>
              </div>
              <div class="d-flex align-items-center gap-1">
                <button @click="cart.decreaseItem(c.id)" class="btn btn-sm btn-outline-secondary py-0 px-2">-</button>
                <button @click="cart.addItem(c)" class="btn btn-sm btn-outline-secondary py-0 px-2">+</button>
              </div>
            </div>
          </div>

          <div class="border-top pt-2 mt-auto">
            <div class="d-flex justify-content-between fw-bold fs-5 mb-2">
              <span>ยอดสั่งใหม่:</span>
              <span class="text-danger">฿{{ cart.totalPrice.toFixed(2) }}</span>
            </div>

            <template v-if="mode === 'walkin'">
              <div class="mb-2">
                <label class="small fw-bold">รับเงินสดมา (บาท):</label>
                <input v-model.number="cashReceived" type="number" class="form-control form-control-sm" />
                <div v-if="cashReceived >= cart.totalPrice && cart.totalPrice > 0" class="text-success fw-bold small mt-1">
                  เงินทอน: ฿{{ (cashReceived - cart.totalPrice).toFixed(2) }}
                </div>
              </div>
              <button @click="submitWalkinPos" :disabled="cart.items.length === 0" class="btn btn-success w-100 fw-bold">
                <i class="bi bi-printer"></i> ชำระเงิน & ออกใบเสร็จ
              </button>
            </template>

            <template v-else>
              <button @click="submitTablePosOrder" :disabled="cart.items.length === 0" class="btn btn-primary w-100 fw-bold">
                <i class="bi bi-send"></i> ส่งออเดอร์เพิ่มเข้าครัว ({{ selectedTable?.table_code }})
              </button>
            </template>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import axios from 'axios'
import { useCartStore } from '../stores/cart.store'
import { useAuthStore } from '../stores/auth.store'

const API_URL = import.meta.env.VITE_API_URL || `http://localhost:5000/api`
const cart = useCartStore()
const auth = useAuthStore()

const tables = ref([])
const products = ref([])
const categories = ref([])
const selectedCat = ref('')
const mode = ref('walkin')
const selectedTable = ref(null)
const tableOrders = ref([])
const paymentMethod = ref('cash')
const cashReceived = ref(0)

const filteredProducts = computed(() => {
  if (!selectedCat.value) return products.value
  return products.value.filter(p => p.category_id === selectedCat.value)
})

const loadAll = async () => {
  const [tRes, mRes] = await Promise.all([
    axios.get(`${API_URL}/tables`),
    axios.get(`${API_URL}/menu`)
  ])
  tables.value = tRes.data
  products.value = mRes.data.products
  categories.value = mRes.data.categories
  if (selectedTable.value) {
    selectedTable.value = tables.value.find(t => t.table_code === selectedTable.value.table_code)
    if (selectedTable.value?.active_session_code) {
      const oRes = await axios.get(`${API_URL}/orders/session/${selectedTable.value.active_session_code}`)
      tableOrders.value = oRes.data
    } else {
      tableOrders.value = []
    }
  }
}

const selectMode = async (newMode, table) => {
  mode.value = newMode
  selectedTable.value = table
  if (table?.active_session_code) {
    const oRes = await axios.get(`${API_URL}/orders/session/${table.active_session_code}`)
    tableOrders.value = oRes.data
  } else {
    tableOrders.value = []
  }
}

const openTableFromPos = async () => {
  await axios.post(`${API_URL}/tables/${selectedTable.value.table_code}/open`, {}, auth.authHeader)
  await loadAll()
}

const submitWalkinPos = async () => {
  const res = await axios.post(`${API_URL}/orders`, {
    items: cart.items,
    order_source: 'pos_walkin',
    is_paid_immediately: true,
    payment_method: 'cash'
  }, auth.authHeader)
  alert(`ชำระเงินสำเร็จ! เลขที่ใบเสร็จ: ${res.data.order_number}\nเงินทอน: ฿${Math.max(0, cashReceived.value - cart.totalPrice).toFixed(2)}`)
  cart.clearCart()
  cashReceived.value = 0
  loadAll()
}

const submitTablePosOrder = async () => {
  // ถ้าโต๊ะยังว่าง ให้เปิดโต๊ะสร้าง session_code อัตโนมัติก่อนสั่ง
  if (!selectedTable.value.active_session_code) {
    await axios.post(`${API_URL}/tables/${selectedTable.value.table_code}/open`, {}, auth.authHeader)
    await loadAll()
  }
  await axios.post(`${API_URL}/orders`, {
    items: cart.items,
    table_code: selectedTable.value.table_code,
    session_code: selectedTable.value.active_session_code,
    order_source: 'qr_table',
    is_paid_immediately: false
  }, auth.authHeader)
  alert(`ส่งออเดอร์เข้าครัวสำหรับ ${selectedTable.value.table_name} แล้ว`)
  cart.clearCart()
  loadAll()
}

const checkoutTable = async () => {
  if (!confirm(`ยืนยันรับชำระเงินและปิดโต๊ะ ${selectedTable.value.table_name}? (QR Code รอบนี้จะหมดอายุทันที)`)) return
  await axios.post(`${API_URL}/tables/${selectedTable.value.table_code}/checkout`, {
    payment_method: paymentMethod.value
  }, auth.authHeader)
  alert('ปิดบิลเรียบร้อยแล้ว!')
  loadAll()
}

const tableBtnClass = (s) => ({
  available: 'btn-outline-success',
  occupied: 'btn-warning text-dark',
  billing: 'btn-danger text-white'
}[s] || 'btn-outline-secondary')

onMounted(loadAll)
</script>