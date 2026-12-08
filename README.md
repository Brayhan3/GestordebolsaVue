# Bolsa de Empleos ULEAM

Aplicación en **Vue 3 + Vite + Vue Router + Pinia**, con **Supabase** como backend
(autenticación con correo y contraseña, base de datos PostgreSQL y almacenamiento de archivos).

Dos tipos de usuario:
- **Candidato:** busca ofertas, postula, gestiona su perfil, su CV y sus certificados, y sigue el estado de sus postulaciones.
- **Empresa:** publica y cierra ofertas, revisa a los postulantes (con su CV) y cambia el estado de cada postulación.

## Puesta en marcha

### 1. Instalar

```bash
npm install
```

### 2. Crear el proyecto de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En **SQL Editor → New query**, pega el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo.
   Crea las tablas, las políticas de seguridad, el trigger de registro y el bucket `archivos`.
   Se puede volver a ejecutar sin problema.
3. En **Authentication → Sign In / Providers → Email**, desactiva **Confirm email** mientras desarrollas
   (con la confirmación activa, el registro no abre sesión).

### 3. Configurar las claves

Crea un archivo `.env` en la raíz (está en `.gitignore`; no lo subas a Git):

```
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=tu_clave_publica
```

Los dos valores están en **Project Settings → API** (o el botón **Connect**). La clave es la *anon* /
*publishable*, que es segura en el navegador porque las políticas RLS protegen los datos.
**Nunca pongas la clave `service_role` en el frontend.**

### 4. Arrancar

```bash
npm run dev      # http://localhost:5173
```

Vite lee el `.env` solo al iniciar: si lo cambias, reinicia el comando.

### 5. Crear cuentas

No hay cuentas de prueba: regístrate desde la propia app.
- Candidato: `/registro`
- Empresa: `/empresa/registro` (RUC de 13 dígitos, no repetido)

Para probar el flujo completo necesitas una cuenta de cada tipo; usa una ventana normal y otra de incógnito
para tener las dos sesiones a la vez.

## Alcance

- Autenticación solo con correo y contraseña.
- Sin APIs externas de ofertas.
- Ofertas con dos estados: `Activa` y `Cerrada`.
- Postulaciones con cuatro estados: `Enviada`, `En revisión`, `Aceptada`, `Rechazada`.
- CV único por candidato (el nuevo reemplaza al anterior) y títulos/certificados de a un archivo.
  Formatos: PDF, JPG, PNG; el CV también acepta Word. Máximo 5 MB por archivo.

## Estructura

```
├── supabase/
│   └── schema.sql            ← tablas, RLS, trigger de registro y bucket de Storage
├── src/
│   ├── main.js               ← restaura la sesión y luego monta la app (Pinia + Router)
│   ├── App.vue               ← NavBar + <RouterView> + SiteFooter + botón "Volver"
│   ├── assets/               ← style_global.css e imágenes
│   ├── components/           ← NavBar, SiteFooter, BaseModal, BadgeEstado, BotonVolver, OfertaCard,
│   │                           FiltrosOfertas, FormOferta, CandidatoCard, FilaFormacion
│   ├── views/                ← una vista por página
│   │   └── empresa/          ← panel, candidatos, ofertas y perfil de la empresa
│   ├── stores/               ← Pinia: auth, empresas, ofertas, solicitudes
│   ├── composables/          ← useValidaciones, useArchivos
│   ├── router/index.js       ← rutas, guard de sesión/rol y carga inicial de datos
│   └── lib/
│       ├── supabase.js       ← cliente de Supabase
│       └── archivosDB.js     ← subida, lectura y borrado de archivos (Storage)
└── index.html  vite.config.js  package.json
```

## Base de datos

| Tabla | Contenido |
|---|---|
| `perfiles` | Un perfil por usuario de Auth: rol, nombre, contacto y formación (texto) |
| `empresas` | Datos de la compañía y de su representante; RUC único |
| `ofertas` | Ofertas laborales, con su empresa y estado |
| `postulaciones` | Una por candidato y oferta, con su estado |
| `archivos` | Metadatos de los archivos; el contenido está en el bucket privado `archivos` |

Un trigger crea el perfil (y la compañía, si es empresa) al registrarse, leyendo los datos que envía la app
en `signUp`. Ver los comentarios de `supabase/schema.sql`.

### Seguridad (RLS)

- Cada usuario ve y edita solo lo suyo.
- Todos los usuarios con sesión pueden leer las ofertas; solo la empresa dueña las crea, edita y cierra.
- Un candidato solo puede postular a ofertas activas y no puede repetir.
- La empresa ve los perfiles, postulaciones y archivos únicamente de quienes postularon a sus ofertas, y es la
  única que puede cambiar el estado de esas postulaciones.
- Nadie puede cambiar su propio rol; el nombre comercial de la empresa no se edita desde la app.

## Cómo fluyen los datos

- **Sesión:** la guarda Supabase y se restaura al recargar. `main.js` espera a que termine antes de montar el
  router, así los guards ya saben quién es el usuario.
- **Ofertas y postulaciones:** el guard del router las lee una vez al entrar con sesión y las mantiene en
  memoria; cada acción escribe en Supabase y actualiza esa lista. Para ver cambios de otros usuarios hay que
  recargar la página.
- **Archivos:** se suben a Storage en `<id-del-usuario>/<archivo>`; la empresa los descarga solo si el
  candidato postuló a una de sus ofertas.

## Rutas

| Vista | Ruta | Acceso |
|---|---|---|
| `LandingView` | `/` | público |
| `TipoUsuarioView` | `/tipo-usuario` | público |
| `LoginView` | `/login` | público |
| `RegistroView` | `/registro` | público |
| `empresa/RegistroEmpresaView` | `/empresa/registro` | público |
| `empresa/RegistroEmpresaConfirmacionView` | `/empresa/registro/confirmacion` | público (tras registrarse) |
| `IndexView` | `/ofertas` | candidato |
| `OfertaView` | `/ofertas/:id` | candidato |
| `SolicitudesView` | `/postulaciones` | candidato |
| `PerfilView` | `/perfil` | candidato |
| `empresa/DashboardView` | `/empresa` | empresa |
| `empresa/CandidatosView` | `/empresa/candidatos` (`?oferta=id`) | empresa |
| `empresa/CandidatoDetalleView` | `/empresa/candidatos/:id` | empresa |
| `empresa/CrearOfertaView` | `/empresa/ofertas/nueva` | empresa |
| `empresa/EditarOfertaView` | `/empresa/ofertas/:id/editar` | empresa |
| `empresa/PerfilEmpresaView` | `/empresa/perfil` | empresa |
| `NotFoundView` | cualquier otra | público |

El router redirige según el rol: un candidato no entra a `/empresa/...` ni al revés.

## Scripts

```bash
npm run dev       # servidor de desarrollo
npm run build     # compilación de producción en dist/
npm run preview   # sirve dist/ en local
```

## Pendiente / ideas

- Activar la confirmación de correo antes de publicar (hoy está desactivada para desarrollo).
- Poder renombrar la empresa (hoy el nombre comercial no se edita porque ata las ofertas a la compañía).
- Actualización en tiempo real de postulaciones con Supabase Realtime.
- Sembrar ofertas de ejemplo con un script SQL una vez exista una empresa.