/* Editor ligero tipo VS Code sobre un <textarea>: números de línea, resaltado de sintaxis
   (capa decorativa con texto escapado), sangría con Tab y continuidad de sangría con Enter.
   El texto del estudiante nunca se interpreta como HTML. */
const codeEditor = (() => {
  const keywords = {
    python: 'False None True and as assert async await break class continue def del elif else except finally for from global if import in is lambda nonlocal not or pass raise return try while with yield match case',
    go: 'package import func var const type struct interface return if else for range go defer select chan nil true false',
    rust: 'fn let mut use impl struct enum trait match pub const ref move return if else for in while async await',
    javascript: 'const let var function return if else for while do break continue switch case default new class extends super this typeof instanceof in of try catch finally throw async await import export from null undefined true false',
    // SQL no distingue mayúsculas en sus palabras clave: se comparan en mayúsculas.
    sql: 'SELECT FROM WHERE AND OR NOT IN IS NULL AS ORDER BY ASC DESC LIMIT OFFSET GROUP HAVING JOIN INNER LEFT RIGHT OUTER CROSS ON USING DISTINCT INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE PRIMARY KEY FOREIGN REFERENCES INTEGER TEXT REAL CASE WHEN THEN ELSE END BETWEEN LIKE UNION ALL EXISTS WITH TRUE FALSE'
  };
  const builtins = {
    python: 'print input int float str bool len range list dict set tuple sum min max abs round sorted enumerate zip map filter open type isinstance',
    javascript: 'console Math JSON Array Object String Number Boolean Promise Map Set parseInt parseFloat prompt',
    sql: 'COUNT SUM AVG MIN MAX ROUND LOWER UPPER LENGTH COALESCE IFNULL SUBSTR TRIM ABS'
  };
  const escapeCode = text => text.replace(/[&<>]/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;'}[c]));
  function highlight(source, language = 'python') {
    const kw = new Set((keywords[language] || keywords.python).split(' '));
    const bi = new Set((builtins[language] || builtins.python).split(' '));
    const comment = ['javascript','go','rust'].includes(language) ? '\\/\\/[^\\n]*' : language === 'sql' ? '--[^\\n]*' : '#[^\\n]*';
    const key = language === 'sql' ? word => word.toUpperCase() : word => word;
    const pattern = new RegExp('(' + comment + ')|("""[\\s\\S]*?(?:"""|$)|\'\'\'[\\s\\S]*?(?:\'\'\'|$)|"(?:\\\\.|[^"\\\\\\n])*"?|\'(?:\\\\.|[^\'\\\\\\n])*\'?|`(?:\\\\.|[^`\\\\])*`?)|(\\b\\d+(?:\\.\\d+)?\\b)|([A-Za-z_]\\w*)(?=\\s*\\()|([A-Za-z_]\\w*)', 'g');
    let out = '', last = 0, match;
    while ((match = pattern.exec(source))) {
      out += escapeCode(source.slice(last, match.index));
      const [token, com, str, num, call, word] = match;
      if (com) out += '<span class="tk-com">' + escapeCode(com) + '</span>';
      else if (str) out += '<span class="tk-str">' + escapeCode(str) + '</span>';
      else if (num) out += '<span class="tk-num">' + num + '</span>';
      else if (call) out += '<span class="' + (kw.has(key(call)) ? 'tk-key' : bi.has(key(call)) ? 'tk-builtin' : 'tk-fn') + '">' + escapeCode(call) + '</span>';
      else if (kw.has(key(word))) out += '<span class="tk-key">' + word + '</span>';
      else if (bi.has(key(word))) out += '<span class="tk-builtin">' + word + '</span>';
      else out += escapeCode(token);
      last = pattern.lastIndex;
    }
    return out + escapeCode(source.slice(last)) + '\n';
  }
  function mount(textarea, {language = 'python'} = {}) {
    const shell = document.createElement('div');
    shell.className = 'code-area';
    const gutter = document.createElement('div');
    gutter.className = 'code-gutter';
    gutter.setAttribute('aria-hidden', 'true');
    const layer = document.createElement('pre');
    layer.className = 'code-highlight';
    layer.setAttribute('aria-hidden', 'true');
    textarea.before(shell);
    shell.append(gutter, layer, textarea);
    textarea.spellcheck = false;
    textarea.setAttribute('autocomplete', 'off');
    textarea.setAttribute('autocapitalize', 'off');
    let lang = language;
    function refresh() {
      layer.innerHTML = highlight(textarea.value, lang);
      const lines = textarea.value.split('\n').length;
      if (gutter.childElementCount !== lines) gutter.textContent = Array.from({length: lines}, (_, i) => i + 1).join('\n');
      sync();
    }
    function sync() { layer.scrollTop = textarea.scrollTop; layer.scrollLeft = textarea.scrollLeft; gutter.scrollTop = textarea.scrollTop; }
    function edit(text, start, end, caret) {
      textarea.setRangeText(text, start, end, 'end');
      if (caret !== undefined) textarea.setSelectionRange(caret, caret);
      textarea.dispatchEvent(new Event('input', {bubbles: true}));
    }
    textarea.addEventListener('keydown', e => {
      const {selectionStart: start, selectionEnd: end, value} = textarea;
      if (e.key === 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Escape sigue sacando el foco: tras pulsar Escape, Tab navega normalmente.
        if (textarea.dataset.tabEscape) { delete textarea.dataset.tabEscape; return; }
        e.preventDefault();
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (e.shiftKey) {
          const indent = value.slice(lineStart).match(/^ {1,4}/);
          if (indent) edit('', lineStart, lineStart + indent[0].length, Math.max(lineStart, start - indent[0].length));
        } else edit('    ', start, end);
      } else if (e.key === 'Escape') {
        textarea.dataset.tabEscape = '1';
      } else if (e.key === 'Enter' && !e.shiftKey) {
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        const line = value.slice(lineStart, start);
        let indent = line.match(/^\s*/)[0];
        if (/[:{(\[]\s*$/.test(line)) indent += '    ';
        if (indent) { e.preventDefault(); edit('\n' + indent, start, end); }
      } else delete textarea.dataset.tabEscape;
    });
    textarea.addEventListener('input', refresh);
    textarea.addEventListener('scroll', sync);
    refresh();
    return {refresh, setLanguage(next) { lang = next; refresh(); }};
  }
  return {mount, highlight};
})();
if (typeof module !== 'undefined' && module.exports) module.exports = codeEditor;
