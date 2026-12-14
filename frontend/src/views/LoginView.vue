<template>
  <div class="row justify-content-center mt-4">
    <div class="col-md-5 col-lg-4">
      <div class="card shadow border-0">
        <div class="card-header bg-white p-0 border-0">
          <div class="btn-group w-100">
            <button @click="switchMode(false)" class="btn py-3 fw-bold rounded-0 rounded-top-start"
                    :class="!isRegister ? 'btn-dark' : 'btn-light text-muted'">
              <i class="bi bi-box-arrow-in-right"></i> {{ lang.t.tabLogin }}
            </button>
            <button @click="switchMode(true)" class="btn py-3 fw-bold rounded-0 rounded-top-end"
                    :class="isRegister ? 'btn-danger' : 'btn-light text-muted'">
              <i class="bi bi-person-plus-fill"></i> {{ lang.t.tabRegister }}
            </button>
          </div>
        </div>

        <div class="card-body p-4">
          <h4 class="text-center fw-bold mb-3">
            <i class="bi" :class="isRegister ? 'bi-person-heart text-danger' : 'bi-shop text-warning'"></i>
            {{ isRegister ? lang.t.registerTitle : lang.t.loginTitle }}
          </h4>

          <div v-if="errorMsg" class="alert alert-danger py-2 small">{{ errorMsg }}</div>

          <form @submit.prevent="submitForm">
            <div class="mb-3" v-if="isRegister">
              <label class="form-label fw-bold small">{{ lang.t.fullNameLabel }}</label>
              <input v-model="full_name" type="text" class="form-control" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-bold small">{{ lang.t.usernameLabel }}</label>
              <input v-model="username" type="text" class="form-control" required />
            </div>
            <div class="mb-3">
              <label class="form-label fw-bold small">{{ lang.t.passwordLabel }}</label>
              <input v-model="password" type="password" class="form-control" required />
            </div>
            <div class="mb-3" v-if="isRegister">
              <label class="form-label fw-bold small">{{ lang.t.confirmPassLabel }}</label>
              <input v-model="confirmPassword" type="password" class="form-control" required />
            </div>

            <button type="submit" class="btn w-100 fw-bold py-2" :class="isRegister ? 'btn-danger' : 'btn-dark'" :disabled="loading">
              {{ loading ? '...' : (isRegister ? lang.t.submitRegister : lang.t.submitLogin) }}
            </button>
          </form>

          <hr />
          <div class="small text-muted">
            <div class="mb-1 fw-bold">Quick Login (Password: 123456):</div>
            <div class="d-flex flex-wrap gap-1">
              <button @click="quickLogin('superadmin')" class="btn btn-sm btn-outline-dark">SuperAdmin</button>
              <button @click="quickLogin('admin')" class="btn btn-sm btn-outline-primary">Admin</button>
              <button @click="quickLogin('staff')" class="btn btn-sm btn-outline-warning text-dark">Staff (POS)</button>
              <button @click="quickLogin('customer')" class="btn btn-sm btn-outline-success">Customer</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useAuthStore } from '../stores/auth.store'
import { useLangStore } from '../stores/lang.store'
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const lang = useLangStore()
const router = useRouter()

const isRegister = ref(false)
const full_name = ref('')
const username = ref('')
const password = ref('')
const confirmPassword = ref('')
const errorMsg = ref('')
const loading = ref(false)

const switchMode = (registerMode) => {
  isRegister.value = registerMode
  errorMsg.value = ''
}

const redirectByRole = (role) => {
  if (role === 'customer') {
    router.push('/customer')
  } else {
    router.push('/pos')
  }
}

const quickLogin = (u) => {
  isRegister.value = false
  username.value = u
  password.value = '123456'
  submitForm()
}

const submitForm = async () => {
  errorMsg.value = ''
  loading.value = true
  try {
    if (isRegister.value) {
      if (password.value !== confirmPassword.value) {
        throw new Error(lang.current === 'th' ? 'รหัสผ่านไม่ตรงกัน' : 'Passwords do not match')
      }
      await auth.register(username.value, password.value, full_name.value)
      await auth.login(username.value, password.value)
      redirectByRole(auth.role)
    } else {
      await auth.login(username.value, password.value)
      redirectByRole(auth.role)
    }
  } catch (err) {
    errorMsg.value = err.response?.data?.message || err.message || 'Error'
  } finally {
    loading.value = false
  }
}
</script>