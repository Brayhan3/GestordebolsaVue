<script setup>
/* =============================================
   OfertaView — Detalle de oferta + postulación
   Ruta: /ofertas/:id   (legacy: oferta.html + oferta.js)

   - Postular abre una confirmación; al confirmar, la vista pasa a
     mostrar "Ya postulaste" con el estado (no hay página aparte).
   - Ofertas cerradas: se ven, pero no se puede postular.
   - Avisa si el candidato aún no subió su CV (no bloquea).
   ============================================= */
import { ref, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import BaseModal from '@/components/BaseModal.vue'
import BadgeEstado from '@/components/BadgeEstado.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'
import { listarArchivos } from '@/lib/archivosDB'

const route = useRoute()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const oferta = computed(() => ofertas.porId(route.params.id))
const postulacion = computed(() =>
  oferta.value ? solicitudes.deUsuarioEnOferta(auth.usuario?.id, oferta.value.id) : null,
)

const dias = computed(() => (oferta.value ? ofertas.diasPublicada(oferta.value) : 0))
const textoDias = computed(() => (dias.value === 0 ? 'Hoy' : dias.value === 1 ? 'Hace 1 día' : `Hace ${dias.value} días`))

/* Textos largos → lista de viñetas (una por línea) */
const lineas = (texto) => String(texto ?? '').split(/\n+/).map((l) => l.trim()).filter(Boolean)

/* CV del candidato (IndexedDB) */
const cv = ref(null)
watch(
  () => auth.usuario?.id,
  async (id) => {
    cv.value = null
    if (!id) return
    try { cv.value = (await listarArchivos(id, 'cv'))[0] ?? null } catch { /* sin IndexedDB */ }
  },
  { immediate: true },
)

/* Postulación */
const confirmar = ref(false)
const exito = ref(false)
const error = ref('')

async function postular() {
  error.value = ''
  try {
    await solicitudes.postular(auth.usuario, oferta.value, auth.resumenPerfil)
    confirmar.value = false
    exito.value = true
  } catch (e) {
    confirmar.value = false
    error.value = e.message || 'No se pudo enviar la postulación.'
  }
}

/* El título de la pestaña sigue a la oferta */
watch(oferta, (o) => { document.title = o ? `${o.titulo} — ULEAM` : 'Oferta no encontrada — ULEAM' }, { immediate: true })
</script>

<template>
  <!-- Oferta inexistente -->
  <div v-if="!oferta" class="oferta-det-layout" style="display:block;">
    <div class="sin-resultados">
      Oferta no encontrada. <RouterLink :to="{ name: 'ofertas' }">Ver todas las ofertas</RouterLink>
    </div>
  </div>

  <div v-else class="oferta-det-layout">
    <!-- ══ COLUMNA PRINCIPAL ══ -->
    <div>
      <p class="breadcrumb">
        <RouterLink :to="{ name: 'ofertas' }">Ofertas</RouterLink> › {{ oferta.titulo }}
      </p>

      <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>

      <div class="oferta-det-header">
        <div class="oferta-det-top">
          <div class="oferta-det-avatar">{{ oferta.iniciales }}</div>
          <div style="flex:1;">
            <h1 class="oferta-det-titulo">{{ oferta.titulo }}</h1>
            <div class="oferta-det-empresa">{{ oferta.empresa }}</div>
          </div>
          <BadgeEstado v-if="oferta.estado === 'Cerrada'" estado="Cerrada" />
        </div>
        <div class="oferta-det-meta">
          <span>📍 {{ oferta.ubicacion }}</span>
          <span>🏢 {{ oferta.modalidad }}</span>
          <span>⏱ {{ oferta.jornada }}</span>
        </div>
        <div class="oferta-det-salario">
          <span>{{ oferta.salario }}</span>
          <small>Sueldo aproximado</small>
        </div>
      </div>

      <div class="oferta-bloque">
        <h2>Descripción</h2>
        <p class="texto-bloque">{{ oferta.descripcion }}</p>
      </div>

      <div v-if="lineas(oferta.esperado).length" class="oferta-bloque">
        <h2>Lo que se espera del trabajo</h2>
        <ul><li v-for="l in lineas(oferta.esperado)" :key="l">{{ l }}</li></ul>
      </div>

      <div v-if="lineas(oferta.aprender).length" class="oferta-bloque">
        <h2>Qué hay que aprender</h2>
        <ul><li v-for="l in lineas(oferta.aprender)" :key="l">{{ l }}</li></ul>
      </div>

      <div class="oferta-bloque">
        <h2>Capacitación por parte de la empresa</h2>
        <p v-if="oferta.capacitacion" class="texto-bloque">{{ oferta.capacitacion }}</p>
        <div v-else class="aviso-info">
          ℹ No especificada. La oferta no incluye información sobre capacitación interna.
        </div>
      </div>
    </div>

    <!-- ══ SIDEBAR ══ -->
    <aside class="oferta-det-sidebar">
      <div class="sidebar-accion">
        <!-- Ya postuló: estado en lugar del botón -->
        <div v-if="postulacion" class="ya-postulaste">
          <strong>✓ Ya postulaste</strong>
          <span>{{ solicitudes.textoTiempo(postulacion) }} · Estado: <BadgeEstado :estado="postulacion.estado" /></span>
          <RouterLink :to="{ name: 'solicitudes' }" class="btn btn-secondary">Ver mis postulaciones</RouterLink>
        </div>

        <!-- Oferta cerrada -->
        <div v-else-if="oferta.estado !== 'Activa'" class="aviso-info">
          Esta oferta está cerrada y ya no recibe postulaciones.
        </div>

        <button v-else type="button" class="btn btn-primary" :disabled="solicitudes.cargando" @click="confirmar = true">
          Postular ahora
        </button>

        <div v-if="oferta.etiquetas?.length" class="sidebar-etiquetas">
          <span v-for="e in oferta.etiquetas" :key="e" class="etiqueta">{{ e }}</span>
        </div>
      </div>

      <div class="oferta-bloque">
        <h2>Resumen</h2>
        <div class="resumen-tabla">
          <div class="resumen-fila"><span>Área</span><span>{{ oferta.area || '—' }}</span></div>
          <div class="resumen-fila"><span>Modalidad</span><span>{{ oferta.modalidad }}</span></div>
          <div class="resumen-fila"><span>Jornada</span><span>{{ oferta.jornada }}</span></div>
          <div class="resumen-fila"><span>Experiencia</span><span>{{ oferta.experiencia || '—' }}</span></div>
          <div class="resumen-fila"><span>Publicado</span><span>{{ textoDias }}</span></div>
        </div>
      </div>
    </aside>

    <!-- Confirmar postulación -->
    <BaseModal v-model="confirmar" titulo="¿Postular a esta oferta?">
      Vas a postular a <strong>{{ oferta.titulo }}</strong> en {{ oferta.empresa }}.
      <p v-if="cv" class="nota-cv">📄 Se enviará tu CV: <strong>{{ cv.nombre }}</strong></p>
      <p v-else class="nota-cv aviso-cv">
        ⚠ Aún no subiste tu CV. Puedes postular igual, pero la empresa no podrá verlo.
        <RouterLink :to="{ name: 'perfil' }">Subir CV en mi perfil</RouterLink>
      </p>
      <template #acciones>
        <button type="button" class="btn btn-secondary" @click="confirmar = false">Cancelar</button>
        <button type="button" class="btn btn-primary" :disabled="solicitudes.cargando" @click="postular">
          {{ solicitudes.cargando ? 'Enviando…' : 'Confirmar postulación' }}
        </button>
      </template>
    </BaseModal>

    <!-- Postulación enviada (reemplaza a SolicitudEnviadaView) -->
    <BaseModal v-model="exito" titulo="¡Postulación enviada!">
      {{ oferta.empresa }} recibió tu postulación a <strong>{{ oferta.titulo }}</strong>.
      Puedes seguir su estado en "Mis postulaciones".
      <template #acciones>
        <RouterLink :to="{ name: 'ofertas' }" class="btn btn-secondary">Seguir buscando</RouterLink>
        <RouterLink :to="{ name: 'solicitudes' }" class="btn btn-primary">Ver mis postulaciones</RouterLink>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.texto-bloque { font-size: 0.85rem; line-height: 1.6; white-space: pre-line; }
.ya-postulaste {
  display: flex; flex-direction: column; gap: 0.5rem;
  padding: 0.85rem; border-radius: var(--radio);
  background: #eef7f1; border: 1px solid #cfe8d8;
}
.ya-postulaste strong { color: #1e8449; font-size: 0.92rem; }
.ya-postulaste span { font-size: 0.8rem; color: var(--texto-suave); display: flex; align-items: center; gap: 0.35rem; flex-wrap: wrap; }
.nota-cv { margin-top: 0.75rem; font-size: 0.85rem; }
.aviso-cv { color: #8a5a00; }
.btn[disabled] { opacity: 0.7; cursor: wait; }
</style>