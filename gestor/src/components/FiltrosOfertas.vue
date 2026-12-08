<script setup>
/* =============================================
   FiltrosOfertas — sidebar de filtros del buscador
   Legacy: <aside class="sidebar"> de index.html + aplicarFiltros()

   v-model → { area: '', modalidad: [], jornada: [], experiencia: [] }
   @limpiar → el padre resetea también texto y ubicación
   ============================================= */
import { OPCIONES_OFERTA } from '@/stores/ofertas'

const filtros = defineModel({ type: Object, required: true })
const emit = defineEmits(['limpiar'])

const GRUPOS = [
  { campo: 'modalidad', titulo: 'Modalidad de trabajo' },
  { campo: 'jornada', titulo: 'Tipo de jornada' },
  { campo: 'experiencia', titulo: 'Experiencia' },
]
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar-header">
      <span>☰ Filtros</span>
      <button type="button" class="btn-limpiar" @click="emit('limpiar')">Limpiar</button>
    </div>

    <div class="filtro-grupo">
      <label for="filtro-area">Área profesional</label>
      <select id="filtro-area" v-model="filtros.area">
        <option value="">Todas las áreas</option>
        <option v-for="a in OPCIONES_OFERTA.area" :key="a" :value="a">{{ a }}</option>
      </select>
    </div>

    <fieldset v-for="g in GRUPOS" :key="g.campo" class="filtro-grupo">
      <legend>{{ g.titulo }}</legend>
      <div class="check-lista">
        <label v-for="op in OPCIONES_OFERTA[g.campo]" :key="op">
          <input v-model="filtros[g.campo]" type="checkbox" :value="op"> {{ op }}
        </label>
      </div>
    </fieldset>
  </aside>
</template>

<style scoped>
/* fieldset/legend en lugar de label suelto: mejor para lectores de pantalla */
fieldset { border: none; padding: 0; margin: 0 0 1.25rem; min-width: 0; }
legend { font-size: 0.82rem; font-weight: 600; margin-bottom: 0.5rem; padding: 0; }
/* La regla global ".filtro-grupo label:first-child" (título del grupo)
   también pegaba a la primera opción y la ponía en negrita */
.filtro-grupo .check-lista label:first-child {
  display: flex; font-size: 0.85rem; font-weight: normal; margin-bottom: 0;
}
</style>