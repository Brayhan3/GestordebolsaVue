<script setup>
/* =============================================
   OfertaCard — oferta en el buscador (IndexView)
   Legacy: htmlTarjeta() y htmlItem() en public/legacy/js/index.js

   oferta     → objeto de stores/ofertas.js
   variante   → 'tarjeta' (recomendadas) | 'lista' (explora más)
   dias       → días desde la publicación (ofertas.diasPublicada)
   postulada  → muestra "Ya postulaste" en lugar del botón
   ============================================= */
import { computed } from 'vue'

const props = defineProps({
  oferta: { type: Object, required: true },
  variante: { type: String, default: 'lista' },
  dias: { type: Number, default: 0 },
  postulada: { type: Boolean, default: false },
})

const textoDias = computed(() =>
  props.dias === 0 ? 'Hoy' : props.dias === 1 ? 'Hace 1 día' : `Hace ${props.dias} días`,
)
const ruta = computed(() => ({ name: 'oferta', params: { id: props.oferta.id } }))
</script>

<template>
  <!-- ── Tarjeta (recomendadas) ── -->
  <article v-if="variante === 'tarjeta'" class="tarjeta-oferta">
    <div class="tarjeta-header">
      <div class="tarjeta-avatar">{{ oferta.iniciales }}</div>
      <div class="tarjeta-titulo-wrap">
        <div class="tarjeta-titulo">{{ oferta.titulo }}</div>
        <div class="tarjeta-empresa">{{ oferta.empresa }}</div>
      </div>
    </div>
    <div class="tarjeta-meta">
      <span>📍 {{ oferta.ubicacion }}</span>
      <span>🏢 {{ oferta.modalidad }}</span>
      <span>⏱ {{ oferta.jornada }}</span>
    </div>
    <div class="tarjeta-desc">{{ oferta.descripcion }}</div>
    <div v-if="oferta.etiquetas?.length" class="tarjeta-etiquetas">
      <span v-for="e in oferta.etiquetas" :key="e" class="etiqueta">{{ e }}</span>
    </div>
    <div class="tarjeta-footer">
      <div class="tarjeta-salario">
        {{ oferta.salario }}
        <small>Sueldo aproximado</small>
      </div>
      <span v-if="postulada" class="badge badge-enviada">✓ Ya postulaste</span>
      <RouterLink v-else :to="ruta" class="btn-ver">Ver detalle / Postular</RouterLink>
    </div>
  </article>

  <!-- ── Ítem de lista (explora más) ── -->
  <article v-else class="oferta-item">
    <div class="oferta-item-left">
      <div class="tarjeta-avatar">{{ oferta.iniciales }}</div>
      <div class="oferta-item-info">
        <div class="oferta-item-titulo">{{ oferta.titulo }}</div>
        <div class="oferta-item-empresa">{{ oferta.empresa }}</div>
        <div class="oferta-item-meta">
          <span>📍 {{ oferta.ubicacion }}</span>
          <span>🏢 {{ oferta.modalidad }}</span>
          <span>⏱ {{ oferta.jornada }}</span>
        </div>
        <div class="oferta-item-desc">{{ oferta.descripcion }}</div>
        <div v-if="oferta.etiquetas?.length" class="tarjeta-etiquetas" style="margin-top:0.4rem">
          <span v-for="e in oferta.etiquetas" :key="e" class="etiqueta">{{ e }}</span>
        </div>
      </div>
    </div>
    <div class="oferta-item-right">
      <div class="tarjeta-salario" style="text-align:right">
        {{ oferta.salario }}
        <small>Sueldo aproximado</small>
      </div>
      <RouterLink :to="ruta" class="btn-ver">{{ postulada ? 'Ver detalle' : 'Ver detalle / Postular' }}</RouterLink>
      <span v-if="postulada" class="badge badge-enviada">✓ Ya postulaste</span>
      <span class="oferta-item-dias">{{ textoDias }}</span>
    </div>
  </article>
</template>

<style scoped>
/* En celular el ítem de lista pasa a una columna */
@media (max-width: 600px) {
  .oferta-item { flex-direction: column; gap: 0.75rem; }
  .oferta-item-right { align-items: flex-start; }
  .oferta-item-right .tarjeta-salario { text-align: left !important; }
}
</style>