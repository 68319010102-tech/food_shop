<template>
  <div class="min-vh-100" style="background-color: #fffaf5;">
    <nav v-if="!isCustomerQrPage" class="navbar navbar-expand-lg navbar-dark shadow-sm sticky-top no-print"
         style="background: linear-gradient(90deg, #ff6b00 0%, #ff9900 100%);">
      <div class="container-fluid px-4">
        <router-link class="navbar-brand fw-bold text-white fs-4" :to="auth.role === 'customer' ? '/customer' : '/pos'">
          <i class="bi bi-shop-window me-2"></i>{{ lang.t.shopName }}
        </router-link>
        <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navMenu">
          <span class="navbar-toggler-icon"></span>
        </button>
        <div class="collapse navbar-collapse" id="navMenu">
          <ul class="navbar-nav me-auto" v-if="auth.isAuthenticated">
            <template v-if="['SuperAdmin', 'Admin', 'staff'].includes(auth.role)">
              <li class="nav-item">
                <router-link class="nav-link text-white fw-semibold" to="/pos"><i class="bi bi-calculator"></i> {{ lang.t.navPos }}</router-link>
              </li>
              <li class="nav-item">
                <router-link class="nav-link text-white fw-semibold" to="/tables"><i class="bi bi-qr-code"></i> {{ lang.t.navTables }}</router-link>
              </li>
              <li class="nav-item">
                <router-link class="nav-link text-white fw-semibold" to="/kitchen"><i class="bi bi-fire"></i> {{ lang.t.navKitchen }}</router-link>
              </li>
            </template>

            <li class="nav-item" v-if="['Admin', 'SuperAdmin'].includes(auth.role)">
              <router-link class="nav-link text-white fw-semibold" to="/admin"><i class="bi bi-gear"></i> {{ lang.t.navAdmin }}</router-link>
            </li>

            <li class="nav-item">
              <router-link class="nav-link text-white fw-semibold" to="/customer"><i class="bi bi-bag-heart"></i> {{ lang.t.navOnline }}</router-link>
            </li>
          </ul>

          <div class="d-flex align-items-center gap-2 ms-auto">
            <!-- ปุ่มสลับภาษา ไทย / อังกฤษ -->
            <div class="btn-group btn-group-sm me-1 shadow-sm">
              <button @click="lang.setLang('th')" class="btn fw-bold"
                      :class="lang.current === 'th' ? 'btn-light text-danger' : 'btn-outline-light'">
                TH
              </button>
              <button @click="lang.setLang('en')" class="btn fw-bold"
                      :class="lang.current === 'en' ? 'btn-light text-danger' : 'btn-outline-light'">
                EN
              </button>
            </div>

            <template v-if="auth.isAuthenticated">
              <span class="badge bg-white text-dark py-2 px-3 rounded-pill shadow-sm">
                <i class="bi bi-person-circle text-warning"></i> {{ auth.user.full_name }} ({{ auth.role }})
              </span>
              <button @click="handleLogout" class="btn btn-dark btn-sm rounded-pill px-3 fw-bold">{{ lang.t.logout }}</button>
            </template>
            <template v-else>
              <router-link to="/login" class="btn btn-light text-danger btn-sm rounded-pill px-3 fw-bold shadow-sm">{{ lang.t.loginRegister }}</router-link>
            </template>
          </div>
        </div>
      </div>
    </nav>

    <main :class="isCustomerQrPage ? '' : 'container-fluid px-4 py-3'">
      <router-view />
    </main>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useAuthStore } from './stores/auth.store'
import { useLangStore } from './stores/lang.store'
import { useRouter, useRoute } from 'vue-router'

const auth = useAuthStore()
const lang = useLangStore()
const router = useRouter()
const route = useRoute()

const isCustomerQrPage = computed(() => route.name === 'CustomerQrOrder')

const handleLogout = () => {
  auth.logout()
  router.push('/login')
}
</script>