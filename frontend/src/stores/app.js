import { defineStore } from 'pinia'
import axios from 'axios'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'

export const useAppStore = defineStore('app', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('food_user')) || null,
    token: localStorage.getItem('food_token') || null,
    cart: []
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    isStaffOrAbove: (state) => ['SuperAdmin', 'Admin', 'staff'].includes(state.user?.role),
    isAdminOrAbove: (state) => ['SuperAdmin', 'Admin'].includes(state.user?.role),
    cartTotal: (state) => state.cart.reduce((sum, item) => sum + (Number(item.price) * item.quantity), 0),
    cartCount: (state) => state.cart.reduce((sum, item) => sum + item.quantity, 0)
  },
  actions: {
    async login(username, password) {
      const res = await axios.post(`${API_URL}/auth/login`, { username, password })
      this.token = res.data.token
      this.user = res.data.user
      localStorage.setItem('food_token', this.token)
      localStorage.setItem('food_user', JSON.stringify(this.user))
    },
    logout() {
      this.token = null
      this.user = null
      this.cart = []
      localStorage.removeItem('food_token')
      localStorage.removeItem('food_user')
    },
    addToCart(menu, optionNote = 'ปกติ') {
      const existing = this.cart.find(i => i.id === menu.id && i.option_note === optionNote)
      if (existing) {
        existing.quantity += 1
      } else {
        this.cart.push({ ...menu, quantity: 1, option_note: optionNote })
      }
    },
    removeFromCart(index) {
      this.cart.splice(index, 1)
    },
    clearCart() {
      this.cart = []
    }
  }
})
