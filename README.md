# Bolsa de Empleos ULEAM — Vue

Proyecto en **Vue 3 + Vite + Vue Router + Pinia**, con **Supabase** como backend (pendiente).

> Estado: **estructura lista, vistas pendientes de migrar.**
> La versión anterior en HTML/JS sigue funcionando en `public/legacy/` mientras se migra vista por vista.

## Cómo arrancar

```bash
npm install
cp .env.example .env    # opcional: llenar con las claves de Supabase
npm run dev             # http://localhost:5173
```

- Versión Vue: `http://localhost:5173/`
- Versión anterior: `http://localhost:5173/legacy/html/landing.html`
- Las rutas protegidas piden sesión: en `/login` hay botones **Entrar como candidato / empresa (demo)** para recorrerlas sin backend.

## Estructura

```
├── public/legacy/          ← sitio anterior (HTML/CSS/JS) intacto, solo como referencia
│   ├── html/  js/  css/  img/
├── src/
│   ├── main.js             ← crea la app, registra Pinia y Router, importa el CSS global
│   ├── App.vue             ← NavBar + <RouterView> + SiteFooter
│   ├── assets/
│   │   ├── style_global.css   ← CSS global (copia de legacy/css)
│   │   └── img/               ← logo e imágenes de la landing
│   ├── components/
│   │   ├── NavBar.vue           ✅ listo (candidato / empresa / público)
│   │   ├── SiteFooter.vue       ✅ listo
│   │   ├── BaseModal.vue        ✅ listo (v-model)
│   │   ├── BadgeEstado.vue      ✅ listo
│   │   ├── OfertaCard.vue       ⏳ pendiente
│   │   ├── FiltrosOfertas.vue   ⏳ pendiente
│   │   ├── FormOferta.vue       ⏳ pendiente (crear + editar oferta)
│   │   ├── ModalEstadoOferta.vue⏳ pendiente
│   │   ├── CandidatoCard.vue    ⏳ pendiente
│   │   └── GraficoBarras.vue    ⏳ pendiente
│   ├── views/              ← una vista por página (ver tabla)
│   │   └── empresa/
│   ├── stores/             ← Pinia
│   │   ├── auth.js          ← sesión y usuario actual (login demo + TODO Supabase)
│   │   ├── ofertas.js       ← ofertas laborales (datos de ejemplo + TODO Supabase)
│   │   └── solicitudes.js   ← postulaciones (datos de ejemplo + TODO Supabase)
│   ├── composables/
│   │   └── useValidaciones.js ← validaciones de formularios (de validaciones.js)
│   ├── router/
│   │   └── index.js         ← rutas + guard por sesión y rol
│   ├── lib/
│   │   ├── supabase.js      ← cliente de Supabase (null si no hay .env)
│   │   └── adzuna.js        ← ofertas externas (opcional, con axios)
│   └── data/
│       └── datos.js         ← datos de ejemplo (OFERTAS, CANDIDATOS) hasta tener Supabase
├── index.html  vite.config.js  package.json  .env.example
```

## Plan de migración

Orden sugerido: **Login → Registro → Buscar ofertas → Oferta → Postulaciones → Perfil → empresa**.
Al migrar una vista, marcar la casilla y, cuando estén todas, borrar `public/legacy/`.

| Vista Vue | Ruta | HTML anterior (`public/legacy/html/`) | Lógica anterior (`public/legacy/js/`) |
|---|---|---|---|
| [ ] `LandingView.vue` | `/` | `landing.html` | — |
| [ ] `TipoUsuarioView.vue` | `/tipo-usuario` | `tipo_usuario.html` | — |
| [ ] `LoginView.vue` | `/login` | `login.html` | validaciones.js → validarLogin() |
| [ ] `RegistroView.vue` | `/registro` | `registro.html` | validaciones.js → validarRegistro() |
| [ ] `IndexView.vue` | `/ofertas` | `index.html` | index.js |
| [ ] `OfertaView.vue` | `/ofertas/:id` | `oferta.html` | oferta.js |
| [ ] `SolicitudEnviadaView.vue` | `/ofertas/:id/enviada` | `solicitud_enviada.html` | — |
| [ ] `SolicitudesView.vue` | `/postulaciones` | `solicitudes.html` | solicitudes.js |
| [ ] `PerfilView.vue` | `/perfil` | `perfil.html` | perfil.js |
| [ ] `empresa/RegistroEmpresaView.vue` | `/empresa/registro` | `registro_empresa.html` | registro_empresa.js |
| [ ] `empresa/DashboardView.vue` | `/empresa` | `dashboard_empresa.html` | empresa.js |
| [ ] `empresa/CandidatosView.vue` | `/empresa/candidatos` | `candidatos.html` | empresa.js |
| [ ] `empresa/CandidatoDetalleView.vue` | `/empresa/candidatos/:id` | `candidato_detalle.html` | empresa.js |
| [ ] `empresa/CrearOfertaView.vue` | `/empresa/ofertas/nueva` | `crear_oferta.html` | validaciones.js |
| [ ] `empresa/EditarOfertaView.vue` | `/empresa/ofertas/:id/editar` | `editar_oferta.html` | empresa.js |
| [ ] `empresa/EstadisticasOfertaView.vue` | `/empresa/ofertas/:id/estadisticas` | `estadisticas_oferta.html` | empresa.js |
| [ ] `empresa/PerfilEmpresaView.vue` | `/empresa/perfil` | `perfil_empresa.html` | perfil_empresa.js |

### Equivalencias útiles al migrar

| Antes (JS sin frameworks) | Ahora (Vue) |
|---|---|
| `abrirModal('id')` / `cerrarModal('id')` | `<BaseModal v-model="mostrar">` |
| `marcarCampo(id, true)` | `errores.campo = true` y `:class="{ error: errores.campo }"` |
| `innerHTML = lista.map(...)` | `v-for` |
| `onclick="..."` | `@click="..."` |
| `?id=3` en la URL | `route.params.id` (ruta `/ofertas/:id`) |
| `window.location.href = 'x.html'` | `router.push('/x')` |
| `localStorage` (empresa.js) | stores de Pinia → luego Supabase |
| `claseBadge(estado)` | `<BadgeEstado :estado="..." />` |
