// El número de versión: igual en js/app.js y en version.json, y más alto que el publicado si cambió algo de la app.
// Correr siempre antes de publicar: node tests/version.test.mjs   (compara con origin/main)
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { firmas } from '../tools/firmar.mjs';
const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const git = (...a) => { try { return execFileSync('git', a, { cwd: RAIZ, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return null; } };
const falla = m => { console.log('FALLA versión: ' + m); process.exit(1); };
const num = v => v.split('.').map(Number), mayor = (a, b) => { const x = num(a), y = num(b), i = x.findIndex((n, k) => n !== y[k]); return i >= 0 && x[i] > y[i]; };

const app = readFileSync(RAIZ + 'js/app.js', 'utf8').match(/const VERSION = '([^']+)'/)?.[1], pub = JSON.parse(readFileSync(RAIZ + 'version.json', 'utf8'));
if (!/^\d+\.\d+\.\d+$/.test(app || '')) falla('en js/app.js tiene que ser del tipo 0.9.0 y es ' + app);
if (app !== pub.version) falla(`js/app.js dice ${app} y version.json dice ${pub.version}`);
if (!pub.trae || pub.trae.length > 60) falla('"trae" tiene que decir qué cambió, en 60 letras o menos');

const mal = Object.entries(firmas()).filter(([f, x]) => pub.archivos?.[f] !== x).map(([f]) => f), sobran = Object.keys(pub.archivos || {}).filter(f => !(f in firmas()));
if (mal.length || sobran.length) falla(`version.json tiene firmas viejas (${[...mal, ...sobran].slice(0, 3).join(', ')}): correr node tools/firmar.mjs`);

// Lo que ve la gente (las pruebas, el README o la base no cuentan).
const APP = ['index.html', 'sw.js', 'manifest.webmanifest', 'js', 'css', 'data', 'icons', 'temas', 'fuentes', 'vendor'];
git('fetch', '-q', 'origin', '+main:refs/remotes/origin/main'); // lo publicado de verdad, no una copia vieja
if (git('rev-parse', 'origin/main') === null) falla('no encuentro origin/main para comparar');
const cambios = (git('diff', '--name-only', 'origin/main', '--', ...APP) + git('ls-files', '--others', '--exclude-standard', '--', ...APP)).trim().split('\n').filter(Boolean);
const antes = JSON.parse(git('show', 'origin/main:version.json') || 'null')?.version;
if (antes && mayor(antes, app)) falla(`la publicada es la ${antes} y esta es más vieja (${app})`);
if (antes && cambios.length && !mayor(app, antes)) falla(`cambió la app (${cambios.slice(0, 3).join(', ')}) y sigue en la ${app}: subir el número en js/app.js y version.json`);
console.log(`versión ok ${antes || 'sin número'} → ${app}${cambios.length ? '' : ' (sin cambios en la app)'}`);
