<script setup>
/* =============================================
   FormOferta — formulario compartido por
   CrearOfertaView y EditarOfertaView.
   Legacy: crear_oferta.html / editar_oferta.html

   v-model        → objeto { titulo, area, modalidad, jornada, experiencia,
                     ubicacion, salario, descripcion, esperado, aprender,
                     capacitacion, etiquetas: [] }
   enviando       → deshabilita el botón mientras se guarda
   texto-enviar   → texto del botón principal
   @enviar        → solo si pasó la validación
   @cancelar      → botón "Volver"
   ============================================= */
import { ref, watch } from 'vue'
import { useValidaciones } from '@/composables/useValidaciones'
import { OPCIONES_OFERTA } from '@/stores/ofertas'

const form = defineModel({ type: Object, required: true })

defineProps({
  enviando: { type: Boolean, default: false },
  textoEnviar: { type: String, default: 'Guardar' },
})
const emit = defineEmits(['enviar', 'cancelar'])

const { errores, validar } = useValidaciones()
const intento = ref(false) // muestra el aviso general tras el primer intento fallido

const OPCIONES = OPCIONES_OFERTA

const REGLAS = {
  titulo: 'requerido', area: 'requerido', modalidad: 'requerido', jornada: 'requerido',
  experiencia: 'requerido', ubicacion: 'requerido', salario: 'requerido',
  descripcion: 'requerido', esperado: 'requerido', aprender: 'requerido',
}

/* Etiquetas: el input es texto separado por comas; el modelo es un array */
const textoEtiquetas = ref('')
watch(
  () => form.value.etiquetas,
  (lista) => {
    const desdeTexto = textoEtiquetas.value.split(',').map((e) => e.trim()).filter(Boolean)
    if ((lista ?? []).join('|') !== desdeTexto.join('|')) textoEtiquetas.value = (lista ?? []).join(', ')
  },
  { immediate: true, deep: true },
)
function actualizarEtiquetas() {
  form.value.etiquetas = [...new Set(textoEtiquetas.value.split(',').map((e) => e.trim()).filter(Boolean))]
}

/* Al escribir en un campo con error, se quita la marca */
function limpiarError(campo) {
  if (errores[campo]) errores[campo] = false
}

function enviar() {
  intento.value = true
  if (!validar(form.value, REGLAS)) {
    const primero = Object.keys(REGLAS).find((c) => errores[c])
    document.getElementById(`oferta-${primero}`)?.focus()
    return
  }
  intento.value = false
  emit('enviar')
}
</script>

<template>
  <form novalidate @submit.prevent="enviar">
    <div
      class="aviso error"
      :class="{ activo: intento && Object.values(errores).some(Boolean) }"
      role="alert"
    >
      Revisa los campos marcados en rojo.
    </div>

    <!-- ── 1. Información del puesto ── -->
    <div class="crear-oferta-seccion">
      <h2>Información del puesto</h2>
      <p>Datos principales que verán los candidatos en el listado de ofertas.</p>

      <div class="form-group" :class="{ error: errores.titulo }">
        <label for="oferta-titulo">Título del puesto *</label>
        <input id="oferta-titulo" v-model="form.titulo" type="text" maxlength="120"
               placeholder="Ej.: Coordinador/a de proyectos" @input="limpiarError('titulo')">
        <span class="error-msg">Este campo es obligatorio.</span>
      </div>

      <div class="form-row">
        <div class="form-group" :class="{ error: errores.area }">
          <label for="oferta-area">Área profesional *</label>
          <select id="oferta-area" v-model="form.area" @change="limpiarError('area')">
            <option value="">Selecciona un área</option>
            <option v-for="o in OPCIONES.area" :key="o">{{ o }}</option>
          </select>
          <span class="error-msg">Selecciona un área.</span>
        </div>
        <div class="form-group" :class="{ error: errores.modalidad }">
          <label for="oferta-modalidad">Modalidad *</label>
          <select id="oferta-modalidad" v-model="form.modalidad" @change="limpiarError('modalidad')">
            <option value="">Selecciona la modalidad</option>
            <option v-for="o in OPCIONES.modalidad" :key="o">{{ o }}</option>
          </select>
          <span class="error-msg">Selecciona una modalidad.</span>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group" :class="{ error: errores.jornada }">
          <label for="oferta-jornada">Tipo de jornada *</label>
          <select id="oferta-jornada" v-model="form.jornada" @change="limpiarError('jornada')">
            <option value="">Selecciona la jornada</option>
            <option v-for="o in OPCIONES.jornada" :key="o">{{ o }}</option>
          </select>
          <span class="error-msg">Selecciona una jornada.</span>
        </div>
        <div class="form-group" :class="{ error: errores.experiencia }">
          <label for="oferta-experiencia">Experiencia requerida *</label>
          <select id="oferta-experiencia" v-model="form.experiencia" @change="limpiarError('experiencia')">
            <option value="">Selecciona la experiencia</option>
            <option v-for="o in OPCIONES.experiencia" :key="o">{{ o }}</option>
          </select>
          <span class="error-msg">Selecciona la experiencia.</span>
        </div>
      </div>

      <div class="form-row">
        <div class="form-group" :class="{ error: errores.ubicacion }">
          <label for="oferta-ubicacion">Ubicación *</label>
          <input id="oferta-ubicacion" v-model="form.ubicacion" type="text" maxlength="80"
                 placeholder="Ej.: Manta, Manabí" @input="limpiarError('ubicacion')">
          <span class="error-msg">Este campo es obligatorio.</span>
        </div>
        <div class="form-group" :class="{ error: errores.salario }">
          <label for="oferta-salario">Salario aproximado *</label>
          <input id="oferta-salario" v-model="form.salario" type="text" maxlength="60"
                 placeholder="Ej.: USD 800–1.100 / mes" @input="limpiarError('salario')">
          <span class="error-msg">Este campo es obligatorio.</span>
        </div>
      </div>
    </div>

    <!-- ── 2. Descripción ── -->
    <div class="crear-oferta-seccion">
      <h2>Descripción de la oferta</h2>
      <p>Esta información aparecerá en el detalle de la oferta que verán los candidatos.</p>

      <div class="form-group" :class="{ error: errores.descripcion }">
        <label for="oferta-descripcion">Descripción general *</label>
        <textarea id="oferta-descripcion" v-model="form.descripcion" maxlength="1500"
                  placeholder="Resume el puesto y el perfil que buscas." @input="limpiarError('descripcion')"></textarea>
        <span class="error-msg">Este campo es obligatorio.</span>
      </div>
      <div class="form-group" :class="{ error: errores.esperado }">
        <label for="oferta-esperado">Lo que se espera del trabajo *</label>
        <textarea id="oferta-esperado" v-model="form.esperado" maxlength="1500"
                  placeholder="Responsabilidades principales del puesto." @input="limpiarError('esperado')"></textarea>
        <span class="error-msg">Este campo es obligatorio.</span>
      </div>
      <div class="form-group" :class="{ error: errores.aprender }">
        <label for="oferta-aprender">Qué hay que aprender / conocimientos requeridos *</label>
        <textarea id="oferta-aprender" v-model="form.aprender" maxlength="1500"
                  placeholder="Herramientas, conocimientos o habilidades necesarias." @input="limpiarError('aprender')"></textarea>
        <span class="error-msg">Este campo es obligatorio.</span>
      </div>
      <div class="form-group">
        <label for="oferta-capacitacion">
          Capacitación por parte de la empresa
          <span style="font-weight:400; color:var(--texto-suave)">(opcional)</span>
        </label>
        <textarea id="oferta-capacitacion" v-model="form.capacitacion" maxlength="1000"
                  placeholder="Si la empresa ofrece inducción o formación, descríbela aquí."></textarea>
      </div>
    </div>

    <!-- ── 3. Etiquetas ── -->
    <div class="crear-oferta-seccion">
      <h2>
        Etiquetas
        <span style="font-weight:400; font-size:0.82rem; color:var(--texto-suave)">(opcional)</span>
      </h2>
      <p>Palabras clave separadas por coma.</p>
      <div class="form-group" style="margin-bottom:0;">
        <input id="oferta-etiquetas" v-model="textoEtiquetas" type="text"
               placeholder="Ej.: Excel, Gestión de proyectos, Inglés B1" @input="actualizarEtiquetas">
      </div>
      <div v-if="form.etiquetas?.length" class="chips" style="margin-top:0.6rem;">
        <span v-for="e in form.etiquetas" :key="e" class="etiqueta">{{ e }}</span>
      </div>
    </div>

    <!-- ── Barra inferior ── -->
    <div class="reg-empresa-barra">
      <button type="button" class="btn-volver" @click="emit('cancelar')">← Volver</button>
      <div style="display:flex; gap:0.75rem; align-items:center; flex-wrap:wrap;">
        <slot name="acciones-extra" />
        <button type="submit" class="btn-continuar" :disabled="enviando">
          {{ enviando ? 'Guardando…' : textoEnviar }}
        </button>
      </div>
    </div>
  </form>
</template>

<style scoped>
.btn-continuar[disabled] { opacity: 0.7; cursor: wait; }
</style>