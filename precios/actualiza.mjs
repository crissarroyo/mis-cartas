// Pone al día los precios, el dólar y la fecha. Corre solo cada día (.github/workflows/precios.yml).
// Si algo no cuadra termina con error sin escribir nada: la página se queda con los precios que ya tenía.
import { readFileSync, writeFileSync } from 'node:fs';
const BASE = 'https://tcgcsv.com/', AGENTE = { headers: { 'user-agent': 'mis-cartas (github.com/crissarroyo/mis-cartas)' } };
// Categoría y grupo en TCGplayer. Una colección nueva necesita aquí su grupo (tcgcsv.com/tcgplayer/3/groups, o 85 las japonesas)
const GRUPOS = [
  [3, 24722], [3, 24837], // 30 aniversario y su Colección Clásica
  [3, 24587], [3, 24655], [3, 24688], [3, 24831], [85, 24791], // Perfect Order, Chaos Rising, Pitch Black, Delta Reign, Storm Emeralda
  [3, 24325], [3, 24326], [3, 24451], // Black Bolt, White Flare, promos
  [3, 24382], [3, 24461], [3, 23529], // energías
  [3, 1840], [3, 1528], [3, 2289], [3, 2374] // versiones que no salen en sobres
];
const trae = async (u, modo = 'json') => {
  for (let i = 0; ; i++) {
    try { const r = await fetch(u, { ...AGENTE, signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`${u} contestó ${r.status}`); return await r[modo](); }
    catch (e) { if (i === 3) throw e; await new Promise(s => setTimeout(s, 5000 * (i + 1))); }
  }
};
const exige = (si, msg) => { if (!si) throw new Error(msg + ' No se cambió nada.'); };

const fuente = new Date((await trae(BASE + 'last-updated.txt', 'text')).trim());
exige(Date.now() - fuente < 4 * 864e5, 'La fuente lleva más de 4 días sin actualizarse.');
const partes = Object.fromEntries(new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'long', year: 'numeric' }).formatToParts(fuente).map(p => [p.type, p.value]));
const fecha = `${partes.day} de ${partes.month} de ${partes.year}`;

const precio = new Map();
for (const [c, g] of GRUPOS) {
  for (const p of (await trae(`${BASE}tcgplayer/${c}/${g}/prices`)).results) { if (!precio.has(p.productId)) precio.set(p.productId, {}); precio.get(p.productId)[p.subTypeName] = p.marketPrice; }
  await new Promise(s => setTimeout(s, 250));
}

// El nombre de la impresión en TCGplayer: lo mismo que «impresion» en app.js
const NORMAL = [654598, 713270], ENERGIA = /^energia-/;
const impresion = (v, id, base, energia) => NORMAL.includes(id) || /^[nxf]$/.test(v) || (/^[sd]$/.test(v) && base === 'n') ? 'Normal' : /^[ro]$/.test(v) || (v === 'a' && !energia) ? 'Reverse Holofoil' : 'Holofoil';
const lineas = readFileSync('cartas.js', 'utf8').split('\n'), razones = []; let total = 0; const sin = [];
const nuevas = lineas.map(l => {
  if (!/^\[\d/.test(l)) return l;
  const x = JSON.parse(l.replace(/,$/, '')), energia = x[5] === 'eb' && ENERGIA.test(x[6]);
  const pon = (v, id, antes) => {
    total++; const s = precio.get(id) || {}, k = Object.keys(s), p = s[impresion(v, id, x[10], energia)] ?? (k.length === 1 ? s[k[0]] : undefined);
    if (!(p > 0)) { sin.push(`${x[2]} ${x[3]} ${v}`); return antes; } // sin precio hoy: se queda el que tenía
    razones.push(p / antes); return p;
  };
  x[8] = pon(x[10], x[9], x[8]); for (const v of x[11] || []) v[1] = pon(v[0], v[2] || x[9], v[1]);
  return JSON.stringify(x) + (l.endsWith(',') ? ',' : '');
});
exige(total > 2000 && sin.length <= total * .02, `Faltan ${sin.length} precios de ${total}: ${sin.slice(0, 8).join('; ')}.`);
const media = razones.sort((a, b) => a - b)[razones.length >> 1];
exige(media > .7 && media < 1.4, `Los precios cambiaron demasiado de golpe (${media.toFixed(2)} veces).`);

let app = readFileSync('app.js', 'utf8'), web = readFileSync('index.html', 'utf8');
const RP = /const PESO = ([\d.]+);.*/, RF = /(Precios de mercado de TCGplayer del )[^<]*?( por dólar)/, RC = /(Precios de mercado de TCGplayer del ).*/;
const antes = +(app.match(RP) || [])[1]; let peso = antes;
for (const [u, lee] of [['https://api.frankfurter.dev/v1/latest?base=USD&symbols=MXN', j => j.rates.MXN], ['https://open.er-api.com/v6/latest/USD', j => j.rates.MXN]]) {
  try { const d = lee(await trae(u)); if (d > antes * .85 && d < antes * 1.15) { peso = Math.round(d * 100) / 100; break; } } catch (e) { console.log('Dólar:', e.message); }
}
let cartas = nuevas.join('\n');
exige(antes && RF.test(web) && RC.test(cartas) && /\?v=\w+/.test(web), 'La página cambió de forma y no encuentro dónde va la fecha o el dólar.');
app = app.replace(RP, `const PESO = ${peso}; // pesos por dólar; lo pone precios/actualiza.mjs`);
cartas = cartas.replace(RC, `$1${fecha}.`);
web = web.replace(RF, `$1${fecha}, a $$${peso.toFixed(2)}$2`);
const igual = cartas === lineas.join('\n') && peso === antes;
if (!igual) web = web.replace(/\?v=\w+/g, '?v=' + fuente.toISOString().slice(0, 13).replace(/\D/g, '')); // que los celulares bajen lo nuevo
writeFileSync('cartas.js', cartas); writeFileSync('app.js', app); writeFileSync('index.html', web);
console.log(`Precios del ${fecha}, dólar a ${peso}. ${total} versiones, ${sin.length} sin precio hoy${sin.length ? ': ' + sin.slice(0, 20).join('; ') : ''}.`);
