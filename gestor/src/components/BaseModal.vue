<script setup>
/* =============================================
   BaseModal — reemplaza abrirModal / cerrarModal / cerrarSiEsFondo
   de validaciones.js.
   Uso: <BaseModal v-model="mostrar" titulo="¡Listo!"> ... </BaseModal>
   ============================================= */
defineProps({
  titulo: { type: String, default: '' },
})
const abierto = defineModel({ type: Boolean, default: false })
</script>

<template>
  <div class="modal-overlay" :class="{ activo: abierto }" @click.self="abierto = false">
    <div class="modal">
      <button class="modal-cerrar" aria-label="Cerrar" @click="abierto = false">✕</button>
      <div v-if="titulo" class="modal-titulo">{{ titulo }}</div>
      <div class="modal-msg"><slot /></div>
      <div class="modal-acciones"><slot name="acciones" /></div>
    </div>
  </div>
</template>
