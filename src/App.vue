<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from '@/components/NavBar.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import BotonVolver from '@/components/BotonVolver.vue'

const route = useRoute()

/* El tipo de menú depende de la ruta: empresa, candidato o público */
const tipoNav = computed(() => {
  if (route.meta.rol === 'empresa') return 'empresa'
  if (route.meta.rol === 'candidato') return 'candidato'
  return 'publico'
})

/* Páginas SIN el botón "← Volver" global:
   - inicio de cada rol (no hay a dónde volver)
   - páginas que ya traen su propio "Volver" */
const SIN_VOLVER = new Set([
  'ofertas',                        // inicio del candidato
  'empresa-dashboard',              // inicio de la empresa
  'tipo-usuario',                   // "← Volver a iniciar sesión"
  'registro',                       // "← Volver" en su barra
  'empresa-registro',               // "← Volver" en su barra
  'empresa-registro-confirmacion',  // "Volver al inicio"
  'empresa-oferta-nueva',           // "← Volver" en FormOferta
  'empresa-oferta-editar',          // "← Volver" en FormOferta
  'not-found',                      // "Volver al inicio"
])

const mostrarVolver = computed(() => !SIN_VOLVER.has(route.name))

/* Login sin historial vuelve a la landing */
const fallbackVolver = computed(() => (route.name === 'login' ? '/' : null))
</script>

<template>
  <!-- Vistas con header/footer propios (ej.: landing) -->
  <RouterView v-if="route.meta.layoutPropio" />

  <template v-else>
    <NavBar :tipo="tipoNav" />
    <main style="flex:1;">
      <div v-if="mostrarVolver" class="barra-volver">
        <BotonVolver :fallback="fallbackVolver" />
      </div>
      <RouterView />
    </main>
    <SiteFooter />
  </template>
</template>

<style scoped>
.barra-volver {
  padding: 1rem 2rem 0;
}
@media (max-width: 700px) {
  .barra-volver { padding: 0.75rem 1rem 0; }
}
</style>