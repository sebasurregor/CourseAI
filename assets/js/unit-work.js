function renderUnitWork(root, app, unit, view, back, openChallenge) {
  const {button,choices,title}=studyUI;
  const state=app.currentState();
  const id=unit.id;
  const projectKey='p'+id+'_project';
  const answers=[];
  let step=0;
  function draw() {
    const project=view==='project';
    const done=step===unit.questions.length;
    const q=unit.questions[step];
    let body;
    const milestones = project && id === 4 ? academy.units.find(u => u.phase === id).topics
      .map(key => curriculum.topics.find(t => t.id === key)) : [];
    const proven = t => academy.isVerified(t.challenge, app.session());
    if (milestones.length) {
      body = '<h2>Construye tu biblioteca</h2><p>Modela el préstamo de un libro en seis hitos. Cada reto conserva su borrador y sus casos. Reúne las reglas en un programa y explica cómo probarías un préstamo rechazado.</p><ol>' +
        milestones.map(t => '<li><strong>' + escapeStudy(t.short) + '</strong><p>' + escapeStudy(t.objective) + '</p>' +
          button('milestone-' + t.id, (proven(t) ? '✓ Casos superados · ' : 'Abrir reto · ') + practiceCatalog.exercises.get(t.challenge).title) + '</li>').join('') +
        '</ol><p>' + milestones.filter(proven).length + ' de 6 retos comprobados con el borrador actual.</p>' +
        (milestones.every(proven) ? button('record',state.checks[projectKey]?'✓ Entrega declarada':'Registrar mi entrega') : '');
    } else if(project) {
      body='<h2>'+escapeStudy(unit.project)+'</h2><p>Construye el proyecto en tu equipo. Recorre un caso habitual y uno límite. Conserva el resultado para poder explicar tus decisiones.</p>'+
        button('record',state.checks[projectKey]?'✓ Entrega declarada':'Registrar mi entrega');
    } else if(done) {
      body='<h2>'+state.quizScores[id]+' de '+unit.questions.length+' correctas</h2><p>'+
        (state.quizPassed[id]?'Evaluación aprobada.':'Repasa los ejemplos de la unidad y vuelve a intentarlo.')+'</p>'+button('again','Repetir evaluación');
    } else {
      body='<h2>'+escapeStudy(q.q)+'</h2>'+choices('unit-answer-',q.options,answers[step],'Tu respuesta')+
        button('grade','Comprobar respuesta',true);
    }
    root.innerHTML=title(project?'Proyecto de unidad':'Evaluación de unidad',unit.title)+
      '<article class="lesson-sheet"><div class="kicker">'+(project?'Práctica autónoma':done?'Resultado':'Pregunta '+(step+1)+' de '+unit.questions.length)+'</div>'+
      body+'<p class="response" role="status"></p></article><div class="studio-actions">'+button('back','Volver al mapa')+'</div>';
    root.onclick=e=>{
      const key=e.target.closest('[data-key]')?.dataset.key;
      if(key==='back'){back();return;}
      if(key?.startsWith('milestone-')){
        const topic = milestones.find(t => 'milestone-' + t.id === key);
        if(topic) openChallenge(practiceCatalog.exercises.get(topic.challenge), topic);
        return;
      }
      if(key==='again'){step=0;answers.length=0;draw();return;}
      if(key==='record'){
        state.checks[projectKey]=true;app.saveState(false);draw();return;
      }
      if(key==='grade'){
        const choice=root.querySelector('input:checked');
        if(!choice){studyUI.report(root,'Selecciona una respuesta para comprobarla.');return;}
        answers[step]=Number(choice.value);
        studyUI.report(root,(answers[step]===q.a?'Correcto. ':'Revisa tu razonamiento. ')+q.why);
        root.querySelector('fieldset').disabled=true;
        const next=root.querySelector('[data-key=grade]');next.dataset.key='next';
        next.textContent=step===unit.questions.length-1?'Ver resultado':'Siguiente →';
      }else if(key==='next'){
        step++;
        if(step===unit.questions.length){
          const score=unit.questions.filter((q,i)=>q.a===answers[i]).length;
          state.quizScores[id]=score;state.quizPassed[id]=score>=2;app.saveState(false);
        }
        draw();app.nav.enter('roadmap',root,1);
      }
    };
  }
  draw();app.nav.enter('roadmap',root);
}
