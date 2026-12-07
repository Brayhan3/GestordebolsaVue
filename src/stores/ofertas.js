/* =============================================
   stores/ofertas.js — ofertas laborales
   Legacy: OFERTAS (datos.js), filtros de index.js y funciones
   de ofertas de public/legacy/js/empresa.js
   Por ahora usa los datos de ejemplo; luego, tabla "ofertas" de Supabase.
   ============================================= */
import { defineStore } from 'pinia'
import { OFERTAS } from '@/data/datos'

export const useOfertasStore = defineStore('ofertas', {
  state: () => ({
    /* estado: 'Activa' por defecto hasta tener la columna en Supabase */
    ofertas: OFERTAS.map((o) => ({ estado: 'Activa', ...o })),
    cargando: false,
  }),

  getters: {
    porId: (s) => (id) => s.ofertas.find((o) => o.id === Number(id)),
    activas: (s) => s.ofertas.filter((o) => o.estado === 'Activa'),
    recomendadas: (s) => s.ofertas.filter((o) => o.recomendada && o.estado === 'Activa'),
  },

  actions: {
    /* TODO: supabase.from('ofertas').select('*') */
    async cargar() {},

    /* TODO: supabase.from('ofertas').insert(oferta) */
    async crear(oferta) {},

    /* TODO: supabase.from('ofertas').update(cambios).eq('id', id) */
    async actualizar(id, cambios) {
      const oferta = this.porId(id)
      if (oferta) Object.assign(oferta, cambios)
    },

    /* Activa | Pausada | Cerrada (legacy: cambiarEstadoOferta en empresa.js) */
    async cambiarEstado(id, estado, motivo = '') {
      return this.actualizar(id, { estado, motivoCierre: motivo })
    },
  },
})
