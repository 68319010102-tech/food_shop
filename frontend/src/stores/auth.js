import { defineStore } from 'pinia'
import axios from 'axios'

const API_URL = 'http://localhost:3000/api'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: JSON.parse(localStorage.getItem('user')) || null,
    token: localStorage.getItem('token') || null,
    cart: JSON.parse(localStorage.getItem('cart')) || []
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
    cartCount: (state) => state.cart.reduce((sum, item) => sum + item.quantity, 0),
    cartTotal: (state) => state.cart.reduce((sum, item) => sum + item.price * item.quantity, 0)
  },
  actions: {
    async login(username, password) {
      const res = await axios.post(`${API_URL}/auth/login`, { username, password })
      this.token = res.data.token
      this.user = res.data.user
      localStorage.setItem('token', this.token)
      localStorage.setItem('user', JSON.stringify(this.user))
    },
    async register(payload) {
      await axios.post(`${API_URL}/auth/register`, payload)
    },
    logout() {
      this.token = null
      this.user = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
    },
    addToCart(food) {
      const existing = this.cart.find(i => i.id === food.id)
      if (existing) existing.quantity++
      else this.cart.push({ ...food, quantity: 1 })
      localStorage.setItem('cart', JSON.stringify(this.cart))
    },
    removeFromCart(id) {
      this.cart = this.cart.filter(i => i.id !== id)
      localStorage.setItem('cart', JSON.stringify(this.cart))
    },
    clearCart() {
      this.cart = []
      localStorage.removeItem('cart')
    }
  }
})