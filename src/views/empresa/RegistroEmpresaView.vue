<script setup>
/* =============================================
   RegistroEmpresaView — Registro de compañía
   Ruta: /empresa/registro  →  /empresa/registro/confirmacion
   Guarda en stores/empresas.js (+ credenciales en auth.crearCuenta).
   Legacy: public/legacy/html/registro_empresa.html + registro_empresa.js
   ============================================= */
import InputClave from '@/components/InputClave.vue'
import { reactive, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useEmpresasStore } from '@/stores/empresas'
import { useValidaciones } from '@/composables/useValidaciones'

const empresas = useEmpresasStore()
const router = useRouter()
const { errores, validar, esCorreoValido } = useValidaciones()

const sectores = [
  'Tecnología e informática', 'Administración y finanzas', 'Salud y bienestar', 'Educación',
  'Construcción e ingeniería', 'Comercio y ventas', 'Manufactura e industria',
  'Servicios profesionales', 'Otro',
]

const form = reactive({
  nombreComercial: '', razonSocial: '', ruc: '', sector: '', ciudad: '', sitioWeb: '', direccion: '',
  repNombre: '', repCargo: '', repCorreo: '', repTelefono: '', clave: '', confirmar: '',
})
const aviso = ref('')
const enviando = ref(false)

function urlValida(v) {
  try { return ['http:', 'https:'].includes(new URL(v).protocol) } catch { return false }
}

function validarTodo() {
  const ok = validar(form, {
    nombreComercial: 'requerido', razonSocial: 'requerido', sector: 'requerido',
    ciudad: 'requerido', direccion: 'requerido', repNombre: 'requerido', repCargo: 'requerido',
  })
  errores.ruc = !/^\d{13}$/.test(form.ruc.trim())
  errores.repCorreo = !esCorreoValido(form.repCorreo)
  errores.repTelefono = !/^\d{9,10}$/.test(form.repTelefono.trim())
  errores.sitioWeb = form.sitioWeb.trim() !== '' && !urlValida(form.sitioWeb.trim())
  errores.clave = form.clave.length < 8
  errores.confirmar = form.clave !== form.confirmar
  return ok && !['ruc', 'repCorreo', 'repTelefono', 'sitioWeb', 'clave', 'confirmar'].some((k) => errores[k])
}

async function guardar() {
  aviso.value = ''
  if (!validarTodo()) {
    await nextTick()
    document.querySelector('.form-group.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  enviando.value = true
  try {
    await empresas.registrar({
      empresa: {
        nombreComercial: form.nombreComercial.trim(), razonSocial: form.razonSocial.trim(),
        ruc: form.ruc.trim(), sector: form.sector, ciudad: form.ciudad.trim(),
        sitioWeb: form.sitioWeb.trim(), direccion: form.direccion.trim(),
      },
      responsable: {
        nombre: form.repNombre.trim(), cargo: form.repCargo.trim(),
        correo: form.repCorreo, telefono: form.repTelefono.trim(),
      },
      clave: form.clave,
    })
    router.push({ name: 'empresa-registro-confirmacion' })
  } catch (e) {
    aviso.value = e.message
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    enviando.value = false
  }
}
</script>

<template>
  <div class="reg-empresa-layout">
    <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:1.25rem; gap:1rem;">
      <div>
        <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
        <h1 class="page-title" style="margin-bottom:0.25rem;">Registro de Compañía</h1>
        <p style="font-size:0.83rem; color:var(--texto-suave);">Los campos marcados con * son obligatorios.</p>
      </div>
      <span class="reg-empresa-header-right">Cuenta de compañía</span>
    </div>

    <div v-if="aviso" class="aviso error activo" role="alert">{{ aviso }}</div>

    <form novalidate @submit.prevent="guardar">
      <!-- ── Datos de la compañía ── -->
      <div class="reg-empresa-seccion">
        <h2>Datos de la compañía</h2>
        <p>Ingresa la información comercial y la ubicación de la compañía a la que perteneces.</p>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.nombreComercial }">
            <label for="nombre-comercial">Nombre comercial *</label>
            <input id="nombre-comercial" v-model="form.nombreComercial" type="text" placeholder="Nombre con el que se conoce la compañía" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
          <div class="form-group" :class="{ error: errores.razonSocial }">
            <label for="razon-social">Razón social *</label>
            <input id="razon-social" v-model="form.razonSocial" type="text" placeholder="Nombre legal registrado en el RUC" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.ruc }">
            <label for="ruc">RUC *</label>
            <input id="ruc" v-model="form.ruc" type="text" inputmode="numeric" maxlength="13" placeholder="Ingresa los 13 dígitos del RUC" />
            <span class="error-msg">El RUC debe tener 13 dígitos.</span>
          </div>
          <div class="form-group" :class="{ error: errores.sector }">
            <label for="sector">Sector o actividad económica *</label>
            <select id="sector" v-model="form.sector">
              <option value="">Selecciona el sector de la compañía</option>
              <option v-for="s in sectores" :key="s" :value="s">{{ s }}</option>
            </select>
            <span class="error-msg">Selecciona un sector.</span>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.ciudad }">
            <label for="ciudad">Ciudad *</label>
            <input id="ciudad" v-model="form.ciudad" type="text" placeholder="Ej.: Manta, Manabí" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
          <div class="form-group" :class="{ error: errores.sitioWeb }">
            <label for="sitio-web">Sitio web <span style="font-weight:400; color:var(--texto-suave)">(opcional)</span></label>
            <input id="sitio-web" v-model="form.sitioWeb" type="url" placeholder="https://www.compania.com.ec" />
            <span class="error-msg">Ingresa una URL válida (https://…).</span>
          </div>
        </div>

        <div class="form-group" :class="{ error: errores.direccion }">
          <label for="direccion">Dirección *</label>
          <input id="direccion" v-model="form.direccion" type="text" placeholder="Calle principal, número, calle secundaria y sector" />
          <span class="error-msg">Este campo es obligatorio.</span>
        </div>
      </div>

      <!-- ── Datos del representante ── -->
      <div class="reg-empresa-seccion">
        <h2>Datos del representante</h2>
        <p>La persona responsable de la cuenta. Su correo será el usuario de acceso.</p>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.repNombre }">
            <label for="rep-nombre">Nombre completo *</label>
            <input id="rep-nombre" v-model="form.repNombre" type="text" placeholder="Escribe tus nombres y apellidos" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
          <div class="form-group" :class="{ error: errores.repCargo }">
            <label for="rep-cargo">Cargo *</label>
            <input id="rep-cargo" v-model="form.repCargo" type="text" placeholder="Ej.: Responsable de Talento Humano" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.repCorreo }">
            <label for="rep-correo">Correo corporativo *</label>
            <input id="rep-correo" v-model="form.repCorreo" type="email" autocomplete="username" placeholder="nombre@compania.com.ec" />
            <span class="error-msg">Ingresa un correo válido.</span>
          </div>
          <div class="form-group" :class="{ error: errores.repTelefono }">
            <label for="rep-telefono">Teléfono de contacto *</label>
            <input id="rep-telefono" v-model="form.repTelefono" type="tel" inputmode="numeric" maxlength="10" placeholder="Ej.: 0991234567 o 052123456" />
            <span class="error-msg">Ingresa un número válido (9 o 10 dígitos).</span>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group" :class="{ error: errores.clave }">
            <label for="clave">Contraseña *</label>
            <InputClave id="clave" v-model="form.clave" autocomplete="new-password" placeholder="Mínimo 8 caracteres" />
            <span class="error-msg">Debe tener al menos 8 caracteres.</span>
          </div>
          <div class="form-group" :class="{ error: errores.confirmar }">
            <label for="confirmar">Confirmar contraseña *</label>
            <InputClave id="confirmar" v-model="form.confirmar" autocomplete="new-password" placeholder="Repite la contraseña" />
            <span class="error-msg">Las contraseñas no coinciden.</span>
          </div>
        </div>
      </div>

      <div class="reg-empresa-barra">
        <RouterLink to="/tipo-usuario" class="btn-volver">← Volver</RouterLink>
        <button type="submit" class="btn-continuar" :disabled="enviando">
          {{ enviando ? 'Guardando…' : 'Guardar y continuar →' }}
        </button>
      </div>
    </form>

    <p class="ayuda mt-2">¿Necesitas ayuda? <a href="#">Contactar a soporte</a></p>
  </div>
</template>