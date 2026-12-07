/* =============================================
   stores/auth.js — sesión y usuario actual
   Legacy: validarLogin() y validarRegistro() en public/legacy/js/validaciones.js
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'

const CLAVE = 'uleam_sesion_demo'

function leerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE)) } catch { return null }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    usuario: leerSesion(), // { id, nombre, correo, rol: 'candidato' | 'empresa' }
    cargando: false,
    error: null,
  }),

  getters: {
    estaAutenticado: (s) => !!s.usuario,
    rol: (s) => s.usuario?.rol ?? null,
  },

  actions: {
    /* Solo desarrollo: entra sin backend para recorrer las vistas */
    loginDemo(rol) {
      this.usuario = rol === 'empresa'
        ? { id: 'demo-empresa', nombre: 'Consultora Horizonte', rol }
        : { id: 'demo-candidato', nombre: 'Brayhan Torres', rol }
      try { localStorage.setItem(CLAVE, JSON.stringify(this.usuario)) } catch { /* ignorar */ }
    },

    /* TODO: supabase.auth.signInWithPassword({ email, password }) y leer el rol de la tabla perfiles */
    async login(correo, clave) {
      if (!supabase) throw new Error('Supabase no está configurado (.env)')
      throw new Error('Pendiente de implementar')
    },

    /* TODO: supabase.auth.signUp(...) + insertar en perfiles / empresas */
    async registrar(datos) {
      throw new Error('Pendiente de implementar')
    },

    async logout() {
      if (supabase) await supabase.auth.signOut()
      this.usuario = null
      try { localStorage.removeItem(CLAVE) } catch { /* ignorar */ }
    },
  },
})
