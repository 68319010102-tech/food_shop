<template>
  <div>
    <!-- แถบควบคุมด้านบนของ KDS -->
    <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 bg-white p-3 rounded shadow-sm">
      <div class="d-flex align-items-center gap-2">
        <h4 class="fw-bold mb-0"><i class="bi bi-fire text-danger"></i> หน้าจอ KDS</h4>
        <span class="badge bg-success"><i class="bi bi-arrow-repeat"></i> อัตโนมัติ 5 วิ</span>
      </div>

      <!-- ตัวกรองแยกโซน: ทั้งหมด / ครัวอาหาร / บาร์น้ำ -->
      <div class="btn-group">
        <button @click="stationFilter = 'all'" class="btn btn-sm fw-bold"
                :class="stationFilter === 'all' ? 'btn-dark' : 'btn-outline-dark'">
          <i class="bi bi-grid-fill"></i> ทุกโซน ({{ stationCounts.all }})
        </button>
        <button @click="stationFilter = 'food'" class="btn btn-sm fw-bold"
                :class="stationFilter === 'food' ? 'btn-danger' : 'btn-outline-danger'">
          <i class="bi bi-egg-fried"></i> ครัวอาหาร ({{ stationCounts.food }})
        </button>
        <button @click="stationFilter = 'drink'" class="btn btn-sm fw-bold"
                :class="stationFilter === 'drink' ? 'btn-info text-white' : 'btn-outline-info'">
          <i class="bi bi-cup-straw"></i> บาร์น้ำ / เครื่องดื่ม ({{ stationCounts.drink }})
        </button>
      </div>

      <!-- แท็บกรองสถานะ -->
      <div class="btn-group">
        <button @click="filterTab = 'active'" class="btn btn-sm fw-bold"
                :class="filterTab === 'active' ? 'btn-primary' : 'btn-outline-primary'">
          กำลังทำ ({{ activeCount }})
        </button>
        <button @click="filterTab = 'completed'" class="btn btn-sm fw-bold"
                :class="filterTab === 'completed' ? 'btn-secondary' : 'btn-outline-secondary'">
          เสร็จแล้ว ({{ doneCount }})
        </button>
      </div>

      <!-- ปุ่มเปิด/ปิดเสียงแจ้งเตือน -->
      <div class="d-flex gap-2">
        <button @click="toggleSound" class="btn btn-sm" :class="soundEnabled ? 'btn-warning fw-bold' : 'btn-outline-secondary'">
          <i class="bi" :class="soundEnabled ? 'bi-volume-up-fill' : 'bi-volume-mute-fill'"></i>
          {{ soundEnabled ? 'เสียงเตือน: เปิด' : 'เสียงเตือน: ปิด' }}
        </button>
        <button @click="loadOrders" class="btn btn-outline-dark btn-sm">
          <i class="bi bi-arrow-clockwise"></i>
        </button>
      </div>
    </div>

    <!-- แถบแจ้งเตือนโซนที่กำลังดูอยู่ -->
    <div v-if="stationFilter !== 'all'" class="alert py-2 px-3 mb-3 d-flex align-items-center gap-2 fw-bold"
         :class="stationFilter === 'food' ? 'alert-danger' : 'alert-info'">
      <i class="bi" :class="stationFilter === 'food' ? 'bi-egg-fried' : 'bi-cup-straw'"></i>
      <span>
        กำลังแสดงเฉพาะรายการของ: {{ stationFilter === 'food' ? 'โซนครัว (อาหารจานเดียว / กับข้าว / ของหวาน)' : 'โซนบาร์น้ำ (เครื่องดื่ม)' }}
      </span>
    </div>

    <div v-if="filteredOrders.length === 0" class="alert alert-light text-center py-5 shadow-sm border">
      <i class="bi bi-check2-circle fs-1 text-success d-block mb-2"></i>
      <h5 class="text-muted">ไม่มีรายการในโซนและสถานะที่เลือก</h5>
    </div>

    <!-- รายการออเดอร์แบบ Ticket Card -->
    <div class="row g-3">
      <div class="col-xl-3 col-lg-4 col-md-6" v-for="o in filteredOrders" :key="o.id">
        <div class="card shadow-sm h-100 border-2" :class="cardBorderClass(o)">
          <div class="card-header d-flex justify-content-between align-items-center" :class="headerColorClass(o)">
            <div>
              <div class="fw-bold fs-6">
                {{ o.table_code ? `โต๊ะ ${o.table_code}` : 'หน้าร้าน (Walk-in)' }}
              </div>
              <small class="opacity-75">
                #{{ o.order_number }} {{ o.session_code ? `(${o.session_code})` : '' }}
              </small>
            </div>
            <div class="text-end">
              <span class="badge bg-dark d-block mb-1">{{ statusLabel(o.status) }}</span>
              <small class="fw-bold"><i class="bi bi-clock"></i> {{ getElapsedMinutes(o.created_at) }} นาที</small>
            </div>
          </div>

          <div class="card-body d-flex flex-column">
            <div v-if="o.note" class="alert alert-danger py-1 px-2 small fw-bold mb-2">
              <i class="bi bi-exclamation-triangle-fill"></i> หมายเหตุ: {{ o.note }}
            </div>

            <!-- รายการอาหารที่ผ่านการกรองตามโซนแล้ว -->
            <ul class="list-group list-group-flush mb-3 flex-grow-1">
              <li v-for="item in o.filteredItems" :key="item.id"
                  class="list-group-item px-0 py-2 d-flex justify-content-between align-items-center">
                <div>
                  <span class="fw-bold fs-6 d-block">{{ item.product_name }}</span>
                  <span class="badge" :class="isDrinkItem(item) ? 'bg-info text-dark' : 'bg-light text-muted border'">
                    {{ item.category_name || 'ทั่วไป' }}
                  </span>
                </div>
                <span class="badge bg-danger rounded-pill fs-6">x {{ item.quantity }}</span>
              </li>
            </ul>

            <!-- แจ้งเตือนกรณีบิลนี้มีรายการของอีกโซนด้วย -->
            <div v-if="stationFilter !== 'all' && o.items.length > o.filteredItems.length"
                 class="small text-muted mb-2 fst-italic">
              * บิลนี้มีรายการของโซนอื่นอีก {{ o.items.length - o.filteredItems.length }} รายการ
            </div>

            <!-- ปุ่มเปลี่ยนสถานะงานครัว -->
            <div v-if="['pending', 'preparing', 'ready'].includes(o.status)" class="d-grid gap-2 pt-2 border-top">
              <button v-if="o.status === 'pending'" @click="updateStatus(o.id, 'preparing')"
                      class="btn btn-warning fw-bold">
                <i class="bi bi-fire"></i> รับออเดอร์ / เริ่มทำ
              </button>
              <button v-if="o.status === 'preparing'" @click="updateStatus(o.id, 'ready')"
                      class="btn btn-info text-white fw-bold">
                <i class="bi bi-bell-fill"></i> เสร็จแล้ว / พร้อมเสิร์ฟ
              </button>
              <button v-if="['preparing', 'ready'].includes(o.status)" @click="updateStatus(o.id, 'completed')"
                      class="btn btn-success fw-bold">
                <i class="bi bi-check-lg"></i> เสิร์ฟเรียบร้อย
              </button>
              <button @click="cancelOrder(o.id)" class="btn btn-outline-danger btn-sm">
                ยกเลิกออเดอร์
              </button>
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

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const auth = useAuthStore()

const orders = ref([])
const filterTab = ref('active')
const stationFilter = ref('all') // 'all' | 'food' | 'drink'
const soundEnabled = ref(true)
const nowTick = ref(Date.now())
let pollTimer = null
let clockTimer = null
let knownOrderIds = new Set()
let isFirstLoad = true

// ตรวจสอบว่ารายการนี้เป็นเครื่องดื่มหรือไม่ (เช็กจาก category_id === 3 หรือชื่อหมวดหมู่มีคำว่า เครื่องดื่ม/น้ำ/กาแฟ/ชา)
const isDrinkItem = (item) => {
  if (item.category_id === 3) return true
  const catName = (item.category_name || '').toLowerCase()
  return catName.includes('เครื่องดื่ม') || catName.includes('น้ำ') || catName.includes('drink') || catName.includes('beverage')
}

const filterItemsByStation = (items) => {
  if (stationFilter.value === 'drink') return items.filter(i => isDrinkItem(i))
  if (stationFilter.value === 'food') return items.filter(i => !isDrinkItem(i))
  return items
}

const playDingSound = () => {
  if (!soundEnabled.value) return
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15)
    gain.gain.setValueAtTime(0.3, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
  } catch (e) {}
}

const toggleSound = () => {
  soundEnabled.value = !soundEnabled.value
  if (soundEnabled.value) playDingSound()
}

const loadOrders = async () => {
  try {
    const res = await axios.get(`${API_URL}/orders`, auth.authHeader)
    const incoming = res.data

    if (!isFirstLoad) {
      // แจ้งเตือนเสียงเฉพาะเมื่อมีออเดอร์ใหม่ที่ตรงกับโซนที่เปิดหน้าจออยู่
      const hasNewMatching = incoming.some(o => {
        if (o.status !== 'pending' || knownOrderIds.has(o.id)) return false
        return filterItemsByStation(o.items).length > 0
      })
      if (hasNewMatching) playDingSound()
    }
    knownOrderIds = new Set(incoming.map(o => o.id))
    isFirstLoad = false
    orders.value = incoming
  } catch (err) {
    console.error('KDS fetch error:', err)
  }
}

const updateStatus = async (id, status) => {
  await axios.patch(`${API_URL}/orders/${id}/status`, { status }, auth.authHeader)
  loadOrders()
}

const cancelOrder = async (id) => {
  if (!confirm('ยืนยันยกเลิกออเดอร์นี้?')) return
  await updateStatus(id, 'cancelled')
}

// นับจำนวนบิลที่กำลังทำ แยกตามโซน
const stationCounts = computed(() => {
  const activeOrders = orders.value.filter(o => ['pending', 'preparing', 'ready'].includes(o.status))
  return {
    all: activeOrders.length,
    food: activeOrders.filter(o => o.items.some(i => !isDrinkItem(i))).length,
    drink: activeOrders.filter(o => o.items.some(i => isDrinkItem(i))).length
  }
})

const activeCount = computed(() => {
  return orders.value
    .filter(o => ['pending', 'preparing', 'ready'].includes(o.status))
    .filter(o => filterItemsByStation(o.items).length > 0).length
})

const doneCount = computed(() => {
  return orders.value
    .filter(o => ['completed', 'cancelled'].includes(o.status))
    .filter(o => filterItemsByStation(o.items).length > 0).length
})

const filteredOrders = computed(() => {
  const targetStatuses = filterTab.value === 'active'
    ? ['pending', 'preparing', 'ready']
    : ['completed', 'cancelled']

  const list = orders.value
    .filter(o => targetStatuses.includes(o.status))
    .map(o => ({
      ...o,
      filteredItems: filterItemsByStation(o.items)
    }))
    .filter(o => o.filteredItems.length > 0)

  if (filterTab.value === 'active') {
    return list.sort((a, b) => a.id - b.id)
  }
  return list
})

const getElapsedMinutes = (createdAt) => {
  const diff = Math.max(0, nowTick.value - new Date(createdAt).getTime())
  return Math.floor(diff / 60000)
}

const headerColorClass = (o) => {
  if (o.status === 'completed') return 'bg-success text-white'
  if (o.status === 'cancelled') return 'bg-secondary text-white'
  const mins = getElapsedMinutes(o.created_at)
  if (mins >= 20) return 'bg-danger text-white'
  if (mins >= 10) return 'bg-warning text-dark'
  return 'bg-primary text-white'
}

const cardBorderClass = (o) => {
  if (['completed', 'cancelled'].includes(o.status)) return 'border-light opacity-75'
  const mins = getElapsedMinutes(o.created_at)
  if (mins >= 20) return 'border-danger'
  if (mins >= 10) return 'border-warning'
  return 'border-primary'
}

const statusLabel = (s) => ({
  pending: 'ออเดอร์ใหม่!',
  preparing: 'กำลังทำ',
  ready: 'พร้อมเสิร์ฟ',
  completed: 'เสิร์ฟแล้ว',
  cancelled: 'ยกเลิก'
}[s] || s)

onMounted(() => {
  loadOrders()
  pollTimer = setInterval(loadOrders, 5000)
  clockTimer = setInterval(() => { nowTick.value = Date.now() }, 10000)
})

onUnmounted(() => {
  clearInterval(pollTimer)
  clearInterval(clockTimer)
})
</script>