<script setup>
/* =============================================
   LoginView — Iniciar sesión
   Ruta: /login
   PENDIENTE DE MIGRAR. Versión actual (funciona en /legacy):
   - Plantilla: public/legacy/html/login.html
   - Lógica:   public/legacy/js/validaciones.js
   ============================================= */

import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()

/* Temporal: reemplazar por auth.login(correo, clave) con Supabase */
function entrar(rol) {
  auth.loginDemo(rol)
  router.push(route.query.redirect || (rol === 'empresa' ? '/empresa' : '/ofertas'))
}
</script>

<template>
  <section class="vista-pendiente">
    <p class="eyebrow">Vista pendiente de migrar</p>
    <h1 class="page-title">Iniciar sesión</h1>
    <p>
      Esta vista todavía no está en Vue. Mientras tanto puedes ver la versión actual en
      <a href="/legacy/html/login.html" target="_blank">/legacy/html/login.html</a>.
    </p>
    <!-- Solo para desarrollo: entrar sin backend y poder recorrer las rutas protegidas -->
    <div class="demo-login">
      <button class="btn btn-primary" @click="entrar('candidato')">Entrar como candidato (demo)</button>
      <button class="btn btn-secondary" @click="entrar('empresa')">Entrar como empresa (demo)</button>
    </div>
  </section>
</template>
