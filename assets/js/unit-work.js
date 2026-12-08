function renderUnitWork(root, app, unit, view, back) {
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
    if(project) {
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
