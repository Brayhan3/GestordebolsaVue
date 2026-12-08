/* =============================================
   stores/solicitudes.js — postulaciones
   Temporal: se guarda en localStorage (como ofertas.js y empresas.js).
   La primera vez se siembra con CANDIDATOS de data/datos.js.

   Postulación: { id, ofertaId, usuarioId, nombre, iniciales, correo,
                  carrera, formacion, estado, creada }
   Estados: 'Enviada' | 'En revisión' | 'Aceptada' | 'Rechazada'

   TODO Supabase (tabla `postulaciones`, única por oferta_id + usuario_id):
     postular      → .insert({ oferta_id, usuario_id }).select().single()
     cambiarEstado → .update({ estado }).eq('id', id)
     nombre/carrera se leen con join a `perfiles` en lugar de copiarlos.
   ============================================= */
import { defineStore } from 'pinia'
import { CANDIDATOS } from '@/data/datos'

export const ESTADOS_POSTULACION = ['Enviada', 'En revisión', 'Aceptada', 'Rechazada']

const CLAVE = 'uleam_postulaciones'
const DIA_MS = 24 * 60 * 60 * 1000

function leer() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE))
    if (Array.isArray(guardadas)) return guardadas
  } catch { /* datos corruptos → se vuelve a sembrar */ }
  const inicial = CANDIDATOS.map((c) => ({ usuarioId: null, ...c }))
  guardar(inicial)
  return inicial
}

function guardar(lista) {
  try { localStorage.setItem(CLAVE, JSON.stringify(lista)) } catch { /* sin almacenamiento */ }
}

function iniciales(nombre = '') {
  return nombre.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
}

export const useSolicitudesStore = defineStore('solicitudes', {
  state: () => ({
    postulaciones: leer(),
    cargando: false,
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

    /* "Hoy", "Ayer", "Hace 3 días". Las sembradas traen `tiempo` en texto. */
    textoTiempo: () => (p) => {
      if (!p.creada) return p.tiempo ?? ''
      const d = Math.floor((Date.now() - new Date(p.creada).getTime()) / DIA_MS)
      return d <= 0 ? 'Hoy' : d === 1 ? 'Ayer' : `Hace ${d} días`
    },
  },

  actions: {
    /* Con localStorage no hace falta; queda para Supabase */
    async cargar() {},

    /**
     * Postula al usuario con sesión a una oferta activa.
     * usuario: auth.usuario  ·  oferta: objeto de stores/ofertas.js
     * perfil (opcional): { carrera, formacion } para que la empresa lo vea
     * Devuelve la postulación creada. Lanza Error si no se puede.
     */
    async postular(usuario, oferta, perfil = {}) {
      if (!usuario || usuario.rol !== 'candidato') throw new Error('Inicia sesión como candidato para postular.')
      if (!oferta) throw new Error('La oferta no existe.')
      if (oferta.estado !== 'Activa') throw new Error('Esta oferta ya no recibe postulaciones.')
      if (this.deUsuarioEnOferta(usuario.id, oferta.id)) throw new Error('Ya postulaste a esta oferta.')

      this.cargando = true
      try {
        const nueva = {
          id: globalThis.crypto?.randomUUID?.() ?? `p-${Date.now().toString(36)}`,
          ofertaId: oferta.id,
          usuarioId: usuario.id,
          nombre: usuario.nombre,
          iniciales: iniciales(usuario.nombre),
          correo: usuario.correo ?? '',
          carrera: perfil.carrera ?? '',
          formacion: perfil.formacion ?? '',
          estado: 'Enviada',
          creada: new Date().toISOString(),
        }
        this.postulaciones = [nueva, ...this.postulaciones]
        guardar(this.postulaciones)
        return nueva
      } finally {
        this.cargando = false
      }
    },

    /* Lo usa la empresa (CandidatosView / CandidatoDetalleView) */
    async cambiarEstado(id, estado) {
      if (!ESTADOS_POSTULACION.includes(estado)) throw new Error('Estado no válido.')
      const p = this.porId(id)
      if (!p) throw new Error('La postulación no existe.')
      p.estado = estado
      guardar(this.postulaciones)
      return p
    },

    /* Solo desarrollo: vuelve a los datos de ejemplo */
    reiniciar() {
      this.postulaciones = CANDIDATOS.map((c) => ({ usuarioId: null, ...c }))
      guardar(this.postulaciones)
    },
  },
})