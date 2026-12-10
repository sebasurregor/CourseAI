const worlds = [
  ['Valle','valle','Brote'],['Bosque','bosque','Pino'],['Ríos y puentes','rios','Puente'],['Cañón','canon','Estrato'],
  ['Ciudad','ciudad','Torre'],['Costa','costa','Faro'],['Archipiélago','archipielago','Isla'],['Cima','cima','Cumbre'],
  ['Estuario','go','Corriente'],['Taller de la ribera','rust','Engranaje']
];
const worldReadings = [
  {title:'Del archivo a la salida',activity:'Guarda dos instrucciones print en un archivo. Predice el orden de los mensajes, intercambia las líneas y comprueba tu predicción.',source:'David M. Beazley · Python Distilled'},
  {title:'Un número con dos papeles',activity:'Una etiqueta de equipaje contiene 007. Decide qué tipo usar para imprimir la etiqueta y cuál usar para contar las maletas. Propón una entrada que detecte la elección incorrecta.',source:'David M. Beazley · Python Distilled'},
  {title:'Buscar sin recorrerlo todo',activity:'Numera ocho tarjetas ordenadas. Para localizar la sexta, compara una búsqueda desde el inicio con una que divide el grupo. Anota cada comparación y explica qué cambia si mezclas las tarjetas.',source:'Thomas H. Cormen · Algorithms Unlocked'},
  {title:'Una prueba que enseñe algo',activity:'Un sensor avisa al llegar a 18 grados. Escribe una prueba con 17 y otra con 18. Explica qué defecto dejarías pasar si probaras únicamente con 24.',source:'Vladimir Khorikov · Unit Testing: Principles, Practices, and Patterns'},
  {title:'Separar dos decisiones',activity:'Una biblioteca presta libros y envía recordatorios. Dibuja dos objetos responsables de estas tareas. Cambia el medio de aviso y señala cuál de los objetos debería permanecer igual.',source:'Eric Freeman y Elisabeth Robson · Head First Design Patterns'},
  {title:'De un evento a una acción',activity:'Un botón añade una canción a una cola. Traza el clic, el dato que transmite y la reacción de la interfaz. ¿Qué parte podrías volver a usar si la canción se añade desde el teclado?',source:'Ben Stopford · Designing Event-Driven Systems'},
  {title:'Elegir una clave',activity:'Dos islas tienen un puerto llamado Norte. Diseña una tabla que identifique ambos puertos y una consulta que encuentre los de una sola isla. Prueba tu diseño cambiando el nombre de un puerto.',source:'Martin Kleppmann · Designing Data-Intensive Applications'},
  {title:'Entregar una mejora pequeña',activity:'Un equipo quiere exportar todas sus estadísticas. Elige la entrega más pequeña que alguien pueda usar hoy. Describe una observación que te permitiría comprobar si la mejora le sirvió.',source:'David Farley · Modern Software Engineering'}
];
const worldSymbols = [
  'M4 17q1-10 15-12-1 13-12 13m0 0 9-9',
  'm12 3-6 8h3l-5 7h16l-5-7h3z M12 18v3',
  'M2 17h20M3 17V7m18 10V7M3 8q9 13 18 0M8 17v-4m8 4v-4',
  'm2 18 6-13h4l-3 9h5l3-7h3l2 11M3 21h18',
  'M3 20h18M5 20V9h6v11m1 0V4h7v16m-5-12h3m-3 4h3',
  'm7 20 2-13h6l2 13zM8 7h8l-4-4zM6 21h12M9 14h6',
  'M2 18q5-5 9 0t11 0M4 14l4-7 6 7m-2 0 4-5 4 5',
  'm2 20 9-14 10 14zM8 11l3 2 3-2M11 6V2l6 1-6 2'
];
const stationSymbols = ['i-book','i-route','i-code','i-stack','i-check','i-compass','i-flag','i-home'];
const languageIds = {Python:'python',Go:'go',Rust:'rust',JavaScript:'javascript',SQL:'sql'};
function languageMark(language){
  const id=languageIds[language];
  if(!id){
    const mono={Java:['J','#e76f00'],'C++':['C++','#00599c']}[language];
    return mono?'<svg class="lang-mark" aria-hidden="true" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="8" fill="'+mono[1]+'"/><text x="16" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="'+(mono[0].length>1?11:15)+'" fill="#fff">'+mono[0]+'</text></svg>':'';
  }
  if(id==='sql')return '<svg class="lang-mark" aria-hidden="true" viewBox="0 0 32 32"><ellipse cx="16" cy="7" rx="11" ry="4" fill="#387e9b"/><path d="M5 9q11 8 22 0v15q-11 9-22 0z" fill="#387e9b"/><path d="M6 15q10 6 20 0m-20 5q10 6 20 0" fill="none" stroke="white" stroke-width="1.5"/></svg>';
  return '<img class="lang-mark" src="assets/icons/'+id+'.svg" alt="">';
}
function worldScene(unit, phase, labels, destination, subtitle, language, progress) {
  const [name,slug,emblem]=worlds[phase];
  return '<section class="world-scene world-'+slug+'" aria-label="Mapa de '+name+'"><header><div class="world-seal" title="'+emblem+'"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+(worldSymbols[phase] || worldSymbols[phase === 8 ? 2 : 4])+'"/></svg></div><div><small>Ruta de '+language+'</small><h2>'+name+'</h2></div></header>'+
    '<div class="world-caption"><strong>'+escapeStudy(unit.title)+'</strong><span>'+escapeStudy(subtitle)+'</span></div>'+
    renderStations(labels.map((label,i)=>({label,icon:stationSymbols[i],key:destination(i),current:i===progress?.current,done:progress?.visited.includes(i)})))+'</section>';
}

function resourceWorld(language,resources){
  const go=language==='Go';
  const items=[
    {label:go?'Tour de Go':'Libro de Rust',icon:'i-book',url:resources[2]},
    {label:go?'Pruebas en Go':'Rustlings',icon:'i-code',url:resources[3]},
    {label:'Biblioteca',icon:'i-stack',key:'ref-'+language}
  ];
  return '<section class="world-scene resource-world world-'+languageIds[language]+'"><header><div class="world-seal">'+languageMark(language)+'</div><div><small>Ruta de '+language+'</small><h2>'+(go?'Estuario':'Taller de la ribera')+'</h2></div></header>'+
    '<div class="world-caption"><strong>Recursos disponibles</strong><span>Lecciones interactivas en preparación.</span></div>'+renderStations(items)+'</section><section class="unit-preview resource-outline"><h3>Temario previsto</h3><p>'+escapeStudy(resources[1])+'</p></section>';
}

const bannerLandscapes = [...worlds.map(world=>world[1]),
  'pradera-caserio','pradera-molino','pradera-campamento','pradera-mirador',
  'pinar-refugio','pinar-claro','pinar-puente','pinar-observatorio',
  'laguna-embarcadero','laguna-velero','laguna-faro','laguna-pasarela',
  'barranca-arco','barranca-meseta','barranca-campamento','barranca-atalaya',
  'colinas-vinedo','colinas-molino','colinas-sendero','colinas-granja',
  'fiordo-cascada','fiordo-bahia','fiordo-refugio','fiordo-puente',
  'dunas-oasis','dunas-caravana','dunas-ruinas','dunas-estacion',
  'alpino-glaciar','alpino-vivac','alpino-estacion','alpino-observatorio',
  'marisma-estero','marisma-garzas','marisma-isleta','marisma-pasarela',
  'costera-caleta','costera-acantilado','costera-faro','costera-velas'
];
/* Preferencia de movimiento: auto sigue al sistema (fundidos suaves si pide reducir),
   full activa todas las animaciones y off las detiene. Se guarda aparte del progreso. */
const motionPreference = (() => {
  const key = 'miRoadmap.preferencias.movimiento';
  const media = matchMedia('(prefers-reduced-motion: reduce)');
  const listeners = new Set();
  const decode = value => value === 'on' ? 'full' : value === 'off' ? 'off' : 'auto';
  let choice = 'auto', saved = true;
  try { choice = decode(localStorage.getItem(key)); } catch { saved = false; }
  function level() { return choice === 'auto' ? (media.matches ? 'gentle' : 'full') : choice; }
  function apply() {
    const current = level();
    document.documentElement.dataset.motion = current;
    document.documentElement.toggleAttribute('data-motion-off', current !== 'full');
    listeners.forEach(fn => fn(current));
  }
  function set(value) {
    choice = ['auto','full','off'].includes(value) ? value : 'auto';
    try {
      if (choice === 'auto') localStorage.removeItem(key);
      else localStorage.setItem(key, choice === 'full' ? 'on' : 'off');
      saved = true;
    } catch { saved = false; }
    apply();
  }
  media.addEventListener('change', apply);
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) { choice = decode(e.newValue); apply(); } });
  return { level, set, apply, onChange: fn => listeners.add(fn),
    get choice() { return choice; }, get saved() { return saved; }, get systemReduced() { return media.matches; } };
})();

function mountMotionSettings() {
  const group = document.getElementById('motionChoice');
  const hint = document.getElementById('motionHint');
  if (!group) return;
  function sync() {
    group.querySelectorAll('input').forEach(input => { input.checked = input.value === motionPreference.choice; });
    const level = motionPreference.level();
    hint.textContent = !motionPreference.saved ? 'Preferencia disponible solo en esta sesión.' :
      level === 'gentle' ? 'Tu sistema pide reducir el movimiento: los paisajes cambian con un fundido suave. Elige «Siempre» para ver todas las animaciones.' :
      level === 'off' ? 'Los paisajes y las transiciones permanecen fijos.' :
      'Paisajes que rotan en Inicio y transiciones entre actividades.';
  }
  group.addEventListener('change', e => { if (e.target.name === 'motion') motionPreference.set(e.target.value); });
  motionPreference.onChange(sync);
  sync();
}

function mountWorldBanner() {
  const card = document.querySelector('.focus-card'), first = card.querySelector('.focus-art');
  const layers = [first, first.cloneNode(false)];
  let visible = true, index = 0, active = 0, timer, generation = 0;
  layers[1].style.opacity = '0';
  first.after(layers[1]);
  function schedule() {
    clearTimeout(timer);
    const token = ++generation;
    const level = motionPreference.level();
    const playing = level !== 'off' && !document.hidden && visible;
    card.classList.toggle('landscape-playing', playing && level === 'full');
    if (!playing) return;
    timer = setTimeout(async () => {
      const next = layers[1 - active];
      const nextIndex = (index + 1) % bannerLandscapes.length;
      next.src = 'assets/img/worlds/' + bannerLandscapes[nextIndex] + '.svg';
      try { await next.decode(); } catch { if (token === generation) schedule(); return; }
      if (token !== generation) return;
      next.style.opacity = '1'; layers[active].style.opacity = '0';
      index = nextIndex; active = 1 - active;
      schedule();
    }, level === 'full' ? 4200 : 6500);
  }
  motionPreference.onChange(schedule);
  document.addEventListener('visibilitychange', schedule);
  new IntersectionObserver(([entry]) => {
    if (visible !== entry.isIntersecting) { visible = entry.isIntersecting; schedule(); }
  }).observe(card);
  motionPreference.apply();
  mountMotionSettings();
}
