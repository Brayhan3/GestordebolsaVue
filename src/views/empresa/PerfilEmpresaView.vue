<script setup>
/* =============================================
   PerfilEmpresaView — Perfil de empresa
   Ruta: /empresa/perfil   (legacy: perfil_empresa.html + perfil_empresa.js)

   - Datos de la compañía y del representante (tabla `empresas` de Supabase), con
     edición campo por campo (stores/empresas.js → cargar / actualizar).
   - Cambio de contraseña (stores/auth.js → cambiarClave).
   - Actividad de la cuenta: ofertas y postulantes reales.
   El nombre comercial y el correo se muestran pero no se editan.
   ============================================= */
import { ref, reactive, computed, onMounted } from 'vue'
import { useEmpresasStore } from '@/stores/empresas'
import { useOfertasStore } from '@/stores/ofertas'
import { useSolicitudesStore } from '@/stores/solicitudes'
import { useAuthStore } from '@/stores/auth'

const empresas = useEmpresasStore()
const ofertas = useOfertasStore()
const solicitudes = useSolicitudesStore()
const auth = useAuthStore()

/* La compañía se lee de Supabase al abrir la vista */
const cargandoVista = ref(true)
const errorCarga = ref('')
onMounted(async () => {
  try {
    await empresas.cargar()
  } catch (e) {
    errorCarga.value = e.message || 'No se pudieron cargar los datos de la compañía.'
  } finally {
    cargandoVista.value = false
  }
})

const registro = computed(() => empresas.deUsuario(auth.usuario))
const empresa = computed(() => registro.value?.empresa ?? {})
const responsable = computed(() => registro.value?.responsable ?? {})

/* ── Campos ──
   grupo: 'empresa' | 'responsable' · tipo: texto | opcional | ruc | url | tel
   editable: false → solo lectura (con `nota`) */
const SECCIONES = [
  {
    titulo: 'Datos de la compañía',
    grupo: 'empresa',
    campos: [
      { clave: 'nombreComercial', etiqueta: 'Nombre comercial', editable: false, nota: 'Con este nombre publicas tus ofertas.' },
      { clave: 'razonSocial', etiqueta: 'Razón social', tipo: 'texto', error: 'Este campo es obligatorio.' },
      { clave: 'ruc', etiqueta: 'RUC', tipo: 'ruc', maxlength: 13, error: 'El RUC debe tener 13 dígitos.' },
      { clave: 'sector', etiqueta: 'Sector', tipo: 'opcional' },
      { clave: 'ciudad', etiqueta: 'Ciudad', tipo: 'texto', error: 'Este campo es obligatorio.' },
      { clave: 'sitioWeb', etiqueta: 'Sitio web', tipo: 'url', placeholder: 'https://www.empresa.com', error: 'Ingresa una URL válida (https://…).' },
      { clave: 'direccion', etiqueta: 'Dirección', tipo: 'opcional' },
    ],
  },
  {
    titulo: 'Datos del representante',
    grupo: 'responsable',
    campos: [
      { clave: 'nombre', etiqueta: 'Nombre completo', tipo: 'texto', error: 'Este campo es obligatorio.' },
      { clave: 'cargo', etiqueta: 'Cargo', tipo: 'opcional' },
      { clave: 'correo', etiqueta: 'Correo corporativo', editable: false, nota: 'Es tu usuario de acceso.' },
      { clave: 'telefono', etiqueta: 'Teléfono de contacto', tipo: 'tel', placeholder: '09XXXXXXXX', error: 'Ingresa un número válido (9–10 dígitos).' },
    ],
  },
]

const REGLAS = {
  texto: (v) => v !== '',
  opcional: () => true,
  ruc: (v) => /^\d{13}$/.test(v),
  url: (v) => v === '' || /^https?:\/\/\S+\.\S+$/i.test(v),
  tel: (v) => /^\d{9,10}$/.test(v),
}

const valorDe = (grupo, clave) => (grupo === 'empresa' ? empresa.value : responsable.value)[clave] ?? ''

/* ── Edición campo por campo ── */
const editando = ref(null) // 'grupo.clave'
const borrador = ref('')
const campoConError = ref(false)
const guardandoDato = ref(false)
const errorDatos = ref('')
const avisoDatos = ref('')

const idCampo = (grupo, clave) => `${grupo}.${clave}`

function abrir(grupo, campo) {
  errorDatos.value = ''
  avisoDatos.value = ''
  campoConError.value = false
  borrador.value = valorDe(grupo, campo.clave)
  editando.value = idCampo(grupo, campo.clave)
}

function cancelar() {
  editando.value = null
  campoConError.value = false
}

async function guardar(grupo, campo) {
  const valor = String(borrador.value ?? '').trim()
  if (!REGLAS[campo.tipo](valor)) {
    campoConError.value = true
    return
  }
  campoConError.value = false
  errorDatos.value = ''
  guardandoDato.value = true
  try {
    await empresas.actualizar(auth.usuario, { [grupo]: { [campo.clave]: valor } })
    avisoDatos.value = `${campo.etiqueta} actualizado.`
    editando.value = null
  } catch (e) {
    errorDatos.value = e.message || 'No se pudo guardar el cambio.'
  } finally {
    guardandoDato.value = false
  }
}

/* ── Contraseña ── */
const clave = reactive({ actual: '', nueva: '', confirmar: '' })
const erroresClave = reactive({ actual: false, nueva: false, confirmar: false })
const cambiandoClave = ref(false)
const avisoClave = reactive({ tipo: '', texto: '' })

async function cambiarClave() {
  erroresClave.actual = clave.actual === ''
  erroresClave.nueva = clave.nueva.length < 8
  erroresClave.confirmar = clave.confirmar === '' || clave.confirmar !== clave.nueva
  avisoClave.tipo = ''

  if (erroresClave.actual || erroresClave.nueva || erroresClave.confirmar) {
    Object.assign(avisoClave, { tipo: 'error', texto: 'Revisa los campos e inténtalo de nuevo.' })
    return
  }
  cambiandoClave.value = true
  try {
    await auth.cambiarClave(clave.actual, clave.nueva)
    Object.assign(clave, { actual: '', nueva: '', confirmar: '' })
    Object.assign(avisoClave, { tipo: 'exito', texto: '✓ Contraseña actualizada correctamente.' })
  } catch (e) {
    Object.assign(avisoClave, { tipo: 'error', texto: e.message || 'No se pudo cambiar la contraseña.' })
  } finally {
    cambiandoClave.value = false
  }
}

/* ── Cabecera y actividad ── */
const iniciales = computed(() =>
  (empresa.value.nombreComercial ?? auth.usuario?.nombre ?? '')
    .split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?',
)
const subtitulo = computed(() => [empresa.value.sector, empresa.value.ciudad].filter(Boolean).join(' · '))

const misOfertas = computed(() => ofertas.deEmpresa(auth.usuario))
const actividad = computed(() => {
  const ids = new Set(misOfertas.value.map((o) => o.id))
  const creado = registro.value?.creado
  return [
    ['Ofertas publicadas', misOfertas.value.length],
    ['Ofertas activas', misOfertas.value.filter((o) => o.estado === 'Activa').length],
    ['Total postulantes', solicitudes.postulaciones.filter((p) => ids.has(p.ofertaId)).length],
    ['Cuenta creada', creado ? new Date(creado).toLocaleDateString('es-EC', { month: 'short', year: 'numeric' }) : '—'],
  ]
})
</script>

<template>
  <div>
    <div style="max-width:1000px; margin:0 auto; padding:1.5rem 2rem; width:100%;">
      <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
      <h1 class="page-title">Perfil de empresa</h1>
      <p class="page-subtitle">Mantén los datos de la empresa actualizados y gestiona el acceso al panel.</p>
    </div>

    <div v-if="!registro" class="perfil-empresa-layout" style="grid-template-columns:1fr;">
      <div class="sin-resultados">
        {{ cargandoVista ? 'Cargando…' : errorCarga || 'No encontramos los datos de tu compañía.' }}
      </div>
    </div>

    <div v-else class="perfil-empresa-layout">
      <!-- ══ Columna izquierda ══ -->
      <div>
        <div class="empresa-avatar-card">
          <div class="empresa-avatar">{{ iniciales }}</div>
          <div class="empresa-nombre">{{ empresa.nombreComercial }}</div>
          <div v-if="subtitulo" class="empresa-sector">{{ subtitulo }}</div>
        </div>

        <div class="aviso exito" :class="{ activo: avisoDatos }" role="status">{{ avisoDatos }}</div>
        <div class="aviso error" :class="{ activo: errorDatos }" role="alert">{{ errorDatos }}</div>

        <div v-for="seccion in SECCIONES" :key="seccion.grupo" class="perfil-seccion">
          <div class="perfil-seccion-titulo">{{ seccion.titulo }}</div>

          <div v-for="campo in seccion.campos" :key="campo.clave" class="dato-fila">
            <div class="dato-label">{{ campo.etiqueta }}</div>

            <!-- Solo lectura / valor -->
            <div v-if="editando !== idCampo(seccion.grupo, campo.clave)" class="dato-valor-wrap">
              <span class="dato-valor">{{ valorDe(seccion.grupo, campo.clave) || '—' }}</span>
              <button
                v-if="campo.editable !== false"
                type="button"
                class="btn-editar-dato"
                @click="abrir(seccion.grupo, campo)"
              >
                Editar
              </button>
            </div>
            <div v-if="campo.editable === false" class="texto-suave-sm" style="margin-top:0;">{{ campo.nota }}</div>

            <!-- Edición -->
            <div
              v-if="editando === idCampo(seccion.grupo, campo.clave)"
              class="dato-edit-wrap visible"
              :class="{ error: campoConError }"
            >
              <input
                v-model="borrador"
                :type="campo.tipo === 'url' ? 'url' : campo.tipo === 'tel' ? 'tel' : 'text'"
                :placeholder="campo.placeholder ?? campo.etiqueta"
                :maxlength="campo.maxlength"
                :aria-label="campo.etiqueta"
                @keyup.enter="guardar(seccion.grupo, campo)"
                @keyup.esc="cancelar"
              />
              <span class="error-msg">{{ campo.error }}</span>
              <div class="dato-edit-acciones">
                <button type="button" class="btn-guardar-dato" :disabled="guardandoDato" @click="guardar(seccion.grupo, campo)">
                  ✓ Guardar
                </button>
                <button type="button" class="btn-cancelar-dato" @click="cancelar">Cancelar</button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- ══ Columna derecha ══ -->
      <div>
        <div class="perfil-seccion" style="margin-bottom:1rem;">
          <div class="perfil-seccion-titulo">🔒 Seguridad</div>
          <p class="texto-suave-sm" style="margin-bottom:1rem;">
            Cambia tu contraseña de acceso al panel. Usa una contraseña segura que no hayas usado antes.
          </p>

          <div class="form-group" :class="{ error: erroresClave.actual }">
            <label for="pass-actual">Contraseña actual</label>
            <input id="pass-actual" v-model="clave.actual" type="password" placeholder="••••••••" autocomplete="current-password" />
            <span class="error-msg">Este campo es obligatorio.</span>
          </div>
          <div class="form-group" :class="{ error: erroresClave.nueva }">
            <label for="pass-nueva">Nueva contraseña</label>
            <input id="pass-nueva" v-model="clave.nueva" type="password" placeholder="Mínimo 8 caracteres" autocomplete="new-password" />
            <span class="error-msg">La contraseña debe tener al menos 8 caracteres.</span>
          </div>
          <div class="form-group" :class="{ error: erroresClave.confirmar }">
            <label for="pass-confirmar">Confirmar nueva contraseña</label>
            <input id="pass-confirmar" v-model="clave.confirmar" type="password" placeholder="Repite la nueva contraseña" autocomplete="new-password" />
            <span class="error-msg">Las contraseñas no coinciden.</span>
          </div>

          <button
            type="button"
            class="btn-continuar"
            style="width:100%; justify-content:center;"
            :disabled="cambiandoClave"
            @click="cambiarClave"
          >
            {{ cambiandoClave ? 'Actualizando…' : 'Actualizar contraseña' }}
          </button>

          <div class="aviso mt-1" :class="[avisoClave.tipo, { activo: avisoClave.texto }]" :role="avisoClave.tipo === 'error' ? 'alert' : 'status'">
            {{ avisoClave.texto }}
          </div>
        </div>

        <div class="perfil-seccion">
          <div class="perfil-seccion-titulo">📊 Actividad de la cuenta</div>
          <div class="resumen-tabla" style="margin-top:0.5rem;">
            <div v-for="[etiqueta, valor] in actividad" :key="etiqueta" class="resumen-fila">
              <span>{{ etiqueta }}</span><span>{{ valor }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-guardar-dato[disabled],
.btn-continuar[disabled] { opacity: 0.6; cursor: wait; }
</style>