import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'
import PosView from '../views/PosView.vue'
import TablesQrView from '../views/TablesQrView.vue'
import CustomerQrOrderView from '../views/CustomerQrOrderView.vue'
import CustomerHomeView from '../views/CustomerHomeView.vue'
import KitchenOrdersView from '../views/KitchenOrdersView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'

const routes = [
  { path: '/', redirect: '/login' },
  { path: '/login', name: 'Login', component: LoginView },
  // หน้าลูกค้าสแกน QR Code ที่โต๊ะ (ไม่ต้องล็อกอิน)
  { path: '/order/session/:sessionCode', name: 'CustomerQrOrder', component: CustomerQrOrderView },
  // หน้าสั่งอาหารออนไลน์สำหรับสมาชิกที่สมัครและล็อกอินเข้ามา
  { path: '/customer', name: 'CustomerHome', component: CustomerHomeView, meta: { requiresAuth: true } },
  // หน้าจัดการโต๊ะและพิมพ์ QR Code
  { path: '/tables', name: 'TablesQr', component: TablesQrView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  // หน้า POS แคชเชียร์หน้าร้าน & เช็กบิล
  { path: '/pos', name: 'POS', component: PosView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  // หน้าจอครัว KDS
  { path: '/kitchen', name: 'Kitchen', component: KitchenOrdersView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  // หน้าจัดการเมนูและสิทธิ์ผู้ใช้
  { path: '/admin', name: 'Admin', component: AdminView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin'] } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return next('/login')
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) {
    return next(auth.role === 'customer' ? '/customer' : '/login')
  }
  next()
})

export default router