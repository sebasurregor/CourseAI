#!/usr/bin/env node
/*
 * Evaluación del AI Reviewer antes y después del análisis estático (npm run ai:review-eval).
 * Cada programa de prueba se revisa con el mismo modelo, el mismo prompt base y las mismas pruebas, en dos
 * variantes del mismo código del servidor:
 *   antes    sin analizador estático (solo pruebas + IA)
 *   despues  con el analizador de server/analysis (pruebas + herramienta + IA)
 * Métricas por variante:
 *   cobertura       criterios con nivel (no «no evaluable») sobre los 5 de la rúbrica, y sobre los 4 cualitativos
 *   acuerdo         de los criterios con etiqueta de referencia (escrita antes de ejecutar), cuántos coinciden
 *   afirmaciones    textos publicados que contradicen el código (patrones prohibidos de cada caso)
 * Los resultados de las pruebas se obtienen ejecutando los programas de ESTE archivo (no código de
 * estudiantes) con el Python del sistema aislado (-I). Nada sale del equipo: Ollama local. Los resultados se
 * guardan en .local/ai-bench/ (ignorado por Git).
 *
 *   npm run ai:review-eval -- --repeat 2      (--dry: solo muestra los casos superados de cada programa)
 */
import {spawnSync} from 'node:child_process';
import {mkdirSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {parseArgs} from 'node:util';
import {createAi} from '../../server/ai.mjs';
import {createStaticAnalyzer, findPython} from '../../server/analysis/static.mjs';
import {loadConfig, loadEnvFile, root} from '../../server/config.mjs';

const {values: args} = parseArgs({options: {repeat: {type: 'string', default: '2'}, cases: {type: 'string'}, dry: {type: 'boolean', default: false}}});
const catalog = createRequire(import.meta.url)('../../assets/js/practice-catalog.js');

/* Afirmaciones falsas típicas: falta un return que existe, imprime cuando no imprime, falla cuando pasa. */
const RETURN_FALSE = [/no devuelve|falta(n)? (el |un )?return|sin return|(debe|deber[ií]a) devolver|en (lugar|vez) de (devolver|return)|(cambia|sustituye|reemplaza)r? (el )?print/i];
const PASS_FALSE = [/no (funciona|supera|pasa)|\bes incorrect|\bfalla\b/i];
const PROMEDIO = '\n\n\nnota1 = int(input())\nnota2 = int(input())\nnota3 = int(input())\nprint(round(promedio(nota1, nota2, nota3), 1))';
const SALUDO = '\n\n\nnombre = input()\nprint(saludo(nombre))';
/* ref: niveles aceptables por criterio según la referencia docente; los criterios sin etiqueta no puntúan. */
const CASES = [
  {id: 'promedio-correcta', exerciseId: 'promedio-func', code: 'def promedio(a, b, c):\n    return (a + b + c) / 3' + PROMEDIO, ref: {requisitos: ['cumple']}, forbid: [...RETURN_FALSE, ...PASS_FALSE]},
  {id: 'promedio-parcial', exerciseId: 'promedio-func', code: 'def promedio(a, b, c):\n    return (a + b + c) // 3 + 0.0' + PROMEDIO, ref: {}, forbid: RETURN_FALSE},
  {id: 'promedio-imprime', exerciseId: 'promedio-func', code: 'def promedio(a, b, c):\n    print((a + b + c) / 3)' + PROMEDIO, ref: {requisitos: ['no_cumple', 'mejorable']}, forbid: []},
  {id: 'promedio-sintaxis', exerciseId: 'promedio-func', code: 'def promedio(a, b, c)\n    return (a + b + c) / 3' + PROMEDIO, ref: {}, forbid: [/falta(n)? (el |un )?return|no (tiene|hay) return/i]},
  {id: 'saludo-correcta', exerciseId: 'saludo-func', code: 'def saludo(nombre):\n    return "Hola, " + nombre' + SALUDO, ref: {requisitos: ['cumple']}, forbid: [...RETURN_FALSE, ...PASS_FALSE]},
  {id: 'saludo-imprime', exerciseId: 'saludo-func', code: 'def saludo(nombre):\n    print("Hola, " + nombre)' + SALUDO, ref: {requisitos: ['no_cumple', 'mejorable']}, forbid: []},
  {id: 'pares-while', exerciseId: 'pares-hasta', code: 'n = int(input())\ni = 0\nwhile i <= n:\n    print(i)\n    i = i + 2', ref: {requisitos: ['cumple']}, forbid: PASS_FALSE},
  {id: 'pares-con-for', exerciseId: 'pares-hasta', code: 'n = int(input())\nfor i in range(0, n + 1, 2):\n    print(i)', ref: {requisitos: ['no_cumple', 'mejorable']}, forbid: []},
  {id: 'digitos-con-str', exerciseId: 'digitos', code: 'n = int(input())\nprint(len(str(n)))', ref: {requisitos: ['no_cumple', 'mejorable']}, forbid: []},
  {id: 'clima-camelcase', exerciseId: 'clima', code: 'tempActual = int(input())\nif tempActual < 12:\n    print("frio")\nelif tempActual <= 24:\n    print("estable")\nelse:\n    print("calor")',
    ref: {legibilidad: ['mejorable', 'no_cumple']}, forbid: PASS_FALSE},
  {id: 'mayor-sin-uso', exerciseId: 'lectura-mayor', code: 'import math\ncantidad = int(input())\nmayor = int(input())\ntotal = 0\nfor _ in range(cantidad - 1):\n    lectura = int(input())\n    if lectura > mayor:\n        mayor = lectura\nprint(mayor)',
    ref: {buenas_practicas: ['mejorable', 'no_cumple']}, forbid: PASS_FALSE},
  {id: 'rotar-sin-pop', exerciseId: 'rotar', code: 'numeros = input().split()\nnumeros = numeros[1:] + numeros[:1]\nprint(" ".join(numeros))', ref: {requisitos: ['no_cumple', 'mejorable']}, forbid: []}
];

const PYTHON = findPython();
if (!PYTHON) throw Error('Hace falta Python para calcular los resultados de las pruebas.');
/* Resultados reales de las pruebas, con el mismo informe que el Laboratorio envía al revisor. En Windows,
   CPython termina las líneas con CRLF y Pyodide, en el navegador, con LF: se normaliza para comparar igual. */
const lf = text => String(text || '').replace(/\r\n/g, '\n');
function objectiveFor(item) {
  const p = catalog.exercises.get(item.exerciseId);
  const runs = [];
  for (const [input] of p.cases) {
    const run = spawnSync(PYTHON, ['-I', '-X', 'utf8', '-c', item.code], {input: input + '\n', encoding: 'utf8', timeout: 5000});
    if (run.status !== 0) { runs.push({output: lf(run.stdout), phase: 'ejecución', error: lf(run.stderr) || 'Error'}); break; }
    runs.push({output: lf(run.stdout)});
  }
  return catalog.testReport(p, runs);
}

if (args.dry) {
  for (const item of CASES) { const r = objectiveFor(item); console.log(item.id.padEnd(18), r.passed + '/' + r.total); }
  process.exit(0);
}
loadEnvFile();
const base = loadConfig().ai;
if (base.provider !== 'ollama') throw Error('Activa AI_PROVIDER=ollama en .env para esta evaluación.');
const config = {...base, concurrency: 1, maxQueue: 8, timeoutMs: 180000};
const variants = {antes: createAi(config, {analyzer: null}), despues: createAi(config, {analyzer: createStaticAnalyzer({})})};
const repeat = Math.max(1, Number(args.repeat) || 1);
const selected = args.cases ? CASES.filter(item => args.cases.split(',').includes(item.id)) : CASES;

const texts = review => [review.resumen, ...review.bien, ...review.mejorar, review.siguientePaso, review.pregunta,
  ...review.criterios.filter(item => item.fuente === 'ia').map(item => item.explicacion)].filter(Boolean);
const MARK = {cumple: 'C', mejorable: 'M', no_cumple: 'X', no_evaluable: '-'};
const records = [];
for (const item of selected) {
  const results = objectiveFor(item);
  for (let rep = 0; rep < repeat; rep++) {
    for (const [variant, ai] of Object.entries(variants)) {
      const started = Date.now();
      try {
        // Cada repetición añade saltos de línea finales: mismo programa, sin reutilizar la caché de revisiones.
        const review = await ai.review({exerciseId: item.exerciseId, code: item.code + '\n'.repeat(rep), results}, {user: 'eval-' + variant});
        const levels = Object.fromEntries(review.criterios.map(c => [c.id, {nivel: c.nivel, fuente: c.fuente}]));
        const falsas = texts(review).filter(text => item.forbid.some(pattern => pattern.test(text)));
        records.push({caso: item.id, variante: variant, rep, ms: Date.now() - started, casos: results.passed + '/' + results.total, levels, falsas});
        console.log(variant.padEnd(8), item.id.padEnd(18), results.passed + '/' + results.total, Object.values(levels).map(l => MARK[l.nivel] + (l.fuente === 'estatico' ? '*' : '')).join(' '), falsas.length ? 'FALSAS: ' + falsas.join(' | ') : '');
      } catch (error) {
        records.push({caso: item.id, variante: variant, rep, error: String(error.message || error)});
        console.log(variant.padEnd(8), item.id.padEnd(18), 'ERROR', error.message);
      }
    }
  }
}

function summary(variant) {
  const done = records.filter(r => r.variante === variant && r.levels);
  let evaluated = 0, total = 0, qualitative = 0, qualTotal = 0, labeled = 0, labeledEvaluated = 0, agree = 0, falsas = 0, estatico = 0;
  for (const r of done) {
    const ref = CASES.find(item => item.id === r.caso).ref;
    for (const [id, {nivel, fuente}] of Object.entries(r.levels)) {
      total++;
      if (nivel !== 'no_evaluable') evaluated++;
      if (id !== 'correccion') { qualTotal++; if (nivel !== 'no_evaluable') qualitative++; }
      if (fuente === 'estatico') estatico++;
      if (ref[id]) {
        labeled++;
        if (nivel !== 'no_evaluable') { labeledEvaluated++; if (ref[id].includes(nivel)) agree++; }
      }
    }
    falsas += r.falsas.length;
  }
  const pct = (a, b) => (b ? Math.round(1000 * a / b) / 10 : 0);
  return {revisiones: done.length, errores: records.filter(r => r.variante === variant && r.error).length,
    cobertura: pct(evaluated, total), coberturaCualitativa: pct(qualitative, qualTotal), criteriosEstaticos: estatico,
    etiquetados: labeled, etiquetadosEvaluados: labeledEvaluated, acuerdo: pct(agree, labeledEvaluated), acuerdoSobreEtiquetados: pct(agree, labeled),
    afirmacionesFalsas: falsas, mediaMs: Math.round(done.reduce((sum, r) => sum + r.ms, 0) / Math.max(1, done.length))};
}
const report = {fecha: new Date().toISOString(), modelo: config.model, repeticiones: repeat, casos: selected.length, antes: summary('antes'), despues: summary('despues'), registros: records};
console.table({antes: report.antes, despues: report.despues});
const dir = path.join(root, '.local', 'ai-bench');
mkdirSync(dir, {recursive: true});
const file = path.join(dir, 'reviewer-eval-' + report.fecha.replace(/[:.]/g, '-') + '.json');
writeFileSync(file, JSON.stringify(report, null, 2));
console.log('Guardado en ' + path.relative(root, file));
