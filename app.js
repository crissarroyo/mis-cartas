'use strict';
// Catálogo de cartas: buscar, apartar las que busco y marcar las que ya salieron.
// Todo se guarda en el aparato al instante; con cuenta de Google o en una colección compartida, también en la nube (nube.js).

const COL = [
  { id: '30', nom: '30 aniversario', carpeta: '30th', den: '/128', color: '#ffd400' },
  { id: 'cri', nom: 'Chaos Rising', carpeta: 'me04', den: '/086', color: '#0b57d0' },
  { id: 'pbl', nom: 'Pitch Black', carpeta: 'me05', den: '/084', color: '#c8102e' },
  { id: 'dlr', nom: 'Delta Reign', carpeta: 'me06', den: '/103', color: '#00805a' }
];
// clave: [en los filtros, nombre completo, qué tan rara es]
const RAREZA = {
  c: ['Comunes', 'Común', 0], u: ['Infrecuentes', 'Infrecuente', 1], ene: ['Energías', 'Energía básica', 2], r: ['Raras', 'Rara', 3],
  pik: ['Pikachu', 'Rara Pikachu', 4], rr: ['ex', 'Doble rara, ex', 5], cla: ['Clásicas', 'Colección Clásica', 6],
  ur: ['Full art', 'Ultra rara, full art', 7], ir: ['Ilustración', 'Ilustración rara', 8], sir: ['SIR', 'Ilustración especial rara (SIR)', 9],
  fut: ['Futuristas', 'Futurista', 10], mhr: ['Dorada', 'Hiperrara dorada', 11], rgb: ['Mew RGB', 'Rara RGB', 12]
};
const TIPO = { planta: 'Planta', fuego: 'Fuego', agua: 'Agua', rayo: 'Rayo', psiquico: 'Psíquico', lucha: 'Lucha', oscuro: 'Oscuridad', metal: 'Metal', dragon: 'Dragón', incoloro: 'Incoloro', hada: 'Hada', partidario: 'Partidario', objeto: 'Objeto', estadio: 'Estadio', herramienta: 'Herramienta' };
// En cuántos sobres sale una carta en particular (muestras de TCGplayer; la RGB, de un conteo de 4,063 sobres).
// Delta Reign: conteo de 2,152 sobres abiertos en YouTube. Ahí solo salieron 3 doradas, así que esa se estima con las tres colecciones anteriores.
const UNO_DE = [
  { rr: 57, ir: 91, sir: 205, fut: 240, rgb: 12189, cla: 300, pik: 30, ene: 8 },
  { rr: 49, ur: 217, ir: 103, sir: 496, mhr: 956 },
  { rr: 48, ur: 217, ir: 100, sir: 480, mhr: 1081 },
  { rr: 48, ur: 214, ir: 123, sir: 497, mhr: 1100 }
];
const ESPECIAL = new Set(['ur', 'ir', 'sir', 'fut', 'mhr', 'rgb', 'cla']);
const PESO = 19.85;

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const miles = n => Math.round(n).toLocaleString('es-MX');
const pesos = usd => '$' + miles(Math.max(1, usd * PESO));
const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9/]+/g, ' ').trim();
const plural = (n, uno, varios) => n === 1 ? uno : varios;
// En el celular, el nombre de cada colección va en dos líneas para que quepan las cuatro
const dosLineas = s => s.split(' ').map(p => `<span>${p}</span>`).join(' ');
const calma = matchMedia('(prefers-reduced-motion: reduce)');

const cartas = CARTAS.map((x, i) => {
  const c = { i, set: x[0], id: x[1], num: x[2], nom: x[3], es: x[4], rareza: x[5], tipo: x[6], ilus: x[7], usd: x[8], tcg: x[9] };
  c.k = COL[c.set].id + '-' + c.id;
  const t = c.tipo.startsWith('energia-') ? 'Energía ' + TIPO[c.tipo.slice(8)] : TIPO[c.tipo];
  c.tipoNom = t;
  if (c.rareza === 'pik') c.serie = +c.id - 22; // los Pikachu traen además su propio conteo: 08/30
  c.texto = ' ' + llano([c.nom, c.es, c.num, c.num.replace(/^0+/, ''), c.serie ? `${String(c.serie).padStart(2, '0')}/30 ${c.serie}/30` : '', t, c.ilus, RAREZA[c.rareza][0], RAREZA[c.rareza][1]].join(' '));
  return c;
});
const porClave = new Map(cartas.map(c => [c.k, c]));
const deCol = COL.map((_, s) => cartas.filter(c => c.set === s));

/* ---------- Guardado en el aparato ---------- */
const LLAVE = 'mis-cartas-v1', LLAVE_UI = 'mis-cartas-ui';
// dueno: '' (la de este aparato), la cuenta de Google o 'serie:clave' (una compartida)
const vacio = () => ({ v: 1, dueno: '', cartas: {} });
const claveSerie = () => E.dueno.startsWith('serie:') ? E.dueno.slice(6) : '', enSerie = () => !!claveSerie();
let E = vacio();
const leeLS = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
const ponLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };
// Copia gemela en IndexedDB, por si el navegador limpia una de las dos
const gemela = {
  abre() { return new Promise((si, no) => { const r = indexedDB.open('mis-cartas', 1); r.onupgradeneeded = () => r.result.createObjectStore('e'); r.onsuccess = () => si(r.result); r.onerror = () => no(r.error); }); },
  async lee() { try { const b = await this.abre(); return await new Promise(si => { const r = b.transaction('e').objectStore('e').get('estado'); r.onsuccess = () => si(r.result || null); r.onerror = () => si(null); }); } catch (e) { return null; } },
  async pon(v) { try { const b = await this.abre(); b.transaction('e', 'readwrite').objectStore('e').put(JSON.parse(JSON.stringify(v)), 'estado'); } catch (e) { /* sin IndexedDB */ } }
};
function limpia(x) { // solo entra lo que tiene la forma correcta
  const r = {};
  if (x && typeof x === 'object') for (const k in x) {
    const d = x[k];
    if (porClave.has(k) && d && typeof d === 'object') {
      r[k] = { b: d.b ? 1 : 0, n: Math.min(999, Math.max(0, d.n | 0)), t: Number.isFinite(d.t) && d.t < 9e15 ? d.t : 1 };
      if (d.x > 0) r[k].x = Math.min(999, d.x | 0); // cuántas ya se exportaron a Collectr
      if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(d.d)) { r[k].d = d.d; r[k].h = Math.min(999, Math.max(0, d.h | 0)); } // cuántas salieron ese día
    }
  }
  return r;
}
// Junta dos versiones: por cada carta gana la marca más reciente. Devuelve las claves que cambiaron aquí.
function junta(otras) {
  const nuevas = [];
  for (const [k, d] of Object.entries(limpia(otras))) {
    const a = E.cartas[k];
    if (!a || d.t > a.t) { if (!a || ['b', 'n', 'x', 'd', 'h'].some(p => (a[p] || 0) !== (d[p] || 0))) nuevas.push(k); E.cartas[k] = d; }
  }
  return nuevas;
}
let guardaT = 0;
function guarda() {
  if (!ponLS(LLAVE, E)) avisa('Este navegador no está dejando guardar. Entra con Google o guarda un respaldo.');
  clearTimeout(guardaT); guardaT = setTimeout(gemelaYa, 250);
}
function gemelaYa() { clearTimeout(guardaT); guardaT = 0; gemela.pon(E); }
// Si cierras la página justo después de marcar, la copia gemela se escribe en ese momento
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && guardaT) gemelaYa(); });
addEventListener('pagehide', () => { if (guardaT) gemelaYa(); });
const de = c => E.cartas[c.k] || { b: 0, n: 0, t: 0 };
// La hora de cada marca nunca va para atrás: si un celular trae el reloj adelantado, el otro de todos modos puede corregirla
const cuando = c => Math.max(Date.now(), de(c).t + 1);
let pidioPersistir = false;
function cambia(c, d) {
  E.cartas[c.k] = { ...de(c), ...d, t: cuando(c) };
  guarda(); refresca(c); pintaBanda(); pintaFiltros();
  if (window.nube) nube.sube(c.k);
  if (!pidioPersistir) { pidioPersistir = true; try { navigator.storage?.persist?.(); } catch (e) { /* opcional */ } }
}
const hoyEs = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const mias = []; // las que marqué yo desde que abrí la página, para deshacer solo lo mío
const quitaMia = k => { const i = mias.lastIndexOf(k); if (i >= 0) mias.splice(i, 1); };

/* ---------- Acciones ---------- */
function busco(c) {
  const b = de(c).b ? 0 : 1;
  cambia(c, { b });
  avisa(b ? `Apartaste ${c.nom}` : `Quitaste ${c.nom} de las que buscas`, () => cambia(c, { b: b ? 0 : 1 }));
}
function salio(c, n) { // n: cuántas tienes ahora
  const a = de(c), dia = hoyEs(), h = a.d === dia ? a.h || 0 : 0;
  if (n > a.n) mias.push(c.k); else quitaMia(c.k);
  cambia(c, { n, d: dia, h: Math.max(0, h + n - a.n) });
  return () => { if (n > a.n) quitaMia(c.k); cambia(c, { n: a.n, d: a.d || dia, h: a.d ? a.h || 0 : 0 }); };
}
function palomea(c) {
  const n = de(c).n, deshace = salio(c, n ? 0 : 1);
  avisa(n ? `Quitaste ${c.nom} de las que tienes` : `Te salió ${c.nom}`, deshace);
}

/* ---------- Ilustraciones ---------- */
// Primero TCGdex y, si falla, TCGplayer. En las doradas va al revés: solo la de TCGplayer trae las líneas grabadas de la carta.
function fuentes(c, grande) {
  const t = `https://tcgplayer-cdn.tcgplayer.com/product/${c.tcg}_${grande ? 'in_1000x1000' : '400w'}.jpg`;
  if (!/^\d+$/.test(c.id)) return [t];
  const d = `https://assets.tcgdex.net/en/me/${COL[c.set].carpeta}/${c.id}/${grande ? 'high' : 'low'}.webp`;
  return c.rareza === 'mhr' ? [t, d] : [d, t];
}
function imagen(c) {
  const img = new Image(), f = fuentes(c, false); let i = 0;
  img.alt = ''; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; img.draggable = false;
  img.onload = () => img.classList.add('ya');
  img.onerror = () => { if (++i < f.length) { img.removeAttribute('srcset'); img.src = f[i]; } };
  if (f.length > 1) { img.sizes = '(min-width: 760px) 164px, 31vw'; img.srcset = `${f[0]} ${c.rareza === 'mhr' ? 400 : 245}w, ${fuentes(c, true)[0]} 600w`; }
  img.src = f[0];
  return img;
}
const boton = c => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ver'; b.dataset.k = c.k; b.setAttribute('aria-label', `Ver ${c.nom}, ${c.num}`); b.innerHTML = `<span class="hueco">${esc(c.nom)}<br>${esc(c.num)}</span>`; b.append(imagen(c)); return b; };

/* ---------- Reja ---------- */
const celdas = new Map();
function celda(c) {
  let e = celdas.get(c.k);
  if (e) return e;
  e = document.createElement('article');
  e.className = 'celda' + (acabadoDe(c) !== 'nada' ? ' foil' : ''); e.dataset.k = c.k;
  e.append(boton(c));
  e.insertAdjacentHTML('beforeend', `<p class="nom" title="${esc(c.nom)}">${esc(c.nom)}</p><p class="dat"><span>${esc(c.num)}</span><span>${pesos(c.usd)}</span></p>
    <div class="marcas"><button class="m-b" aria-label="Busco ${esc(c.nom)}, ${esc(c.num)}">${ico('estrella')}</button><button class="m-s" aria-label="Me salió ${esc(c.nom)}, ${esc(c.num)}">${ico('palomita')}</button></div>`);
  celdas.set(c.k, e); marca(e, c);
  return e;
}
function marca(e, c) {
  const d = de(c);
  e.classList.toggle('tengo', d.n > 0);
  e.querySelector('.m-b').setAttribute('aria-pressed', !!d.b);
  e.querySelector('.m-s').setAttribute('aria-pressed', d.n > 0);
  let v = e.querySelector('.veces');
  if (d.n > 1) { if (!v) { v = document.createElement('span'); v.className = 'veces'; e.querySelector('.ver').append(v); } v.textContent = '×' + d.n; } else if (v) v.remove();
}
function refresca(c) {
  const e = celdas.get(c.k); if (e) marca(e, c);
  if ($('visor').open && visor.c === c) pintaMarcasVisor();
  if ($('alta').open) { pintaHallada(); pintaHoy(); }
}

/* ---------- Filtros ---------- */
const ui = Object.assign({ col: 0, estado: 'todas', rarezas: [], orden: 'num', atenua: false, giro: false }, leeLS(LLAVE_UI) || {});
if (!COL[ui.col]) ui.col = 0;
const guardaUI = () => ponLS(LLAVE_UI, ui);
const ESTADOS = [
  ['todas', 'Todas', () => true], ['busco', 'Las que busco', d => d.b, 'Las que buscamos'], ['tengo', 'Ya me salieron', d => d.n > 0, 'Ya nos salieron'],
  ['faltan', 'Me faltan', d => !d.n, 'Nos faltan'], ['repetidas', 'Repetidas', d => d.n > 1]
];
const pasa = (c, partes) => partes.every(p => c.texto.includes(' ' + p));
let visibles = [];
function filtra(col) {
  const partes = llano($('busca').value).split(' ').filter(Boolean), est = ESTADOS.find(e => e[0] === ui.estado)[2];
  let l = deCol[col].filter(c => est(de(c)) && (!ui.rarezas.length || ui.rarezas.includes(c.rareza)) && pasa(c, partes));
  // Si escribe un número exacto, esa carta va primero
  const n = $('busca').value.trim().replace(/^0+(?=\d)/, '');
  const pr = c => (/^\d+$/.test(n) && String(parseInt(c.id, 10)) === n) || c.num.toLowerCase() === n.toLowerCase() ? 0 : 1;
  const orden = { num: (a, b) => a.i - b.i, caras: (a, b) => b.usd - a.usd, raras: (a, b) => RAREZA[b.rareza][2] - RAREZA[a.rareza][2] || a.i - b.i, nom: (a, b) => a.nom.localeCompare(b.nom, 'es') || a.i - b.i }[ui.orden];
  return l.sort((a, b) => (n ? pr(a) - pr(b) : 0) || orden(a, b));
}
function pinta() {
  document.body.dataset.col = ui.col;
  document.body.classList.toggle('atenua', ui.atenua);
  document.querySelector('meta[name=theme-color]').content = COL[ui.col].color;
  for (const b of $('tabs').children) { const s = +b.dataset.col === ui.col; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }
  pintaBanda(); pintaFiltros(); pintaReja();
}
function pintaReja() {
  visibles = filtra(ui.col);
  $('reja').replaceChildren(...visibles.map(celda));
  for (const c of visibles) marca(celdas.get(c.k), c);
  pintaNota();
}
function pintaNota() {
  const q = $('busca').value.trim(), n = $('nota'), v = $('vacio');
  const sueltas = visibles.filter(c => !de(c).n);
  let t = `${visibles.length} ${plural(visibles.length, 'carta', 'cartas')}`;
  if (ui.estado === 'busco' && sueltas.length) t += `. Comprar ${plural(sueltas.length, 'la que te falta', 'las ' + sueltas.length + ' que te faltan')} sale en ≈ ${pesos(sueltas.reduce((s, c) => s + c.usd, 0))}`;
  n.textContent = visibles.length ? t : '';
  if (q) for (let s = 0; s < COL.length; s++) if (s !== ui.col) {
    const m = filtra(s).length; if (!m) continue;
    const b = document.createElement('button'); b.type = 'button'; b.dataset.ir = s; b.textContent = `${m} en ${COL[s].nom}`;
    n.append(n.textContent ? '. ' : '', b);
  }
  v.hidden = visibles.length > 0;
  if (!v.hidden) {
    const [msg, bot] = q ? ['Ninguna carta coincide con esa búsqueda.', 'Borrar la búsqueda'] : {
      busco: ['Todavía no apartas ninguna. Toca la estrella de una carta y aquí se junta con las demás que buscas.', 'Ver todas'],
      tengo: ['Aún no marcas ninguna. Cuando te salga una, toca su palomita o usa el botón de abajo.', 'Ver todas'],
      faltan: ['No te falta ninguna con estos filtros.', 'Ver todas'], repetidas: ['No tienes repetidas con estos filtros.', 'Ver todas']
    }[ui.estado] || ['No hay cartas con estos filtros.', 'Ver todas'];
    v.innerHTML = `<p>${msg}</p><button class="boton" type="button" data-limpia>${bot}</button>`;
  }
}
function pintaBanda() {
  const nombre = enSerie() ? 'Nuestras cartas' : 'Mis cartas'; document.querySelector('h1').textContent = nombre; document.title = nombre + ' Pokémon';
  const l = deCol[ui.col], t = l.filter(c => de(c).n), falta = l.length - t.length;
  $('tengo').textContent = t.length; $('deTotal').textContent = `de ${l.length}`;
  $('barra').style.width = (t.length / l.length * 100) + '%';
  const vale = t.reduce((s, c) => s + c.usd * de(c).n, 0);
  $('resumen').textContent = !t.length ? (enSerie() ? 'Marquen las que ya salieron y aquí ven su avance.' : 'Marca las que ya te salieron y aquí ves tu avance.') : !falta ? `Colección completa. Vale ≈ ${pesos(vale)}.` : enSerie() ? `Les faltan ${falta}. Lo que tienen vale ≈ ${pesos(vale)}.` : `Te faltan ${falta}. Lo que tienes vale ≈ ${pesos(vale)}.`;
}
function pintaFiltros() {
  const l = deCol[ui.col];
  $('estados').innerHTML = ESTADOS.map(([k, n, f, dos]) => `<button type="button" data-estado="${k}" aria-pressed="${ui.estado === k}">${enSerie() && dos || n}<small>${l.filter(c => f(de(c))).length}</small></button>`).join('');
  const hay = [...new Set(l.map(c => c.rareza))].sort((a, b) => RAREZA[b][2] - RAREZA[a][2]);
  $('rarezas').innerHTML = hay.map(r => { const g = l.filter(c => c.rareza === r), t = g.filter(c => de(c).n).length; return `<button type="button" data-rareza="${r}" aria-pressed="${ui.rarezas.includes(r)}" aria-label="${RAREZA[r][1]}, ${t} de ${g.length}">${RAREZA[r][0]}<small>${t}/${g.length}</small></button>`; }).join('');
}
function conScroll(id, f) { const e = $(id), x = e.scrollLeft; f(); e.scrollLeft = x; }
function cambiaCol(s) { ui.col = s; const hay = new Set(deCol[s].map(c => c.rareza)); ui.rarezas = ui.rarezas.filter(r => hay.has(r)); guardaUI(); $('estados').scrollLeft = $('rarezas').scrollLeft = 0; pinta(); }

$('tabs').innerHTML = COL.map((c, s) => `<button type="button" role="tab" data-col="${s}" aria-controls="reja">${dosLineas(c.nom)}</button>`).join('');
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) cambiaCol(+b.dataset.col); };
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { cambiaCol((ui.col + d + 3) % 3); $('tabs').children[ui.col].focus(); } };
$('estados').onclick = e => { const b = e.target.closest('button'); if (!b) return; ui.estado = b.dataset.estado; guardaUI(); conScroll('estados', pintaFiltros); pintaReja(); };
$('rarezas').onclick = e => { const b = e.target.closest('button'); if (!b) return; const r = b.dataset.rareza; ui.rarezas = ui.rarezas.includes(r) ? ui.rarezas.filter(x => x !== r) : [...ui.rarezas, r]; guardaUI(); conScroll('rarezas', pintaFiltros); pintaReja(); };
let buscaT = 0;
$('busca').oninput = () => { clearTimeout(buscaT); buscaT = setTimeout(pintaReja, 90); };
$('busca').onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('orden').value = ui.orden; if (!$('orden').value) $('orden').value = ui.orden = 'num';
$('orden').onchange = e => { ui.orden = e.target.value; guardaUI(); pintaReja(); };
$('nota').onclick = e => { const b = e.target.closest('[data-ir]'); if (b) cambiaCol(+b.dataset.ir); };
$('vacio').onclick = e => { if (!e.target.closest('[data-limpia]')) return; if ($('busca').value) $('busca').value = ''; else { ui.estado = 'todas'; ui.rarezas = []; guardaUI(); } pinta(); };
$('reja').onclick = e => {
  const b = e.target.closest('button'); if (!b) return;
  const c = porClave.get(b.closest('.celda').dataset.k);
  if (b.classList.contains('m-b')) busco(c); else if (b.classList.contains('m-s')) palomea(c); else abreVisor(c, visibles, b);
};

/* ---------- Aviso con deshacer ---------- */
let avisoT = 0, avisoF = null;
function avisa(texto, deshace) {
  const a = $('aviso'), b = a.querySelector('button');
  a.querySelector('span').textContent = texto; b.hidden = !deshace; avisoF = deshace || null;
  const donde = [...document.querySelectorAll('dialog[open]')].pop() || document.body;
  if (a.parentNode !== donde) donde.append(a);
  a.hidden = true; void a.offsetWidth; a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, deshace ? 4500 : 5000);
}
$('aviso').querySelector('button').onclick = () => { $('aviso').hidden = true; if (avisoF) avisoF(); avisoF = null; };

/* ---------- Carta en 3D ---------- */
const visor = { lista: [], c: null, x: 0, y: 0, mx: 0, my: 0, toca: false, est: 0, raf: 0, t: 0, brillo: undefined, caja: null };
const giro = { va: false, b0: null, g0: null, x: 0, y: 0 };
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
function abreVisor(c, lista, desde, fiesta) {
  visor.lista = lista && lista.length ? lista : [c];
  const v = $('visor'), r = desde && desde.getBoundingClientRect();
  if (ui.giro) enciendeGiro(true);
  ponCarta(c, desde && desde.querySelector('img'));
  if (!v.open) v.showModal();
  v.scrollTop = 0;
  if (visor.brillo === undefined) visor.brillo = crearBrillo($('v-luz'));
  mide();
  if (r && r.width && !calma.matches) {
    const f = visor.caja, e = r.width / f.width;
    // Vuela desde su lugar en la reja y llega girada, para que la luz la recorra al enderezarse
    $('v-vuela').animate([{ transform: `translate(${r.left + r.width / 2 - f.x}px,${r.top + r.height / 2 - f.y}px) scale(${e})` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.85,.25,1.04)' });
    visor.x = -2.2; visor.y = .9;
  }
  if (fiesta) estalla();
  if (!visor.raf) { visor.t = 0; visor.raf = requestAnimationFrame(cuadro); }
}
function estalla() { if (!calma.matches) visor.est = .001; }
function mide() {
  const e = $('v-carta'), w = e.offsetWidth, h = e.offsetHeight, p = $('visor').getBoundingClientRect();
  let x = e.offsetLeft, y = e.offsetTop, o = e.offsetParent;
  while (o && o !== $('visor')) { x += o.offsetLeft; y += o.offsetTop; o = o.offsetParent; }
  visor.caja = { x: p.left + x + w / 2, y: p.top + y + h / 2 - $('visor').scrollTop, width: w, height: h };
  if (visor.brillo) visor.brillo.medida(w, h);
  const cara = $('v-carta').firstElementChild, foil = acabadoDe(visor.c) !== 'nada';
  cara.classList.toggle('plano', foil && !visor.brillo); cara.classList.toggle('brilla', foil && !!visor.brillo);
}
addEventListener('resize', () => { if ($('visor').open) mide(); });
$('visor').addEventListener('scroll', () => { if ($('visor').open) mide(); }, { passive: true });
let pideImg = 0;
function ponCarta(c, mini) {
  visor.c = c;
  const i = visor.lista.indexOf(c), n = visor.lista.length;
  $('v-lugar').textContent = n > 1 ? `${i + 1} de ${n}` : COL[c.set].nom;
  $('v-ant').style.visibility = $('v-sig').style.visibility = n > 1 ? '' : 'hidden';
  $('v-nom').textContent = c.nom;
  $('v-sub').textContent = `${c.num}, ${RAREZA[c.rareza][1].toLowerCase().replace('(sir)', '(SIR)').replace('rgb', 'RGB').replace('pikachu', 'Pikachu')}`;
  $('v-hueco').textContent = c.nom;
  const u = UNO_DE[c.set][c.rareza], d = [['Vale', `≈ ${pesos(c.usd)}`]];
  if (u) d.push(['Sale en', `1 de ${miles(u)} sobres`]);
  if (c.ilus) d.push(['Ilustra', c.ilus]);
  $('v-datos').innerHTML = d.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('v-liga').href = `https://www.tcgplayer.com/product/${c.tcg}`;
  pintaMarcasVisor();
  // Primero la miniatura que ya está cargada; luego la grande
  const img = $('v-img'), turno = ++pideImg, f = fuentes(c, true);
  const chica = mini && mini.complete && mini.naturalWidth ? mini.currentSrc : '';
  if (chica) img.src = chica; else img.removeAttribute('src');
  img.style.visibility = chica ? '' : 'hidden';
  const trae = j => { if (j >= f.length) return; const g = new Image(); g.referrerPolicy = 'no-referrer'; g.onload = () => { if (turno === pideImg) { img.src = f[j]; img.style.visibility = ''; } }; g.onerror = () => trae(j + 1); g.src = f[j]; };
  trae(0);
  if (visor.brillo !== undefined && $('visor').open) mide();
}
function pintaMarcasVisor() {
  const d = de(visor.c);
  $('v-busco').setAttribute('aria-pressed', !!d.b);
  $('v-busco').lastElementChild.textContent = d.b ? 'La buscas' : 'La busco';
  $('v-salio').hidden = d.n > 0; $('v-cuenta').hidden = !d.n;
  $('v-n').textContent = `${enSerie() ? 'Tienen' : 'Tienes'} ${d.n}`;
}
function mueve(d) { const l = visor.lista, i = l.indexOf(visor.c); if (l.length > 1) { const c = l[(i + d + l.length) % l.length], e = celdas.get(c.k); ponCarta(c, e && e.querySelector('img')); } }
$('v-ant').onclick = () => mueve(-1); $('v-sig').onclick = () => mueve(1);
$('visor').onkeydown = e => { if (e.key === 'ArrowLeft') mueve(-1); else if (e.key === 'ArrowRight') mueve(1); };
$('v-busco').onclick = () => cambia(visor.c, { b: de(visor.c).b ? 0 : 1 });
$('v-salio').onclick = () => { salio(visor.c, 1); estalla(); $('v-mas').focus({ preventScroll: true }); };
$('v-mas').onclick = () => { salio(visor.c, de(visor.c).n + 1); estalla(); };
$('v-menos').onclick = () => { salio(visor.c, de(visor.c).n - 1); if (!de(visor.c).n) $('v-salio').focus({ preventScroll: true }); };

const c3 = $('v-carta');
const apunta = e => { const f = visor.caja; if (!f) return; visor.mx = entre((e.clientX - f.x) / (f.width / 2), -1.1, 1.1); visor.my = entre((e.clientY - f.y) / (f.height / 2), -1.1, 1.1); };
c3.addEventListener('pointerdown', e => { try { c3.setPointerCapture(e.pointerId); } catch (x) { /* nada */ } visor.toca = true; apunta(e); });
c3.addEventListener('pointermove', e => { if (visor.toca || e.pointerType === 'mouse') { visor.toca = true; apunta(e); } });
for (const n of ['pointerup', 'pointercancel', 'pointerleave']) c3.addEventListener(n, e => { if (n !== 'pointerup' || e.pointerType !== 'mouse') visor.toca = false; });
function cuadro(ms) {
  if (!$('visor').open) { visor.raf = 0; return; }
  visor.raf = requestAnimationFrame(cuadro);
  const s = ms / 1000, dt = visor.t ? Math.min(.05, s - visor.t) : .016; visor.t = s;
  let x, y;
  if (visor.toca) { x = visor.mx; y = visor.my; } else if (giro.va && giro.b0 !== null) { x = giro.x; y = giro.y; } else if (calma.matches) { x = .22; y = -.18; } else { x = Math.sin(s * .85) * .62; y = Math.cos(s * .6) * .48; }
  const k = 1 - Math.exp(-dt * (visor.toca ? 13 : giro.va ? 9 : 4));
  visor.x += (x - visor.x) * k; visor.y += (y - visor.y) * k;
  c3.style.setProperty('--ry', (visor.x * 19).toFixed(2) + 'deg');
  c3.style.setProperty('--rx', (-visor.y * 15).toFixed(2) + 'deg');
  if (visor.est) { visor.est += dt / 1.15; if (visor.est >= 1) visor.est = 0; }
  if (visor.brillo) visor.brillo.pinta(acabadoDe(visor.c), visor.x, visor.y, s, visor.est, .92);
}
// Giroscopio: la carta se mueve al inclinar el celular
function oyeGiro(e) {
  if (e.gamma === null || e.beta === null) return;
  if (giro.b0 === null) { giro.b0 = e.beta; giro.g0 = e.gamma; }
  giro.b0 += (e.beta - giro.b0) * .006; giro.g0 += (e.gamma - giro.g0) * .006;
  giro.x = entre((e.gamma - giro.g0) / 20, -1.1, 1.1); giro.y = entre((e.beta - giro.b0) / 20, -1.1, 1.1);
}
async function enciendeGiro(callado) {
  if (giro.va) return;
  try {
    const D = window.DeviceOrientationEvent;
    if (D && D.requestPermission && (await D.requestPermission()) !== 'granted') throw 0;
    addEventListener('deviceorientation', oyeGiro); giro.va = true; giro.b0 = null; ui.giro = true;
    setTimeout(() => { if (giro.va && giro.b0 === null) { apagaGiro(); if (!callado) avisa('Este aparato no está mandando su movimiento. Mueve la carta con el dedo.'); } }, 1500);
  } catch (e) { ui.giro = false; if (!callado) avisa('Sin ese permiso no se puede. Mueve la carta con el dedo.'); }
  guardaUI(); pintaGiro();
}
function apagaGiro() { removeEventListener('deviceorientation', oyeGiro); giro.va = false; ui.giro = false; guardaUI(); pintaGiro(); }
function pintaGiro() { $('v-giro').textContent = giro.va ? 'Dejar de mover con el celular' : 'Mover con el celular'; }
$('v-giro').hidden = !('DeviceOrientationEvent' in window) || !matchMedia('(pointer: coarse)').matches;
$('v-giro').onclick = () => giro.va ? apagaGiro() : enciendeGiro(false);

/* ---------- Me salió una carta ---------- */
const alta = { col: 0, res: [], c: null, grupo: '' };
function halla(txt, col) {
  const t = txt.trim(); let m;
  if (!t) return [];
  if ((m = t.match(/^([rgb])(\s*\/?\s*rgb)?$/i))) return [porClave.get('30-' + m[1].toUpperCase())];
  if ((m = t.match(/^(\d{1,3})\s*[/\-. *,]\s*(\d{2,3})$/))) return cartas.filter(c => { const p = c.num.split('/'); return (+p[0] === +m[1] && +p[1] === +m[2]) || (+m[2] === 30 && c.serie === +m[1]); });
  if (/^\d{1,3}$/.test(t)) return [...deCol[col].filter(c => parseInt(c.num, 10) === +t), ...deCol[col].filter(c => c.serie === +t)];
  const p = llano(t).split(' ').filter(Boolean), en = l => l.filter(c => pasa(c, p));
  return p.length ? [...en(deCol[col]), ...en(cartas.filter(c => c.set !== col))].slice(0, 24) : [];
}
function abreAlta() {
  alta.col = ui.col; alta.grupo = ''; $('a-num').value = ''; alta.res = []; alta.c = null;
  $('alta').showModal(); $('alta').scrollTop = 0; pintaAlta(); $('a-num').focus();
}
function pintaAlta() {
  $('alta').style.setProperty('--c', COL[alta.col].color); $('alta').style.setProperty('--ct', alta.col ? '#fff' : '#191300');
  $('a-col').innerHTML = COL.map((c, s) => `<button type="button" data-s="${s}" aria-pressed="${s === alta.col}">${dosLineas(c.nom)}</button>`).join('');
  $('a-den').textContent = COL[alta.col].den;
  const g = alta.col ? [] : ['pik', 'cla', 'ene', 'rgb'];
  $('a-grupos').hidden = !g.length;
  $('a-grupos').innerHTML = g.map(r => `<button type="button" data-g="${r}" aria-pressed="${alta.grupo === r}">${RAREZA[r][0]}</button>`).join('');
  pintaHallada(); pintaHoy();
}
let halladaDe = null;
function pintaHallada() {
  const r = $('a-res'), c = alta.c;
  if (!c) {
    halladaDe = null;
    const t = $('a-num').value.trim();
    r.innerHTML = t ? '<p class="nota" style="padding-inline:0">No encuentro esa carta en esta colección. Revisa el número o cambia de colección arriba.</p>' : '';
    if (alta.grupo) { r.innerHTML = '<div class="otras"><p>Toca la que te salió.</p><div class="reja" style="padding:0;gap:10px"></div></div>'; r.querySelector('.reja').append(...alta.res.map(x => boton(x))); }
    return;
  }
  const d = de(c), dos = enSerie(), marcaTxt = d.b && !d.n ? (dos ? 'La estaban buscando' : 'La estabas buscando') : d.n ? `Ya ${dos ? 'tienen' : 'tienes'} ${d.n}` : dos ? 'Todavía no la tienen' : 'Nueva para ti';
  if (halladaDe !== c) {
    halladaDe = c;
    r.innerHTML = `<div class="hallada"><div class="h-img"></div><div><h3>${esc(c.nom)}</h3><p>${esc(c.num)}, ${esc(RAREZA[c.rareza][1].toLowerCase().replace('(sir)', '(SIR)').replace('rgb', 'RGB').replace('pikachu', 'Pikachu'))}</p><p>≈ ${pesos(c.usd)}${c.ilus ? `. Ilustra ${esc(c.ilus)}` : ''}</p><span class="marca"></span><button class="boton" type="submit">${ico('palomita')}Me salió</button></div></div>`;
    r.querySelector('.h-img').append(boton(c));
    const o = alta.res.filter(x => x !== c);
    if (o.length) { r.insertAdjacentHTML('beforeend', '<div class="otras"><p>También podría ser</p><div class="tira"></div></div>'); r.querySelector('.tira').append(...o.map(x => boton(x))); }
  }
  const m = r.querySelector('.marca'); m.textContent = marcaTxt; m.classList.toggle('si', !!d.b && !d.n);
}
const deHoy = () => cartas.filter(c => de(c).d === hoyEs() && de(c).h > 0).sort((a, b) => de(a).t - de(b).t).flatMap(c => Array(de(c).h).fill(c));
function pintaHoy() {
  const l = deHoy(), h = $('a-hoy');
  h.hidden = !l.length; if (!l.length) { h.dataset.n = ''; return; }
  if (h.dataset.n === l.map(c => c.i).join()) return;
  h.dataset.n = l.map(c => c.i).join();
  h.innerHTML = `<h3>Hoy ${enSerie() ? 'llevan' : 'llevas'} ${l.length} ${plural(l.length, 'carta', 'cartas')}, ≈ ${pesos(l.reduce((s, c) => s + c.usd, 0))}</h3><div class="tira"></div>${mias.length || !enSerie() ? '<button type="button" class="linea" data-ultima>Deshacer la última</button>' : ''}`;
  h.querySelector('.tira').append(...l.slice(-14).reverse().map(c => boton(c)));
}
$('b-alta').onclick = abreAlta;
$('a-num').oninput = () => { alta.grupo = ''; alta.res = halla($('a-num').value, alta.col); alta.c = alta.res[0] || null; for (const b of $('a-grupos').children) b.setAttribute('aria-pressed', false); pintaHallada(); };
$('a-col').onclick = e => { const b = e.target.closest('button'); if (!b) return; alta.col = +b.dataset.s; alta.grupo = ''; alta.res = halla($('a-num').value, alta.col); alta.c = alta.res[0] || null; pintaAlta(); $('a-num').focus(); };
$('a-grupos').onclick = e => { const b = e.target.closest('button'); if (!b) return; alta.grupo = alta.grupo === b.dataset.g ? '' : b.dataset.g; $('a-num').value = ''; $('a-num').blur(); alta.c = null; alta.res = alta.grupo ? deCol[0].filter(c => c.rareza === alta.grupo) : []; pintaAlta(); };
$('a-res').onclick = e => { const b = e.target.closest('.ver'); if (!b) return; const c = porClave.get(b.dataset.k); if (c === alta.c) abreVisor(c, [c], b); else { alta.c = c; if (alta.grupo) alta.res = [c]; pintaHallada(); $('alta').scrollTo({ top: 0, behavior: 'smooth' }); } };
$('a-form').onsubmit = e => {
  e.preventDefault(); const c = alta.c; if (!c) return;
  const la = $('a-res').querySelector('.hallada .ver'), deshace = salio(c, de(c).n + 1);
  $('a-num').value = ''; alta.grupo = ''; alta.res = []; alta.c = null;
  if (ESPECIAL.has(c.rareza)) { abreVisor(c, [c], la, true); pintaAlta(); }
  else { avisa(`Te salió ${c.nom}`, deshace); pintaAlta(); $('a-num').focus(); }
};
$('a-hoy').onclick = e => {
  const b = e.target.closest('.ver'); if (b) { const c = porClave.get(b.dataset.k); abreVisor(c, [c], b); return; }
  if (e.target.closest('[data-ultima]')) { const c = porClave.get(mias[mias.length - 1]) || deHoy().pop(); if (c && de(c).n) { salio(c, de(c).n - 1); avisa(`Quitaste ${c.nom}`); } }
};
// Al volver de ver la carta, el número queda listo para la siguiente (soltar y tomar el campo hace que sí reciba el teclado)
$('visor').addEventListener('close', () => { if ($('alta').open) setTimeout(() => { $('a-num').blur(); $('a-num').focus(); }, 60); });

/* ---------- Ajustes, respaldo y lista ---------- */
$('b-ajustes').onclick = () => { pintaAjustes(); $('ajustes').showModal(); };
function pintaPie() {
  const l = cartas.filter(c => de(c).n), b = cartas.filter(c => de(c).b);
  $('j-pie').textContent = `${enSerie() ? 'Llevan' : 'Llevas'} ${l.length} ${plural(l.length, 'carta distinta', 'cartas distintas')} y ${enSerie() ? 'buscan' : 'buscas'} ${b.length}.`;
}
function pintaAjustes() {
  $('j-atenua').checked = ui.atenua;
  pintaPie(); pintaFilaSerie();
  if (window.nube) nube.pinta();
}
$('j-atenua').onchange = e => { ui.atenua = e.target.checked; guardaUI(); document.body.classList.toggle('atenua', ui.atenua); };
// Abre la hoja de compartir del celular; si no hay, hace lo otro. Devuelve falso si la persona canceló.
async function comparte(datos, siNo) {
  try { if (navigator.share && (!datos.files || (navigator.canShare && navigator.canShare(datos)))) { await navigator.share(datos); return true; } } catch (e) { if (e && e.name === 'AbortError') return false; }
  siNo(); return true;
}
function descarga(f, nombre) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 20000); }
$('j-lista').onclick = () => {
  const partes = COL.map((c, s) => { const l = deCol[s].filter(x => de(x).b && !de(x).n); return l.length ? c.nom + '\n' + l.map(x => `- ${x.nom} ${x.num}`).join('\n') : ''; }).filter(Boolean);
  if (!partes.length) { avisa('Todavía no apartas cartas que te falten.'); return; }
  const text = 'Busco estas cartas de Pokémon:\n\n' + partes.join('\n\n');
  comparte({ text }, async () => { try { await navigator.clipboard.writeText(text); avisa('Lista copiada'); } catch (e) { avisa('No se pudo copiar la lista en este navegador.'); } });
};
$('j-baja').onclick = () => {
  const nombre = `mis-cartas-${hoyEs()}.json`, txt = JSON.stringify({ app: 'mis-cartas', v: 1, fecha: new Date().toISOString(), cartas: E.cartas }), f = new File([txt], nombre, { type: 'application/json' });
  comparte({ files: [f] }, () => { descarga(f, nombre); avisa('Respaldo descargado'); });
};
$('j-sube').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (!d || d.app !== 'mis-cartas') throw 0;
    const n = junta(d.cartas); guarda(); pinta(); pintaAjustes(); if (window.nube) nube.sube(...n);
    avisa(n.length ? `Respaldo restaurado: ${n.length} ${plural(n.length, 'carta', 'cartas')}` : 'Ese respaldo no traía nada más nuevo que lo de aquí');
  } catch (x) { avisa('Ese archivo no es un respaldo de tus cartas.'); }
};

/* ---------- Exportar para Collectr ---------- */
// Collectr recibe por correo un CSV como el de la app de TCGplayer y lo carga su equipo. Lo que identifica a cada carta es su número en TCGplayer.
const COLLECTR = 'import@getcollectr.com';
const RAREZA_TCG = { c: 'Common', u: 'Uncommon', r: 'Rare', rr: 'Double Rare', ur: 'Ultra Rare', ir: 'Illustration Rare', sir: 'Special Illustration Rare', mhr: 'Mega Hyper Rare', fut: 'Futuristic Rare', rgb: 'RGB Rare', pik: 'Pikachu Rare', cla: 'Classic Collection', ene: 'Futuristic Rare' };
const NOMBRE_TCG = { 716157: 'Metagross (Delta Species)', 716158: 'Genesect EX (Team Plasma)', 716198: 'Gengar (Prime)', 716199: 'Darkrai & Cresselia Legend (Top)', 716200: 'Darkrai & Cresselia Legend (Bottom)', 716202: 'N (Supporter)',
  726550: 'Legendary Pyroduct (Left)', 726722: 'Legendary Pyroduct (Right)', 726551: 'Legendary Summit (Left)', 726721: 'Legendary Summit (Right)', 726786: 'Legendary Trench (Left)', 726552: 'Legendary Trench (Right)',
  693458: 'Bubbly W Energy', 693506: 'Magnetic M Energy', 693527: 'Nitro R Energy', 728057: 'Bubbly W Energy', 728058: 'Growing G Energy', 728059: 'Nitro R Energy' };
const coleccionTcg = c => c.rareza === 'cla' ? ['ME: 30th Celebration Classic Collection', '30C'] : c.rareza === 'ene' ? ['MEE: Mega Evolution Energies', 'MEE']
  : [['ME: 30th Celebration', '30C'], ['ME04: Chaos Rising', 'CRI'], ['ME05: Pitch Black', 'PBL'], ['ME06: Delta Reign', 'DLR']][c.set];
const porExportar = todo => cartas.map(c => [c, Math.max(0, de(c).n - (todo ? 0 : de(c).x || 0))]).filter(([, n]) => n);
function csvCollectr(lista) {
  const campo = v => /[",\r\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const filas = lista.map(([c, n]) => {
    const nombre = NOMBRE_TCG[c.tcg] || c.nom.replace(/é/g, 'e').replace('♀', ' F'), [col, clave] = coleccionTcg(c);
    return [n, nombre, nombre, col, c.num, clave, c.set && /^[cu]$/.test(c.rareza) ? 'Normal' : 'Holofoil', 'Near Mint', 'English', RAREZA_TCG[c.rareza], c.tcg];
  });
  return [['Quantity', 'Name', 'Simple Name', 'Set', 'Card Number', 'Set Code', 'Printing', 'Condition', 'Language', 'Rarity', 'Product ID'], ...filas].map(f => f.map(campo).join(',')).join('\r\n') + '\r\n';
}
function pintaExporta() {
  const todo = $('x-todo').checked, lista = porExportar(todo), n = lista.reduce((a, [, k]) => a + k, 0), ya = cartas.some(c => de(c).x);
  $('x-otra').hidden = !ya; $('x-crea').disabled = !n;
  $('x-cuantas').textContent = n ? `${n} ${plural(n, 'carta', 'cartas')}${ya && !todo ? plural(n, ' nueva', ' nuevas') : ''} por exportar`
    : ya ? 'Ya se exportaron todas' : 'Primero marca las que ya te salieron';
}
$('j-collectr').onclick = () => { $('x-todo').checked = false; pintaExporta(); $('exporta').showModal(); };
$('x-todo').onchange = pintaExporta;
$('x-copia').onclick = async () => { try { await navigator.clipboard.writeText(COLLECTR); avisa('Correo copiado'); } catch (e) { avisa('No se pudo copiar. El correo es ' + COLLECTR); } };
$('x-crea').onclick = async () => {
  const lista = porExportar($('x-todo').checked), nombre = `mis-cartas-collectr-${hoyEs()}.csv`, f = new File([csvCollectr(lista)], nombre, { type: 'text/csv' });
  if (!lista.length || !await comparte({ files: [f] }, () => descarga(f, nombre))) return;
  for (const [c] of lista) E.cartas[c.k] = { ...de(c), x: de(c).n, t: cuando(c) };
  guarda(); if (window.nube) nube.sube(...lista.map(([c]) => c.k));
  $('x-todo').checked = false; pintaExporta(); avisa(`Archivo listo. Mándalo a ${COLLECTR}`);
};

for (const b of document.querySelectorAll('[data-cierra]')) b.onclick = () => b.closest('dialog').close();
for (const d of document.querySelectorAll('dialog')) d.addEventListener('close', () => { const a = $('aviso'); if (a.parentNode === d) { a.hidden = true; document.body.append(a); } });

/* ---------- Liga con cartas por marcar: #tengo=cri-122,cri-090 ---------- */
function propone() {
  const una = location.hash.match(/^#carta=([\w-]+)$/), c1 = una && porClave.get(una[1]); // liga directa a una carta
  if (c1) { history.replaceState(null, '', location.pathname + location.search); cambiaCol(c1.set); abreVisor(c1, visibles.includes(c1) ? visibles : [c1]); return; }
  const m = location.hash.match(/^#tengo=([\w,-]+)$/); if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  const l = m[1].split(',').map(k => porClave.get(k)).filter(c => c && !de(c).n); if (!l.length) return;
  document.querySelector('.propuesta')?.remove();
  const p = document.createElement('section'); p.className = 'propuesta';
  p.innerHTML = `<p><b>¿Marco ${plural(l.length, 'esta carta', 'estas ' + l.length + ' cartas')} como que ya te ${plural(l.length, 'salió', 'salieron')}?</b> ${esc(l.map(c => `${c.nom} ${c.num}`).join(', '))}.</p><div><button class="boton" type="button">Sí, márcalas</button><button class="linea" type="button">Ahora no</button></div>`;
  const [si, no] = p.querySelectorAll('button');
  si.onclick = () => { for (const c of l) { E.cartas[c.k] = { ...de(c), n: 1, t: cuando(c) }; } guarda(); if (window.nube) nube.sube(...l.map(c => c.k)); p.remove(); cambiaCol(l[0].set); avisa(plural(l.length, 'Carta marcada', `${l.length} cartas marcadas`)); };
  no.onclick = () => p.remove();
  document.querySelector('.tope').after(p);
}

/* ---------- Colecciones: la del aparato, la de la cuenta y las compartidas ---------- */
// Cada una se guarda en su propio cajón y nunca se mezclan solas
const cajon = id => 'mis-cartas-de-' + (id || 'local');
function cambiaA(id, copia) {
  if (E.dueno === id) return;
  const antes = E; ponLS(cajon(antes.dueno), antes);
  E = vacio(); toma(leeLS(cajon(id))); E.dueno = id; mias.length = 0;
  if (copia) junta(antes.cartas);
  guarda(); pinta();
}
// La primera cuenta que entra se queda con lo marcado en el aparato; otra distinta abre lo suyo
function cambiaDueno(uid) { if (E.dueno) cambiaA(uid); else { E.dueno = uid; guarda(); pinta(); } }

const esClave = x => typeof x === 'string' && /^[A-Za-z0-9]{22}$/.test(x);
const ligaDe = clave => location.origin + location.pathname + '?c=' + clave;
function abreSerie(clave, copia) { // copia: llevar a la compartida lo que ya estaba marcado aquí
  const vuelve = enSerie() ? E.vuelve || '' : E.dueno;
  if (claveSerie() !== clave) { cambiaA('serie:' + clave, copia); E.vuelve = vuelve; if (copia) E.vista = 1; guarda(); }
  history.replaceState(null, '', location.pathname + '?c=' + clave + location.hash); // la dirección siempre trae la clave: sirve para el ícono
  if (window.nube) nube.escucha();
  saluda();
}
function salSerie(copia) {
  const serie = E.dueno, vuelve = E.vuelve || '', destino = (window.nube && nube.cuenta()) || vuelve;
  cambiaA(destino, copia); E.salida = serie.slice(6); guarda(); localStorage.removeItem(cajon(serie));
  if (destino && !vuelve) { const l = leeLS(cajon('')); if (l) { junta(l.cartas); localStorage.removeItem(cajon('')); guarda(); pinta(); } }
  history.replaceState(null, '', location.pathname + location.hash);
  document.querySelector('.propuesta')?.remove();
}
function saluda() { // la primera vez que alguien abre una liga
  if (!enSerie() || E.vista) return;
  document.querySelector('.propuesta')?.remove();
  const p = document.createElement('section'); p.className = 'propuesta';
  p.innerHTML = '<p><b>Esta colección es compartida.</b> Lo que marques aquí lo ven todos los que tienen la liga, y tú ves lo que marquen los demás.</p><div><button class="boton" type="button">Entendido</button></div>';
  p.querySelector('button').onclick = () => { E.vista = 1; guarda(); p.remove(); };
  document.querySelector('.tope').after(p);
}
// Llega algo de la nube: se junta, se pinta solo lo que cambió y, si es en vivo, se avisa lo que marcó la otra persona
function recibe(otras, envivo) {
  const l = limpia(otras), antes = {}; for (const k in l) antes[k] = (E.cartas[k] || {}).n || 0;
  const nuevas = junta(l); if (!nuevas.length) return l;
  guarda();
  if (nuevas.length > 12) pinta(); else { nuevas.forEach(k => refresca(porClave.get(k))); pintaBanda(); pintaFiltros(); }
  if ($('ajustes').open) pintaPie();
  const s = envivo ? nuevas.filter(k => E.cartas[k].n > antes[k]) : [];
  if (s.length) {
    const c = porClave.get(s[0]);
    avisa(s.length > 1 ? `Acaban de salir ${s.length} cartas` : antes[s[0]] ? `Salió repetida: ${c.nom}` : `Acaba de salir ${c.nom}`);
    for (const k of s) { const e = celdas.get(k); if (e) { e.classList.remove('recien'); void e.offsetWidth; e.classList.add('recien'); } }
  }
  return l;
}

/* ---------- Compartir la colección ---------- */
let pideSalir = false, errorSerie = '', creando = false;
function pintaFilaSerie() { $('j-serie').firstElementChild.innerHTML = enSerie() ? '<b>Colección compartida</b>Mandar la liga otra vez o salir de ella.' : '<b>Compartir la colección</b>Dos o más personas ven y marcan las mismas cartas.'; }
function pintaSerie() {
  const mal = errorSerie ? `<p class="mal">${esc(errorSerie)}</p>` : '';
  $('s-tit').textContent = enSerie() ? 'Colección compartida' : 'Compartir la colección';
  $('s-cuerpo').innerHTML = !enSerie()
    ? `<section class="nube"><h3>Una misma colección para los dos</h3><p>Cada quien la abre en su celular. Lo que marca uno le aparece al otro al momento.</p>${mal}<button class="boton" type="button" data-s="crea"${creando ? ' disabled' : ''}>${creando ? 'Creando…' : 'Crear liga'}</button></section><ul class="pasos puntos"><li>Se lleva todo lo que ya marcaste.</li><li>Quien tenga la liga puede ver y marcar, sin iniciar sesión.</li></ul>`
    : pideSalir
      ? `<section class="nube"><h3>¿Te quedas con una copia?</h3><p>Lo marcado aquí pasaría a tu propia colección. Los demás siguen con la compartida.</p><button class="boton" type="button" data-s="copia">Salir con una copia</button><div class="pares"><button class="linea" type="button" data-s="sin">Salir sin copia</button><button class="linea" type="button" data-s="queda">Cancelar</button></div></section>`
      : `<section class="nube"><h3>Manda la liga a quien quieras sumar</h3><p>Quien la abra ve y marca lo mismo que tú. Guárdala también para ti: con ella vuelves a esta colección desde cualquier aparato.</p>${mal}<button class="boton" type="button" data-s="manda">Mandar la liga</button><div class="pares"><button class="linea" type="button" data-s="liga">Copiar la liga</button></div></section><button class="fila" type="button" data-s="sale"><span><b>Salir de la colección compartida</b>Vuelves a la tuya. Los demás la conservan.</span></button>`;
}
$('j-serie').onclick = () => { pideSalir = false; errorSerie = ''; pintaSerie(); $('juntos').showModal(); };
$('s-cuerpo').onclick = async e => {
  const b = e.target.closest('[data-s]'); if (!b) return;
  const que = b.dataset.s, liga = ligaDe(claveSerie());
  if (que === 'crea') {
    creando = true; errorSerie = ''; pintaSerie();
    try { abreSerie(await nube.creaSerie(), true); nube.recuerda(); } catch (x) { errorSerie = 'No se pudo crear la liga. Revisa tu internet e intenta otra vez.'; }
    creando = false; pintaSerie(); pintaAjustes(); return;
  }
  const copiaLiga = async () => { try { await navigator.clipboard.writeText(liga); avisa('Liga copiada'); } catch (x) { avisa('No se pudo copiar. La liga está en la barra de direcciones.'); } };
  if (que === 'manda') { comparte({ title: 'Nuestras cartas Pokémon', text: 'Esta es nuestra colección de cartas. Ábrela y marca las que te salgan.', url: liga }, copiaLiga); return; }
  if (que === 'liga') { copiaLiga(); return; }
  if (que === 'sale' || que === 'queda') { pideSalir = que === 'sale'; pintaSerie(); return; }
  await nube.manda(); salSerie(que === 'copia'); nube.recuerda(); nube.escucha(); pideSalir = false; $('juntos').close(); pintaAjustes();
  avisa(que === 'copia' ? 'Saliste y te quedaste con una copia' : 'Saliste de la colección compartida');
};

/* ---------- Arranque ---------- */
function toma(x) {
  if (!x || x.v !== 1) return;
  const { hoy, ...resto } = x; E = { ...vacio(), ...resto, cartas: limpia(x.cartas) };
  if (hoy && hoy.dia === hoyEs() && Array.isArray(hoy.lista)) for (const k of hoy.lista) { const d = E.cartas[k]; if (d && d.n) { d.h = (d.d ? d.h : 0) + 1; d.d = hoy.dia; } } // lista del día de la versión anterior
}
const guardado = leeLS(LLAVE); toma(guardado);
{ const c = new URLSearchParams(location.search).get('c'); if (esClave(c)) abreSerie(c); else if (enSerie()) abreSerie(claveSerie()); }
pinta(); pintaGiro(); saluda(); propone(); addEventListener('hashchange', propone);
// La copia gemela solo se junta si es de la misma colección; si el navegador borró lo demás, la recupera
gemela.lee().then(x => {
  if (!x || x.v !== 1) { if (Object.keys(E.cartas).length) gemela.pon(E); return; }
  const suyo = x.dueno || '';
  if (suyo !== E.dueno) {
    if (guardado) return;
    if (E.dueno || Object.keys(E.cartas).length) { if (!leeLS(cajon(suyo))) ponLS(cajon(suyo), x); return; }
    toma(x); guarda(); pinta(); if (enSerie()) abreSerie(claveSerie()); return;
  }
  const n = junta(x.cartas); if (n.length) { guarda(); pinta(); }
  else if (JSON.stringify(x.cartas) !== JSON.stringify(E.cartas)) gemela.pon(E); // se había quedado atrás
});
// Otra pestaña del mismo navegador
addEventListener('storage', e => {
  if (e.key !== LLAVE || !e.newValue) return;
  const x = leeLS(LLAVE); if (!x || x.v !== 1) return;
  if ((x.dueno || '') === E.dueno) { if (junta(x.cartas).length) pinta(); return; }
  toma(x); pinta(); if (enSerie()) abreSerie(claveSerie()); else { history.replaceState(null, '', location.pathname + location.hash); if (window.nube) nube.escucha(); }
});
