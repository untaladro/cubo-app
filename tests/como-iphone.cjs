// Corre otra prueba como si fuera un iPhone con la app instalada: 62 px tapados arriba (la hora) y 34 abajo, y las reglas de iPhone prendidas.
// En cada captura revisa que no quede nada para leer o tocar detrás de la hora, y que las pestañas lleguen al borde de abajo.
// Uso: NODE_OPTIONS="-r ./tests/como-iphone.cjs" node tests/mesa.cjs [carpeta]   (también e2e, daditos-e2e, que-dia…)
// Lo que no se puede probar acá: que iOS estire la app hasta el final de la pantalla. Eso se mira en un iPhone de verdad.
const Module = require('module'), fs = require('fs'), path = require('path'), cargar = Module._load;
const HORA = 62, RAYA = 34, CSS_ = path.join(__dirname, '..', 'css', 'app.css'), IOS = '@supports (-webkit-touch-callout:none)'; let hecho = false;
const mirar = hora => {
  const r = new Set();
  for (let y = 6; y < hora; y += 8) for (let x = 8; x < innerWidth; x += 12) {
    const e = document.elementFromPoint(x, y)?.closest('button,a,input,select,h2,h3,p,.who,.lrow,.poi,.ficha-h b'); if (e) r.add((e.className || e.tagName) + ' "' + e.textContent.trim().slice(0, 30) + '"');
  }
  const t = document.querySelector('.tabs'); if (t && !document.querySelector('.roll3d') && Math.abs(t.getBoundingClientRect().bottom - innerHeight) > 2) r.add('las pestañas no llegan abajo');
  return [...r].join(', ');
};
Module._load = function (que, ...a) {
  const m = cargar.call(this, que, ...a); if (que !== 'playwright' || hecho) return m; hecho = true;
  const launch = m.chromium.launch.bind(m.chromium);
  m.chromium.launch = async o => {
    const b = await launch(o), nuevo = b.newContext.bind(b);
    b.newContext = async c => {
      const x = await nuevo(c), pagina = x.newPage.bind(x);
      x.newPage = async () => {
        const p = await pagina(), s = await x.newCDPSession(p), foto = p.screenshot.bind(p);
        await s.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: HORA, topMax: HORA, bottom: RAYA, bottomMax: RAYA, left: 0, right: 0 } });
        await p.addInitScript(() => { const f = CSS.supports.bind(CSS); CSS.supports = (...a) => a[0] === '-webkit-touch-callout' || f(...a); Object.defineProperty(navigator, 'standalone', { value: true }); });
        await p.route(/\/css\/app\.css/, r => r.fulfill({ contentType: 'text/css; charset=utf-8', body: fs.readFileSync(CSS_, 'utf8').replaceAll(IOS, '@supports (display:block)') }));
        p.screenshot = async o => { const mal = await p.evaluate(mirar, HORA); if (mal) throw new Error('en iPhone: ' + mal + ' (' + path.basename(o?.path || '') + ')'); return foto(o); };
        return p;
      };
      return x;
    };
    return b;
  };
  return m;
};
