<script setup>
/* =============================================
   SolicitudesView — Mis postulaciones (candidato)
   Ruta: /postulaciones   (legacy: solicitudes.html + solicitudes.js)

   - Lee solicitudes.deUsuario(auth.usuario.id) y une cada postulación
     con su oferta (ofertas.porId).
   - Filtro por estado, búsqueda (cargo / empresa) y orden. Viven en la URL
     (?estado=&q=&orden=) para conservarse al volver desde el detalle.
   - El estado lo cambia la empresa (solicitudes.cambiarEstado).
   ============================================= */
import { reactive, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import BadgeEstado from '@/components/BadgeEstado.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore, ESTADOS_POSTULACION } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

/* Texto que ve el candidato según el estado */
const INFO_ESTADO = {
  Enviada:      { icono: '🚀', leyenda: 'La empresa ha recibido la solicitud.',
                  mensaje: 'La solicitud está pendiente de revisión por la empresa.' },
  'En revisión': { icono: '🕒', leyenda: 'El perfil está en evaluación.',
                  mensaje: 'La empresa está evaluando tu perfil y tu documentación.' },
  Aceptada:     { icono: '✅', leyenda: 'Continúas en el proceso; no implica una contratación.',
                  mensaje: 'Tu solicitud fue aceptada para continuar el proceso de selección.' },
  Rechazada:    { icono: '✖️', leyenda: 'La empresa decidió no continuar con esta postulación.',
                  mensaje: 'La empresa decidió no continuar con tu postulación en esta oferta.' },
}

/* ── Filtros (en la URL) ── */
function desdeQuery(q) {
  return {
    estado: ESTADOS_POSTULACION.includes(q.estado) ? q.estado : '',
    q: typeof q.q === 'string' ? q.q : '',
    orden: q.orden === 'antiguo' ? 'antiguo' : 'reciente',
  }
}
const filtros = reactive(desdeQuery(route.query))

watch(
  filtros,
  (f) => {
    const query = {}
    if (f.estado) query.estado = f.estado
    if (f.q) query.q = f.q
    if (f.orden !== 'reciente') query.orden = f.orden
    router.replace({ query })
  },
  { deep: true },
)

function limpiar() {
  Object.assign(filtros, desdeQuery({}))
}

/* ── Datos ── */
const normalizar = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')

/* [{ p: postulación, oferta: oferta | null }] de la más reciente a la más antigua */
const mias = computed(() =>
  solicitudes.deUsuario(auth.usuario?.id).map((p) => ({ p, oferta: ofertas.porId(p.ofertaId) })),
)

const conteos = computed(() => {
  const c = { todas: mias.value.length }
  for (const e of ESTADOS_POSTULACION) c[e] = mias.value.filter((x) => x.p.estado === e).length
  return c
})

const visibles = computed(() => {
  const texto = normalizar(filtros.q.trim())
  const lista = mias.value.filter(({ p, oferta }) => {
    if (filtros.estado && p.estado !== filtros.estado) return false
    if (texto && !normalizar(`${oferta?.titulo ?? ''} ${oferta?.empresa ?? ''} ${oferta?.descripcion ?? ''}`).includes(texto)) return false
    return true
  })
  return filtros.orden === 'antiguo' ? [...lista].reverse() : lista
})

const hayFiltros = computed(() => filtros.estado || filtros.q)

/* Primeras líneas de un texto largo, para el resumen de la tarjeta */
const resumen = (texto) =>
  String(texto ?? '').split(/\n+/).map((l) => l.trim()).filter(Boolean).slice(0, 2).join(' · ')
</script>

<template>
  <section class="page-content" style="max-width:1100px;">
    <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
    <h1 class="page-title">Mis postulaciones</h1>

    <div class="layout-principal" style="padding:1rem 0;">
      <!-- ── Sidebar: filtro por estado y leyenda ── -->
      <aside class="sidebar">
        <div class="seccion" style="padding:1.25rem;">
          <h2 class="seccion-titulo" style="font-size:0.95rem; margin-bottom:1rem;">Estado de solicitudes</h2>

          <div class="check-lista" style="gap:0.5rem;">
            <button
              type="button"
              class="btn-filtro-estado"
              :class="{ activo: !filtros.estado }"
              :aria-pressed="!filtros.estado"
              @click="filtros.estado = ''"
            >
              <span>Todas las solicitudes</span>
              <span class="badge-conteo">{{ conteos.todas }}</span>
            </button>
            <button
              v-for="e in ESTADOS_POSTULACION"
              :key="e"
              type="button"
              class="btn-filtro-estado"
              :class="{ activo: filtros.estado === e }"
              :aria-pressed="filtros.estado === e"
              @click="filtros.estado = e"
            >
              <span>{{ e }}</span>
              <span class="badge-conteo">{{ conteos[e] }}</span>
            </button>
          </div>
        </div>

        <div class="seccion" style="padding:1.25rem;">
          <h2 class="seccion-titulo" style="font-size:0.9rem; margin-bottom:0.85rem;">¿Qué significa cada estado?</h2>
          <div style="display:flex; flex-direction:column; gap:0.85rem; font-size:0.8rem;">
            <div v-for="e in ESTADOS_POSTULACION" :key="e">
              <div style="font-weight:600; display:flex; align-items:center; gap:0.35rem;">
                <span>{{ INFO_ESTADO[e].icono }}</span> {{ e }}
              </div>
              <div style="color:var(--texto-suave); font-size:0.75rem;">{{ INFO_ESTADO[e].leyenda }}</div>
            </div>
          </div>
        </div>

        <div style="padding:0 0.5rem; font-size:0.82rem;">
          <div style="font-weight:600; margin-bottom:0.2rem;">¿Necesitas ayuda?</div>
          <p style="color:var(--texto-suave); font-size:0.78rem; margin-bottom:0.5rem;">
            Te orientamos en el seguimiento de tus postulaciones.
          </p>
          <a href="#" style="color:var(--rojo); font-weight:600; font-size:0.82rem;">Contactar a soporte →</a>
        </div>
      </aside>

      <!-- ── Listado ── -->
      <div class="zona-ofertas">
        <div class="lista-header" style="margin-bottom:1.25rem; align-items:flex-start;">
          <div>
            <h2 style="font-size:1.2rem; font-weight:700;">{{ filtros.estado ? `Solicitudes: ${filtros.estado}` : 'Todas las solicitudes' }}</h2>
            <span style="font-size:0.82rem; color:var(--texto-suave);">
              {{ visibles.length }} solicitud{{ visibles.length === 1 ? '' : 'es' }}
            </span>
          </div>

          <div v-if="mias.length" style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <div class="buscador-input" style="padding:0.45rem 0.75rem; min-width:220px;">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="width:14px; height:14px;" aria-hidden="true">
                <circle cx="11" cy="11" r="7" /><path d="M21 21l-4.35-4.35" />
              </svg>
              <input v-model.trim="filtros.q" type="search" placeholder="Buscar por cargo o empresa" aria-label="Buscar postulaciones" style="font-size:0.85rem;">
            </div>
            <select v-model="filtros.orden" aria-label="Ordenar postulaciones" class="orden-select">
              <option value="reciente">Más recientes</option>
              <option value="antiguo">Más antiguas</option>
            </select>
          </div>
        </div>

        <!-- Aún no postuló a nada -->
        <div v-if="!mias.length" class="sin-resultados">
          Aún no has postulado a ninguna oferta.
          <RouterLink :to="{ name: 'ofertas' }" class="btn-limpiar">Buscar ofertas</RouterLink>
        </div>

        <!-- Hay postulaciones, pero los filtros no coinciden -->
        <div v-else-if="!visibles.length" class="sin-resultados">
          No se encontraron solicitudes con los filtros seleccionados.
          <button v-if="hayFiltros" type="button" class="btn-limpiar" @click="limpiar">Limpiar filtros</button>
        </div>

        <div v-else class="lista-solicitudes">
          <article v-for="{ p, oferta } in visibles" :key="p.id" class="seccion tarjeta-solicitud" style="margin-bottom:0;">
            <div class="sol-cabecera">
              <div style="display:flex; gap:0.85rem; align-items:flex-start; min-width:0;">
                <div class="tarjeta-avatar" style="width:44px; height:44px; font-size:0.9rem;">{{ oferta?.iniciales ?? '—' }}</div>
                <div style="min-width:0;">
                  <h3 style="font-size:1.05rem; font-weight:700; line-height:1.2;">{{ oferta?.titulo ?? 'Oferta no disponible' }}</h3>
                  <div v-if="oferta" style="font-size:0.82rem; color:var(--texto-suave); margin-top:0.15rem;">{{ oferta.empresa }}</div>
                </div>
              </div>

              <div class="sol-lado">
                <template v-if="oferta">
                  <div style="font-size:0.95rem; font-weight:700;">{{ oferta.salario }}</div>
                  <small style="font-size:0.72rem; color:var(--texto-suave);">Sueldo aproximado</small>
                </template>
                <div style="margin-top:0.25rem;"><BadgeEstado :estado="p.estado" /></div>
              </div>
            </div>

            <template v-if="oferta">
              <div class="tarjeta-meta" style="margin:0.75rem 0 0.85rem 0;">
                <span>📍 {{ oferta.ubicacion }}</span>
                <span>🏢 {{ oferta.modalidad }}</span>
                <span>⏱ {{ oferta.jornada }}</span>
                <span v-if="oferta.estado !== 'Activa'" class="badge badge-cerrada">Oferta cerrada</span>
              </div>

              <p class="sol-desc">{{ oferta.descripcion }}</p>

              <div v-if="resumen(oferta.esperado) || resumen(oferta.aprender)" class="grid-resumen-solicitud sol-grid">
                <div v-if="resumen(oferta.esperado)" class="bloque-solicitud-info">
                  <strong>🎯 Lo que se espera</strong>
                  <span>{{ resumen(oferta.esperado) }}</span>
                </div>
                <div v-if="resumen(oferta.aprender)" class="bloque-solicitud-info">
                  <strong>📖 Por aprender</strong>
                  <span>{{ resumen(oferta.aprender) }}</span>
                </div>
              </div>
            </template>

            <div class="sol-pie">
              <span class="sol-mensaje">
                {{ INFO_ESTADO[p.estado]?.mensaje }}
                <span class="sol-fecha">· Postulaste: {{ solicitudes.textoTiempo(p) }}</span>
              </span>
              <RouterLink
                v-if="oferta"
                :to="{ name: 'oferta', params: { id: oferta.id } }"
                class="btn-continuar"
                style="padding:0.5rem 1rem; font-size:0.85rem; text-decoration:none;"
              >Ver oferta →</RouterLink>
            </div>
          </article>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.lista-header { flex-wrap: wrap; gap: 0.75rem; }
.orden-select {
  font-size: 0.82rem; padding: 0.45rem 0.6rem;
  border: 1.5px solid var(--borde); border-radius: var(--radio); background: var(--blanco);
}

.lista-solicitudes { display: flex; flex-direction: column; gap: 1.25rem; }

.sol-cabecera { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
.sol-lado { display: flex; flex-direction: column; align-items: flex-end; gap: 0.3rem; }
.sol-desc { font-size: 0.83rem; color: var(--texto-suave); margin-bottom: 1rem; line-height: 1.4; }

/* Solo hay 2 bloques (esperado / aprender): 2 columnas en vez de 3 */
.sol-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.sol-grid .bloque-solicitud-info span {
  display: -webkit-box; -webkit-line-clamp: 3; line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}

.sol-pie { display: flex; justify-content: space-between; align-items: center; margin-top: 1.25rem; gap: 1rem; flex-wrap: wrap; }
.sol-mensaje { font-size: 0.8rem; color: var(--texto-suave); font-style: italic; min-width: 0; }
.sol-fecha { font-style: normal; white-space: nowrap; }

@media (max-width: 768px) {
  .sol-grid { grid-template-columns: 1fr; }
  .sol-lado { align-items: flex-start; }
}
</style>