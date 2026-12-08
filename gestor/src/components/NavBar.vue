<script setup>
/* =============================================
   NavBar — header de todas las páginas.
   Sale del <header class="site-header"> repetido en cada HTML legacy.
   tipo: 'candidato' | 'empresa' | 'publico'
   ============================================= */
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import logo from '@/assets/img/LOGO-ULEAM-HORIZONTAL.png'

defineProps({
  tipo: { type: String, default: 'publico' },
})

const auth = useAuthStore()
const router = useRouter()
const abierto = ref(false)
const menu = ref(null)

function cerrarSesion() {
  auth.logout()
  abierto.value = false
  router.push('/login')
}

/* Cierra el dropdown al hacer clic fuera (antes: toggleDropdown en validaciones.js) */
function clicFuera(e) {
  if (menu.value && !menu.value.contains(e.target)) abierto.value = false
}
onMounted(() => document.addEventListener('click', clicFuera))
onBeforeUnmount(() => document.removeEventListener('click', clicFuera))
</script>

<template>
  <header class="site-header">
    <RouterLink to="/" class="logo">
      <img :src="logo" alt="ULEAM" style="width:150px;">
    </RouterLink>

    <!-- Candidato -->
    <nav v-if="tipo === 'candidato'" class="nav-principal">
      <RouterLink to="/ofertas" active-class="activo">Buscar ofertas</RouterLink>
      <RouterLink to="/postulaciones" active-class="activo">Mis postulaciones</RouterLink>
      <div ref="menu" class="perfil-menu">
        <button class="btn-perfil" @click="abierto = !abierto">Mi perfil</button>
        <div class="dropdown" :class="{ abierto }">
          <RouterLink to="/perfil" @click="abierto = false">Datos personales</RouterLink>
          <a href="#" @click.prevent="cerrarSesion">Cerrar sesión</a>
        </div>
      </div>
    </nav>

    <!-- Empresa -->
    <nav v-else-if="tipo === 'empresa'" class="nav-principal">
      <RouterLink to="/empresa" active-class="activo" exact-active-class="activo">Panel de control</RouterLink>
      <RouterLink to="/empresa/candidatos" active-class="activo">Candidatos</RouterLink>
      <div ref="menu" class="perfil-menu">
        <button class="btn-perfil" @click="abierto = !abierto">Empresa</button>
        <div class="dropdown" :class="{ abierto }">
          <RouterLink to="/empresa/perfil" @click="abierto = false">Perfil de empresa</RouterLink>
          <a href="#" @click.prevent="cerrarSesion">Cerrar sesión</a>
        </div>
      </div>
    </nav>

    <!-- Público (landing, login, registro) -->
    <nav v-else class="nav-principal">
      <RouterLink to="/login" class="btn-ingresar">Ingresar</RouterLink>
      <RouterLink to="/tipo-usuario" class="btn-crear">Crear cuenta</RouterLink>
    </nav>
  </header>
</template>
