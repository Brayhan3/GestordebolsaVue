<script setup>
/* Badge de estado de oferta o postulación (antes: claseBadge() en empresa.js) */
import { computed } from 'vue'

const props = defineProps({ estado: { type: String, required: true } })

const CLASES = {
  Activa: 'badge-activa',
  Pausada: 'badge-borrador',
  Cerrada: 'badge-cerrada',
  Enviada: 'badge-enviada',
  'En revisión': 'badge-revision',
  Aceptada: 'badge-aceptada',
  Rechazada: 'badge-rechazada',
}
const clase = computed(() => CLASES[props.estado] || 'badge-enviada')
</script>

<template>
  <span class="badge" :class="clase">{{ estado }}</span>
</template>
