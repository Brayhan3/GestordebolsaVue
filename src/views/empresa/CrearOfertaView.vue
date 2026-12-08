<script setup>
/* =============================================
   CrearOfertaView — Publicar oferta
   Ruta: /empresa/ofertas/nueva   (legacy: crear_oferta.html)

   Contrato con FormOferta.vue:
     v-model        → objeto con los campos de la oferta
     :enviando      → deshabilita el botón mientras guarda
     texto-enviar   → texto del botón principal
     @enviar        → solo se emite si el formulario pasó la validación
     @cancelar      → botón "Volver"
   Store: ofertas.crear(datos) debe devolver la oferta creada (con id).
   ============================================= */
import { ref, reactive, computed } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import FormOferta from '@/components/FormOferta.vue'
import BaseModal from '@/components/BaseModal.vue'
import { useOfertasStore } from '@/stores/ofertas'
import { useAuthStore } from '@/stores/auth'

const router = useRouter()
const ofertas = useOfertasStore()
const auth = useAuthStore()

/* Campos vacíos de una oferta nueva */
const vacia = () => ({
  titulo: '',
  area: '',
  modalidad: '',
  jornada: '',
  experiencia: '',
  ubicacion: '',
  salario: '',
  descripcion: '',
  esperado: '',
  aprender: '',
  capacitacion: '',
  etiquetas: [],
})

const form = reactive(vacia())
const enviando = ref(false)
const error = ref('')
const publicada = ref(null)      // oferta creada → abre el modal
const mostrarModal = ref(false)

/* Hay cambios si algún campo tiene contenido y aún no se publicó */
const hayCambios = computed(() =>
  !publicada.value &&
  Object.values(form).some((v) => (Array.isArray(v) ? v.length : String(v).trim() !== '')),
)

async function publicar() {
  error.value = ''
  enviando.value = true
  try {
    const nueva = await ofertas.crear({
      ...form,
      etiquetas: [...form.etiquetas],
      empresa: auth.usuario?.nombre ?? '',
      empresaId: auth.usuario?.id ?? null,
      estado: 'Activa',
    })
    if (!nueva) throw new Error('No se pudo guardar la oferta.')
    publicada.value = nueva
    mostrarModal.value = true
  } catch (e) {
    error.value = e.message || 'No se pudo publicar la oferta. Intenta de nuevo.'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    enviando.value = false
  }
}

function publicarOtra() {
  Object.assign(form, vacia())
  publicada.value = null
  mostrarModal.value = false
  window.scrollTo({ top: 0 })
}

function irAlPanel() {
  mostrarModal.value = false
  router.push({ name: 'empresa-dashboard' })
}

/* Avisa antes de salir con datos sin publicar */
onBeforeRouteLeave(() => {
  if (hayCambios.value && !window.confirm('Tienes datos sin publicar. ¿Salir de todos modos?')) return false
})
</script>

<template>
  <div class="crear-oferta-layout">
    <div class="breadcrumb">
      <RouterLink :to="{ name: 'empresa-dashboard' }">Panel de control</RouterLink> › Publicar oferta
    </div>

    <div style="margin-bottom:1.25rem;">
      <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
      <h1 class="page-title" style="margin-bottom:0.25rem;">Publicar oferta</h1>
      <p class="texto-suave-sm">Los campos marcados con * son obligatorios.</p>
    </div>

    <div class="aviso error" :class="{ activo: error }" role="alert">{{ error }}</div>

    <FormOferta
      v-model="form"
      :enviando="enviando"
      texto-enviar="Publicar oferta"
      @enviar="publicar"
      @cancelar="router.push({ name: 'empresa-dashboard' })"
    />

    <BaseModal v-model="mostrarModal" titulo="¡Oferta publicada!">
      <template v-if="publicada">
        <strong>{{ publicada.titulo }}</strong> ya es visible para los candidatos.
      </template>
      <template #acciones>
        <button class="btn btn-secondary" @click="publicarOtra">Publicar otra</button>
        <button class="btn btn-primary" @click="irAlPanel">Ir al panel</button>
      </template>
    </BaseModal>
  </div>
</template>