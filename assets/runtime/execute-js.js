/* Ejecuta el JavaScript del estudiante dentro de un Worker creado por sandbox.html (iframe con
   origen nulo y CSP sin red). prompt() entrega la siguiente línea de la entrada, como input() en
   Python, y console.log escribe en la salida. El código se carga como un script aparte desde un
   Blob para conservar sus números de línea; nunca se usa eval ni new Function. */
self.onmessage = event => {
  const channel = event.ports[0];
  const {code, input} = event.data;
  const lines = String(input ?? '').split(/\r?\n/);
  const streams = {output: '', stderr: ''};
  const maxChars = 16384;
  let size = 0;
  function show(value, nested = false, seen = new Set(), depth = 0) {
    if (typeof value === 'string') return nested ? "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\n/g, '\\n') + "'" : value;
    if (typeof value === 'function') return '[Function: ' + (value.name || 'anónima') + ']';
    if (typeof value === 'bigint') return value + 'n';
    if (typeof value === 'symbol') return value.toString();
    if (value === null || typeof value !== 'object') return Object.is(value, -0) ? '-0' : String(value);
    if (seen.has(value)) return '[Circular]';
    if (value instanceof Error) return value.name + ': ' + value.message;
    if (depth > 2) return Array.isArray(value) ? '[Array]' : '[Object]';
    seen.add(value);
    let text;
    if (Array.isArray(value)) {
      const items = value.slice(0, 100).map(item => show(item, true, seen, depth + 1));
      if (value.length > 100) items.push('... ' + (value.length - 100) + ' más');
      text = items.length ? '[ ' + items.join(', ') + ' ]' : '[]';
    } else if (value instanceof Map || value instanceof Set) {
      const items = [...value].slice(0, 100).map(item => value instanceof Map ? show(item[0], true, seen, depth + 1) + ' => ' + show(item[1], true, seen, depth + 1) : show(item, true, seen, depth + 1));
      text = value.constructor.name + '(' + value.size + ') ' + (items.length ? '{ ' + items.join(', ') + ' }' : '{}');
    } else {
      const items = Object.keys(value).slice(0, 100).map(key => (/^[A-Za-z_$][\w$]*$/.test(key) ? key : "'" + key + "'") + ': ' + show(value[key], true, seen, depth + 1));
      text = items.length ? '{ ' + items.join(', ') + ' }' : '{}';
    }
    seen.delete(value);
    return text;
  }
  function write(key, args) {
    const line = args.map(arg => show(arg)).join(' ') + '\n';
    size += line.length;
    if (size > maxChars) throw new Error('Límite de salida alcanzado.');
    streams[key] += line;
  }
  const hints = [
    [/^(\S+) is not defined$/, (_, name) => '«' + name + '» no está definido. ¿Lo declaraste con let o const, o hay una errata en el nombre?'],
    [/^Assignment to constant variable/, () => 'Intentas cambiar una constante. Declárala con let si su valor debe cambiar.'],
    [/^Identifier '(.+)' has already been declared$/, (_, name) => 'Ya declaraste «' + name + '». Para cambiar su valor, asígnalo sin let ni const.'],
    [/^(.+) is not a function$/, (_, name) => '«' + name + '» no es una función. Revisa el nombre o si le falta definirla.'],
    [/^Cannot read properties of (undefined|null)/, (_, kind) => 'Intentas leer una propiedad de ' + kind + '. Comprueba que la variable tenga un valor antes de usarla.'],
    [/^Unexpected end of input$/, () => 'El programa termina antes de tiempo. ¿Falta cerrar una llave, un paréntesis o una comilla?'],
    [/^(Unexpected token|Unexpected identifier|missing \) after|Invalid or unexpected token)/, () => 'Error de sintaxis. Revisa comas, paréntesis, llaves y comillas cerca de la línea indicada.'],
    [/^Maximum call stack size exceeded$/, () => 'Demasiadas llamadas anidadas. Revisa que tu función recursiva tenga un caso base.']
  ];
  function describe(error, url) {
    // Chrome antepone a los errores de sintaxis el nombre de la llamada que cargó el script.
    const message = String(error?.message ?? error).replace(/^Failed to execute 'importScripts' on 'WorkerGlobalScope': /, '');
    const name = error?.name || 'Error';
    const stack = String(error?.stack || '');
    const at = url ? stack.split('\n').find(line => line.includes(url)) : '';
    const position = at && /:(\d+):(\d+)\)?\s*$/.exec(at);
    const line = position ? ' (línea ' + position[1] + ')' : '';
    for (const [pattern, build] of hints) {
      const match = pattern.exec(message);
      if (match) return build(...match) + line + '\n(' + name + ': ' + message + ')';
    }
    return name + ': ' + message + line;
  }
  let phase = 'carga';
  let url = '';
  try {
    if (self.origin !== 'null') throw Error('JavaScript necesita un origen aislado.');
    const load = self.importScripts.bind(self);
    for (const key of ['Worker', 'SharedWorker', 'BroadcastChannel', 'fetch', 'XMLHttpRequest', 'WebSocket', 'EventSource', 'importScripts', 'indexedDB', 'caches']) {
      try { Object.defineProperty(self, key, {value: undefined, writable: false, configurable: false}); } catch { /* no todas existen en todos los navegadores */ }
    }
    const out = (...args) => write('output', args);
    const err = (...args) => write('stderr', args);
    self.console = Object.freeze({log: out, info: out, debug: out, table: out, warn: err, error: err});
    self.prompt = () => (lines.length ? lines.shift() : null);
    url = URL.createObjectURL(new Blob([code], {type: 'text/javascript'}));
    channel.postMessage({ready: true});
    phase = 'ejecución';
    load(url);
    channel.postMessage(streams);
  } catch (error) {
    channel.postMessage({...streams, phase, error: describe(error, url).slice(-2500)});
  } finally {
    if (url) URL.revokeObjectURL(url);
  }
};
