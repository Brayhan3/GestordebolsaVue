/* =============================================
   stores/solicitudes.js — postulaciones (tabla `postulaciones` de Supabase)

   Postulación: { id, ofertaId, usuarioId, nombre, iniciales, correo,
                  carrera, formacion, estado, creada }
   Estados: 'Enviada' | 'En revisión' | 'Aceptada' | 'Rechazada'

   - nombre, correo, carrera y formación se leen de `perfiles` con un join; no se copian.
   - Las políticas RLS (supabase/schema.sql) hacen que cada usuario reciba solo lo suyo:
       candidato → sus postulaciones · empresa → las de sus ofertas.
   - Se cargan una vez con sesión iniciada (lo hace el guard del router).
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'

export const ESTADOS_POSTULACION = ['Enviada', 'En revisión', 'Aceptada', 'Rechazada']

const DIA_MS = 24 * 60 * 60 * 1000
const COLUMNAS = '*, perfiles(nombre, correo, formacion)'

function exigirSupabase() {
  if (!supabase) throw new Error('Supabase no está configurado. Revisa las claves del archivo .env.')
}

function traducirError(error) {
  if (error?.code === '23505') return 'Ya postulaste a esta oferta.'
  if (error?.code === '42501') return 'No se puede completar la operación (¿la oferta sigue activa?).'
  if (error?.code === 'PGRST116') return 'La postulación no existe o no tienes permiso para modificarla.'
  if (/failed to fetch|network/i.test(error?.message ?? '')) return 'No hay conexión con el servidor.'
  return error?.message || 'No se pudo completar la operación.'
}

function iniciales(nombre = '') {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

/* Fila de `postulaciones` (+ perfil) → postulación de la app */
function aPostulacion(fila) {
  const perfil = fila.perfiles ?? {}
  const f = perfil.formacion ?? {}
  const nombre = perfil.nombre ?? ''
  return {
    id: fila.id,
    ofertaId: fila.oferta_id,
    usuarioId: fila.usuario_id,
    nombre,
    iniciales: iniciales(nombre),
    correo: perfil.correo ?? '',
    carrera: (f.pregrado ?? []).join(' · '),
    formacion: [...(f.maestria ?? []), ...(f.certificado ?? [])].join(' · '),
    estado: fila.estado,
    creada: fila.creada,
  }
}

export const useSolicitudesStore = defineStore('solicitudes', {
  state: () => ({
    postulaciones: [],
    cargada: false,   // ya se leyeron de Supabase
    cargando: false,
    error: null,
  }),

  getters: {
    porId: (s) => (id) => s.postulaciones.find((p) => String(p.id) === String(id)) ?? null,
    deOferta: (s) => (ofertaId) => s.postulaciones.filter((p) => p.ofertaId === Number(ofertaId)),
    sinRevisar: (s) => s.postulaciones.filter((p) => p.estado === 'Enviada').length,

    /* Postulaciones del candidato con sesión, de la más reciente a la más antigua */
    deUsuario: (s) => (usuarioId) =>
      s.postulaciones
        .filter((p) => usuarioId && p.usuarioId === usuarioId)
        .sort((a, b) => (b.creada ?? '').localeCompare(a.creada ?? '')),

    /* La postulación de un usuario a una oferta (o null) */
    deUsuarioEnOferta: (s) => (usuarioId, ofertaId) =>
      s.postulaciones.find((p) => usuarioId && p.usuarioId === usuarioId && p.ofertaId === Number(ofertaId)) ?? null,

    /* "Hoy", "Ayer", "Hace 3 días" */
    textoTiempo: () => (p) => {
      if (!p.creada) return ''
      const d = Math.floor((Date.now() - new Date(p.creada).getTime()) / DIA_MS)
      return d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : `Hace ${d} días`
    },
  },

  actions: {
    /* Lee las postulaciones visibles para el usuario con sesión. Lanza Error si falla. */
    async cargar() {
      this.cargando = true
      this.error = null
      try {
        exigirSupabase()
        const { data, error } = await supabase.from('postulaciones').select(COLUMNAS).order('creada', { ascending: false })
        if (error) throw new Error(traducirError(error))
        this.postulaciones = data.map(aPostulacion)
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
      this.postulaciones = []
      this.cargada = false
      this.error = null
    },

    /**
     * Postula al usuario con sesión a una oferta activa.
     * usuario: auth.usuario  ·  oferta: objeto de stores/ofertas.js
     * (el tercer parámetro ya no se usa: carrera y formación salen de `perfiles`)
     * Devuelve la postulación creada. Lanza Error si no se puede.
     */
    async postular(usuario, oferta) {
      if (!usuario || usuario.rol !== 'candidato') throw new Error('Inicia sesión como candidato para postular.')
      if (!oferta) throw new Error('La oferta no existe.')
      if (oferta.estado !== 'Activa') throw new Error('Esta oferta ya no recibe postulaciones.')
      if (this.deUsuarioEnOferta(usuario.id, oferta.id)) throw new Error('Ya postulaste a esta oferta.')

      this.cargando = true
      try {
        exigirSupabase()
        const { data, error } = await supabase
          .from('postulaciones')
          .insert({ oferta_id: oferta.id, usuario_id: usuario.id })
          .select(COLUMNAS)
          .single()
        if (error) throw new Error(traducirError(error))

        const nueva = aPostulacion(data)
        this.postulaciones = [nueva, ...this.postulaciones]
        return nueva
      } finally {
        this.cargando = false
      }
    },

    /* Lo usa la empresa (CandidatosView / CandidatoDetalleView) */
    async cambiarEstado(id, estado) {
      if (!ESTADOS_POSTULACION.includes(estado)) throw new Error('Estado no válido.')
      exigirSupabase()
      const p = this.porId(id)
      if (!p) throw new Error('La postulación no existe.')
      const { data, error } = await supabase.from('postulaciones').update({ estado }).eq('id', p.id).select(COLUMNAS).single()
      if (error) throw new Error(traducirError(error))
      Object.assign(p, aPostulacion(data)) // se conserva el mismo objeto: las vistas lo siguen viendo
      return p
    },
  },
})