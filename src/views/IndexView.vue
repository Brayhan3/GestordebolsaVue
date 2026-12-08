<script setup>
/* =============================================
   IndexView — Buscar ofertas (candidato)
   Ruta: /ofertas   (legacy: index.html + index.js)

   - Solo muestra ofertas 'Activa'.
   - Filtros: texto, ubicación (buscador) + área, modalidad,
     jornada, experiencia (FiltrosOfertas).
   - Los filtros viven en la URL (?q=&ubicacion=&...) para que
     se conserven al volver desde el detalle de una oferta.
   ============================================= */
import { reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import OfertaCard from '@/components/OfertaCard.vue'
import FiltrosOfertas from '@/components/FiltrosOfertas.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const MULTIPLES = ['modalidad', 'jornada', 'experiencia']

/* Lee los filtros desde la URL */
function desdeQuery(q) {
  const lista = (v) => (Array.isArray(v) ? v : v ? [v] : [])
  return {
    q: q.q ?? '',
    ubicacion: q.ubicacion ?? '',
    area: q.area ?? '',
    modalidad: lista(q.modalidad),
    jornada: lista(q.jornada),
    experiencia: lista(q.experiencia),
    orden: q.orden === 'salario' ? 'salario' : 'reciente',
  }
}

const filtros = reactive(desdeQuery(route.query))

/* Escribe los filtros en la URL (sin crear historial por cada clic) */
watch(
  filtros,
  (f) => {
    const query = {}
    for (const [k, v] of Object.entries(f)) {
      if (Array.isArray(v) ? v.length : v && !(k === 'orden' && v === 'reciente')) query[k] = v
    }
    router.replace({ query })
  },
  { deep: true },
)

function limpiar() {
  Object.assign(filtros, desdeQuery({}))
}

/* Ubicaciones disponibles según las ofertas activas */
const ubicaciones = computed(() =>
  [...new Set(ofertas.activas.map((o) => o.ubicacion).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
)

/* Primer número del salario: "USD 1.200–1.500 / mes" → 1200 */
function salarioMinimo(texto = '') {
  const m = String(texto).match(/\d[\d.,]*/)
  return m ? Number(m[0].replace(/[.,]/g, '')) : 0
}

const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

const filtradas = computed(() => {
  const texto = normalizar(filtros.q.trim())
  const lista = ofertas.activas.filter((o) => {
    if (texto && !normalizar(`${o.titulo} ${o.empresa} ${o.descripcion} ${(o.etiquetas ?? []).join(' ')}`).includes(texto)) return false
    if (filtros.ubicacion && o.ubicacion !== filtros.ubicacion) return false
    if (filtros.area && o.area !== filtros.area) return false
    for (const campo of MULTIPLES) {
      if (filtros[campo].length && !filtros[campo].includes(o[campo])) return false
    }
    return true
  })
  return lista.sort((a, b) =>
    filtros.orden === 'salario'
      ? salarioMinimo(b.salario) - salarioMinimo(a.salario)
      : b.creada.localeCompare(a.creada),
  )
})

const recomendadas = computed(() => filtradas.value.filter((o) => o.recomendada))
const resto = computed(() => filtradas.value.filter((o) => !o.recomendada))

/* Ofertas a las que ya postuló el usuario (se llena al implementar solicitudes.postular) */
const postuladas = computed(
  () => new Set(solicitudes.postulaciones.filter((p) => p.usuarioId === auth.usuario?.id).map((p) => p.ofertaId)),
)

const hayFiltros = computed(
  () => filtros.q || filtros.ubicacion || filtros.area || MULTIPLES.some((c) => filtros[c].length),
)
</script>

<template>
  <!-- HERO: título + buscador -->
  <section class="hero">
    <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
    <h1>Encuentra tu próxima oportunidad</h1>
    <form class="buscador" role="search" @submit.prevent>
      <div class="buscador-input">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input
          v-model.trim="filtros.q"
          type="search"
          placeholder="Busca por palabra clave, cargo o empresa"
          aria-label="Buscar ofertas"
        >
      </div>
      <select v-model="filtros.ubicacion" class="buscador-ubicacion" aria-label="Ubicación">
        <option value="">Todas las ubicaciones</option>
        <option v-for="u in ubicaciones" :key="u" :value="u">{{ u }}</option>
      </select>
    </form>
  </section>

  <div class="layout-principal">
    <FiltrosOfertas v-model="filtros" @limpiar="limpiar" />

    <div class="zona-ofertas">
      <!-- Recomendadas (se oculta si no hay) -->
      <section v-if="recomendadas.length" class="seccion-ofertas">
        <div class="seccion-ofertas-header">
          <h2>✦ Ofertas recomendadas para ti</h2>
        </div>
        <div class="grid-recomendadas">
          <OfertaCard
            v-for="o in recomendadas"
            :key="o.id"
            :oferta="o"
            variante="tarjeta"
            :dias="ofertas.diasPublicada(o)"
            :postulada="postuladas.has(o.id)"
          />
        </div>
      </section>

      <!-- Explora más -->
      <section class="seccion-ofertas">
        <div class="lista-header">
          <h2>
            Explora más ofertas
            <span class="contador">{{ filtradas.length }} resultado{{ filtradas.length === 1 ? '' : 's' }}</span>
          </h2>
          <select v-model="filtros.orden" aria-label="Ordenar ofertas">
            <option value="reciente">Más recientes</option>
            <option value="salario">Mayor salario</option>
          </select>
        </div>

        <OfertaCard
          v-for="o in resto"
          :key="o.id"
          :oferta="o"
          :dias="ofertas.diasPublicada(o)"
          :postulada="postuladas.has(o.id)"
        />

        <div v-if="!filtradas.length" class="sin-resultados">
          No se encontraron ofertas con los filtros actuales.
          <button v-if="hayFiltros" type="button" class="btn-limpiar" @click="limpiar">Limpiar filtros</button>
        </div>
        <div v-else-if="!resto.length" class="sin-resultados">
          Todas las ofertas que coinciden están en recomendadas.
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.contador { font-size: 0.8rem; font-weight: 400; color: var(--texto-suave); margin-left: 0.4rem; }
.lista-header { flex-wrap: wrap; gap: 0.5rem; }
/* El buscador filtra mientras escribes: ya no hace falta el botón "Buscar" */
@media (max-width: 600px) {
  .buscador { flex-direction: column; }
  .buscador-ubicacion { width: 100%; }
}
</style>