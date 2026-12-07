/* =============================================
   empresa.js
   Datos y lógica compartida del flujo EMPRESA.
   Se carga DESPUÉS de datos.js y validaciones.js en:
   dashboard_empresa, candidatos, candidato_detalle,
   editar_oferta y estadisticas_oferta.

   Mientras no exista backend, los cambios (estado de una
   oferta, edición, estado de un candidato, notas) se guardan
   en localStorage del navegador para que se vean entre páginas.

   👉 Al migrar a Vue:
      - OFERTAS_EMPRESA + funciones de ofertas  → stores/ofertas.js (Pinia)
      - PERFILES_CANDIDATOS + funciones de candidatos → stores/solicitudes.js
      - montarModalEstado()                     → components/ModalEstadoOferta.vue
      - leerLocal / guardarLocal                → Supabase
   ============================================= */


/* ── DATOS EXTRA DE LAS OFERTAS DE LA EMPRESA ──
   Se combinan con OFERTAS (datos.js) por id.
   estado:  Activa | Pausada | Cerrada
   vistas:  visitas a la oferta en los últimos 14 días (del más antiguo al más reciente)
*/
const OFERTAS_EMPRESA = [
  {
    id: 1,
    estado: 'Activa',
    esperado: 'Planificar y dar seguimiento a los proyectos de consultoría, coordinar al equipo y reportar avances a gerencia.',
    aprender: 'Gestión de proyectos (PMI o ágil), MS Project o Trello, redacción de informes.',
    capacitacion: 'Inducción de dos semanas sobre la metodología interna de la consultora.',
    vistas: [12, 18, 9, 14, 22, 30, 25, 19, 16, 28, 35, 31, 24, 40]
  },
  {
    id: 2,
    estado: 'Activa',
    esperado: 'Elaborar el plan operativo anual, medir indicadores y proponer mejoras de procesos.',
    aprender: 'Excel avanzado, tableros de indicadores (Power BI), planificación estratégica.',
    capacitacion: '',
    vistas: [8, 10, 7, 12, 15, 11, 9, 14, 18, 16, 13, 20, 17, 22]
  },
  {
    id: 3,
    estado: 'Pausada',
    esperado: 'Desarrollar y mantener módulos web junto al equipo de producto.',
    aprender: 'JavaScript, Vue o React, Git, consumo de APIs REST.',
    capacitacion: 'Mentoría con un desarrollador senior durante los primeros tres meses.',
    vistas: [20, 25, 31, 28, 22, 19, 15, 12, 10, 8, 6, 5, 4, 3]
  },
  {
    id: 4,
    estado: 'Cerrada',
    esperado: 'Registrar transacciones, conciliar cuentas y apoyar en las declaraciones tributarias.',
    aprender: 'Normativa del SRI, NIIF para PYMES, manejo de un sistema contable.',
    capacitacion: '',
    vistas: [14, 16, 12, 18, 20, 17, 13, 9, 7, 5, 3, 2, 1, 0]
  }
];


/* ── PERFIL COMPLETO DE CADA CANDIDATO ──
   Se combina con CANDIDATOS (datos.js) por id.
   diasAtras: hace cuántos días postuló (0 = hoy). Se usa en estadísticas.
*/
const PERFILES_CANDIDATOS = {
  1:  { correo:'brayhan.torres@live.uleam.edu.ec', telefono:'0991234567', ciudad:'Manta', diasAtras:0,
        sobre:'Ingeniero en Software con interés en la gestión de proyectos tecnológicos. He coordinado equipos pequeños en proyectos universitarios y de vinculación.',
        experiencia:[{ cargo:'Pasante de desarrollo', lugar:'Departamento TIC · ULEAM', periodo:'2025 · 6 meses' }],
        habilidades:['Gestión de proyectos','Scrum','JavaScript','Comunicación'], idiomas:'Español (nativo) · Inglés (B2)' },
  2:  { correo:'laura.cedeno@live.uleam.edu.ec', telefono:'0987654321', ciudad:'Manta', diasAtras:1,
        sobre:'Ingeniera industrial enfocada en mejora de procesos y planificación de proyectos.',
        experiencia:[{ cargo:'Asistente de planificación', lugar:'Pesquera del Pacífico', periodo:'2023 – 2025' }],
        habilidades:['MS Project','Lean','Excel avanzado'], idiomas:'Español (nativo) · Inglés (B1)' },
  3:  { correo:'karen.veloz@live.uleam.edu.ec', telefono:'0998877665', ciudad:'Jaramijó', diasAtras:4,
        sobre:'Ingeniera civil con experiencia en supervisión de obra y control de cronogramas.',
        experiencia:[{ cargo:'Residente de obra', lugar:'Constructora Manabí', periodo:'2022 – 2024' }],
        habilidades:['Control de cronogramas','AutoCAD','Liderazgo'], idiomas:'Español (nativo)' },
  4:  { correo:'maria.alvarado@live.uleam.edu.ec', telefono:'0981122334', ciudad:'Portoviejo', diasAtras:0,
        sobre:'Administradora de empresas con maestría, interesada en planificación estratégica.',
        experiencia:[{ cargo:'Analista administrativa', lugar:'Cooperativa Portoviejo', periodo:'2021 – 2025' }],
        habilidades:['Planificación','Indicadores (KPI)','Power BI'], idiomas:'Español (nativo) · Inglés (B2)' },
  5:  { correo:'sofia.castro@live.uleam.edu.ec', telefono:'0976655443', ciudad:'Portoviejo', diasAtras:2,
        sobre:'Economista con maestría en finanzas. Me gusta trabajar con datos para tomar decisiones.',
        experiencia:[{ cargo:'Analista financiera', lugar:'Banco Comunal', periodo:'2022 – 2025' }],
        habilidades:['Finanzas','Excel avanzado','Análisis de datos'], idiomas:'Español (nativo) · Inglés (C1)' },
  6:  { correo:'valeria.torres@live.uleam.edu.ec', telefono:'0965544332', ciudad:'Manta', diasAtras:5,
        sobre:'Recién graduada en Administración de Empresas, con ganas de aprender en un área de planificación.',
        experiencia:[], habilidades:['Excel','Atención al cliente'], idiomas:'Español (nativo)' },
  7:  { correo:'jose.reyes@live.uleam.edu.ec', telefono:'0954433221', ciudad:'Manta', diasAtras:1,
        sobre:'Contador con práctica en declaraciones tributarias y conciliaciones bancarias.',
        experiencia:[{ cargo:'Auxiliar contable', lugar:'Estudio Contable Reyes', periodo:'2024 – 2025' }],
        habilidades:['SRI','NIIF','Conciliaciones'], idiomas:'Español (nativo)' },
  8:  { correo:'diego.moreira@live.uleam.edu.ec', telefono:'0943322110', ciudad:'Montecristi', diasAtras:3,
        sobre:'Administrador con interés en el área contable y financiera.',
        experiencia:[], habilidades:['Excel','Facturación electrónica'], idiomas:'Español (nativo)' },
  9:  { correo:'pedro.rodriguez@live.uleam.edu.ec', telefono:'0932211009', ciudad:'Manta', diasAtras:2,
        sobre:'Desarrollador web con proyectos personales en Vue y Node.js.',
        experiencia:[{ cargo:'Freelance', lugar:'Proyectos web propios', periodo:'2024 – actual' }],
        habilidades:['Vue','Node.js','Git','SQL'], idiomas:'Español (nativo) · Inglés (B1)' },
  10: { correo:'andres.macias@live.uleam.edu.ec', telefono:'0921100998', ciudad:'Portoviejo', diasAtras:4,
        sobre:'Ingeniero en software con certificación en React y Node.js.',
        experiencia:[{ cargo:'Pasante', lugar:'Next Digital', periodo:'2025 · 4 meses' }],
        habilidades:['React','Node.js','Git'], idiomas:'Español (nativo) · Inglés (B2)' }
};


/* ── PERSISTENCIA SIMPLE (localStorage) ─────── */

function leerLocal(clave) {
  try { return JSON.parse(localStorage.getItem(clave)) || {}; }
  catch (e) { return {}; }
}
function guardarLocal(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (e) { /* modo privado: se ignora */ }
}

const CLAVE_OFERTAS    = 'uleam_ofertas_empresa';
const CLAVE_CANDIDATOS = 'uleam_candidatos_empresa';


/* ── UTILIDADES ─────────────────────────────── */

/* Lee un parámetro numérico de la URL. Ej.: ?id=3 → 3 */
function paramUrl(nombre) {
  const valor = new URLSearchParams(window.location.search).get(nombre);
  return valor ? Number(valor) : null;
}

/* Clase CSS del badge según estado (oferta o candidato) */
function claseBadge(estado) {
  const mapa = {
    'Activa':      'badge-activa',
    'Pausada':     'badge-borrador',
    'Cerrada':     'badge-cerrada',
    'Enviada':     'badge-enviada',
    'En revisión': 'badge-revision',
    'Aceptada':    'badge-aceptada',
    'Rechazada':   'badge-rechazada'
  };
  return mapa[estado] || 'badge-enviada';
}

/* Texto "hace X días" a partir de un número */
function textoDias(dias) {
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'ayer';
  return 'hace ' + dias + ' días';
}


/* ── OFERTAS ─────────────────────────────────── */

/* Devuelve una oferta completa: datos.js + datos de empresa + cambios guardados */
function obtenerOfertaEmpresa(id) {
  const base  = OFERTAS.find(o => o.id === id);
  const extra = OFERTAS_EMPRESA.find(o => o.id === id);
  if (!base || !extra) return null;
  const cambios = leerLocal(CLAVE_OFERTAS)[id] || {};
  return { ...base, ...extra, ...cambios };
}

/* Lista todas las ofertas publicadas por la empresa */
function listarOfertasEmpresa() {
  return OFERTAS_EMPRESA.map(o => obtenerOfertaEmpresa(o.id));
}

/* Guarda cambios de una oferta (edición o estado) */
function guardarCambiosOferta(id, cambios) {
  const todos = leerLocal(CLAVE_OFERTAS);
  todos[id] = { ...(todos[id] || {}), ...cambios };
  guardarLocal(CLAVE_OFERTAS, todos);
}

/* Cambia el estado de una oferta: Activa | Pausada | Cerrada */
function cambiarEstadoOferta(id, estado, motivo) {
  guardarCambiosOferta(id, { estado: estado, motivoCierre: motivo || '' });
}

/* ¿La oferta se muestra en la búsqueda de candidatos?
   Solo las ofertas Activas, o las que no son de esta empresa. */
function ofertaVisibleParaCandidatos(id) {
  const oferta = obtenerOfertaEmpresa(id);
  return !oferta || oferta.estado === 'Activa';
}

/* Quita de OFERTAS las ofertas pausadas o cerradas.
   Se llama en index.html antes de index.js. */
function aplicarVisibilidadOfertas() {
  for (let i = OFERTAS.length - 1; i >= 0; i--) {
    if (!ofertaVisibleParaCandidatos(OFERTAS[i].id)) OFERTAS.splice(i, 1);
  }
}


/* ── CANDIDATOS ──────────────────────────────── */

/* Devuelve un candidato completo con su perfil, oferta y cambios guardados */
function obtenerCandidato(id) {
  const base = CANDIDATOS.find(c => c.id === id);
  if (!base) return null;
  const cambios = leerLocal(CLAVE_CANDIDATOS)[id] || {};
  const oferta  = OFERTAS.find(o => o.id === base.ofertaId) || {};
  return { ...base, ...(PERFILES_CANDIDATOS[id] || {}), ...cambios, oferta: oferta.titulo || '—' };
}

/* Lista todos los candidatos (con cambios aplicados) */
function listarCandidatos() {
  return CANDIDATOS.map(c => obtenerCandidato(c.id));
}

/* Candidatos que postularon a una oferta */
function candidatosDeOferta(ofertaId) {
  return listarCandidatos().filter(c => c.ofertaId === ofertaId);
}

/* Guarda cambios de un candidato (estado, notas) */
function guardarCambiosCandidato(id, cambios) {
  const todos = leerLocal(CLAVE_CANDIDATOS);
  todos[id] = { ...(todos[id] || {}), ...cambios };
  guardarLocal(CLAVE_CANDIDATOS, todos);
}


/* ── MODAL: CAMBIAR ESTADO DE OFERTA ──────────
   Se inserta una sola vez en la página.
   Uso: abrirModalEstado(idOferta, () => { volver a renderizar });
*/
const ESTADOS_OFERTA = [
  { valor:'Activa',  icono:'🟢', texto:'Visible en la búsqueda y recibe postulaciones.' },
  { valor:'Pausada', icono:'⏸️', texto:'Se oculta temporalmente. Puedes reactivarla cuando quieras.' },
  { valor:'Cerrada', icono:'🔒', texto:'Deja de recibir postulaciones. Los candidatos actuales se conservan.' }
];

let modalEstadoCallback = null;
let modalEstadoOfertaId = null;

function montarModalEstado() {
  if (document.getElementById('modal-estado')) return;

  const opciones = ESTADOS_OFERTA.map(e => `
    <label class="estado-opcion" data-valor="${e.valor}">
      <input type="radio" name="estado-oferta" value="${e.valor}" onchange="seleccionarEstado('${e.valor}')">
      <span class="estado-opcion-icono">${e.icono}</span>
      <span class="estado-opcion-texto">
        <strong>${e.valor}</strong>
        <span>${e.texto}</span>
      </span>
    </label>`).join('');

  const html = `
    <div class="modal-overlay" id="modal-estado" onclick="cerrarSiEsFondo(event,'modal-estado')">
      <div class="modal modal-estado">
        <button class="modal-cerrar" onclick="cerrarModal('modal-estado')" aria-label="Cerrar">✕</button>
        <div class="modal-titulo">Cambiar estado de la oferta</div>
        <div class="modal-msg" id="modal-estado-oferta" style="margin-bottom:1rem;"></div>
        <div class="estado-opciones">${opciones}</div>

        <!-- Solo aparece al elegir "Cerrada" -->
        <div class="form-group" id="grupo-motivo" style="display:none; margin-top:0.75rem;">
          <label for="motivo-cierre">Motivo del cierre</label>
          <select id="motivo-cierre">
            <option value="Vacante cubierta">Vacante cubierta</option>
            <option value="Proceso cancelado">Proceso cancelado</option>
            <option value="Se publicará una nueva oferta">Se publicará una nueva oferta</option>
            <option value="Otro">Otro</option>
          </select>
        </div>

        <div class="modal-acciones" style="margin-top:1.25rem;">
          <button class="btn btn-secondary" onclick="cerrarModal('modal-estado')">Cancelar</button>
          <button class="btn btn-primary" id="btn-confirmar-estado" onclick="confirmarEstado()">Guardar</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
}

function abrirModalEstado(ofertaId, callback) {
  montarModalEstado();
  const oferta = obtenerOfertaEmpresa(ofertaId);
  if (!oferta) return;
  modalEstadoOfertaId = ofertaId;
  modalEstadoCallback = callback || null;

  const n = candidatosDeOferta(ofertaId).length;
  document.getElementById('modal-estado-oferta').innerHTML =
    `<strong>${oferta.titulo}</strong> · ${n} postulante${n === 1 ? '' : 's'} · estado actual: ` +
    `<span class="badge ${claseBadge(oferta.estado)}">${oferta.estado}</span>`;

  document.querySelectorAll('input[name="estado-oferta"]').forEach(r => {
    r.checked = (r.value === oferta.estado);
  });
  seleccionarEstado(oferta.estado);
  abrirModal('modal-estado');
}

/* Marca visualmente la opción elegida y muestra el motivo si es "Cerrada" */
function seleccionarEstado(valor) {
  document.querySelectorAll('.estado-opcion').forEach(op => {
    op.classList.toggle('seleccionada', op.dataset.valor === valor);
  });
  document.getElementById('grupo-motivo').style.display = (valor === 'Cerrada') ? 'flex' : 'none';
}

function confirmarEstado() {
  const elegido = document.querySelector('input[name="estado-oferta"]:checked');
  if (!elegido) return;
  const motivo = elegido.value === 'Cerrada' ? document.getElementById('motivo-cierre').value : '';
  cambiarEstadoOferta(modalEstadoOfertaId, elegido.value, motivo);
  cerrarModal('modal-estado');
  if (modalEstadoCallback) modalEstadoCallback(elegido.value);
}
