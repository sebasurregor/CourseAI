/*
 * Guardas de las respuestas del tutor y del revisor: la IA puede citar el código de la persona, pero
 * no escribirle la corrección. Se considera «código nuevo» cualquier fragmento que no aparece en su
 * código: una comparación o asignación (i >= 1, total = 0), una operación con un número o una variable
 * corta (n + 1), una llamada con argumentos (range(1, n + 1)), una instrucción return con su valor
 * (return base * altura), una cláusula SQL con sus columnas (GROUP BY genero) o un bloque de código.
 * Nombrar una construcción sin argumentos (input(), elif, GROUP BY) sigue permitido: es una
 * sugerencia, no la expresión exacta.
 */
const QUOTES = /['"«»“”‘’`]/g;
export const squash = value => String(value ?? '').toLowerCase().replace(QUOTES, '"').replace(/\s+/g, '');

const OPERAND = String.raw`(?:[A-Za-z_$][\w$.]*(?:\[[^\]\n]{0,20}\])?(?:\((?:[^()\n]|\([^()\n]*\)){0,40}\))?|\d+(?:\.\d+)?|"[^"\n]{0,30}"|'[^'\n]{0,30}')`;
const COMPARE = new RegExp(OPERAND + String.raw`\s*(?:===|!==|==|!=|>=|<=|=>|\+=|-=|\*=|\/=|%=|\/\/|\*\*|<|>|=)\s*` + OPERAND, 'g');
const ARITH = new RegExp(OPERAND + String.raw`(?:\s+[-+*/%]\s+|\s*[+*%]\s*)` + OPERAND, 'g');
// return seguido de un valor: «usa return para devolver» es prosa; «return total» o «return a * b» es código.
const STATEMENT = new RegExp(String.raw`\breturn\s+` + OPERAND + String.raw`(?:\s*[-+*/%]\s*` + OPERAND + ')*', 'g');
// Cláusula SQL seguida de columnas o tablas: «usa GROUP BY para agrupar» es prosa; «GROUP BY genero» es código.
const CLAUSE = new RegExp(String.raw`\b(?:group\s+by|order\s+by|partition\s+by|where|having|join)\s+` + OPERAND + String.raw`(?:\s*,\s*` + OPERAND + ')*', 'gi');
const CALL = /\b[A-Za-z_$][\w$.]*\(((?:[^()\n]|\([^()\n]*\))*)\)/g;
const FENCE = /```[^\n]*\n?([\s\S]*?)(?:```|$)/g;
const LINE_REF = /\bL\d+\b/;
// Una operación aritmética en prosa («entrada - salida») no es código: exige un número o un nombre corto.
const codeLike = operand => /\d|[_$.()[\]]/.test(operand) || operand.replace(QUOTES, '').length === 1;

/* Fragmentos de código del texto que no están en el código de la persona. */
export function newCode(text, code) {
  const source = squash(code);
  const found = [];
  const consider = fragment => {
    const value = squash(fragment);
    if (value.length >= 3 && !source.includes(value)) found.push(fragment.trim());
  };
  const value = String(text ?? '');
  for (const match of value.matchAll(FENCE)) if (match[1].trim()) consider(match[1]);
  const prose = value.replace(FENCE, ' ');
  for (const match of prose.matchAll(COMPARE)) {
    if (!LINE_REF.test(match[0]) && /[A-Za-z_$]/.test(match[0])) consider(match[0]);
  }
  for (const match of prose.matchAll(ARITH)) {
    const operands = match[0].split(/\s*[-+*/%]\s*/);
    if (!LINE_REF.test(match[0]) && /[A-Za-z_$]/.test(match[0]) && operands.some(codeLike)) consider(match[0]);
  }
  // Nombres del código de la persona (SQL no distingue mayúsculas).
  const names = new Set((String(code ?? '').match(/[A-Za-z_$][\w$]*/g) || []).map(name => name.toLowerCase()));
  const known = operand => codeLike(operand) || names.has(operand.toLowerCase());
  for (const match of prose.matchAll(STATEMENT)) {
    // El punto final de la frase no forma parte del valor («usa return para.» sigue siendo prosa).
    const statement = match[0].replace(/\.+$/, '');
    const operands = statement.replace(/^return\s+/, '').split(/\s*[-+*/%]\s*/);
    if (operands.length > 1 || known(operands[0])) consider(statement);
  }
  for (const match of prose.matchAll(CLAUSE)) {
    const clause = match[0].replace(/\.+$/, '');
    const operands = clause.replace(/^\w+\s+(?:by\s+)?/i, '').split(/\s*,\s*/);
    if (operands.some(known)) consider(clause);
  }
  for (const match of prose.matchAll(CALL)) {
    const args = match[1].trim();
    if (args && args !== '*') consider(match[0]);
  }
  return found;
}

export const lineRef = text => LINE_REF.exec(String(text ?? ''))?.[0] || '';

/* Texto sin código nuevo: se retiran los bloques y las frases que lo contienen y se conserva el resto
   («el problema está en la agrupación» sigue; «añade GROUP BY genero» no). */
export function withoutNewCode(text, code) {
  return String(text ?? '')
    .replace(FENCE, block => (newCode(block, code).length ? '' : block))
    .split('\n')
    .map(line => line.split(/(?<=[.!?])\s+/).filter(sentence => !newCode(sentence, code).length).join(' '))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
// ¿Queda algo que decir aparte de la referencia de línea?
export const saysSomething = text => /[A-Za-zÁÉÍÓÚáéíóúñ]{3}/.test(String(text ?? '').replace(/\bL\d+\b/g, ''));

const HINT_FALLBACK = Object.freeze({
  1: 'Piensa qué concepto de la lección controla esta parte del programa y repásalo con el ejemplo de la lección.',
  2: 'Compara la salida esperada con la tuya en el primer caso que falla y busca la línea que produce la diferencia.',
  3: 'Revisa qué valores toma esa parte del código en cada paso del caso que falla y qué debería ocurrir en el último.'
});
export function guardHint(text, code, level = 1) {
  const kept = withoutNewCode(text, code);
  return saysSomething(kept) ? kept : HINT_FALLBACK[level] || HINT_FALLBACK[1];
}
