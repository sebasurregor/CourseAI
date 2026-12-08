/* Python (Pyodide) y JavaScript se ejecutan en un Worker dentro de sandbox.html: iframe con origen
   nulo, sin red y con tiempo máximo. SQL se ejecuta en el servidor local (/api/sql/run). */
const sandboxRuntime = (() => {
  const runtimeRoot = new URL('../runtime/',document.currentScript.src);
  const base = 'pyodide-0.27.7/';
  const binaries = ['pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json'];
  const labels = {python:'Python',javascript:'JavaScript'};
  const cache = {};
  let cancel;
  async function get(path, binary) {
    const url=new URL(path,runtimeRoot);
    const filename=path.split('/').pop();
    for(let attempt=0;attempt<2;attempt++){
      try{
        const response=await fetch(url,{credentials:'omit',mode:'same-origin',cache:attempt?'reload':'default'});
        if(!response.ok)throw Error('HTTP '+response.status);
        if(response.headers.get('Content-Type')?.includes('text/html'))throw Error('Respuesta HTML inesperada');
        return binary?await response.arrayBuffer():await response.text();
      }catch(error){
        if(attempt)throw Error('No se pudo cargar '+filename+'. Comprueba que el servidor local sirva assets/runtime y vuelve a ejecutar. ('+error.message+')');
      }
    }
  }
  const loaders = {
    python: () => Promise.all([
      Promise.all([base+'pyodide.js',base+'pyodide.asm.js','execute.js'].map(p=>get(p,false))),
      Promise.all(binaries.map(p=>get(base+p,true)))
    ]).then(([scripts,buffers])=>({scripts,files:()=>Object.fromEntries(binaries.map((name,i)=>[name,buffers[i].slice(0)]))})),
    javascript: () => get('execute-js.js',false).then(script=>({scripts:[script],files:()=>({})}))
  };
  function load(kind) {
    cache[kind] ??= loaders[kind]().catch(error=>{cache[kind]=null;throw error;});
    return cache[kind];
  }
  function run(kind,code,input,ready) {
    stop();
    return new Promise(resolve=>{
      const frame=document.createElement('iframe');
      frame.setAttribute('sandbox','allow-scripts');frame.hidden=true;frame.title=labels[kind]+' aislado';
      const channel=new MessageChannel();
      let closed=false;
      function finish(result) {
        if(closed)return;
        closed=true; clearTimeout(timer);cancel=null;
        channel.port1.close();frame.remove();resolve(result);
      }
      const timer=setTimeout(()=>finish({phase:'comunicación',error:'El entorno aislado no respondió. Reintenta desde el servidor local.'}),45000);
      cancel=()=>{channel.port1.postMessage('stop');finish({error:'Ejecución detenida.'});};
      channel.port1.onmessageerror=()=>finish({phase:'comunicación',error:'No se recibió una respuesta válida del intérprete. Reintenta la ejecución.'});
      channel.port1.onmessage=({data})=>data.ready ? ready() : finish(data);
      frame.onerror=()=>finish({phase:'comunicación',error:'No se pudo abrir el entorno aislado. Comprueba sandbox.html en el servidor local.'});
      load(kind).then(({scripts,files})=>{
        if(closed)return;
        frame.onload=()=>{
          if(closed)return;
          const payload=files();
          frame.contentWindow.postMessage({scripts:scripts.map(s=>s+'\n;\n'),files:payload,code,input,label:labels[kind]},'*',[channel.port2,...Object.values(payload)]);
        };
        frame.src=new URL('sandbox.html',runtimeRoot).href;
        document.body.append(frame);
      }).catch(error=>finish({phase:'carga',error:error.message}));
    });
  }
  function stop(){if(cancel)cancel();}
  return {run,stop};
})();
const pythonRuntime = {run:(code,input,ready)=>sandboxRuntime.run('python',code,input,ready),stop:()=>sandboxRuntime.stop()};
const javascriptRuntime = {run:(code,input,ready)=>sandboxRuntime.run('javascript',code,input,ready),stop:()=>sandboxRuntime.stop()};
/* SQL: la consulta del estudiante y los datos de prueba viajan al servidor local, que los ejecuta
   en un proceso hijo con SQLite en memoria (server/sql-runner.mjs). Sin servidor no hay ejecución. */
const sqlRuntime = (() => {
  const OFFLINE = 'Para ejecutar SQL abre la academia con el servidor local: npm start y después http://localhost:8787.';
  let controller = null;
  async function run(query,setup,ready) {
    stop();
    const own = controller = new AbortController();
    ready();
    try {
      const response = await fetch('/api/sql/run',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({setup,query}),signal:own.signal});
      const data = await response.json().catch(()=>null);
      if (!data || typeof data !== 'object') return {phase:'carga',error:response.status === 404 || response.status === 405 || response.status === 501 ? OFFLINE : 'El servidor respondió con el estado '+response.status+'.'};
      if (!response.ok) return {phase:'carga',error:String(data.error || 'El servidor respondió con el estado '+response.status+'.')};
      return {output:String(data.output ?? ''),notes:Array.isArray(data.notes)?data.notes.map(String).slice(0,20):[],stderr:'',
        ...(data.error ? {phase:String(data.phase || 'ejecución'),error:String(data.error)} : {})};
    } catch (error) {
      return error?.name === 'AbortError' ? {error:'Ejecución detenida.'} : {phase:'carga',error:OFFLINE};
    } finally {
      if (controller === own) controller = null;
    }
  }
  function stop(){controller?.abort();}
  return {run,stop};
})();
/* Cada lenguaje del taller: cómo se ejecuta y cómo se explica su entrada. */
const runtimes = {
  python:{name:'Python',runner:pythonRuntime,input:'Entrada del programa',inputHelp:'Lo que tu programa leerá con <code>input()</code> al pulsar Ejecutar (una línea por cada input):'},
  javascript:{name:'JavaScript',runner:javascriptRuntime,input:'Entrada del programa',inputHelp:'Lo que tu programa leerá con <code>prompt()</code> al pulsar Ejecutar (una línea por cada llamada):'},
  sql:{name:'SQL',runner:sqlRuntime,input:'Datos de prueba',inputHelp:'Sentencias SQL que crean y llenan las tablas antes de tu consulta. Puedes cambiarlas para experimentar:',data:true}
};
function stopRuntimes(){pythonRuntime.stop();sqlRuntime.stop();}
/* Barra de acciones y terminal unidas al editor. La salida permanece vacía hasta ejecutar. */
function mountConsole(panel, editor, problem, verified, feedback, language = 'python') {
  const enabled = location.protocol==='http:' || location.protocol==='https:';
  const profile = runtimes[language] || runtimes.python;
  const icon = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  panel.innerHTML = '<div class="ide-toolbar">' +
      '<button type="button" class="ide-btn run" data-run>' + icon('M7 5v14l11-7z') + 'Ejecutar</button>' +
      '<button type="button" class="ide-btn test" data-test>' + icon('m5 12 4 4 10-10') + 'Probar casos <span class="count">' + problem.cases.length + '</span></button>' +
      '<button type="button" class="ide-btn stop" data-stop hidden>' + icon('M7 7h10v10H7z') + 'Detener</button>' +
      '<span class="ide-status" role="status"></span>' +
      '<button type="button" class="ide-ghost" data-clear>Limpiar terminal</button></div>' +
    '<div class="ide-terminal"><div class="ide-term-head"><span>Terminal</span><button type="button" class="ide-ghost" data-stdin aria-expanded="false" aria-controls="stdinBox">' + profile.input + ' ▾</button></div>' +
      '<div class="ide-stdin" id="stdinBox" hidden><label for="stdin">' + profile.inputHelp + '</label>' +
      '<textarea id="stdin" rows="' + (profile.data ? 6 : 2) + '" spellcheck="false"></textarea><button type="button" class="ide-ghost" data-example>' + (profile.data ? 'Restaurar los datos del ejemplo' : 'Usar la entrada del ejemplo') + '</button></div>' +
      '<pre class="ide-output" aria-label="Salida de ' + profile.name + '" aria-live="polite"></pre><p class="ide-empty">Pulsa <b>Ejecutar</b> para ver aquí ' + (profile.data ? 'el resultado de tu consulta' : 'la salida de tu programa') + ', o <b>Probar casos</b> para comprobarlo con los ' + problem.cases.length + ' casos del taller.</p></div>' +
    '<details class="ide-help"><summary>¿Qué hace cada botón?</summary><ul><li><b>Ejecutar</b>: corre tu código una vez con ' + (profile.data ? 'los datos de prueba' : 'la entrada que escribas') + ' en «' + profile.input + '».</li>' +
      '<li><b>Probar casos</b>: ejecuta tu código con cada caso de prueba y compara ' + (profile.data ? 'el resultado con el esperado' : 'la salida con la esperada') + '.</li><li><b>Detener</b>: corta ' + (profile.data ? 'una consulta que tarda demasiado' : 'un programa que tarda demasiado (por ejemplo, un ciclo infinito)') + '.</li>' +
      '<li><b>Limpiar terminal</b>: borra la salida mostrada; tu código no cambia.</li></ul></details>';
  if(!enabled){panel.querySelector('.ide-toolbar').hidden=true;return;}
  const log=panel.querySelector('.ide-output'), status=panel.querySelector('.ide-status'), empty=panel.querySelector('.ide-empty');
  const stdin=panel.querySelector('#stdin'), stdinBox=panel.querySelector('.ide-stdin'), stdinToggle=panel.querySelector('[data-stdin]');
  const show = text => { log.textContent = text; empty.hidden = Boolean(text); };
  if (profile.data) stdin.value = problem.cases[0][0];
  const setStatus = (text, tone = '') => { status.textContent = text; status.dataset.tone = tone; };
  let sequence=0;
  panel.onclick=async e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.hasAttribute('data-stdin')){const open=stdinBox.hidden;stdinBox.hidden=!open;b.setAttribute('aria-expanded',String(open));b.textContent=profile.input+' '+(open?'▴':'▾');if(open)stdin.focus();return;}
    if(b.hasAttribute('data-example')){stdin.value=problem.cases[0][0];stdin.focus();return;}
    if(b.hasAttribute('data-clear')){show('');setStatus('');return;}
    if(b.hasAttribute('data-stop')){feedback('Prueba detenida. Puedes volver a ejecutar los casos.','',false);sequence++;profile.runner.stop();setStatus('Detenido.','warn');panel.querySelector('[data-stop]').hidden=true;return;}
    if(!b.hasAttribute('data-run') && !b.hasAttribute('data-test'))return;
    const token=++sequence, source=editor.value, test=b.hasAttribute('data-test');
    show('');panel.querySelector('[data-stop]').hidden=false;
    if(!test)feedback('Para evaluar el borrador usa Probar casos.','',false);
    const cases=test?problem.cases:[[stdin.value,null]];
    let passed=0, failed=false, phase='', transcriptAll='';
    for (const [input,expected] of cases) {
      setStatus(profile.data?'Enviando la consulta…':'Preparando '+profile.name+'…','busy');
      if(test)feedback('Probando caso '+(passed+1)+' de '+cases.length+'…',log.textContent,true);
      const result=await profile.runner.run(source,input,()=>{setStatus('Ejecutando…','busy');});
      if(token!==sequence || !panel.isConnected)return;
      if(!panel.closest('.view.active')){panel.querySelector('[data-stop]').hidden=true;return;}
      const notes=result.notes?.length?(result.output?'\n':'')+result.notes.map(n=>'· '+n).join('\n')+'\n':'';
      const transcript=(result.output || '')+notes+(result.stderr?'\nSalida de error:\n'+result.stderr:'');
      if(result.error){
        failed=true;phase=result.phase || 'ejecución';
        const userFrame=result.error.indexOf('  File "<exec>"');
        transcriptAll+=transcript+(userFrame<0?result.error:result.error.slice(userFrame));
        show(transcriptAll);
        break;
      }
      if(test){
        const ok=practiceCatalog.matchesOutput(problem,expected,result.output.trimEnd());
        transcriptAll+=(ok?'✓ ':'✗ ')+'Caso '+(passed+1)+(ok?' · Correcto':' · Revisa la salida')+'\n'+(ok?'':'Entrada:\n'+input+'\nSalida esperada:\n'+expected+'\nTu salida:\n')+transcript+'\n';
        show(transcriptAll);
        if(!ok)break;
        passed++;
      }else show(transcript || '(El programa terminó sin imprimir nada.)');
    }
    if(test && passed===cases.length && editor.value===source)verified(source);
    const summary=failed?(phase==='carga'?(profile.data?'No se pudo ejecutar la consulta. ':'No se pudo cargar '+profile.name+'. '):'Error de '+phase+'. '):test?passed+' de '+cases.length+' casos superados.':'Ejecución finalizada.';
    setStatus(summary.trim(), failed?'bad':test?(passed===cases.length?'good':'bad'):'good');
    // Cuarto argumento: resultado para la revisión con IA (null si el borrador cambió durante la prueba).
    if(test)feedback(editor.value!==source?'El borrador cambió. Vuelve a probar los casos.':status.textContent,log.textContent,false,editor.value!==source?null:{passed,total:cases.length});
    panel.querySelector('[data-stop]').hidden=true;
  };
}
