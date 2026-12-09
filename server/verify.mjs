/*
 * Verificación independiente de un ejercicio en el servidor (entorno de confianza).
 *
 * Solo SQL: las consultas ya se ejecutan en un proceso hijo aislado con SQLite en memoria, sin archivos,
 * sin red, sin ATTACH ni PRAGMA y con tiempo máximo (sql-runner.mjs). Los casos y la comparación son los
 * del catálogo, y el informe tiene el mismo formato que el Laboratorio.
 *
 * Python y JavaScript se ejecutan en el navegador de la persona. Verificarlos aquí exigiría un entorno
 * aislado para código arbitrario que este servidor no tiene, así que sus resultados siguen siendo una
 * comprobación formativa del navegador (ver docs/IA_RENDIMIENTO.md, «Integridad de las evaluaciones»).
 */
import {createRequire} from 'node:module';
import {runSql} from './sql-runner.mjs';

const catalog = createRequire(import.meta.url)('../assets/js/practice-catalog.js');

/* Resultado verificado o null si el ejercicio no se puede verificar aquí (o el ejecutor está ocupado). */
export async function verifyExercise(exerciseId, code, {run = runSql} = {}) {
  const p = catalog.exercises.get(exerciseId);
  if (!p || p.language !== 'SQL' || !Array.isArray(p.cases) || !p.cases.length) return null;
  const results = [];
  for (const [setup, expected] of p.cases) {
    const result = await run({setup, query: String(code)});
    // Fallo del propio ejecutor (no de la consulta): no hay verificación, se usa la del navegador.
    if (result.busy || result.phase === 'carga') return null;
    results.push(result);
    if (result.error || !catalog.matchesOutput(p, expected, String(result.output || '').trimEnd())) break;
  }
  return catalog.testReport(p, results);
}
