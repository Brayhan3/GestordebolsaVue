<script setup>
/* =============================================
   PerfilView — Perfil del graduado (candidato)
   Ruta: /perfil   (legacy: perfil.html + perfil.js)

   - Datos personales + formación (texto) → auth.perfil / auth.guardarPerfil()
   - CV (uno solo: el nuevo reemplaza al anterior) y archivos de formación
     (títulos, maestrías, certificados) → lib/archivosDB.js (IndexedDB)
   - Reutiliza FilaFormacion.vue: los archivos ya guardados se leen como File
     y al guardar solo se sube lo nuevo y se borra lo quitado.
   - Un solo botón "Guardar cambios"; avisa si sales con cambios sin guardar.
   - El correo no se edita: es el usuario de acceso.
   ============================================= */
import { reactive, ref, computed, nextTick, onMounted } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import FilaFormacion from '@/components/FilaFormacion.vue'
import { useAuthStore } from '@/stores/auth'
import { useValidaciones } from '@/composables/useValidaciones'
import { ACEPTA_CV, MAX_MB } from '@/composables/useArchivos'
import { listarArchivos, obtenerArchivo, guardarArchivo, eliminarArchivo } from '@/lib/archivosDB'

const auth = useAuthStore()
const { errores, validar } = useValidaciones()

const CATEGORIAS = ['cv', 'pregrado', 'maestria', 'certificado']

const form = reactive({ nombre: '', telefono: '', direccion: '', ciudad: '', cedula: '' })
const formacion = reactive({ pregrado: [], maestria: [], certificado: [] }) // [{ texto, fijado }]
const archivos = reactive({ cv: [], pregrado: [], maestria: [], certificado: [] }) // [File]

const idDe = new WeakMap()                                   // File guardado → id en IndexedDB
const guardados = { cv: [], pregrado: [], maestria: [], certificado: [] } // ids hoy en IndexedDB

const original = ref('')   // "firma" de lo guardado, para detectar cambios
const cargando = ref(true)
const guardando = ref(false)
const aviso = ref('')
const guardado = ref(false)

const iconos = {
  cv: ['<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/>', '<path d="M14 3v5h5M9 13h6M9 17h6"/>'],
  pregrado: ['<path d="M12 3L2 8l10 5 10-5-10-5z"/>', '<path d="M2 8v6c0 3 4.5 5 10 5s10-2 10-5V8"/>'],
  maestria: ['<rect x="3" y="3" width="18" height="18" rx="2"/>', '<path d="M3 9h18M9 21V9"/>'],
  certificado: ['<circle cx="12" cy="12" r="9"/>', '<path d="M9 12l2 2 4-4"/>'],
}

/* Solo textos con más de 2 caracteres (misma regla que Fijar) */
const textos = (lista) => lista.map((i) => i.texto.trim()).filter((t) => t.length > 2)

const iniciales = computed(() =>
  (auth.usuario?.nombre ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase() || '?',
)

/* ── Carga ── */
async function archivosDe(categoria) {
  const metas = (await listarArchivos(auth.usuario.id, categoria)).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const lista = []
  for (const m of metas) {
    const reg = await obtenerArchivo(m.id)
    if (!reg?.blob) continue
    const f = reg.blob instanceof File ? reg.blob : new File([reg.blob], m.nombre, { type: m.tipo })
    idDe.set(f, m.id)
    lista.push(f)
  }
  guardados[categoria] = lista.map((f) => idDe.get(f))
  return lista
}

async function cargar() {
  const p = auth.perfil
  for (const c of ['nombre', 'telefono', 'direccion', 'ciudad', 'cedula']) form[c] = p[c] ?? ''
  for (const c of ['pregrado', 'maestria', 'certificado']) {
    formacion[c] = p.formacion[c].map((texto) => ({ texto, fijado: true, error: false }))
  }
  for (const c of CATEGORIAS) {
    try { archivos[c] = await archivosDe(c) } catch { archivos[c] = [] /* sin IndexedDB */ }
  }
  original.value = firma()
}

/* Lo que se guardaría hoy: si coincide con `original`, no hay cambios */
function firma() {
  return JSON.stringify({
    form: { ...form },
    formacion: Object.fromEntries(['pregrado', 'maestria', 'certificado'].map((c) => [c, textos(formacion[c])])),
    archivos: Object.fromEntries(CATEGORIAS.map((c) => [c, archivos[c].map((f) => idDe.get(f) ?? `nuevo:${f.name}:${f.size}`)])),
  })
}

const hayCambios = computed(() => !cargando.value && firma() !== original.value)

onMounted(async () => {
  await cargar()
  cargando.value = false
})

onBeforeRouteLeave(() => {
  if (hayCambios.value && !window.confirm('Tienes cambios sin guardar. ¿Salir de todos modos?')) return false
})

/* ── Guardar ── */
function validarTodo() {
  const ok = validar(form, {
    nombre: 'requerido', telefono: 'telefono', direccion: 'requerido', ciudad: 'requerido', cedula: 'requerido',
  })
  errores.cedula = errores.cedula || !/^[A-Za-z0-9]{6,20}$/.test(form.cedula.trim())
  return ok && !errores.cedula
}

async function guardar() {
  aviso.value = ''
  guardado.value = false
  if (!validarTodo()) {
    await nextTick()
    document.querySelector('.form-group.error')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }

  guardando.value = true
  try {
    /* 1) Archivos primero: si falla, los datos no se tocan. Lo ya subido no se repite al reintentar. */
    for (const c of CATEGORIAS) {
      const conservados = new Set(archivos[c].filter((f) => idDe.has(f)).map((f) => idDe.get(f)))
      for (const f of archivos[c].filter((x) => !idDe.has(x))) {
        const meta = await guardarArchivo(auth.usuario.id, c, f)
        idDe.set(f, meta.id)
        guardados[c].push(meta.id)
        conservados.add(meta.id)
      }
      for (const id of guardados[c].filter((x) => !conservados.has(x))) await eliminarArchivo(id)
      guardados[c] = [...conservados]
    }

    /* 2) Datos del perfil */
    await auth.guardarPerfil({
      nombre: form.nombre.trim(), telefono: form.telefono.trim(), direccion: form.direccion.trim(),
      ciudad: form.ciudad.trim(), cedula: form.cedula.trim(),
      formacion: { pregrado: textos(formacion.pregrado), maestria: textos(formacion.maestria), certificado: textos(formacion.certificado) },
    })

    await cargar() // vuelve a leer lo guardado y reinicia la detección de cambios
    guardado.value = true
  } catch (e) {
    aviso.value = e.name === 'QuotaExceededError'
      ? 'No hay espacio suficiente en el navegador para guardar los archivos.'
      : e.message || 'No se pudieron guardar los cambios.'
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    guardando.value = false
  }
}

async function descartar() {
  aviso.value = ''
  guardado.value = false
  Object.keys(errores).forEach((k) => delete errores[k])
  await cargar()
}
</script>

<template>
  <section class="page-content" style="max-width:1100px;">
    <p class="eyebrow">Bolsa de Empleo · ULEAM</p>
    <h1 class="page-title">Perfil del Graduado</h1>
    <p class="page-subtitle">Mantén tus datos de contacto al día y prepara tu hoja de vida y tu formación.</p>

    <div v-if="aviso" class="aviso error activo" role="alert">{{ aviso }}</div>
    <div v-if="guardado && !hayCambios" class="aviso exito activo" role="status">✓ Cambios guardados.</div>

    <p v-if="cargando" class="sin-resultados">Cargando tu perfil…</p>

    <form v-else novalidate @submit.prevent="guardar">
      <div class="perfil-layout">
        <!-- ══ Datos personales ══ -->
        <div>
          <div class="perfil-seccion">
            <div class="perfil-seccion-titulo">Datos personales</div>

            <div class="form-group" :class="{ error: errores.nombre }">
              <label for="perfil-nombre">Nombre completo</label>
              <input id="perfil-nombre" v-model="form.nombre" type="text" autocomplete="name" />
              <span class="error-msg">Este campo es obligatorio.</span>
            </div>

            <div class="form-group">
              <label for="perfil-correo">Correo electrónico</label>
              <input id="perfil-correo" :value="auth.usuario.correo" type="email" readonly class="solo-lectura" />
              <span class="nota-campo">Es tu usuario de acceso; no se cambia desde aquí.</span>
            </div>

            <div class="form-row">
              <div class="form-group" :class="{ error: errores.telefono }">
                <label for="perfil-telefono">Número telefónico / WhatsApp</label>
                <input id="perfil-telefono" v-model="form.telefono" type="tel" inputmode="numeric" maxlength="10" placeholder="09XXXXXXXX" />
                <span class="error-msg">Ingresa un número válido (10 dígitos).</span>
              </div>
              <div class="form-group" :class="{ error: errores.cedula }">
                <label for="perfil-cedula">Cédula o pasaporte</label>
                <input id="perfil-cedula" v-model="form.cedula" type="text" />
                <span class="error-msg">Entre 6 y 20 letras o números.</span>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group" :class="{ error: errores.direccion }">
                <label for="perfil-direccion">Dirección</label>
                <input id="perfil-direccion" v-model="form.direccion" type="text" />
                <span class="error-msg">Este campo es obligatorio.</span>
              </div>
              <div class="form-group" :class="{ error: errores.ciudad }">
                <label for="perfil-ciudad">Ciudad de residencia</label>
                <input id="perfil-ciudad" v-model="form.ciudad" type="text" />
                <span class="error-msg">Este campo es obligatorio.</span>
              </div>
            </div>
          </div>

        </div>

        <!-- ══ Identidad y hoja de vida ══ -->
        <div>
          <div class="perfil-avatar-card">
            <div class="avatar-circulo">
              {{ iniciales }}
              <div class="avatar-badge"></div>
            </div>
            <div class="perfil-nombre">{{ auth.usuario.nombre }}</div>
            <div class="perfil-carrera">{{ auth.resumenPerfil.carrera || 'Graduado ULEAM' }}</div>
          </div>

          <div class="perfil-seccion">
            <div class="perfil-seccion-titulo">📄 Hoja de vida (CV)</div>
            <p class="texto-cv">Se adjunta a tus postulaciones. Si subes otra, reemplaza a la anterior.</p>
            <FilaFormacion
              titulo="Hoja de vida (CV)"
              vacio="Aún no has adjuntado tu hoja de vida."
              :icono="iconos.cv"
              :accept="ACEPTA_CV"
              :multiple="false"
              v-model:archivos="archivos.cv"
            />
            <p class="formacion-nota">PDF, DOC o DOCX · Hasta {{ MAX_MB }} MB.</p>
          </div>
        </div>

        <!-- ══ Formación académica (ancho completo) ══ -->
        <div class="perfil-ancho">
          <div class="perfil-seccion">
            <div class="perfil-seccion-titulo">Formación académica</div>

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

            <p class="formacion-nota">PDF, JPG o PNG · Hasta {{ MAX_MB }} MB por archivo.</p>
          </div>
        </div>
      </div>

      <div class="barra-perfil">
        <span class="cambios-pendientes" :class="{ visible: hayCambios }">● Cambios sin guardar</span>
        <button type="button" class="btn btn-secondary" :disabled="!hayCambios || guardando" @click="descartar">Descartar cambios</button>
        <button type="submit" class="btn btn-primary" :disabled="!hayCambios || guardando">
          {{ guardando ? 'Guardando…' : 'Guardar cambios' }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped>
.solo-lectura { background: #f5f5f5; color: var(--texto-suave); cursor: not-allowed; }
.nota-campo { display: block; margin-top: 0.3rem; font-size: 0.75rem; color: var(--texto-suave); }
.texto-cv { font-size: 0.83rem; color: var(--texto-suave); margin-bottom: 0.5rem; }

.perfil-ancho { grid-column: 1 / -1; }

.barra-perfil {
  display: flex; justify-content: flex-end; align-items: center; gap: 0.75rem; flex-wrap: wrap;
  padding: 0 2rem 1.5rem; max-width: 1100px; margin: 0 auto;
}
/* .btn global ocupa el 100% del ancho: aquí van uno junto al otro */
.barra-perfil .btn { width: auto; display: inline-flex; padding: 0.65rem 1.4rem; }
.barra-perfil .btn:disabled { opacity: 0.5; cursor: not-allowed; }
@media (max-width: 889px) { .barra-perfil { padding: 0 1rem 1.5rem; } }
</style>