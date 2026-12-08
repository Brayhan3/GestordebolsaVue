<script setup>
/* =============================================
   CandidatosView — Candidatos de la empresa
   Ruta: /empresa/candidatos   (legacy: candidatos.html)

   - Solo postulantes de las ofertas de la empresa con sesión.
   - Filtros: búsqueda por nombre, oferta (?oferta=id en la URL) y estado.
   - Cambio de estado con solicitudes.cambiarEstado().
   ============================================= */
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import CandidatoCard from '@/components/CandidatoCard.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore, ESTADOS_POSTULACION } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const busqueda = ref('')
const estadoActivo = ref('todos')
const cambiando = ref(null) // id de la postulación que está cambiando de estado
const error = ref('')

const misOfertas = computed(() => ofertas.deEmpresa(auth.usuario))
const idsMisOfertas = computed(() => new Set(misOfertas.value.map((o) => o.id)))

/* La oferta del filtro vive en la URL; si no es de esta empresa, se ignora */
const ofertaSel = computed({
  get() {
    const id = Number(route.query.oferta)
    return idsMisOfertas.value.has(id) ? id : ''
  },
  set(valor) {
    const query = { ...route.query }
    if (valor) query.oferta = String(valor)
    else delete query.oferta
    router.replace({ query })
  },
})

const misPostulaciones = computed(() =>
  solicitudes.postulaciones.filter((p) => idsMisOfertas.value.has(p.ofertaId)),
)

/* Base para los contadores de los tabs: respeta oferta y búsqueda, no el estado */
const baseConteo = computed(() => {
  const texto = busqueda.value.trim().toLowerCase()
  return misPostulaciones.value.filter(
    (p) =>
      (!ofertaSel.value || p.ofertaId === ofertaSel.value) &&
      p.nombre.toLowerCase().includes(texto),
  )
})

const tabs = computed(() => [
  { valor: 'todos', etiqueta: 'Todos', n: baseConteo.value.length },
  ...ESTADOS_POSTULACION.map((e) => ({
    valor: e,
    etiqueta: { Enviada: 'Enviadas', 'En revisión': 'En revisión', Aceptada: 'Aceptadas', Rechazada: 'Rechazadas' }[e],
    n: baseConteo.value.filter((p) => p.estado === e).length,
  })),
])

const filtradas = computed(() =>
  baseConteo.value.filter((p) => estadoActivo.value === 'todos' || p.estado === estadoActivo.value),
)

const resumen = computed(() => {
  const total = misPostulaciones.value.length
  const sin = misPostulaciones.value.filter((p) => p.estado === 'Enviada').length
  return `${total} postulante${total === 1 ? '' : 's'} en total · ${sin} sin revisar`
})

const hayFiltros = computed(() => busqueda.value || ofertaSel.value || estadoActivo.value !== 'todos')

function limpiar() {
  busqueda.value = ''
  estadoActivo.value = 'todos'
  ofertaSel.value = ''
}

function tituloOferta(id) {
  return ofertas.porId(id)?.titulo ?? '—'
}

async function cambiarEstado(p, estado) {
  if (estado === p.estado) return
  error.value = ''
  cambiando.value = p.id
  try {
    await solicitudes.cambiarEstado(p.id, estado)
  } catch (e) {
    error.value = e.message || 'No se pudo cambiar el estado.'
  } finally {
    cambiando.value = null
  }
}
</script>

<template>
  <div class="candidatos-layout">
    <!-- Título + publicar -->
    <div class="cand-encabezado">
      <div>
        <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
        <h1 class="page-title" style="margin-bottom:0;">Candidatos</h1>
        <p class="texto-suave-sm">{{ resumen }}</p>
      </div>
      <RouterLink :to="{ name: 'empresa-oferta-nueva' }" class="btn-publicar">+ Publicar oferta</RouterLink>
    </div>

    <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>

    <!-- Búsqueda + filtro por oferta -->
    <div class="candidatos-controles">
      <div class="buscador-input" style="flex:1; min-width:200px;">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" />
        </svg>
        <input v-model="busqueda" type="text" placeholder="Buscar por nombre..." aria-label="Buscar candidato por nombre" />
      </div>
      <select v-model="ofertaSel" class="buscador-ubicacion" aria-label="Filtrar por oferta">
        <option value="">Todas las ofertas</option>
        <option v-for="o in misOfertas" :key="o.id" :value="o.id">{{ o.titulo }}</option>
      </select>
    </div>

    <!-- Tabs de estado -->
    <div class="candidatos-tabs">
      <button
        v-for="t in tabs"
        :key="t.valor"
        type="button"
        class="tab-btn"
        :class="{ activo: estadoActivo === t.valor }"
        @click="estadoActivo = t.valor"
      >
        {{ t.etiqueta }} <span style="opacity:0.7;">({{ t.n }})</span>
      </button>
    </div>

    <!-- Lista -->
    <div v-if="!misPostulaciones.length" class="sin-resultados">
      Todavía no hay postulantes en tus ofertas.
    </div>
    <div v-else-if="!filtradas.length" class="sin-resultados">
      No se encontraron candidatos con los filtros actuales.
      <button v-if="hayFiltros" type="button" class="btn-sm-outline" @click="limpiar">Limpiar filtros</button>
    </div>

    <CandidatoCard
      v-for="p in filtradas"
      :key="p.id"
      :postulacion="p"
      :titulo-oferta="tituloOferta(p.ofertaId)"
      :tiempo="solicitudes.textoTiempo(p)"
      :deshabilitado="cambiando === p.id"
      @cambiar-estado="(estado) => cambiarEstado(p, estado)"
    />
  </div>
</template>

<style scoped>
.cand-encabezado {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
}
.sin-resultados .btn-sm-outline { margin-left: 0.5rem; }
</style>