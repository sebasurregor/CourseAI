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
    const milestones = project && (id === 4 || id === 7) ? academy.units.find(u => u.phase === id).topics
      .map(key => curriculum.topics.find(t => t.id === key)) : [];
    const proven = t => academy.isVerified(t.challenge, app.session());
    if (milestones.length) {
      const summit = id === 7;
      const integrated = summit && academy.isVerified('gestor-cima', app.session());
      const next = milestones.find(t => !proven(t)) || milestones.at(-1);
      window.RoadmapApp?.tutor?.setContext({kind:'exercise', view:'roadmap', lessonId:next.id,
        exerciseId:summit && milestones.every(proven) ? 'gestor-cima' : next.challenge, title:next.short});
      const intro = summit
        ? '<h2>Desarrolla un gestor de tareas</h2><p>Una estudiante necesita crear tareas, cerrarlas y recuperar su lista. Trabaja con títulos ficticios. Cada ficha guarda un título único y si la tarea está hecha.</p><details class="reveal"><summary>Contrato de entrega y guía de uso</summary><p>Prepara las reglas con los seis hitos. Integra tus funciones en gestor.py y documenta cómo ejecutar una sesión, qué archivo usa y qué ocurre ante un dato inválido.</p><p>Para reproducir una prueba, introduce el número 3 y luego una orden por línea: ALTA Leer, CIERRA Leer y LISTA. Debes obtener creada, cerrada y x Leer. El laboratorio conserva tu borrador. El archivo JSON dura una ejecución.</p><p>Añade una prueba de la regla de cierre y otra que guarde, descarte la memoria y recargue desde disco. La consola final contrasta ambos lados del archivo con datos independientes.</p></details>'
        : '<h2>Construye tu biblioteca</h2><p>Modela el préstamo de un libro en seis hitos. Cada reto conserva su borrador y sus casos. Reúne las reglas en un programa y explica cómo probarías un préstamo rechazado.</p>';
      const goals = ['Define el estado inicial, el resultado del alta y qué debe conservar un rechazo.',
        'Construye la ficha de tarea y presenta su estado sin mezclar el modelo con la salida.',
        'Aplica la regla de cierre y comprueba el efecto de repetirla.',
        'Recupera datos desde un archivo virtual y conserva las tareas válidas ante un fallo.',
        'Detecta un cambio de tipo entre la escritura y la lectura de un registro.',
        'Escribe instrucciones de arranque con configuración, entrada y resultado reproducibles.'];
      body = intro + '<ol>' +
        milestones.map((t,i) => '<li><strong>' + escapeStudy(t.short) + '</strong><p>' + escapeStudy(summit ? goals[i] : t.objective) + '</p>' +
          button('milestone-' + t.id, (proven(t) ? '✓ Casos superados · ' : 'Abrir reto · ') + practiceCatalog.exercises.get(t.challenge).title) + '</li>').join('') +
        '</ol><p>' + milestones.filter(proven).length + ' de 6 retos comprobados con el borrador actual.</p>' +
        (summit ? '<h3>Prueba de aceptación integrada</h3><p>' +
          (integrated ? 'El borrador actual superó los ocho escenarios integrados.' : 'Pendiente de comprobar el programa integrado con altas, cierre, errores y recuperación de JSON.') +
          '</p>' + button('capstone','Abrir gestor integrado') : '') +
        (milestones.every(proven) && (!summit || integrated) ? button('record',state.checks[projectKey]?'✓ Entrega declarada':'Registrar mi entrega') : '');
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
      if ((key === 'capstone' && id === 7) || key?.startsWith('milestone-')) {
        const topic = key === 'capstone' ? milestones.at(-1) : milestones.find(t => 'milestone-' + t.id === key);
        if (!topic) return;
        app.nav.remember('project-lab', key);
        openChallenge(practiceCatalog.exercises.get(key === 'capstone' ? 'gestor-cima' : topic.challenge), topic, () => {
          draw();
          app.nav.enter('roadmap', root);
          app.nav.restore('project-lab', root);
        });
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
