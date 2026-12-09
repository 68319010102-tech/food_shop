<template>
  <div class="row justify-content-center mt-5">
    <div class="col-md-4">
      <div class="card shadow border-0">
        <div class="card-body p-4">
          <h4 class="text-center fw-bold mb-3"><i class="bi bi-shop text-warning"></i> เข้าสู่ระบบร้านอาหาร</h4>
          <div v-if="errorMsg" class="alert alert-danger py-2">{{ errorMsg }}</div>
          <form @submit.prevent="submitForm">
            <div class="mb-3">
              <label class="form-label">ชื่อผู้ใช้งาน</label>
              <input v-model="username" type="text" class="form-control" required />
            </div>
            <div class="mb-3">
              <label class="form-label">รหัสผ่าน</label>
              <input v-model="password" type="password" class="form-control" required />
            </div>
            <button type="submit" class="btn btn-dark w-100 fw-bold">เข้าสู่ระบบ</button>
          </form>
          <hr />
          <div class="small text-muted">
            <div class="mb-1 fw-bold">ล็อกอินด่วนสำหรับทดสอบ (รหัส 123456):</div>
            <div class="d-flex flex-wrap gap-1">
              <button @click="quickLogin('superadmin')" class="btn btn-sm btn-outline-dark">SuperAdmin</button>
              <button @click="quickLogin('admin')" class="btn btn-sm btn-outline-primary">Admin</button>
              <button @click="quickLogin('staff')" class="btn btn-sm btn-outline-success">Staff (POS)</button>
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
import { useRouter } from 'vue-router'

const auth = useAuthStore()
const router = useRouter()
const username = ref('')
const password = ref('')
const errorMsg = ref('')

const quickLogin = (u) => {
  username.value = u
  password.value = '123456'
  submitForm()
}

const submitForm = async () => {
  try {
    await auth.login(username.value, password.value)
    router.push('/pos')
  } catch (err) {
    errorMsg.value = err.response?.data?.message || 'เข้าสู่ระบบไม่สำเร็จ'
  }
}
</script>