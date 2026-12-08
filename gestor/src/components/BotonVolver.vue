<script setup>
/* =============================================
   BotonVolver — "← Volver" a la página anterior.
   Si no hay página anterior dentro de la app (enlace abierto
   directo o recarga en una pestaña nueva), va a `fallback`,
   o al inicio del rol si no se indica.
   Uso: <BotonVolver />  ·  <BotonVolver :fallback="{ name: 'login' }" />
   ============================================= */
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const props = defineProps({
  fallback: { type: [String, Object], default: null },
  texto: { type: String, default: 'Volver' },
})

const router = useRouter()
const auth = useAuthStore()

function volver() {
  /* vue-router guarda en history.state.back la ruta anterior de la app */
  if (window.history.state?.back) router.back()
  else router.push(props.fallback ?? (auth.estaAutenticado ? auth.rutaInicio : '/'))
}
</script>

<template>
  <button type="button" class="boton-volver" @click="volver">
    <span aria-hidden="true">←</span> {{ texto }}
  </button>
</template>

<style scoped>
.boton-volver {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: none;
  border: none;
  padding: 0.25rem 0;
  font-family: var(--fuente);
  font-size: 0.85rem;
  color: var(--texto-suave);
  cursor: pointer;
}
.boton-volver:hover { color: var(--rojo); }
.boton-volver:focus-visible { outline: 2px solid var(--rojo); outline-offset: 2px; border-radius: 4px; }
</style>