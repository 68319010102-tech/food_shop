<template>
  <!-- ซ่อน Navbar หลักเมื่ออยู่ในหน้าลูกค้าสแกน QR Code -->
  <nav v-if="!isCustomerQrPage" class="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top no-print">
    <div class="container-fluid px-4">
      <router-link class="navbar-brand fw-bold text-warning" to="/pos">
        <i class="bi bi-pc-display-horizontal me-2"></i>POS & QR Food System
      </router-link>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
        <span class="navbar-toggler-icon"></span>
      </button>
      <div class="collapse navbar-collapse" id="navMenu">
        <ul class="navbar-nav me-auto" v-if="auth.isAuthenticated">
          <li class="nav-item">
            <router-link class="nav-link" to="/pos"><i class="bi bi-calculator"></i> ระบบ POS หน้าร้าน</router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/tables"><i class="bi bi-qr-code"></i> โต๊ะ & พิมพ์ QR Code</router-link>
          </li>
          <li class="nav-item">
            <router-link class="nav-link" to="/kitchen"><i class="bi bi-fire"></i> หน้าจอครัว (KDS)</router-link>
          </li>
          <li class="nav-item" v-if="['Admin', 'SuperAdmin'].includes(auth.role)">
            <router-link class="nav-link" to="/admin"><i class="bi bi-gear"></i> จัดการเมนู & สิทธิ์</router-link>
          </li>
        </ul>

        <div class="d-flex align-items-center gap-2 ms-auto">
          <template v-if="auth.isAuthenticated">
            <span class="badge bg-warning text-dark">
              {{ auth.user.full_name }} ({{ auth.role }})
            </span>
            <button @click="handleLogout" class="btn btn-outline-light btn-sm">ออกจากระบบ</button>
          </template>
          <template v-else>
            <router-link to="/login" class="btn btn-warning btn-sm fw-bold">เข้าสู่ระบบพนักงาน</router-link>
          </template>
        </div>
      </div>
    </div>
  </nav>

  <main :class="isCustomerQrPage ? '' : 'container-fluid px-4 py-3'">
    <router-view />
  </main>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from './stores/auth.store'
import { useRouter, useRoute } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

const isCustomerQrPage = computed(() => route.name === 'CustomerQrOrder')

const handleLogout = () => {
  auth.logout()
  router.push('/login')
}
</script>