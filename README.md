# Bolsa de Empleos ULEAM — Vue

Proyecto en **Vue 3 + Vite + Vue Router + Pinia**. Backend previsto: **Supabase** (Auth con correo/contraseña, PostgreSQL y Storage).

> Estado: **todas las vistas están migradas a Vue.** Los datos aún son temporales
> (Pinia + `localStorage`, archivos en IndexedDB). Falta conectar Supabase.

## Cómo arrancar

```bash
npm install
cp .env.example .env    # opcional: claves de Supabase
npm run dev             # http://localhost:5173
```

### Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Candidato | `candidato@uleam.edu.ec` | `Candidato123` |
| Empresa | `empresa@horizonte.com` | `Empresa123` |

Si los datos de prueba se rompen, borra `uleam_ofertas` y `uleam_postulaciones` del `localStorage`.

## Alcance

- Auth solo con correo y contraseña.
- Sin APIs externas de ofertas.
- Ofertas con dos estados: `Activa` y `Cerrada`.
- Postulaciones: `Enviada`, `En revisión`, `Aceptada`, `Rechazada`.
- CV único por candidato (reemplaza al anterior) y formación/certificados de a 1 archivo.

## Estructura

```
├── src/
│   ├── main.js              ← crea la app, registra Pinia y Router, importa el CSS global
│   ├── App.vue              ← NavBar + <RouterView> + SiteFooter + botón "Volver"
│   ├── assets/              ← style_global.css e imágenes
│   ├── components/          ← NavBar, SiteFooter, BaseModal, BadgeEstado, BotonVolver,
│   │                          OfertaCard, FiltrosOfertas, FormOferta, CandidatoCard, FilaFormacion
│   ├── views/               ← una vista por página
│   │   └── empresa/         ← panel, candidatos, ofertas y perfil de la empresa
│   ├── stores/              ← Pinia: auth, empresas, ofertas, solicitudes
│   ├── composables/         ← useValidaciones, useArchivos
│   ├── router/index.js      ← rutas + guard por sesión y rol
│   ├── lib/
│   │   ├── supabase.js      ← cliente de Supabase (null si no hay .env)
│   │   └── archivosDB.js    ← archivos en IndexedDB (temporal, luego Supabase Storage)
│   └── data/datos.js        ← datos de ejemplo (se elimina al conectar Supabase)
└── index.html  vite.config.js  package.json  .env.example
```

## Rutas

| Vista | Ruta | Rol |
|---|---|---|
| `LandingView` | `/` | público |
| `TipoUsuarioView` | `/tipo-usuario` | público |
| `LoginView` | `/login` | público |
| `RegistroView` | `/registro` | público |
| `IndexView` | `/ofertas` | candidato |
| `OfertaView` | `/ofertas/:id` | candidato |
| `SolicitudesView` | `/postulaciones` | candidato |
| `PerfilView` | `/perfil` | candidato |
| `empresa/RegistroEmpresaView` | `/empresa/registro` | público |
| `empresa/DashboardView` | `/empresa` | empresa |
| `empresa/CandidatosView` | `/empresa/candidatos` | empresa |
| `empresa/CandidatoDetalleView` | `/empresa/candidatos/:id` | empresa |
| `empresa/CrearOfertaView` | `/empresa/ofertas/nueva` | empresa |
| `empresa/EditarOfertaView` | `/empresa/ofertas/:id/editar` | empresa |
| `empresa/PerfilEmpresaView` | `/empresa/perfil` | empresa |

## Pendiente

- Conectar Supabase: tablas `perfiles`, `empresas`, `ofertas`, `postulaciones` y Storage para los archivos.
- Eliminar `localStorage` y `src/data/datos.js`.