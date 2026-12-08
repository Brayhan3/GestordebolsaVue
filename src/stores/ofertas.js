/* =============================================
   stores/ofertas.js — ofertas laborales (tabla `ofertas` de Supabase)
   Estados: solo 'Activa' | 'Cerrada'.

   - Las ofertas se cargan una vez con sesión iniciada (lo hace el guard del router)
     y se mantienen en memoria; cada acción escribe en Supabase y actualiza esa lista.
   - Todo usuario con sesión puede leer las ofertas; solo la empresa dueña las crea,
     edita y cierra (políticas RLS de supabase/schema.sql).
   - Cada oferta: { id, empresaId, empresa, iniciales, titulo, area, modalidad, jornada,
     experiencia, ubicacion, salario, descripcion, esperado, aprender, capacitacion,
     etiquetas[], estado, recomendada, creada }
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'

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

function exigirSupabase() {
  if (!supabase) throw new Error('Supabase no está configurado. Revisa las claves del archivo .env.')
}

function traducirError(error) {
  if (error?.code === '42501') return 'Esta cuenta no tiene permiso para esa operación.'
  if (error?.code === 'PGRST116') return 'La oferta no existe o no te pertenece.'
  if (error?.code === '23514') return 'Alguno de los campos de la oferta no es válido.'
  if (/failed to fetch|network/i.test(error?.message ?? '')) return 'No hay conexión con el servidor.'
  return error?.message || 'No se pudo completar la operación.'
}

function iniciales(nombre = '') {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

/* Fila de la tabla → oferta de la app */
function aOferta(fila) {
  const { empresa_id: empresaId, ...resto } = fila
  return { ...resto, empresaId, iniciales: iniciales(fila.empresa), etiquetas: fila.etiquetas ?? [] }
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
    ofertas: [],
    cargada: false,   // ya se leyeron de Supabase
    cargando: false,
    error: null,
  }),

  getters: {
    porId: (s) => (id) => s.ofertas.find((o) => o.id === Number(id)) ?? null,
    activas: (s) => s.ofertas.filter((o) => o.estado === 'Activa'),
    recomendadas: (s) => s.ofertas.filter((o) => o.recomendada && o.estado === 'Activa'),

    /* Ofertas de la empresa con sesión, de la más reciente a la más antigua */
    deEmpresa: (s) => (usuario) => {
      if (!usuario) return []
      return s.ofertas
        .filter((o) => o.empresaId === usuario.id)
        .sort((a, b) => b.creada.localeCompare(a.creada))
    },

    /* Días desde la publicación (para "hace X días") */
    diasPublicada: () => (oferta) =>
      Math.max(0, Math.floor((Date.now() - new Date(oferta.creada).getTime()) / DIA_MS)),
  },

  actions: {
    /* Lee todas las ofertas. Lanza Error si falla (el estado queda `cargada: false`). */
    async cargar() {
      this.cargando = true
      this.error = null
      try {
        exigirSupabase()
        const { data, error } = await supabase.from('ofertas').select('*').order('creada', { ascending: false })
        if (error) throw new Error(traducirError(error))
        this.ofertas = data.map(aOferta)
        this.cargada = true
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.cargando = false
      }
    },

    /* Al cerrar sesión: se olvida todo y se vuelve a cargar en el próximo ingreso */
    vaciar() {
      this.ofertas = []
      this.cargada = false
      this.error = null
    },

    /**
     * Crea una oferta. datos: campos del formulario + empresa (nombre), empresaId.
     * Devuelve la oferta creada (con id).
     */
    async crear(datos) {
      this.cargando = true
      try {
        exigirSupabase()
        const campos = limpiar(datos)
        if (!campos.titulo) throw new Error('La oferta necesita un título.')
        if (!datos.empresaId) throw new Error('Inicia sesión como empresa para publicar ofertas.')

        const { data, error } = await supabase
          .from('ofertas')
          .insert({ ...campos, empresa: String(datos.empresa ?? '').trim(), empresa_id: datos.empresaId })
          .select()
          .single()
        if (error) throw new Error(traducirError(error))

        const nueva = aOferta(data)
        this.ofertas = [nueva, ...this.ofertas]
        return nueva
      } finally {
        this.cargando = false
      }
    },

    /* Actualiza campos del formulario. Devuelve la oferta actualizada. */
    async actualizar(id, cambios) {
      exigirSupabase()
      const oferta = this.porId(id)
      if (!oferta) throw new Error('La oferta no existe.')
      const { data, error } = await supabase.from('ofertas').update(limpiar(cambios)).eq('id', oferta.id).select().single()
      if (error) throw new Error(traducirError(error))
      Object.assign(oferta, aOferta(data)) // se conserva el mismo objeto: las vistas lo siguen viendo
      return oferta
    },

    /* Cambio directo: 'Activa' ↔ 'Cerrada' */
    async cambiarEstado(id, estado) {
      if (!ESTADOS.includes(estado)) throw new Error('Estado no válido.')
      exigirSupabase()
      const oferta = this.porId(id)
      if (!oferta) throw new Error('La oferta no existe.')
      const { data, error } = await supabase.from('ofertas').update({ estado }).eq('id', oferta.id).select().single()
      if (error) throw new Error(traducirError(error))
      Object.assign(oferta, aOferta(data))
      return oferta
    },
  },
})