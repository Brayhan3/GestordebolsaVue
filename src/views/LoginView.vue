<script setup>
/* =============================================
   LoginView — Iniciar sesión
   Ruta: /login
   Conectado a stores/auth.js → auth.login(correo, clave)
   Legacy: public/legacy/html/login.html + validarLogin()
   ============================================= */
import InputClave from '@/components/InputClave.vue'
import { reactive, ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useValidaciones } from '@/composables/useValidaciones'

const auth = useAuthStore()
const router = useRouter()
const route = useRoute()
const { errores, validar } = useValidaciones()

/* ?correo=... lo envía la pantalla de confirmación de registro */
const form = reactive({ correo: typeof route.query.correo === 'string' ? route.query.correo : '', password: '' })
const mensajeError = ref('')

/* Solo acepta rutas internas ("/algo"), nunca URLs externas */
function destinoSeguro(ruta) {
  return typeof ruta === 'string' && ruta.startsWith('/') && !ruta.startsWith('//') ? ruta : null
}

onMounted(() => {
  /* Si ya hay sesión, no tiene sentido ver el login */
  if (auth.estaAutenticado) router.replace(auth.rutaInicio)
})

async function entrar() {
  mensajeError.value = ''
  if (!validar(form, { correo: 'correo', password: 'requerido' })) return

  try {
    await auth.login(form.correo, form.password)
    /* El guard del router corrige la ruta si el rol no corresponde */
    router.push(destinoSeguro(route.query.redirect) || auth.rutaInicio)
  } catch (e) {
    mensajeError.value = e.message
  }
}
</script>

<template>
  <div class="main-content">
    <div style="width:100%; max-width:420px;">
      <div class="card">
        <h1 class="card-title">Bienvenido a la Bolsa de Empleos de la ULEAM</h1>

        <form novalidate @submit.prevent="entrar">
          <div v-if="mensajeError" class="aviso error activo" role="alert">{{ mensajeError }}</div>

          <div class="form-group" :class="{ error: errores.correo }">
            <label for="correo">Correo electrónico</label>
            <input id="correo" v-model="form.correo" type="email" autocomplete="username" placeholder="nombre@uleam.edu.ec" />
            <span class="error-msg">Ingresa un correo válido.</span>
          </div>

          <div class="form-group" :class="{ error: errores.password }">
            <label for="password">Contraseña</label>
            <InputClave id="password" v-model="form.password" autocomplete="current-password" placeholder="••••••••••••" />
            <span class="error-msg">La contraseña no puede estar vacía.</span>
          </div>

          <button type="submit" class="btn btn-primary" :disabled="auth.cargando"
                  style="width:100%; justify-content:center; margin-bottom:1.25rem;">
            {{ auth.cargando ? 'Ingresando…' : 'Iniciar sesión' }}
          </button>
        </form>       

        <p class="login-registro">¿No tienes cuenta? <RouterLink to="/tipo-usuario">Regístrate</RouterLink></p>
      </div>

      <p class="ayuda mt-2">¿Necesitas ayuda? <a href="#">Contactar a soporte</a></p>
    </div>
  </div>
</template>