/* =============================================
   stores/auth.js — sesión y usuario actual (Supabase Auth + tabla `perfiles`)
   Roles: 'candidato' | 'empresa'  (los que usa router/index.js)

   - La sesión la guarda supabase-js (se restaura sola al recargar la página).
   - El perfil (rol, nombre, contacto, formación) está en la tabla `perfiles`;
     un trigger la rellena al registrarse (ver supabase/schema.sql).
   - Los archivos del candidato siguen en IndexedDB (lib/archivosDB.js) hasta
     el paso de Storage.
   - La app espera a iniciar() antes de montar el router (ver main.js), así los
     guards ya saben si hay sesión.
   ============================================= */
import { defineStore } from 'pinia'
import { supabase } from '@/lib/supabase'
import { guardarArchivo, eliminarArchivosDeUsuario } from '@/lib/archivosDB'

function exigirSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Revisa las claves del archivo .env y reinicia npm run dev.')
  }
}

/* Mensajes de Supabase → español legible */
function traducirError(error) {
  const m = String(error?.message ?? '')
  const c = error?.code
  if (c === 'invalid_credentials' || /invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.'
  if (c === 'email_not_confirmed' || /email not confirmed/i.test(m)) return 'Confirma tu correo antes de iniciar sesión.'
  if (c === 'user_already_exists' || /already registered/i.test(m)) return 'Ya existe una cuenta con ese correo.'
  if (c === 'weak_password') return 'La contraseña es demasiado débil.'
  if (c === 'same_password') return 'La nueva contraseña debe ser distinta de la actual.'
  if (/database error saving new user/i.test(m)) {
    return 'No se pudo crear la cuenta. Si eres empresa, revisa que el RUC no esté ya registrado.'
  }
  if (error?.status === 429 || /rate limit/i.test(m)) return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.'
  if (/failed to fetch|network/i.test(m)) return 'No hay conexión con el servidor.'
  return m || 'Ocurrió un error inesperado.'
}

/* Fila de `perfiles` → { nombre, telefono, direccion, ciudad, cedula, formacion } */
function aPerfil(fila) {
  const f = fila?.formacion ?? {}
  return {
    nombre: fila?.nombre ?? '',
    telefono: fila?.telefono ?? '',
    direccion: fila?.direccion ?? '',
    ciudad: fila?.ciudad ?? '',
    cedula: fila?.cedula ?? '',
    formacion: {
      pregrado: [...(f.pregrado ?? [])],
      maestria: [...(f.maestria ?? [])],
      certificado: [...(f.certificado ?? [])],
    },
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    usuario: null,       // { id, nombre, correo, rol }
    datosPerfil: null,   // ver aPerfil()
    listo: false,        // ya se intentó restaurar la sesión
    cargando: false,
    error: null,
  }),

  getters: {
    estaAutenticado: (s) => !!s.usuario,
    rol: (s) => s.usuario?.rol ?? null,
    /* Página de inicio según el rol */
    rutaInicio: (s) => (s.usuario?.rol === 'empresa' ? '/empresa' : '/ofertas'),

    /* Perfil del candidato con sesión: { nombre, telefono, direccion, ciudad, cedula,
       formacion: { pregrado: [], maestria: [], certificado: [] } } (textos; los archivos están en lib/archivosDB.js) */
    perfil: (s) => (s.usuario ? s.datosPerfil : null),

    /* Lo que ve la empresa al postular: { carrera, formacion } → solicitudes.postular(usuario, oferta, auth.resumenPerfil) */
    resumenPerfil() {
      const f = this.perfil?.formacion
      return {
        carrera: (f?.pregrado ?? []).join(' · '),
        formacion: [...(f?.maestria ?? []), ...(f?.certificado ?? [])].join(' · '),
      }
    },
  },

  actions: {
    /* Se llama una vez al arrancar (main.js): restaura la sesión guardada por Supabase */
    async iniciar() {
      if (this.listo) return
      if (!supabase) {
        this.listo = true
        return
      }
      try {
        const { data } = await supabase.auth.getSession()
        if (data.session?.user) await this.cargarUsuario(data.session.user)
      } catch {
        this.vaciar() // sin red o sin perfil: queda sin sesión (la de Supabase no se borra)
      }
      /* Cierre de sesión desde otra pestaña */
      supabase.auth.onAuthStateChange((evento) => {
        if (evento === 'SIGNED_OUT') this.vaciar()
      })
      this.listo = true
    },

    vaciar() {
      this.usuario = null
      this.datosPerfil = null
    },

    /* Lee `perfiles` y arma el usuario. Lanza Error si la cuenta no tiene perfil. */
    async cargarUsuario(user) {
      const { data, error } = await supabase.from('perfiles').select('*').eq('id', user.id).maybeSingle()
      if (error) throw new Error(traducirError(error))
      if (!data) throw new Error('No se encontró el perfil de esta cuenta.')
      this.datosPerfil = aPerfil(data)
      this.usuario = { id: data.id, nombre: data.nombre, correo: data.correo || user.email || '', rol: data.rol }
      return this.usuario
    },

    /* Devuelve el usuario si entra; lanza Error con mensaje legible si falla */
    async login(correo, clave) {
      this.cargando = true
      this.error = null
      try {
        exigirSupabase()
        const { data, error } = await supabase.auth.signInWithPassword({
          email: String(correo).trim().toLowerCase(),
          password: clave,
        })
        if (error) throw new Error(traducirError(error))
        try {
          return await this.cargarUsuario(data.user)
        } catch (e) {
          await supabase.auth.signOut().catch(() => {}) // cuenta sin perfil: no dejar sesión a medias
          throw e
        }
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.cargando = false
      }
    },

    /* Registra un candidato y abre sesión. El trigger crea su fila en `perfiles`.
       datos: { nombre, correo, clave, telefono, direccion, ciudad, cedula,
                formacion: { pregrado, maestria, certificado }  → textos
                archivos:  { cv, pregrado, maestria, certificado } → File[] }
       Los archivos se guardan en IndexedDB (temporal). Si fallan, la cuenta ya existe:
       el candidato puede subirlos de nuevo desde su perfil. */
    async registrar(datos) {
      this.cargando = true
      this.error = null
      try {
        exigirSupabase()
        const correo = datos.correo.trim().toLowerCase()
        const { data, error } = await supabase.auth.signUp({
          email: correo,
          password: datos.clave,
          options: {
            data: {
              rol: 'candidato',
              nombre: datos.nombre,
              telefono: datos.telefono,
              direccion: datos.direccion,
              ciudad: datos.ciudad,
              cedula: datos.cedula,
              formacion: datos.formacion,
            },
          },
        })
        if (error) throw new Error(traducirError(error))
        if (!data.session) {
          throw new Error('Cuenta creada. Confirma tu correo y luego inicia sesión.')
        }

        const usuario = await this.cargarUsuario(data.user)
        try {
          for (const [categoria, lista] of Object.entries(datos.archivos ?? {})) {
            for (const archivo of lista) await guardarArchivo(usuario.id, categoria, archivo)
          }
        } catch {
          await eliminarArchivosDeUsuario(usuario.id).catch(() => {}) // sin archivos a medias
        }
        return usuario
      } catch (e) {
        this.error = e.message
        throw e
      } finally {
        this.cargando = false
      }
    },

    /* Crea la cuenta de una empresa SIN dejar sesión abierta (la app muestra una
       confirmación y la empresa inicia sesión). El trigger crea `perfiles` y `empresas`.
       empresa: { nombreComercial, razonSocial, ruc, sector, ciudad, sitioWeb, direccion }
       responsable: { nombre, cargo, correo, telefono }  ·  Devuelve el id del usuario. */
    async registrarEmpresa({ empresa, responsable, clave }) {
      exigirSupabase()
      const correo = responsable.correo.trim().toLowerCase()
      const { data, error } = await supabase.auth.signUp({
        email: correo,
        password: clave,
        options: {
          data: {
            rol: 'empresa',
            empresa: {
              nombre_comercial: empresa.nombreComercial,
              razon_social: empresa.razonSocial,
              ruc: empresa.ruc,
              sector: empresa.sector,
              ciudad: empresa.ciudad,
              sitio_web: empresa.sitioWeb,
              direccion: empresa.direccion,
            },
            responsable: { nombre: responsable.nombre, cargo: responsable.cargo, telefono: responsable.telefono },
          },
        },
      })
      if (error) throw new Error(traducirError(error))
      if (data.session) await supabase.auth.signOut().catch(() => {})
      return data.user?.id ?? null
    },

    /* Guarda los datos del perfil del candidato con sesión (nombre, contacto y formación en texto).
       El correo no se edita: es el usuario de acceso. */
    async guardarPerfil({ nombre, telefono, direccion, ciudad, cedula, formacion }) {
      const u = this.usuario
      if (!u || u.rol !== 'candidato') throw new Error('Inicia sesión como candidato para editar tu perfil.')
      exigirSupabase()
      const lista = (l) => [...(l ?? [])]
      const cambios = {
        nombre, telefono, direccion, ciudad, cedula,
        formacion: { pregrado: lista(formacion?.pregrado), maestria: lista(formacion?.maestria), certificado: lista(formacion?.certificado) },
      }
      const { data, error } = await supabase.from('perfiles').update(cambios).eq('id', u.id).select().single()
      if (error) throw new Error(traducirError(error))
      this.datosPerfil = aPerfil(data)
      if (data.nombre !== u.nombre) this.usuario = { ...u, nombre: data.nombre }
      return this.datosPerfil
    },

    /* Cambia la contraseña del usuario con sesión (verifica la actual) */
    async cambiarClave(actual, nueva) {
      const u = this.usuario
      if (!u) throw new Error('Inicia sesión para cambiar tu contraseña.')
      exigirSupabase()
      const { error: errorActual } = await supabase.auth.signInWithPassword({ email: u.correo, password: actual })
      if (errorActual) throw new Error('La contraseña actual es incorrecta.')
      const { error } = await supabase.auth.updateUser({ password: nueva })
      if (error) throw new Error(traducirError(error))
    },

    async logout() {
      this.vaciar() // primero la app, para que la navegación ya no vea sesión
      if (supabase) await supabase.auth.signOut().catch(() => {})
    },
  },
})