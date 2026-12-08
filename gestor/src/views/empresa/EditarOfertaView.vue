<script setup>
/* =============================================
   EditarOfertaView — Editar oferta existente
   Ruta: /empresa/ofertas/:id/editar   (legacy: editar_oferta.html)

   - Reutiliza FormOferta.vue (mismo contrato que CrearOfertaView).
   - Solo la empresa dueña puede editar su oferta.
   - Estado: cambio directo Activa ↔ Cerrada (sin modal ni motivo).
   ============================================= */
import { ref, reactive, computed, watch } from 'vue'
import { useRoute, useRouter, onBeforeRouteLeave } from 'vue-router'
import FormOferta from '@/components/FormOferta.vue'
import BaseModal from '@/components/BaseModal.vue'
import BadgeEstado from '@/components/BadgeEstado.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const route = useRoute()
const router = useRouter()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

const CAMPOS = [
  'titulo', 'area', 'modalidad', 'jornada', 'experiencia', 'ubicacion',
  'salario', 'descripcion', 'esperado', 'aprender', 'capacitacion', 'etiquetas',
]

const form = reactive({})
const original = ref('')          // copia de los datos guardados, para detectar cambios
const enviando = ref(false)
const cambiandoEstado = ref(false)
const error = ref('')
const mostrarModal = ref(false)

/* La oferta solo se muestra si pertenece a la empresa con sesión */
const oferta = computed(() => {
  const o = ofertas.porId(route.params.id)
  return o && ofertas.deEmpresa(auth.usuario).some((x) => x.id === o.id) ? o : null
})

const postulantes = computed(() => (oferta.value ? solicitudes.deOferta(oferta.value.id).length : 0))
const dias = computed(() => (oferta.value ? ofertas.diasPublicada(oferta.value) : 0))
const textoDias = computed(() =>
  dias.value === 0 ? 'hoy' : dias.value === 1 ? 'ayer' : `hace ${dias.value} días`,
)

const hayCambios = computed(() => !!oferta.value && JSON.stringify(datosForm()) !== original.value)

function datosForm() {
  return Object.fromEntries(CAMPOS.map((c) => [c, c === 'etiquetas' ? [...(form[c] ?? [])] : form[c] ?? '']))
}

/* Copia los datos de la oferta al formulario (también sirve para "Descartar cambios") */
function cargarFormulario() {
  if (!oferta.value) return
  for (const c of CAMPOS) {
    form[c] = c === 'etiquetas' ? [...(oferta.value.etiquetas ?? [])] : oferta.value[c] ?? ''
  }
  original.value = JSON.stringify(datosForm())
  error.value = ''
}

/* Se recarga si cambia el :id sin salir de la vista */
watch(() => route.params.id, cargarFormulario, { immediate: true })

async function guardar() {
  error.value = ''
  enviando.value = true
  try {
    await ofertas.actualizar(oferta.value.id, datosForm())
    original.value = JSON.stringify(datosForm())
    mostrarModal.value = true
  } catch (e) {
    error.value = e.message || 'No se pudieron guardar los cambios.'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    enviando.value = false
  }
}

async function alternarEstado() {
  const nuevo = oferta.value.estado === 'Activa' ? 'Cerrada' : 'Activa'
  error.value = ''
  cambiandoEstado.value = true
  try {
    await ofertas.cambiarEstado(oferta.value.id, nuevo)
  } catch (e) {
    error.value = e.message || 'No se pudo cambiar el estado.'
  } finally {
    cambiandoEstado.value = false
  }
}

function irAlPanel() {
  mostrarModal.value = false
  router.push({ name: 'empresa-dashboard' })
}

onBeforeRouteLeave(() => {
  if (hayCambios.value && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return false
})
</script>

<template>
  <div class="crear-oferta-layout">
    <div class="breadcrumb">
      <RouterLink :to="{ name: 'empresa-dashboard' }">Panel de control</RouterLink> › Editar oferta
    </div>

    <!-- Oferta inexistente o de otra empresa -->
    <div v-if="!oferta" class="sin-resultados">
      No encontramos esta oferta.
      <RouterLink :to="{ name: 'empresa-dashboard' }">Volver al panel</RouterLink>
    </div>

    <template v-else>
      <div style="margin-bottom:1.25rem;">
        <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
        <h1 class="page-title" style="margin-bottom:0.25rem;">Editar oferta</h1>
        <p class="texto-suave-sm">
          {{ oferta.titulo }} · {{ postulantes }} postulante{{ postulantes === 1 ? '' : 's' }} ·
          Publicada {{ textoDias }}
        </p>
      </div>

      <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>

      <!-- ── Estado de la oferta ── -->
      <div class="crear-oferta-seccion">
        <h2>Estado de la oferta</h2>
        <div class="estado-fila">
          <p>
            <BadgeEstado :estado="oferta.estado" />
            <span class="estado-texto">
              {{ oferta.estado === 'Activa'
                ? 'Visible en la búsqueda y recibe postulaciones.'
                : 'No aparece en la búsqueda ni recibe postulaciones. Los postulantes actuales se conservan.' }}
            </span>
          </p>
          <button
            type="button"
            class="btn-sm-outline"
            :disabled="cambiandoEstado"
            @click="alternarEstado"
          >
            {{ oferta.estado === 'Activa' ? 'Cerrar oferta' : 'Reabrir oferta' }}
          </button>
        </div>
      </div>

      <FormOferta
        v-model="form"
        :enviando="enviando"
        texto-enviar="Guardar cambios"
        @enviar="guardar"
        @cancelar="router.push({ name: 'empresa-dashboard' })"
      >
        <template #acciones-extra>
          <span v-if="hayCambios" class="cambios-pendientes">● Cambios sin guardar</span>
          <button v-if="hayCambios" type="button" class="btn-sm-outline" @click="cargarFormulario">
            Descartar cambios
          </button>
        </template>
      </FormOferta>
    </template>

    <BaseModal v-model="mostrarModal" titulo="Cambios guardados">
      La oferta se actualizó.
      <template v-if="postulantes"> Los {{ postulantes }} postulantes actuales conservan su postulación.</template>
      <template #acciones>
        <button class="btn btn-secondary" @click="mostrarModal = false">Seguir editando</button>
        <button class="btn btn-primary" @click="irAlPanel">Ir al panel</button>
      </template>
    </BaseModal>
  </div>
</template>

<style scoped>
.estado-fila {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
}
.estado-fila p { margin: 0; display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap; }
.estado-texto { font-size: 0.85rem; color: var(--texto-suave); }
.cambios-pendientes { display: inline; font-size: 0.8rem; color: #b78103; }
.btn-sm-outline[disabled] { opacity: 0.6; cursor: wait; }
</style>