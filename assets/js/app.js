const { phases, weeks, exercises, diagnostics, platforms, books, skillshare, languages, specializations } = typeof module !== 'undefined' && module.exports ? require('./heritage.js') : heritage;
let persistence;
let account;
let profilePanel;
let studio;
let state;

let storageNotice;
let saveFailure = null;

function showStorageNotice(message) {
  if (!message) saveFailure = null;
  if (storageNotice.textContent === message) return;
  storageNotice.hidden = !message;
  storageNotice.textContent = message;
}

function saveState(refreshProgress = true) {
  const result = persistence.saveState(state);
  if (refreshProgress) updateProgress();
  if (result.ok) {
    showStorageNotice('');
    account?.notifySaved();
  } else {
    const reason = result.reason === 'blocked' && saveFailure === 'changed' ? 'changed' : result.reason;
    const warning = 'Los cambios están solo en memoria. Usa Exportar antes de recargar o cerrar.';
    if (reason === 'changed') {
      showStorageNotice('Otra pestaña modificó el avance guardado. ' + warning);
    } else if (reason !== 'blocked' || !storageNotice.textContent) {
      showStorageNotice(warning);
    }
    if (saveFailure !== reason) toast(reason === 'changed' ? 'Conflicto entre pestañas. ' + warning : warning, 6000);
    saveFailure = reason;
  }
  document.getElementById('notesStatus').textContent = result.ok
    ? 'Guardado automáticamente.' : 'Solo en esta sesión. Usa Exportar para conservar tus cambios.';
  document.getElementById('profilePersistence').textContent = result.ok ? '' :
    'Cambios solo en memoria. Usa Exportar antes de recargar o cerrar.';
  return result.ok;
}
function updateProgress(){ studio.updateHome(); }
function renderExtraBooks() {
  document.getElementById('extraBooks').innerHTML = `<details class="resource-details" style="grid-column:1/-1"><summary>Lecturas extra para una etapa posterior</summary><div class="resource-list" style="margin-top:12px"><div class="resource-item"><strong>Python avanzado</strong><p>Fluent Python — Luciano Ramalho; Serious Python — Julien Danjou; Impractical Python Projects — Lee Vaughan. Para después de dominar funciones, colecciones, módulos y pruebas.</p></div><div class="resource-item"><strong>Algoritmos y matemáticas</strong><p>Algorithms Illuminated, partes 1–4; A Common-Sense Guide to Data Structures and Algorithms; Naked Statistics. Para profundizar en eficiencia, estructuras y estadística.</p></div><div class="resource-item"><strong>Ingeniería y arquitectura</strong><p>Modern Software Engineering — David Farley; Code That Fits in Your Head — Mark Seemann; Designing Data-Intensive Applications — Martin Kleppmann; Continuous Delivery; Accelerate. Déjalos para cuando tengas proyectos que permitan conectar sus ideas con problemas reales.</p></div><div class="resource-item"><strong>Estudio y habilidades profesionales</strong><p>Make It Stick; The Study Skills Handbook; Learn to Code by Solving Problems; Soft Skills: The Software Developer’s Life Manual; Getting Things Done. Son lecturas complementarias, no requisitos para avanzar en programación.</p></div></div></details>`;
}
const viewScroll = new Map();
const recentViews=[];
const viewLabels={inicio:'Inicio',roadmap:'Aprender',ejercicios:'Laboratorio',diagnostico:'Diagnóstico',recursos:'Biblioteca',cuenta:'Cuenta',perfil:'Perfil'};
/* Cada sección muestra «← Volver a …» hacia la vista desde la que se llegó. */
function refreshBackButtons() {
  const prior=recentViews.at(-1);
  for (const button of document.querySelectorAll('[data-app-back]')) {
    const label=prior && viewLabels[prior];
    if (button.hidden === !label && button.dataset.label === (label || '')) continue;
    button.hidden=!label;
    button.dataset.label=label || '';
    button.textContent='← Volver a '+(label || '');
    if (label) button.setAttribute('aria-label','Volver a '+label);
  }
}
function goBack() {
  const dest=recentViews.pop();
  if(!dest)return;
  if(dest==='diagnostico' || dest==='roadmap' || dest==='ejercicios' || dest==='recursos')studio.overview(dest);
  if(dest==='inicio')studio.updateHome();
  showView(dest,true);
  refreshBackButtons();
}
function showView(name, goingBack=false) {
  const target = document.getElementById('view-' + name);
  if (!target) return;
  const current = document.querySelector('.view.active');
  if (current === target) return;
  if (!goingBack) {
    const from=current.id.slice(5);
    const existing=recentViews.lastIndexOf(name);
    if (existing>=0) recentViews.splice(existing);
    recentViews.push(from);
    if (recentViews.length>12) recentViews.shift();
  }
  if(current.id==='view-ejercicios')stopRuntimes();
  viewScroll.set(current.id, window.scrollY);
  current.classList.remove('active');
  target.classList.add('active');
  for (const button of document.querySelectorAll('.nav button')) {
    const active = button.dataset.view === name;
    button.classList.toggle('active', active);
    if (active) {
      button.setAttribute('aria-current', 'page');
      document.getElementById('crumbName').textContent = target.classList.contains('profile-open')
        ? 'Perfil académico' : button.textContent.trim();
    } else button.removeAttribute('aria-current');
  }
  const heading = target.classList.contains('profile-open')
    ? document.getElementById('profileHeading') : Array.from(target.querySelectorAll('h1')).find(h => h.getClientRects().length);
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
  window.scrollTo({ top: viewScroll.get(target.id) || 0, behavior: 'instant' });
}
function toast(msg, duration = 2400){let t=document.getElementById('toast');t.textContent=msg;t.classList.add('show');clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>t.classList.remove('show'),duration)}
function downloadProgress(progress, storage, notify) {
  let url;
  try {
    const json = storage.exportState(progress);
    url = URL.createObjectURL(new Blob([json], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mi-avance-roadmap-programacion.json';
    link.click();
  } catch {
    notify('No se pudo generar o descargar el respaldo. Tu avance sigue en esta sesión. Mantén la pestaña abierta y vuelve a intentar.', 6000);
    return;
  } finally {
    if (url) setTimeout(() => URL.revokeObjectURL(url), 0);
  }
  notify('Copia de tu avance descargada.');
}

async function confirmReplacement(action, review, stillCurrent) {
  const importing = action === 'import';
  if (importing && !review.hasStored && !review.changed && !review.protected && !saveFailure) return stillCurrent();
  const warnings = [];
  if (review.changed) warnings.push('El avance guardado cambió desde otra pestaña.');
  if (review.protection === 'version') warnings.push('La copia guardada está protegida porque pertenece a una versión incompatible.');
  else if (review.protection === 'invalid') warnings.push('La copia guardada está protegida porque no se pudo interpretar.');
  else if (review.protected) warnings.push('El guardado automático de esta pestaña está protegido.');
  if (review.changed || saveFailure) warnings.push('Para conservar los cambios que solo están en memoria, cancela y usa Exportar antes de recargar o continuar.');
  warnings.push(importing ? '¿Reemplazar el avance actual por el respaldo seleccionado?' :
    '¿Borrar todo el avance de esta sesión y su copia guardada? Esta acción no se puede deshacer.');
  if (!confirm(warnings.join('\n\n'))) return false;
  // El diálogo nativo detiene esta pestaña. Deja procesar las notificaciones
  // del navegador antes de volver a leer la clave y aplicar la decisión.
  await new Promise(resolve => setTimeout(resolve, 0));
  return stillCurrent();
}

function reportReplacementFailure(result) {
  if (result.reason === 'cancelled') return;
  if (result.reason === 'changed') {
    const message = 'El avance cambió después de la confirmación. Revisa la copia más reciente y vuelve a iniciar la operación. Exporta los cambios en memoria antes de recargar.';
    showStorageNotice(message);
    toast(message, 6000);
    return;
  }
  const messages = {
    read: 'No se pudo comprobar el avance guardado.',
    write: 'No se pudo guardar el respaldo.',
    remove: 'No se pudo reiniciar el almacenamiento.',
    version: 'La versión del respaldo es incompatible.',
    invalid: 'El formato del respaldo no es válido.'
  };
  toast(messages[result.reason] + ' Tu avance anterior se conserva.');
}

function renderAll() {
  profilePanel.reset();
  document.getElementById('profilePersistence').textContent = '';
  studio.start();
  renderExtraBooks();
  document.getElementById('notes').value = state.notes;
  document.getElementById('notesStatus').textContent = 'Se guarda automáticamente en este navegador.';
  updateProgress();
}

function startRoadmapApp(storage) {
  persistence = storage.createStorage();
  const loaded = persistence.loadState();
  state = loaded.state;
  studio = createStudio({ phases, books, platforms, skillshare, languages, specializations, diagnostics,
    showView, toast, currentState: () => state, historical: () => state.diagnosis, saveState });
  profilePanel = window.RoadmapApp.profile.mount(document.getElementById('profilePanel'), () => state, saveState);
  // Cuenta en su propia sección. El avance de la nube pasa por la misma validación que un respaldo.
  account = window.RoadmapApp.account?.mount({
    root: document.getElementById('accountStudio'),
    mini: document.getElementById('accountPanel'),
    chip: document.getElementById('accountChip'),
    currentState: () => state,
    summarize: storage.summarizeState,
    exportBackup: () => downloadProgress(state, storage, toast),
    toast,
    showView: name => { showView(name); refreshBackButtons(); },
    applyState: async next => {
      const result = await persistence.importState(storage.exportState(next), review => !review.changed);
      if (!result.ok) {
        reportReplacementFailure(result.reason === 'cancelled' ? { reason: 'changed' } : result);
        return false;
      }
      state = result.state;
      showStorageNotice('');
      renderAll();
      return true;
    }
  });
  // Tutor con IA local: la conversación no se guarda; solo lo que la persona decide llevar a su bitácora.
  window.RoadmapApp.tutor?.mount({
    toast,
    appendNote: text => {
      state.notes = (state.notes.trim() ? state.notes.replace(/\s+$/, '') + '\n\n' : '') + text;
      document.getElementById('notes').value = state.notes;
      saveState();
    }
  });
  storageNotice = document.createElement('p');
  storageNotice.className = 'callout amber';
  storageNotice.setAttribute('role', 'status');
  storageNotice.hidden = true;
  document.querySelector('.topbar').after(storageNotice);

  const menuButton = document.querySelector('.mobile-toggle');
  const mainNav = document.getElementById('mainNav');
  const backups = document.querySelector('.backup-menu');
  function toggleNav(open) {
    menuButton.setAttribute('aria-expanded', String(open));
    mainNav.classList.toggle('expanded', open);
  }
  menuButton.addEventListener('click', () => toggleNav(!mainNav.classList.contains('expanded')));
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;
    if (backups.open) {
      backups.open = false;
      backups.querySelector('summary').focus();
    } else if (mainNav.classList.contains('expanded')) {
      toggleNav(false);
      menuButton.focus();
    }
  });
  document.addEventListener('click', event => {
    const selection = event.target.closest('[data-view]');
    if (mainNav.classList.contains('expanded') && (!event.target.closest('.sidebar') || selection)) {
      toggleNav(false);
      if (selection?.hasAttribute('aria-current')) menuButton.focus({ preventScroll: true });
    }
    if (!backups.contains(event.target)) backups.open = false;
  });
  // Navigation and delegated interactions
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-app-back]')){goBack();return}
   const nav=e.target.closest('[data-view]');if(nav){studio.overview(nav.dataset.view);showView(nav.dataset.view);refreshBackButtons();return}
   const go=e.target.closest('[data-goto]');
   if(go){
     studio.overview(go.dataset.goto);
     showView(go.dataset.goto);
     refreshBackButtons();
     if(go.hasAttribute('data-open-profile')) profilePanel.open();
   }
  });
  document.getElementById('notes').addEventListener('input', event => {
    state.notes = event.target.value;
    saveState();
  });

  document.getElementById('exportBtn').addEventListener('click', () => downloadProgress(state, storage, toast));

  const importFile = document.getElementById('importFile');
  document.getElementById('importBtn').addEventListener('click', () => importFile.click());
  let importRequest = 0;
  importFile.addEventListener('change', async () => {
    const request = ++importRequest;
    const file = importFile.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      if (request !== importRequest) return;
      const result = await persistence.importState(text, review =>
        confirmReplacement('import', review, () => request === importRequest));
      if (!result.ok) {
        reportReplacementFailure(result);
        return;
      }
      state = result.state;
      showStorageNotice('');
      renderAll();
      account?.notifySaved();
      toast('Tu avance se restauró correctamente.');
    } catch {
      if (request === importRequest) toast('No se pudo leer el archivo. Tu avance anterior se conserva.');
    } finally {
      if (request === importRequest) importFile.value = '';
    }
  });

  document.getElementById('resetBtn').addEventListener('click', async () => {
    const request = ++importRequest;
    importFile.value = '';
    const result = await persistence.resetState(review =>
      confirmReplacement('reset', review, () => request === importRequest));
    if (!result.ok) {
      reportReplacementFailure(result);
      return;
    }
    state = result.state;
    showStorageNotice('');
    renderAll();
    account?.notifySaved();
    toast('Se reinició tu progreso.');
  });

  renderAll();
  new MutationObserver(refreshBackButtons).observe(document.querySelector('main'), { childList: true, subtree: true });
  refreshBackButtons();
  if (!loaded.ok) {
    const messages = {
      read: 'No se pudo acceder al almacenamiento del navegador.',
      invalid: 'No se pudo leer el avance guardado. Se conserva el contenido original.',
      version: 'El avance guardado pertenece a una versión incompatible. Se conserva el contenido original.'
    };
    showStorageNotice(messages[loaded.reason] + ' Los cambios quedan solo en memoria. Usa Exportar para conservarlos. Para reactivar el guardado, importa un respaldo válido o confirma Reiniciar.');
    document.getElementById('notesStatus').textContent = 'Solo en esta sesión. Usa Exportar para conservar tus cambios.';
  }
}

// Node puede comprobar los catálogos reales sin iniciar la interfaz ni abrir almacenamiento.
if (typeof document !== 'undefined') {
  mountWorldBanner();
  startRoadmapApp(window.RoadmapApp.storage);
} else if (typeof module !== 'undefined' && module.exports) {
  module.exports = { phases, weeks, exercises, diagnostics, downloadProgress };
}
