<script setup>
/* =============================================
   RegistroView — Registro y perfil del candidato
   Ruta: /registro
   Guarda la cuenta, la formación y los archivos (auth.registrar → IndexedDB).
   Legacy: public/legacy/html/registro.html + validarRegistro()
   ============================================= */
import InputClave from '@/components/InputClave.vue'
import { reactive, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { useValidaciones } from '@/composables/useValidaciones'
import { ACEPTA_CV, ACEPTA_DOCS, MAX_MB } from '@/composables/useArchivos'
import FilaFormacion from '@/components/FilaFormacion.vue'

const auth = useAuthStore()
const router = useRouter()
const { errores, validar } = useValidaciones()

const form = reactive({
  nombre: '', telefono: '', correo: '', direccion: '', ciudad: '', cedula: '', clave: '', confirmar: '',
})
const formacion = reactive({ pregrado: [], maestria: [], certificado: [] }) // [{ texto, fijado }]
const archivos = reactive({ cv: [], pregrado: [], maestria: [], certificado: [] }) // [File]

const aviso = ref('')
const enviando = ref(false)

const iconos = {
  cv: ['<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>', '<path d="M14 3v5h5M9 13h6M9 17h6"/>'],
  pregrado: ['<path d="M12 3L2 8l10 5 10-5-10-5z"/>', '<path d="M2 8v6c0 3 4.5 5 10 5s10-2 10-5V8"/>'],
  maestria: ['<rect x="3" y="3" width="18" height="18" rx="2"/>', '<path d="M3 9h18M9 21V9"/>'],
  certificado: ['<circle cx="12" cy="12" r="9"/>', '<path d="M9 12l2 2 4-4"/>'],
}

function validarTodo() {
  const ok = validar(form, {
    nombre: 'requerido', telefono: 'telefono', correo: 'correo',
    direccion: 'requerido', ciudad: 'requerido', cedula: 'requerido',
  })
  errores.cedula = errores.cedula || !/^[A-Za-z0-9]{6,20}$/.test(form.cedula.trim())
  errores.clave = form.clave.length < 8
  errores.confirmar = form.clave !== form.confirmar
  return ok && !errores.cedula && !errores.clave && !errores.confirmar
}

/* Solo textos con más de 2 caracteres (misma regla que Fijar) */
const textos = (lista) => lista.map((i) => i.texto.trim()).filter((t) => t.length > 2)

async function guardar() {
  aviso.value = ''
  if (!validarTodo()) {
    await nextTick()
    document.querySelector('.form-group.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  enviando.value = true
  try {
    await auth.registrar({
      nombre: form.nombre.trim(),
      correo: form.correo,
      clave: form.clave,
      telefono: form.telefono.trim(),
      direccion: form.direccion.trim(),
      ciudad: form.ciudad.trim(),
      cedula: form.cedula.trim(),
      formacion: {
        pregrado: textos(formacion.pregrado),
        maestria: textos(formacion.maestria),
        certificado: textos(formacion.certificado),
      },
      archivos: { cv: archivos.cv, pregrado: archivos.pregrado, maestria: archivos.maestria, certificado: archivos.certificado },
    })
    router.push(auth.rutaInicio)
  } catch (e) {
    aviso.value = e.message
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <section class="page-content" style="max-width:760px;">
    <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
    <h1 class="page-title">Registro y Perfil del Graduado</h1>
    <p class="page-subtitle">Completa tus datos de contacto y añade tu formación para crear tu perfil en la Bolsa de Empleo.</p>

    <div v-if="aviso" class="aviso error activo" role="alert">{{ aviso }}</div>

    <form novalidate @submit.prevent="guardar">
      <!-- ── SECCIÓN 1: Datos personales ── -->
      <section class="seccion">
        <h2 class="seccion-titulo">Datos Personales</h2>
        <p class="seccion-desc">Ingresa la información con la que podrán contactarte.</p>

        <div class="form-group" :class="{ error: errores.nombre }">
          <label for="nombre">Nombre completo</label>
          <input id="nombre" v-model="form.nombre" type="text" placeholder="Escribe tus nombres y apellidos" />
          <span class="error-msg">Este campo es obligatorio.</span>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.telefono }">
            <label for="telefono">Número telefónico</label>
            <input id="telefono" v-model="form.telefono" type="tel" inputmode="numeric" maxlength="10" placeholder="Ej.: 09XXXXXXXX" />
            <span class="error-msg">Ingresa un número válido (10 dígitos).</span>
          </div>
          <div class="form-group" :class="{ error: errores.correo }">
            <label for="correo">Correo electrónico (será tu usuario)</label>
            <input id="correo" v-model="form.correo" type="email" autocomplete="username" placeholder="Ej.: nombre@correo.com" />
            <span class="error-msg">Ingresa un correo válido.</span>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.direccion }">
            <label for="direccion">Dirección</label>
            <input id="direccion" v-model="form.direccion" type="text" placeholder="Calle, número, sector o referencia" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
          <div class="form-group" :class="{ error: errores.ciudad }">
            <label for="ciudad">Ciudad de residencia</label>
            <input id="ciudad" v-model="form.ciudad" type="text" placeholder="Ej.: Portoviejo" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
        </div>

        <div class="form-group" :class="{ error: errores.cedula }">
          <label for="cedula">Cédula o pasaporte</label>
          <input id="cedula" v-model="form.cedula" type="text" placeholder="Ej.: 0101234567 o número de pasaporte" />
          <span class="error-msg">Ingresa un número de cédula o pasaporte válido (6 a 20 letras o números).</span>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.clave }">
            <label for="clave">Contraseña</label>
            <InputClave id="clave" v-model="form.clave" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
            <span class="error-msg">Debe tener al menos 8 caracteres.</span>
          </div>
          <div class="form-group" :class="{ error: errores.confirmar }">
            <label for="confirmar">Confirmar contraseña</label>
            <InputClave id="confirmar" v-model="form.confirmar" autocomplete="new-password" placeholder="Repite la contraseña" />
            <span class="error-msg">Las contraseñas no coinciden.</span>
          </div>
        </div>
      </section>

      <!-- ── SECCIÓN 2: Formación y certificados ── -->
      <section class="seccion">
        <h2 class="seccion-titulo">Formación y Certificados</h2>
        <p class="seccion-desc">Añade la información de tu formación o adjunta los documentos que la respaldan.</p>

        <FilaFormacion
          titulo="Hoja de vida (CV)"
          vacio="Aún no has adjuntado tu hoja de vida."
          :icono="iconos.cv"
          :accept="ACEPTA_CV"
          :multiple="false"
          v-model:archivos="archivos.cv"
        />
        <FilaFormacion
          titulo="Títulos de pregrado"
          vacio="Aún no has añadido títulos de Universidad."
          placeholder="Ej.: Ingeniería en Sistemas"
          texto-anadir="Añadir título"
          :icono="iconos.pregrado"
          v-model:items="formacion.pregrado"
          v-model:archivos="archivos.pregrado"
        />
        <FilaFormacion
          titulo="Maestrías cursadas"
          vacio="Aún no has añadido maestrías."
          placeholder="Ej.: Maestría en Administración"
          texto-anadir="Añadir maestría"
          :icono="iconos.maestria"
          v-model:items="formacion.maestria"
          v-model:archivos="archivos.maestria"
        />
        <FilaFormacion
          titulo="Certificados obtenidos"
          vacio="Aún no has añadido certificados."
          placeholder="Ej.: Certificado en Inglés B2"
          texto-anadir="Añadir certificado"
          :icono="iconos.certificado"
          v-model:items="formacion.certificado"
          v-model:archivos="archivos.certificado"
        />

        <p class="formacion-nota">
          Títulos y certificados: PDF, JPG o PNG · CV: PDF, DOC o DOCX · Hasta {{ MAX_MB }} MB por archivo.
        </p>
      </section>

      <div class="barra-footer">
        <RouterLink to="/tipo-usuario" class="btn-volver">← Volver</RouterLink>
        <button type="submit" class="btn-continuar" :disabled="enviando">
          {{ enviando ? 'Guardando…' : 'Guardar y Continuar →' }}
        </button>
      </div>
    </form>

    <p class="ayuda mt-2">¿Necesitas ayuda? <a href="#">Contactar a soporte</a></p>
  </section>
</template>