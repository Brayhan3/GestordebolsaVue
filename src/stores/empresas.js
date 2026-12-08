/* =============================================
   stores/empresas.js — compañía de la empresa con sesión (tabla `empresas` de Supabase)
   - registrar()  → crea la cuenta (auth.registrarEmpresa); un trigger de la base crea
                    `perfiles` y `empresas`. No deja sesión abierta.
   - cargar()     → lee los datos de la compañía del usuario con sesión.
   - actualizar() → edita los campos permitidos (el nombre comercial y el correo no se editan).
   `ultimo` guarda en sessionStorage lo recién registrado para la pantalla de confirmación
   (sobrevive a F5; nunca incluye la contraseña).
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'

const CLAVE_ULTIMO = 'uleam_empresa_ultimo'

function leerUltimo() {
  try { return JSON.parse(sessionStorage.getItem(CLAVE_ULTIMO)) } catch { return null }
}

function exigirSupabase() {
  if (!supabase) throw new Error('Supabase no está configurado. Revisa las claves del archivo .env.')
}

/* Fila de `empresas` → { id, empresa, responsable, creado } (la forma que usan las vistas) */
function aRegistro(fila, correo = '') {
  return {
    id: fila.id,
    empresa: {
      nombreComercial: fila.nombre_comercial, razonSocial: fila.razon_social, ruc: fila.ruc,
      sector: fila.sector, ciudad: fila.ciudad, sitioWeb: fila.sitio_web, direccion: fila.direccion,
    },
    responsable: {
      nombre: fila.responsable_nombre, cargo: fila.responsable_cargo,
      correo, telefono: fila.responsable_telefono,
    },
    creado: fila.creado,
  }
}

/* Campos editables: clave de la vista → columna de la tabla */
const COLUMNAS_EMPRESA = {
  razonSocial: 'razon_social', ruc: 'ruc', sector: 'sector', ciudad: 'ciudad',
  sitioWeb: 'sitio_web', direccion: 'direccion',
}
const COLUMNAS_RESPONSABLE = { nombre: 'responsable_nombre', cargo: 'responsable_cargo', telefono: 'responsable_telefono' }

function traducirError(error) {
  if (error?.code === '23505') return 'Ya hay una compañía registrada con ese RUC.'
  if (error?.code === '23514') return 'El RUC debe tener 13 dígitos.'
  if (/failed to fetch|network/i.test(error?.message ?? '')) return 'No hay conexión con el servidor.'
  return error?.message || 'No se pudo completar la operación.'
}

export const useEmpresasStore = defineStore('empresas', {
  state: () => ({
    propia: null,          // compañía del usuario con sesión
    ultimo: leerUltimo(),  // { empresa, responsable } recién registrada
    cargando: false,
  }),

  getters: {
    /* Compañía del usuario con sesión (o null si aún no se cargó) */
    deUsuario: (s) => (usuario) => (usuario && s.propia?.id === usuario.id ? s.propia : null),
  },

  actions: {
    /* datos: { empresa: { nombreComercial, razonSocial, ruc, sector, ciudad, sitioWeb, direccion },
                responsable: { nombre, cargo, correo, telefono }, clave } */
    async registrar({ empresa, responsable, clave }) {
      const auth = useAuthStore()
      this.cargando = true
      try {
        await auth.registrarEmpresa({ empresa, responsable, clave })
        const ultimo = {
          empresa: { ...empresa },
          responsable: { ...responsable, correo: responsable.correo.trim().toLowerCase() },
        }
        this.propia = null
        this.ultimo = ultimo
        try { sessionStorage.setItem(CLAVE_ULTIMO, JSON.stringify(ultimo)) } catch { /* ignorar */ }
        return ultimo
      } finally {
        this.cargando = false
      }
    },

    /* Lee la compañía del usuario con sesión. Devuelve el registro o null. */
    async cargar() {
      const auth = useAuthStore()
      const u = auth.usuario
      if (!u || u.rol !== 'empresa') return null
      exigirSupabase()
      const { data, error } = await supabase.from('empresas').select('*').eq('id', u.id).maybeSingle()
      if (error) throw new Error(traducirError(error))
      this.propia = data ? aRegistro(data, u.correo) : null
      return this.propia
    },

    /* cambios: { empresa?: {...}, responsable?: {...} } (solo los campos a cambiar).
       El nombre comercial y el correo no se editan: el primero identifica las ofertas
       y el segundo es el usuario de acceso. */
    async actualizar(usuario, { empresa = {}, responsable = {} }) {
      if (!usuario || usuario.rol !== 'empresa') throw new Error('Inicia sesión como empresa para editar el perfil.')
      exigirSupabase()

      const cambios = {}
      for (const [clave, columna] of Object.entries(COLUMNAS_EMPRESA)) if (clave in empresa) cambios[columna] = empresa[clave]
      for (const [clave, columna] of Object.entries(COLUMNAS_RESPONSABLE)) if (clave in responsable) cambios[columna] = responsable[clave]
      if (!Object.keys(cambios).length) return this.propia

      const { data, error } = await supabase.from('empresas').update(cambios).eq('id', usuario.id).select().single()
      if (error) throw new Error(traducirError(error))
      this.propia = aRegistro(data, usuario.correo)
      return this.propia
    },

    limpiarUltimo() {
      this.ultimo = null
      try { sessionStorage.removeItem(CLAVE_ULTIMO) } catch { /* ignorar */ }
    },
  },
})