/* Genera la proyección estática para abrir la plataforma también mediante file://. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const catalog = JSON.parse(fs.readFileSync(path.join(root,'docs/catalogs/leetcode_catalog.json'),'utf8'));
const sources = Object.fromEntries(catalog.activities.filter(a => !a.sameSourceAs).map(a => [a.sourceSlug,{title:a.title,url:a.url}]));
const result = {categories:catalog.categories, resources:catalog.complementaryResources, sources};
const lines = catalog.activities.map(a => JSON.stringify([a.id,a.order,a.categoryId,a.sourceSlug,
  a.title === sources[a.sourceSlug].title ? null : a.title,a.variant,a.sameSourceAs]));
const script = '// Generado desde docs/catalogs/leetcode_catalog.json mediante tools/sync-leetcode.cjs.\n' +
  'const ownerCatalog = ' + JSON.stringify(result,null,2).slice(0,-2) + ',\n  "activities": [\n    ' +
  lines.join(',\n    ') + '\n  ]\n};\nif (typeof module !== "undefined" && module.exports) module.exports = ownerCatalog;\n';
fs.writeFileSync(path.join(root,'assets/js/owner-catalog.js'),script);
