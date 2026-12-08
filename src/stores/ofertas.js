/* =============================================
   stores/ofertas.js — ofertas laborales
   Temporal: se guarda en localStorage (como empresas.js).
   La primera vez se siembra con OFERTAS de data/datos.js.
   Estados: solo 'Activa' | 'Cerrada'.

   TODO Supabase (tabla `ofertas`):
     cargar      → supabase.from('ofertas').select('*')
     crear       → .insert(datos).select().single()
     actualizar  → .update(cambios).eq('id', id).select().single()
     `creada` pasa a ser la columna created_at.
   ============================================= */
import { defineStore } from 'pinia'
import { OFERTAS } from '@/data/datos'

const CLAVE = 'uleam_ofertas'

/* Opciones de los selects: las usan FormOferta.vue y FiltrosOfertas.vue */
export const OPCIONES_OFERTA = {
  area: ['Administración', 'Tecnología', 'Contabilidad', 'Diseño', 'Salud', 'Educación', 'Otro'],
  modalidad: ['Presencial', 'Híbrida', 'Remota'],
  jornada: ['Tiempo completo', 'Medio tiempo', 'Por proyecto'],
  experiencia: ['Sin experiencia', '1 a 3 años', 'Más de 3 años'],
}
const ESTADOS = ['Activa', 'Cerrada']
const DIA_MS = 24 * 60 * 60 * 1000

/* Campos que se pueden guardar desde el formulario */
const CAMPOS_EDITABLES = [
  'titulo', 'area', 'modalidad', 'jornada', 'experiencia', 'ubicacion',
  'salario', 'descripcion', 'esperado', 'aprender', 'capacitacion', 'etiquetas',
]

function iniciales(nombre = '') {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

/* Convierte OFERTAS (con `dias`) al formato guardado (con `creada`) */
function semilla() {
  const ahora = Date.now()
  return OFERTAS.map(({ dias = 0, ...o }) => ({
    estado: 'Activa',
    empresaId: null,
    esperado: '',
    aprender: '',
    capacitacion: '',
    ...o,
    creada: new Date(ahora - dias * DIA_MS).toISOString(),
  }))
}

function leer() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE))
    if (Array.isArray(guardadas)) return guardadas
  } catch { /* datos corruptos → se vuelve a sembrar */ }
  const inicial = semilla()
  guardar(inicial)
  return inicial
}

function guardar(lista) {
  try { localStorage.setItem(CLAVE, JSON.stringify(lista)) } catch { /* sin almacenamiento */ }
}

/* Solo los campos del formulario, con textos recortados y etiquetas limpias */
function limpiar(datos) {
  const out = {}
  for (const campo of CAMPOS_EDITABLES) {
    if (!(campo in datos)) continue
    const v = datos[campo]
    out[campo] = campo === 'etiquetas'
      ? [...new Set((v ?? []).map((e) => String(e).trim()).filter(Boolean))]
      : String(v ?? '').trim()
  }
  return out
}

export const useOfertasStore = defineStore('ofertas', {
  state: () => ({
    ofertas: leer(),
    cargando: false,
  }),

  getters: {
    porId: (s) => (id) => s.ofertas.find((o) => o.id === Number(id)) ?? null,
    activas: (s) => s.ofertas.filter((o) => o.estado === 'Activa'),
    recomendadas: (s) => s.ofertas.filter((o) => o.recomendada && o.estado === 'Activa'),

    /* Ofertas de la empresa con sesión. Las sembradas no tienen empresaId,
       así que se reconocen por el nombre de la empresa. */
    deEmpresa: (s) => (usuario) => {
      if (!usuario) return []
      return s.ofertas
        .filter((o) => o.empresaId === usuario.id || (!o.empresaId && o.empresa === usuario.nombre))
        .sort((a, b) => b.creada.localeCompare(a.creada))
    },

    /* Días desde la publicación (para "hace X días") */
    diasPublicada: () => (oferta) =>
      Math.max(0, Math.floor((Date.now() - new Date(oferta.creada).getTime()) / DIA_MS)),
  },

  actions: {
    /* Con localStorage no hace falta; queda para Supabase */
    async cargar() {},

    /**
     * Crea una oferta. datos: campos del formulario + empresa, empresaId.
     * Devuelve la oferta creada (con id).
     */
    async crear(datos) {
      this.cargando = true
      try {
        const campos = limpiar(datos)
        if (!campos.titulo) throw new Error('La oferta necesita un título.')

        const empresa = String(datos.empresa ?? '').trim()
        const nueva = {
          id: this.ofertas.reduce((max, o) => Math.max(max, o.id), 0) + 1,
          ...campos,
          empresa,
          empresaId: datos.empresaId ?? null,
          iniciales: iniciales(empresa),
          estado: 'Activa',
          recomendada: false,
          creada: new Date().toISOString(),
        }

        this.ofertas = [nueva, ...this.ofertas]
        guardar(this.ofertas)
        return nueva
      } finally {
        this.cargando = false
      }
    },

    /* Actualiza campos del formulario. Devuelve la oferta actualizada. */
    async actualizar(id, cambios) {
      const oferta = this.porId(id)
      if (!oferta) throw new Error('La oferta no existe.')
      Object.assign(oferta, limpiar(cambios))
      guardar(this.ofertas)
      return oferta
    },

    /* Cambio directo: 'Activa' ↔ 'Cerrada' */
    async cambiarEstado(id, estado) {
      if (!ESTADOS.includes(estado)) throw new Error('Estado no válido.')
      const oferta = this.porId(id)
      if (!oferta) throw new Error('La oferta no existe.')
      oferta.estado = estado
      guardar(this.ofertas)
      return oferta
    },

    /* Solo desarrollo: borra lo guardado y vuelve a los datos de ejemplo */
    reiniciar() {
      this.ofertas = semilla()
      guardar(this.ofertas)
    },
  },
})