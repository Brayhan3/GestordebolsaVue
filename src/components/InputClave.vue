<script setup>
/* =============================================
   InputClave — campo de contraseña con botón para mostrar/ocultar
   Uso (dentro de un .form-group, con su <label for="...">):
     <InputClave id="clave" v-model="form.clave" autocomplete="new-password" placeholder="..." />
   Cualquier atributo (id, autocomplete, placeholder, maxlength…) pasa al <input>.
   ============================================= */
import { ref } from 'vue'

defineOptions({ inheritAttrs: false })
const modelo = defineModel({ type: String, default: '' })
const visible = ref(false)
</script>

<template>
  <div class="campo-clave">
    <input v-bind="$attrs" v-model="modelo" :type="visible ? 'text' : 'password'" />
    <button
      type="button"
      class="campo-clave-ver"
      :aria-label="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      :aria-pressed="visible"
      :title="visible ? 'Ocultar contraseña' : 'Mostrar contraseña'"
      @click="visible = !visible"
    >
      <!-- ojo abierto: la contraseña está oculta, pulsa para mostrarla -->
      <svg v-if="!visible" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
      <!-- ojo tachado: la contraseña está visible, pulsa para ocultarla -->
      <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a19.8 19.8 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A10.9 10.9 0 0 1 12 5c7 0 11 7 11 7a19.9 19.9 0 0 1-3.17 4.19" />
        <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
        <path d="M1 1l22 22" />
      </svg>
    </button>
  </div>
</template>

<style scoped>
.campo-clave { position: relative; display: flex; }
.campo-clave input { width: 100%; padding-right: 2.75rem; }
.campo-clave-ver {
  position: absolute; top: 50%; right: 0.35rem; transform: translateY(-50%);
  width: 2rem; height: 2rem; padding: 0;
  display: flex; align-items: center; justify-content: center;
  background: none; border: none; border-radius: 6px; cursor: pointer;
  color: var(--texto-suave);
}
.campo-clave-ver:hover { color: var(--texto); }
.campo-clave-ver:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }
.campo-clave-ver svg { width: 1.15rem; height: 1.15rem; }
</style>
