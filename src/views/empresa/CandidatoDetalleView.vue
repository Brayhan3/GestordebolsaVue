<script setup>
/* =============================================
   CandidatoDetalleView — Perfil del candidato (vista de la empresa)
   Ruta: /empresa/candidatos/:id   (:id = id de la postulación)
   Legacy: candidato_detalle.html

   - Solo si la postulación es de una oferta de la empresa con sesión.
   - Datos de la postulación, cambio de estado y anterior/siguiente en la misma oferta.
   - CV y archivos de formación desde lib/archivosDB.js (solo existen en el navegador
     donde se subieron; con Supabase Storage serán enlaces al archivo).
   ============================================= */
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import BadgeEstado from '@/components/BadgeEstado.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore, ESTADOS_POSTULACION } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'
import { listarArchivos, obtenerArchivo } from '@/lib/archivosDB'
import { verArchivo, formatearTamano } from '@/composables/useArchivos'

const route = useRoute()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const GRUPOS = [
  { categoria: 'cv', titulo: 'Currículum (CV)', icono: '📄' },
  { categoria: 'pregrado', titulo: 'Títulos de pregrado', icono: '🎓' },
  { categoria: 'maestria', titulo: 'Maestría / posgrado', icono: '📚' },
  { categoria: 'certificado', titulo: 'Certificados', icono: '📜' },
]

/* La postulación solo se muestra si es de una oferta de esta empresa */
const postulacion = computed(() => {
  const p = solicitudes.porId(route.params.id)
  if (!p) return null
  const mias = ofertas.deEmpresa(auth.usuario)
  return mias.some((o) => o.id === p.ofertaId) ? p : null
})
const oferta = computed(() => (postulacion.value ? ofertas.porId(postulacion.value.ofertaId) : null))

/* Anterior / siguiente dentro de la misma oferta */
const navegacion = computed(() => {
  if (!postulacion.value) return null
  const lista = solicitudes.deOferta(postulacion.value.ofertaId)
  const i = lista.findIndex((x) => x.id === postulacion.value.id)
  return { anterior: lista[i - 1] ?? null, siguiente: lista[i + 1] ?? null, posicion: i + 1, total: lista.length }
})

/* ── Estado ── */
const estadoNuevo = ref('')
const guardando = ref(false)
const error = ref('')
const aviso = ref('')

watch(
  postulacion,
  (p) => {
    estadoNuevo.value = p?.estado ?? ''
    error.value = ''
    aviso.value = ''
  },
  { immediate: true },
)

const hayCambioEstado = computed(() => postulacion.value && estadoNuevo.value !== postulacion.value.estado)

async function guardarEstado() {
  if (!hayCambioEstado.value) return
  error.value = ''
  aviso.value = ''
  guardando.value = true
  try {
    await solicitudes.cambiarEstado(postulacion.value.id, estadoNuevo.value)
    aviso.value = `La postulación ahora está "${estadoNuevo.value}". El candidato lo verá en "Mis postulaciones".`
  } catch (e) {
    error.value = e.message || 'No se pudo cambiar el estado.'
  } finally {
    guardando.value = false
  }
}

/* ── Archivos del candidato ── */
const archivos = ref([]) // metadatos: { id, categoria, nombre, tamano, fecha }
const cargandoArchivos = ref(false)
const errorArchivo = ref('')

watch(
  () => postulacion.value?.usuarioId,
  async (usuarioId) => {
    archivos.value = []
    errorArchivo.value = ''
    if (!usuarioId) return // postulantes de ejemplo: no tienen cuenta ni archivos
    cargandoArchivos.value = true
    try {
      archivos.value = (await listarArchivos(usuarioId)).sort((a, b) => a.fecha.localeCompare(b.fecha))
    } catch {
      archivos.value = [] // sin IndexedDB
    } finally {
      cargandoArchivos.value = false
    }
  },
  { immediate: true },
)

const gruposConArchivos = computed(() =>
  GRUPOS.map((g) => ({ ...g, items: archivos.value.filter((a) => a.categoria === g.categoria) })).filter(
    (g) => g.items.length,
  ),
)

async function abrir(meta) {
  errorArchivo.value = ''
  try {
    const reg = await obtenerArchivo(meta.id)
    if (!reg?.blob) throw new Error()
    verArchivo(reg.blob instanceof File ? reg.blob : new File([reg.blob], meta.nombre, { type: meta.tipo }))
  } catch {
    errorArchivo.value = 'No se pudo abrir el archivo.'
  }
}

const tituloOferta = computed(() => oferta.value?.titulo ?? '—')
</script>

<template>
  <!-- Postulación inexistente o de otra empresa -->
  <div v-if="!postulacion" class="candidato-det-layout" style="grid-template-columns:1fr;">
    <div class="sin-resultados">
      No encontramos esa postulación.
      <RouterLink :to="{ name: 'empresa-candidatos' }">Volver a candidatos</RouterLink>
    </div>
  </div>

  <template v-else>
    <div style="max-width:1000px; margin:0 auto; padding:1.5rem 2rem 0; width:100%;">
      <div class="breadcrumb">
        <RouterLink :to="{ name: 'empresa-candidatos' }">Candidatos</RouterLink> › <span>{{ postulacion.nombre }}</span>
      </div>

      <!-- Anterior / siguiente dentro de la misma oferta -->
      <div class="nav-candidatos">
        <span>
          <RouterLink v-if="navegacion.anterior" :to="{ name: 'empresa-candidato', params: { id: navegacion.anterior.id } }">
            ← {{ navegacion.anterior.nombre }}
          </RouterLink>
        </span>
        <span>Candidato {{ navegacion.posicion }} de {{ navegacion.total }} en esta oferta</span>
        <span>
          <RouterLink v-if="navegacion.siguiente" :to="{ name: 'empresa-candidato', params: { id: navegacion.siguiente.id } }">
            {{ navegacion.siguiente.nombre }} →
          </RouterLink>
        </span>
      </div>
    </div>

    <div class="candidato-det-layout">
      <!-- ── Columna izquierda: tarjeta ── -->
      <aside class="candidato-det-card">
        <div class="candidato-det-avatar">{{ postulacion.iniciales }}</div>
        <div class="candidato-det-nombre">{{ postulacion.nombre }}</div>
        <div class="candidato-det-carrera">{{ postulacion.carrera || 'Sin carrera registrada' }}</div>
        <BadgeEstado :estado="postulacion.estado" />

        <div class="contacto-lista">
          <div><span>Correo</span><br />{{ postulacion.correo || '—' }}</div>
          <div><span>Postuló</span><br />{{ solicitudes.textoTiempo(postulacion) || '—' }}</div>
        </div>

        <div class="candidato-det-acciones">
          <label for="estado-postulacion">Estado de la postulación</label>
          <select id="estado-postulacion" v-model="estadoNuevo" :disabled="guardando">
            <option v-for="e in ESTADOS_POSTULACION" :key="e" :value="e">{{ e }}</option>
          </select>
          <button type="button" class="btn btn-primary" :disabled="!hayCambioEstado || guardando" @click="guardarEstado">
            {{ guardando ? 'Guardando…' : 'Guardar estado' }}
          </button>
          <div class="aviso exito" :class="{ activo: aviso }" role="status">{{ aviso }}</div>
          <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>
        </div>
      </aside>

      <!-- ── Columna derecha ── -->
      <section>
        <div class="bloque-empresa">
          <h2>Postulación</h2>
          <div class="postulacion-resumen">
            <div>
              <div class="postulacion-resumen-titulo">{{ tituloOferta }}</div>
              <div v-if="oferta" class="postulacion-resumen-meta">{{ oferta.empresa }} · {{ oferta.ubicacion }}</div>
            </div>
            <RouterLink v-if="oferta" :to="{ name: 'empresa-candidatos', query: { oferta: oferta.id } }" class="btn-sm-outline">
              Ver todos los candidatos
            </RouterLink>
          </div>
        </div>

        <div class="bloque-empresa">
          <h2>Formación</h2>
          <div v-if="!postulacion.carrera && !postulacion.formacion" class="texto-suave-sm">
            El candidato no registró su formación.
          </div>
          <div v-if="postulacion.carrera" class="exp-item">
            <div class="exp-icono">🎓</div>
            <div><strong>{{ postulacion.carrera }}</strong><span>Título de tercer nivel</span></div>
          </div>
          <div v-if="postulacion.formacion" class="exp-item">
            <div class="exp-icono">📜</div>
            <div><strong>{{ postulacion.formacion }}</strong><span>Posgrado y certificaciones</span></div>
          </div>
        </div>

        <div class="bloque-empresa">
          <h2>CV y documentos</h2>
          <div class="aviso error" :class="{ activo: errorArchivo }" role="alert">{{ errorArchivo }}</div>

          <div v-if="cargandoArchivos" class="texto-suave-sm">Cargando archivos…</div>
          <div v-else-if="!gruposConArchivos.length" class="texto-suave-sm">
            No hay archivos disponibles para este candidato. Los documentos estarán disponibles
            cuando el proyecto se conecte a Supabase Storage.
          </div>

          <template v-else>
            <div v-for="g in gruposConArchivos" :key="g.categoria" style="margin-bottom:0.75rem;">
              <p class="texto-suave-sm" style="margin:0 0 0.25rem;">{{ g.titulo }}</p>
              <div v-for="a in g.items" :key="a.id" class="exp-item">
                <div class="exp-icono">{{ g.icono }}</div>
                <div style="flex:1; min-width:0;">
                  <strong>{{ a.nombre }}</strong>
                  <span>{{ formatearTamano(a.tamano) }}</span>
                </div>
                <button type="button" class="btn-sm-outline" @click="abrir(a)">Ver</button>
              </div>
            </div>
          </template>
        </div>
      </section>
    </div>
  </template>
</template>