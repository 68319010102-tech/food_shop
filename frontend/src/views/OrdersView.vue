<script setup>
import { ref, onMounted } from 'vue'
import axios from 'axios'
import { useAuthStore } from '../stores/auth'

const auth = useAuthStore()
const orders = ref([])

const statusMap = {
  pending: { label: 'รอยืนยัน', class: 'bg-secondary' },
  cooking: { label: 'กำลังปรุงอาหาร', class: 'bg-warning text-dark' },
  delivering: { label: 'กำลังจัดส่ง', class: 'bg-info text-dark' },
  completed: { label: 'สำเร็จแล้ว', class: 'bg-success' },
  cancelled: { label: 'ยกเลิก', class: 'bg-danger' }
}

const fetchOrders = async () => {
  const res = await axios.get('http://localhost:3000/api/orders', {
    headers: { Authorization: `Bearer ${auth.token}` }
  })
  orders.value = res.data
}

const updateStatus = async (id, status) => {
  await axios.patch(`http://localhost:3000/api/orders/${id}/status`, { status }, {
    headers: { Authorization: `Bearer ${auth.token}` }
  })
  fetchOrders()
}

onMounted(fetchOrders)
</script>

<template>
  <h4 class="fw-bold mb-3"><i class="bi bi-receipt-cutoff me-2"></i>รายการสั่งซื้ออาหาร</h4>
  <div v-if="orders.length === 0" class="alert alert-light border">ยังไม่มีประวัติการสั่งซื้อ</div>
  <div class="card shadow-sm border-0 mb-3" v-for="order in orders" :key="order.id">
    <div class="card-header bg-white d-flex justify-content-between align-items-center">
      <div>
        <span class="fw-bold">ออเดอร์ #{{ order.id }}</span>
        <span class="text-muted small ms-2">โดย: {{ order.full_name }} ({{ order.phone }})</span>
      </div>
      <span class="badge" :class="statusMap[order.status]?.class">{{ statusMap[order.status]?.label }}</span>
    </div>
    <div class="card-body">
      <ul class="mb-2">
        <li v-for="item in order.items" :key="item.id">
          {{ item.name }} x {{ item.quantity }} (฿{{ item.price * item.quantity }})
        </li>
      </ul>
      <p class="small text-muted mb-1"><strong>ที่อยู่จัดส่ง:</strong> {{ order.delivery_address }}</p>
      <p v-if="order.note" class="small text-danger mb-2"><strong>หมายเหตุ:</strong> {{ order.note }}</p>
      <div class="d-flex justify-content-between align-items-center border-top pt-2">
        <span class="fw-bold text-danger">ยอดรวม: ฿{{ order.total_amount }}</span>
        <div v-if="['SuperAdmin', 'Admin', 'staff'].includes(auth.user?.role)" class="btn-group btn-group-sm">
          <button @click="updateStatus(order.id, 'cooking')" class="btn btn-outline-warning text-dark">ปรุงอาหาร</button>
          <button @click="updateStatus(order.id, 'delivering')" class="btn btn-outline-info text-dark">จัดส่ง</button>
          <button @click="updateStatus(order.id, 'completed')" class="btn btn-outline-success">สำเร็จ</button>
          <button @click="updateStatus(order.id, 'cancelled')" class="btn btn-outline-danger">ยกเลิก</button>
        </div>
      </div>
    </div>
  </div>
</template>
