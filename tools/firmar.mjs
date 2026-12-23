// Anota en version.json la firma de cada archivo de código. El service worker la usa para bajar solo lo que cambió
// y para no guardar una mezcla de archivos viejos y nuevos. Correr antes de cada commit que toque la app: node tools/firmar.mjs
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
export const firmas = () => Object.fromEntries(['index.html', ...['css', 'js', 'vendor'].flatMap(d => readdirSync(RAIZ + d).filter(f => /\.(js|css)$/.test(f)).sort().map(f => `${d}/${f}`))]
  .map(f => [f, createHash('sha256').update(readFileSync(RAIZ + f)).digest('hex').slice(0, 12)]));
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version, trae } = JSON.parse(readFileSync(RAIZ + 'version.json', 'utf8'));
  writeFileSync(RAIZ + 'version.json', JSON.stringify({ version, trae, archivos: firmas() }, null, 1) + '\n');
}
