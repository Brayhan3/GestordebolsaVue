<script setup>
/* =============================================
   FilaFormacion — una fila de "Formación y Certificados"
   · Entradas de texto con Fijar / Borrar (si se pasa textoAnadir)
   · Adjuntar archivos reales (validados: formato, 0 B y máx. MAX_MB)
     - Si multiple === false: 1 solo archivo (reemplaza el anterior)
     - Si multiple === true: agrega de a 1 archivo a la vez
   v-model:items    → [{ texto, fijado }]
   v-model:archivos → [File]
   ============================================= */
import { ref } from 'vue'
import {
  ACEPTA_DOCS, MAX_ARCHIVOS, formatearTamano, validarArchivo, verArchivo,
} from '@/composables/useArchivos'

const props = defineProps({
  titulo: String,
  vacio: String,
  placeholder: { type: String, default: 'Escribe aquí...' },
  textoAnadir: String,                       // si falta, la fila solo adjunta archivos
  accept: { type: String, default: ACEPTA_DOCS },
  multiple: { type: Boolean, default: true },
  icono: { type: Array, default: () => [] }, // fragmentos SVG
})

const items = defineModel('items', { default: () => [] })
const archivos = defineModel('archivos', { default: () => [] })

const entrada = ref(null)
const error = ref('')

function parpadear(it) {
  it.error = true
  setTimeout(() => { it.error = false }, 1500)
}

function anadir() {
  const ultimo = items.value[items.value.length - 1]
  if (ultimo && ultimo.texto.trim().length <= 2) return parpadear(ultimo)
  items.value.push({ texto: '', fijado: false, error: false })
}

function fijar(it) {
  if (it.texto.trim().length <= 2) return parpadear(it)
  it.fijado = true
}

function elegir(e) {
  error.value = ''
  const f = e.target.files?.[0] || null
  e.target.value = '' // permite volver a elegir el mismo archivo

  if (!f) return

  const problema = validarArchivo(f, props.accept)
  if (problema) {
    error.value = problema
    return
  }

  // Modo CV / archivo único: siempre 1 archivo a la vez
  if (!props.multiple) {
    archivos.value.splice(0, archivos.value.length, f)
    return
  }

  // Modo certificados / maestrías / títulos: agrega uno a la vez
  if (archivos.value.some((a) => a.name === f.name && a.size === f.size)) {
    error.value = `"${f.name}" ya está adjuntado.`
    return
  }
  if (archivos.value.length >= MAX_ARCHIVOS) {
    error.value = `Máximo ${MAX_ARCHIVOS} archivos en esta sección.`
    return
  }

  archivos.value.push(f)
}
</script>

<template>
  <div class="formacion-fila">
    <svg class="formacion-icono" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" v-html="icono.join('')" />

    <!-- Cabecera: título a la izquierda, botones a la derecha (se apilan si no caben) -->
    <div class="ff-cabecera">
      <div class="ff-titulo">
        <strong>{{ titulo }}</strong>
        <span v-if="!items.length && !archivos.length">{{ vacio }}</span>
      </div>

      <div class="ff-acciones">
        <button v-if="textoAnadir" type="button" class="btn-sm" @click="anadir">+ {{ textoAnadir }}</button>
        <button type="button" class="btn-sm" @click="entrada.click()">↑ Adjuntar documento</button>
        <input ref="entrada" type="file" class="input-archivo" :accept="accept" @change="elegir" />
      </div>
    </div>

    <!-- Detalle: ocupa todo el ancho bajo la cabecera, igual en las 4 filas -->
    <div v-if="items.length || archivos.length || error" class="ff-detalle">
      <div v-for="(it, i) in items" :key="i" class="input-inline-fila">
        <input
          v-model="it.texto"
          type="text"
          :readonly="it.fijado"
          :placeholder="placeholder"
          :style="it.error ? 'border-color:#c0392b' : ''"
          @keydown.enter.prevent="fijar(it)"
        />
        <button type="button" class="btn-fijar" :disabled="it.fijado" :style="it.fijado ? 'opacity:.4' : ''" @click="fijar(it)">✓ Fijar</button>
        <button type="button" class="btn-borrar" title="Eliminar este campo" @click="items.splice(i, 1)">✕</button>
      </div>

      <ul v-if="archivos.length" class="lista-archivos">
        <li v-for="(f, i) in archivos" :key="f.name + f.size" class="archivo-item">
          <button type="button" class="archivo-nombre" title="Ver archivo" @click="verArchivo(f)">📎 {{ f.name }}</button>
          <span class="archivo-peso">{{ formatearTamano(f.size) }}</span>
          <button type="button" class="btn-borrar" title="Quitar archivo" @click="archivos.splice(i, 1)">✕</button>
        </li>
      </ul>

      <span v-if="error" class="archivo-error" role="alert">{{ error }}</span>
    </div>
  </div>
</template>

<style scoped>
/* [icono 36px] [contenido]. minmax(0,1fr) evita que el contenido ensanche la tarjeta */
.formacion-fila {
  display: grid;
  grid-template-columns: 36px minmax(0, 1fr);
  column-gap: 0.85rem;
  row-gap: 0.5rem;
  align-items: start;
}
.formacion-icono { grid-row: 1; grid-column: 1; }

.ff-cabecera {
  grid-column: 2;
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-start;
  gap: 0.5rem 0.75rem;
  min-width: 0;
}
.ff-titulo { flex: 1 1 12rem; min-width: 0; }
.ff-titulo strong { display: block; font-size: 0.9rem; }
.ff-titulo span { font-size: 0.8rem; color: var(--texto-suave); }

.ff-acciones {
  display: flex;
  flex-wrap: wrap;
  flex-direction: row;      /* anula el "column" del @media global */
  justify-content: flex-end;
  gap: 0.5rem;
  margin-left: auto;        /* siguen pegados a la derecha si bajan de línea */
  max-width: 100%;
}

.ff-detalle { grid-column: 2; min-width: 0; }
.input-inline-fila input { min-width: 0; }

.lista-archivos { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.3rem; }
.input-inline-fila + .lista-archivos { margin-top: 0.5rem; }
.archivo-item {
  display: flex; align-items: center; gap: 0.5rem; min-width: 0;
  background: #f7f7f7; border: 1px solid var(--borde); border-radius: var(--radio);
  padding: 0.3rem 0.5rem 0.3rem 0.6rem; font-size: 0.82rem;
}
.archivo-nombre {
  flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  background: none; border: none; padding: 0; text-align: left;
  font: inherit; color: var(--texto); cursor: pointer;
}
.archivo-nombre:hover { color: var(--rojo); }
.archivo-peso { flex-shrink: 0; font-size: 0.8rem; color: var(--texto-suave); }
.archivo-error { display: block; margin-top: 0.4rem; font-size: 0.78rem; color: #c0392b; }
</style>