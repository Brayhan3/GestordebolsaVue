<script setup>
/* =============================================
   CandidatoCard — tarjeta de un postulante en la lista de la empresa
   Props:  postulacion (de stores/solicitudes.js), tituloOferta, tiempo, deshabilitado
   Emits:  cambiar-estado(estado)  → el padre llama a solicitudes.cambiarEstado
   ============================================= */
import BadgeEstado from '@/components/BadgeEstado.vue'
import { ESTADOS_POSTULACION } from '@/stores/solicitudes'

defineProps({
  postulacion: { type: Object, required: true },
  tituloOferta: { type: String, default: '—' },
  tiempo: { type: String, default: '' },
  deshabilitado: { type: Boolean, default: false },
})
defineEmits(['cambiar-estado'])
</script>

<template>
  <div class="candidato-card">
    <div class="candidato-avatar">{{ postulacion.iniciales }}</div>

    <div class="candidato-info">
      <div class="candidato-nombre">
        <RouterLink :to="{ name: 'empresa-candidato', params: { id: postulacion.id } }">
          {{ postulacion.nombre }}
        </RouterLink>
      </div>
      <div class="candidato-meta">
        <span v-if="postulacion.carrera">🎓 {{ postulacion.carrera }}</span>
        <span>💼 {{ tituloOferta }}</span>
      </div>
      <div v-if="postulacion.formacion" class="candidato-formacion">{{ postulacion.formacion }}</div>
    </div>

    <div class="candidato-derecha">
      <span class="candidato-tiempo">{{ tiempo }}</span>
      <BadgeEstado :estado="postulacion.estado" />
      <select
        class="select-estado"
        :value="postulacion.estado"
        :disabled="deshabilitado"
        :aria-label="`Cambiar estado de ${postulacion.nombre}`"
        @change="$emit('cambiar-estado', $event.target.value)"
      >
        <option v-for="e in ESTADOS_POSTULACION" :key="e" :value="e">{{ e }}</option>
      </select>
      <RouterLink
        class="btn-sm-outline"
        :to="{ name: 'empresa-candidato', params: { id: postulacion.id } }"
      >
        Ver perfil
      </RouterLink>
    </div>
  </div>
</template>