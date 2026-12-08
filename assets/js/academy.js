const academy = (() => {
  const languages = ['Python','JavaScript','SQL','Go','Rust'];
  const units = [
    {language:'Python',phase:0,weeks:[0],topics:['entorno']},
    {language:'Python',phase:1,weeks:[1,2,3],topics:['variables','operadores','condicionales']},
    {language:'Python',phase:2,weeks:[4,5,6],topics:[]},
    {language:'Python',phase:3,weeks:[7,8],topics:[]},
    {language:'Python',phase:4,weeks:[9],topics:[]},
    {language:'JavaScript',phase:5,weeks:[10,11],topics:[]},
    {language:'SQL',phase:6,weeks:[],topics:[]},
    {language:'Python',phase:7,weeks:[],topics:[]}
  ];
  const verified = new Map();
  const readings = new Set();
  const courses = new Set();
  function route(){return units.flatMap(u=>u.topics).map(id=>curriculum.topics.find(t=>t.id===id));}
  function isVerified(id,session){
    return verified.has(id) && verified.get(id)===session.draft(practiceCatalog.exercises.get(id)).code;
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
  return {languages,units,complete,verified,readings,courses,evidence,isVerified,remaining,route};
})();
