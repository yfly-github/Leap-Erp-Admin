import { defineStore } from 'pinia'
import { ref } from 'vue'
import { AUTH_STORAGE_KEY } from '../api/request'
import { fetchStores } from '../api/wb'

export const useAuthStore = defineStore('auth', () => {
  const authenticated = ref(Boolean(sessionStorage.getItem(AUTH_STORAGE_KEY)))

  async function login(password: string) {
    sessionStorage.setItem(AUTH_STORAGE_KEY, password)

    try {
      await fetchStores()
      authenticated.value = true
    } catch (error) {
      logout()
      throw error
    }
  }

  function logout() {
    sessionStorage.removeItem(AUTH_STORAGE_KEY)
    authenticated.value = false
  }

  return { authenticated, login, logout }
})
