const academy = (() => {
  const languages = ['Python','JavaScript','SQL','Go','Rust'];
  const units = [
    /* Las lecciones nuevas se añaden al final de su unidad: los identificadores y el orden de las
       existentes no cambian. `pending` nombra lo que falta para que la unidad esté completa. */
    {language:'Python',phase:0,weeks:[0],topics:['entorno'],pending:['Terminal y rutas','Git: commits e historial']},
    {language:'Python',phase:1,weeks:[1,2,3],topics:['variables','operadores','condicionales','ciclo-while','ciclo-for','funciones']},
    {language:'Python',phase:2,weeks:[4,5,6],topics:['listas'],pending:['Cadenas','Tuplas','Diccionarios','Conjuntos','Pilas y colas','Búsqueda','Ordenamiento']},
    {language:'Python',phase:3,weeks:[7,8],topics:[]},
    {language:'Python',phase:4,weeks:[9],topics:[]},
    {language:'JavaScript',phase:5,weeks:[10,11],topics:['js-valores','js-decisiones','js-bucles','js-funciones']},
    {language:'SQL',phase:6,weeks:[],topics:['sql-consultas','sql-orden','sql-resumen','sql-uniones']},
    {language:'Python',phase:7,weeks:[],topics:[]}
  ];
  /* Evidencias persistentes (esquema v4): viven en state.evidence y se guardan al cambiar. */
  let store = {verified:{},readings:{},courses:{}};
  let save = () => true;
  const now = () => new Date().toISOString();
  function bind(state,onSave){
    state.evidence ??= {verified:{},readings:{},courses:{}};
    store = state.evidence; save = onSave;
  }
  function keyed(name){
    return {
      has:key=>Object.hasOwn(store[name],key),
      add(key){if(!this.has(key)){store[name][key]=now();save();}return this;},
      delete(key){if(!this.has(key))return false;delete store[name][key];save();return true;},
      get size(){return Object.keys(store[name]).length;}
    };
  }
  const readings = keyed('readings');
  const courses = keyed('courses');
  const verified = {
    has:id=>Object.hasOwn(store.verified,id),
    get:id=>store.verified[id]?.code,
    language:id=>store.verified[id]?.language,
    set(id,code,language){
      const p=practiceCatalog.exercises.get(id);
      store.verified[id]={language:language || practiceCatalog.languagesFor(p)[0],code,verifiedAt:now()};
      save();
    },
    get size(){return Object.keys(store.verified).length;}
  };
  function route(){return units.flatMap(u=>u.topics).map(id=>curriculum.topics.find(t=>t.id===id));}
  function isVerified(id,session){
    if(!verified.has(id))return false;
    const p=practiceCatalog.exercises.get(id);
    return Boolean(p) && verified.get(id)===session.draft(p,verified.language(id)).code;
  }
  function evidence(t,session){
    const r=session.lesson(t.id);
    return [r.quizOK,r.predictionOK,isVerified(t.challenge,session)];
  }
  function remaining(session,state){
    return route().reduce((sum,t)=>{
      const seen=state.lessons[t.id]?.visited || [];
      const work=evidence(t,session);
      return sum+['concept','diagram','example','summary'].filter(k=>!work[0] || !seen.includes(k)).length*2+
        (readings.has(t.id)?0:5)+(work[0]?0:3)+(work[1]?0:4)+(work[2]?0:10);
    },0);
  }
  function complete(t,session,state) {
    return state.lessons[t.id]?.visited.length === practiceCatalog.activities.length &&
      readings.has(t.id) && evidence(t,session).every(Boolean);
  }
  return {languages,units,complete,verified,readings,courses,evidence,isVerified,remaining,route,bind};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = academy;
