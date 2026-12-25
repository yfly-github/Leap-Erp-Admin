import { defineStore } from 'pinia'
import { ref } from 'vue'
import { clearAuthToken, getAuthToken, setAuthToken } from '../api/request'
import { fetchStores } from '../api/wb'

export const useAuthStore = defineStore('auth', () => {
  const authenticated = ref(Boolean(getAuthToken()))

  async function login(password: string) {
    setAuthToken(password)

    try {
      await fetchStores()
      authenticated.value = true
    } catch (error) {
      logout()
      throw error
    }
  }

  function logout() {
    clearAuthToken()
    authenticated.value = false
  }

  return { authenticated, login, logout }
})
