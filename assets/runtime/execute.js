self.onmessage = async event => {
  const channel = event.ports[0];
  const {files, code, input} = event.data;
  const prefix = 'https://runtime.invalid/';
  const lines = input.split(/\r?\n/);
  const streams = {output:'', stderr:''};
  let bytes = 0;
  const decoders = {output:new TextDecoder(), stderr:new TextDecoder()};
  const maxBytes = 16384;
  function write(key,chunk) {
    bytes += chunk.length;
    if (bytes > maxBytes) throw new Error('Límite de salida alcanzado.');
    streams[key] += decoders[key].decode(chunk,{stream:true});
    return chunk.length;
  }
  let phase='carga';
  try {
    if (self.origin !== 'null') throw Error('Python necesita un origen aislado.');
    // CSP bloquea las conexiones reales. Solo se sirven los binarios entregados en memoria.
    self.fetch = async function(url) {
      const key = String(url).slice(prefix.length);
      if (String(url) !== prefix + key || !Object.hasOwn(files,key)) throw Error('Recurso no disponible.');
      return new Response(files[key],{headers:{'Content-Type':key.endsWith('.wasm')?'application/wasm':'application/octet-stream'}});
    };
    for (const key of ['Worker','SharedWorker','BroadcastChannel']) {
      Object.defineProperty(self,key,{value:undefined,writable:false,configurable:false});
    }
    const py = await loadPyodide({indexURL:prefix,jsglobals:Object.create(null),stdin:()=>lines.shift() ?? null});
    py.setStdout({write:chunk=>write('output',chunk)});
    py.setStderr({write:chunk=>write('stderr',chunk)});
    channel.postMessage({ready:true});
    phase='ejecución';
    py.runPython(code);
    if (bytes > maxBytes) throw Error('Límite de salida alcanzado.');
    for(const key of Object.keys(streams)) streams[key]+=decoders[key].decode();
    channel.postMessage(streams);
  } catch (error) {
    // Python convierte el corte de salida en «OSError: [Errno 29] I/O error»: se explica con un mensaje propio.
    const message = bytes > maxBytes
      ? 'Límite de salida alcanzado (16 KB). Si un ciclo imprime sin parar, revisa que su condición llegue a ser falsa.'
      : String(error.message || error).slice(-2500);
    channel.postMessage({...streams,phase,error:message});
  }
};
