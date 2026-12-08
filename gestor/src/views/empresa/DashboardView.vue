<script setup>
/* =============================================
   DashboardView — Panel de control de la empresa
   Ruta: /empresa   (legacy: dashboard_empresa.html)

   - Resumen: ofertas activas, total de postulantes, sin revisar.
   - Ofertas de la empresa con filtro Todas / Activas / Cerradas,
     contador de postulantes y cambio directo Activa ↔ Cerrada.
   - Postulantes recientes de las ofertas de la empresa.
   ============================================= */
import { ref, computed } from 'vue'
import BadgeEstado from '@/components/BadgeEstado.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const filtro = ref('Todas')
const cambiando = ref(null)   // id de la oferta que está cambiando de estado
const error = ref('')

const misOfertas = computed(() => ofertas.deEmpresa(auth.usuario))
const idsMisOfertas = computed(() => new Set(misOfertas.value.map((o) => o.id)))

/* Postulaciones solo de las ofertas de esta empresa */
const misPostulaciones = computed(() =>
  solicitudes.postulaciones.filter((p) => idsMisOfertas.value.has(p.ofertaId)),
)

const resumen = computed(() => ({
  activas: misOfertas.value.filter((o) => o.estado === 'Activa').length,
  total: misOfertas.value.length,
  postulantes: misPostulaciones.value.length,
  sinRevisar: misPostulaciones.value.filter((p) => p.estado === 'Enviada').length,
}))

const filtros = computed(() => [
  { valor: 'Todas', n: misOfertas.value.length },
  { valor: 'Activa', etiqueta: 'Activas', n: resumen.value.activas },
  { valor: 'Cerrada', etiqueta: 'Cerradas', n: resumen.value.total - resumen.value.activas },
])

const ofertasFiltradas = computed(() =>
  filtro.value === 'Todas' ? misOfertas.value : misOfertas.value.filter((o) => o.estado === filtro.value),
)

/* Contador simple por oferta: total y sin revisar */
function conteo(ofertaId) {
  const lista = misPostulaciones.value.filter((p) => p.ofertaId === ofertaId)
  return { total: lista.length, nuevas: lista.filter((p) => p.estado === 'Enviada').length }
}

const recientes = computed(() =>
  misPostulaciones.value.slice(0, 5).map((p) => ({
    ...p,
    tituloOferta: ofertas.porId(p.ofertaId)?.titulo ?? '—',
  })),
)

function textoDias(oferta) {
  const d = ofertas.diasPublicada(oferta)
  return d === 0 ? 'hoy' : d === 1 ? 'ayer' : `hace ${d} días`
}

async function alternarEstado(oferta) {
  error.value = ''
  cambiando.value = oferta.id
  try {
    await ofertas.cambiarEstado(oferta.id, oferta.estado === 'Activa' ? 'Cerrada' : 'Activa')
  } catch (e) {
    error.value = e.message || 'No se pudo cambiar el estado.'
  } finally {
    cambiando.value = null
  }
}
</script>

<template>
  <div class="dashboard-layout">
    <!-- Título + publicar -->
    <div class="dash-encabezado">
      <div>
        <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
        <h1 class="page-title" style="margin-bottom:0;">Panel de control</h1>
        <p class="texto-suave-sm">{{ auth.usuario?.nombre }} · Reclutador activo</p>
      </div>
      <RouterLink :to="{ name: 'empresa-oferta-nueva' }" class="btn-publicar">+ Publicar oferta</RouterLink>
    </div>

    <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>

    <!-- ── Resumen ── -->
    <div class="resumen-grid">
      <div class="resumen-card">
        <div class="resumen-card-label">Ofertas activas</div>
        <div class="resumen-card-valor">{{ resumen.activas }}</div>
        <div class="resumen-card-sub">De {{ resumen.total }} publicadas en total</div>
      </div>
      <div class="resumen-card">
        <div class="resumen-card-label">Total postulantes</div>
        <div class="resumen-card-valor">{{ resumen.postulantes }}</div>
        <div class="resumen-card-sub">En todas tus ofertas</div>
      </div>
      <div class="resumen-card">
        <div class="resumen-card-label">Solicitudes nuevas</div>
        <div class="resumen-card-valor" style="color:var(--rojo);">{{ resumen.sinRevisar }}</div>
        <div class="resumen-card-sub">Sin revisar</div>
      </div>
    </div>

    <!-- ── Ofertas ── -->
    <div class="dash-seccion">
      <div class="dash-seccion-header">
        <h2>Ofertas publicadas</h2>
        <div class="candidatos-tabs" style="margin-bottom:0;">
          <button
            v-for="f in filtros"
            :key="f.valor"
            type="button"
            class="tab-btn"
            :class="{ activo: filtro === f.valor }"
            @click="filtro = f.valor"
          >
            {{ f.etiqueta ?? f.valor }} <span style="opacity:0.7;">({{ f.n }})</span>
          </button>
        </div>
      </div>

      <!-- Sin ofertas -->
      <div v-if="!misOfertas.length" class="sin-resultados">
        Aún no has publicado ofertas.
        <RouterLink :to="{ name: 'empresa-oferta-nueva' }">Publica la primera</RouterLink>
      </div>
      <div v-else-if="!ofertasFiltradas.length" class="sin-resultados">
        No tienes ofertas en este estado.
      </div>

      <div v-for="o in ofertasFiltradas" :key="o.id" class="oferta-dash-fila">
        <div class="oferta-dash-info">
          <div class="oferta-dash-titulo">
            {{ o.titulo }}
            <BadgeEstado :estado="o.estado" style="margin-left:0.4rem;" />
          </div>
          <div class="oferta-dash-meta">
            <span>📍 {{ o.ubicacion }}</span>
            <span>🏢 {{ o.modalidad }}</span>
            <span>
              👥 {{ conteo(o.id).total }} postulante{{ conteo(o.id).total === 1 ? '' : 's' }}
              <strong v-if="conteo(o.id).nuevas" class="nuevas">· {{ conteo(o.id).nuevas }} sin revisar</strong>
            </span>
            <span>Publicada {{ textoDias(o) }}</span>
          </div>
        </div>
        <div class="oferta-dash-acciones">
          <RouterLink :to="{ name: 'empresa-candidatos', query: { oferta: o.id } }" class="btn-sm-outline">
            Candidatos
          </RouterLink>
          <RouterLink :to="{ name: 'empresa-oferta-editar', params: { id: o.id } }" class="btn-sm-outline">
            Editar
          </RouterLink>
          <button
            type="button"
            class="btn-sm-outline"
            :disabled="cambiando === o.id"
            @click="alternarEstado(o)"
          >
            {{ o.estado === 'Activa' ? 'Cerrar' : 'Reabrir' }}
          </button>
        </div>
      </div>
    </div>

    <!-- ── Postulantes recientes ── -->
    <div class="dash-seccion">
      <div class="dash-seccion-header">
        <h2>Postulantes recientes</h2>
        <RouterLink :to="{ name: 'empresa-candidatos' }" class="btn-sm-outline">Ver todos</RouterLink>
      </div>

      <div v-if="!recientes.length" class="sin-resultados">Todavía no hay postulantes.</div>

      <div v-for="p in recientes" :key="p.id" class="postulante-fila">
        <div class="postulante-avatar">{{ p.iniciales }}</div>
        <div class="postulante-info">
          <RouterLink :to="{ name: 'empresa-candidato', params: { id: p.id } }" class="postulante-nombre">
            {{ p.nombre }}
          </RouterLink>
          <div class="postulante-oferta">{{ p.tituloOferta }}</div>
        </div>
        <BadgeEstado :estado="p.estado" />
        <span class="postulante-tiempo">{{ solicitudes.textoTiempo(p) }}</span>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dash-encabezado {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;
  flex-wrap: wrap;
  margin-bottom: 1.25rem;
}
.dash-seccion-header { flex-wrap: wrap; gap: 0.75rem; }
.oferta-dash-titulo { display: flex; align-items: center; flex-wrap: wrap; gap: 0.25rem; }
.nuevas { color: var(--rojo); font-weight: 600; }
.postulante-nombre { display: block; color: var(--texto); }
.postulante-nombre:hover { color: var(--rojo); }
.btn-sm-outline[disabled] { opacity: 0.6; cursor: wait; }
</style>