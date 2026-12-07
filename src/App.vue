<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import NavBar from '@/components/NavBar.vue'
import SiteFooter from '@/components/SiteFooter.vue'

const route = useRoute()

/* El tipo de menú depende de la ruta: empresa, candidato o público */
const tipoNav = computed(() => {
  if (route.meta.rol === 'empresa') return 'empresa'
  if (route.meta.rol === 'candidato') return 'candidato'
  return 'publico'
})
</script>

<template>
  <!-- Vistas con header/footer propios (ej.: landing) -->
  <RouterView v-if="route.meta.layoutPropio" />

  <template v-else>
    <NavBar :tipo="tipoNav" />
    <main style="flex:1;">
      <RouterView />
    </main>
    <SiteFooter />
  </template>
</template>
