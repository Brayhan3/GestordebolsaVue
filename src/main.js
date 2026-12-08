import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from '@/stores/auth'
import './assets/style_global.css'

const app = createApp(App)

app.use(createPinia())

/* Primero se restaura la sesión de Supabase; después se monta el router,
   para que los guards ya sepan quién es el usuario. */
useAuthStore()
  .iniciar()
  .catch((e) => console.error('[auth] No se pudo restaurar la sesión:', e))
  .finally(() => {
    app.use(router)
    app.mount('#app')
  })