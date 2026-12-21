// Uso: node tools/tokens-check.mjs css-viejo.css css/app.css  (debe decir IDÉNTICO tras tokenizar)
// Verifica: deshaciendo cada var(--c-*) con su valor, el CSS queda idéntico al original
import fs from 'fs';
const [,, orig, nuevo] = process.argv;
let a = fs.readFileSync(orig, 'utf8'), b = fs.readFileSync(nuevo, 'utf8');
const def = /\/\* colores del tema[^\n]*\n:root\{([^}]*)\}\n/.exec(b);
const map = Object.fromEntries(def[1].split(';').map(s => s.split(':')));
b = b.replace(def[0], '').replace(/var\((--c-[a-z0-9-]+)\)/g, (_, k) => { if (!map[k]) throw k; return map[k]; });
console.log(a === b ? 'IDÉNTICO' : 'DIFIERE');
const left = (fs.readFileSync(nuevo, 'utf8').replace(def[0],'').match(/#[0-9a-f]{3,8}(?![0-9a-f])/g) || []).length;
console.log('colores fijos que quedan', left);
