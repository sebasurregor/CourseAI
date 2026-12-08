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
    channel.postMessage({...streams,phase,error:String(error.message || error).slice(-2500)});
  }
};
