import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import { router } from './router'
import { AUTH_STORAGE_KEY } from './api/request'
import { useAuthStore } from './stores/auth'
import './assets/styles/index.css'

const app = createApp(App)
app.use(createPinia())
app.use(router)

window.addEventListener('leap:unauthorized', () => {
  useAuthStore().logout()
  void router.replace('/login')
})

// Keep every open tab in sync: logging out (or in) in one tab applies here
// too, without waiting for the next privileged request to fail with 401.
window.addEventListener('storage', (event) => {
  if (event.key !== AUTH_STORAGE_KEY) return
  const auth = useAuthStore()
  if (event.newValue) {
    auth.authenticated = true
    if (router.currentRoute.value.path === '/login') void router.replace('/stores')
  } else if (auth.authenticated) {
    auth.authenticated = false
    void router.replace('/login')
  }
})

app.mount('#app')
