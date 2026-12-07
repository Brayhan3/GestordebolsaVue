/* =============================================
   stores/solicitudes.js — postulaciones
   Legacy: CANDIDATOS (datos.js), public/legacy/js/solicitudes.js
   y funciones de candidatos de public/legacy/js/empresa.js
   Luego: tabla "postulaciones" de Supabase.
   ============================================= */
import { defineStore } from 'pinia'
import { CANDIDATOS } from '@/data/datos'

export const ESTADOS_POSTULACION = ['Enviada', 'En revisión', 'Aceptada', 'Rechazada']

export const useSolicitudesStore = defineStore('solicitudes', {
  state: () => ({
    postulaciones: CANDIDATOS.map((c) => ({ ...c })),
    cargando: false,
  }),

  getters: {
    porId: (s) => (id) => s.postulaciones.find((p) => p.id === Number(id)),
    deOferta: (s) => (ofertaId) => s.postulaciones.filter((p) => p.ofertaId === Number(ofertaId)),
    sinRevisar: (s) => s.postulaciones.filter((p) => p.estado === 'Enviada').length,
  },

  actions: {
    /* TODO: supabase.from('postulaciones').select('*, ofertas(*), perfiles(*)') */
    async cargar() {},

    /* TODO: supabase.from('postulaciones').insert({ oferta_id, candidato_id }) */
    async postular(ofertaId) {},

    /* TODO: supabase.from('postulaciones').update({ estado }).eq('id', id) */
    async cambiarEstado(id, estado) {
      const p = this.porId(id)
      if (p) p.estado = estado
    },
  },
})
