import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '../stores/auth.store'
import PosView from '../views/PosView.vue'
import TablesQrView from '../views/TablesQrView.vue'
import CustomerQrOrderView from '../views/CustomerQrOrderView.vue'
import KitchenOrdersView from '../views/KitchenOrdersView.vue'
import AdminView from '../views/AdminView.vue'
import LoginView from '../views/LoginView.vue'

const routes = [
  { path: '/', redirect: '/tables' },
  { path: '/login', name: 'Login', component: LoginView },
  // เปลี่ยน URL สแกน QR เป็นตามรหัส Session / Order ประจำรอบนั้น
  { path: '/order/session/:sessionCode', name: 'CustomerQrOrder', component: CustomerQrOrderView },
  { path: '/tables', name: 'TablesQr', component: TablesQrView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  { path: '/pos', name: 'POS', component: PosView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  { path: '/kitchen', name: 'Kitchen', component: KitchenOrdersView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin', 'staff'] } },
  { path: '/admin', name: 'Admin', component: AdminView, meta: { requiresAuth: true, roles: ['SuperAdmin', 'Admin'] } }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isAuthenticated) return next('/login')
  if (to.meta.roles && !to.meta.roles.includes(auth.role)) return next('/login')
  next()
})

export default router