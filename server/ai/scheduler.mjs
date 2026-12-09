/*
 * Control de carga del servicio de IA (sin dependencias):
 *   createScheduler  peticiones simultáneas al proveedor y cola acotada. Con la cola llena responde
 *                    503 con Retry-After en lugar de acumular esperas sin límite.
 *   createSlots      una petición activa por persona y tipo: repetirla cancela la anterior.
 *   createCache      LRU con caducidad para evaluaciones idénticas. La clave incluye a la persona,
 *                    así que nadie recibe la evaluación de otra cuenta.
 */
export function saturated(retryAfter = 10) {
  return Object.assign(Error('El tutor está atendiendo muchas consultas a la vez. Inténtalo de nuevo en unos segundos.'), {status: 503, retryAfter});
}

function aborted() {
  return Object.assign(Error('Petición cancelada.'), {name: 'AbortError'});
}

export function createScheduler({concurrency = 2, maxQueue = 8} = {}) {
  let active = 0;
  const queue = [];

  function next() {
    while (active < concurrency && queue.length) {
      const item = queue.shift();
      item.cleanup();
      item.begin();
    }
    queue.forEach((item, index) => item.onQueue?.(index + 1));
  }

  /* Ejecuta task() cuando hay hueco. onQueue(posición) informa de la espera. */
  function run(task, {signal, onQueue} = {}) {
    if (signal?.aborted) return Promise.reject(aborted());
    return new Promise((resolve, reject) => {
      const begin = () => {
        active++;
        // El hueco se libera antes de entregar el resultado.
        const done = () => { active--; next(); };
        Promise.resolve().then(task).then(value => { done(); resolve(value); }, error => { done(); reject(error); });
      };
      if (active < concurrency) return begin();
      if (queue.length >= maxQueue) return reject(saturated());
      const item = {begin, onQueue, cleanup: () => signal?.removeEventListener('abort', cancel)};
      const cancel = () => {
        const index = queue.indexOf(item);
        if (index >= 0) queue.splice(index, 1);
        reject(aborted());
        next();
      };
      signal?.addEventListener('abort', cancel, {once: true});
      queue.push(item);
      onQueue?.(queue.length);
    });
  }

  return {
    run,
    full: () => active >= concurrency && queue.length >= maxQueue,
    stats: () => ({active, queued: queue.length, concurrency, maxQueue})
  };
}

export function createSlots() {
  const slots = new Map();
  /* Registra la petición y cancela la anterior de la misma clave. Devuelve la función de liberación. */
  return {
    claim(key, controller) {
      slots.get(key)?.abort();
      slots.set(key, controller);
      return () => { if (slots.get(key) === controller) slots.delete(key); };
    },
    size: () => slots.size
  };
}

export function createCache({max = 300, ttlMs = 24 * 3600 * 1000} = {}) {
  const items = new Map();
  return {
    get(key) {
      const item = items.get(key);
      if (!item) return undefined;
      if (Date.now() - item.at > ttlMs) { items.delete(key); return undefined; }
      items.delete(key);
      items.set(key, item);
      return item.value;
    },
    set(key, value) {
      items.delete(key);
      items.set(key, {value, at: Date.now()});
      while (items.size > max) items.delete(items.keys().next().value);
    },
    get size() { return items.size; }
  };
}
