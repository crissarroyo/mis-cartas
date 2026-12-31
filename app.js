'use strict';
// Catálogo de cartas: buscar, apartar las que busco y marcar las que ya salieron, con cuántas copias hay de cada versión.
// Todo se guarda en el aparato al instante; con cuenta de Google o en una colección compartida, también en la nube (nube.js).

// Agregar una colección es sumar un renglón aquí y sus cartas en cartas.js, en el mismo orden.
// dex: carpeta de las ilustraciones en TCGdex, que no tiene las de las promos. tinta: color de las letras sobre el de la colección.
// tcg: su nombre y su clave en TCGplayer. jp: es japonesa. uno: en cuántos sobres sale una carta en particular (muestras de TCGplayer).
const COL = [
  // La RGB sale de un conteo de 4,063 sobres
  { id: '30', nom: '30 aniversario', dex: 'me/30th', den: '/128', color: '#ffd400', tinta: '#191300', tcg: ['ME: 30th Celebration', '30C'], uno: { rr: 57, ir: 91, sir: 205, fut: 240, rgb: 12189, cla: 300, pik: 30, ene: 8 } },
  { id: 'por', nom: 'Perfect Order', dex: 'me/me03', den: '/088', color: '#8ed12f', tinta: '#10180a', tcg: ['ME03: Perfect Order', 'POR'], uno: { rr: 43, ur: 211, ir: 98, sir: 487, mhr: 1786 } },
  { id: 'cri', nom: 'Chaos Rising', dex: 'me/me04', den: '/086', color: '#0b57d0', tinta: '#fff', tcg: ['ME04: Chaos Rising', 'CRI'], uno: { rr: 49, ur: 217, ir: 103, sir: 496, mhr: 956 } },
  { id: 'pbl', nom: 'Pitch Black', dex: 'me/me05', den: '/084', color: '#c8102e', tinta: '#fff', tcg: ['ME05: Pitch Black', 'PBL'], uno: { rr: 48, ur: 217, ir: 100, sir: 480, mhr: 1081 } },
  // Conteo de 2,152 sobres abiertos en YouTube. Solo salieron 3 doradas, así que esa se estima con las tres colecciones anteriores
  { id: 'dlr', nom: 'Delta Reign', dex: 'me/me06', den: '/103', color: '#00805a', tinta: '#fff', tcg: ['ME06: Delta Reign', 'DLR'], uno: { rr: 48, ur: 214, ir: 123, sir: 497, mhr: 1100 } },
  // La japonesa de Delta Reign. TCGdex todavía no tiene sus ilustraciones y no hay conteo de sobres: van sin carpeta y sin dato
  { id: 'm6', nom: 'Storm Emeralda', jp: true, dex: '', den: '/076', color: '#3fd6a0', tinta: '#04231a', tcg: ['M6: Storm Emeralda', 'm6'], uno: {} },
  // Poco más de 700 sobres, entre las cartas que trae cada una. No salió ninguna Black White: va sin dato
  { id: 'blk', nom: 'Black Bolt', dex: 'sv/sv10.5b', den: '/086', color: '#2a2d36', tinta: '#fff', tcg: ['SV: Black Bolt', 'BLK'], uno: { rr: 28, ur: 137, ir: 421, sir: 560, p: 262, m: 1401 } },
  { id: 'wht', nom: 'White Flare', dex: 'sv/sv10.5w', den: '/086', color: '#d3dae6', tinta: '#14161a', tcg: ['SV: White Flare', 'WHT'], uno: { rr: 28, ur: 137, ir: 427, sir: 560, p: 262, m: 1401 } },
  { id: 'mep', nom: 'Promos', dex: '', den: 'promo', color: '#6a2bd9', tinta: '#fff', tcg: ['ME: Mega Evolution Promo', 'MEP'], uno: {} },
  { id: 'ene', nom: 'Energías', dex: '', den: 'energía', color: '#ff8a1f', tinta: '#1d0e00', tcg: ['SVE: Scarlet & Violet Energies', 'SVE'], uno: {} }
];
const PROMOS = COL.findIndex(c => c.id === 'mep'), ENERGIAS = COL.findIndex(c => c.id === 'ene');
// clave: [en los filtros, nombre completo, qué tan rara es]
const RAREZA = {
  eb: ['Energías', 'Energía básica', 0], c: ['Comunes', 'Común', 0], u: ['Infrecuentes', 'Infrecuente', 1], ene: ['Energías', 'Energía básica', 2], r: ['Raras', 'Rara', 3], pro: ['Promos', 'Promo', 4],
  pik: ['Pikachu', 'Rara Pikachu', 4], rr: ['ex', 'Doble rara, ex', 5], cla: ['Clásicas', 'Colección Clásica', 6],
  ur: ['Full art', 'Ultra rara, full art', 7], ir: ['Ilustración', 'Ilustración rara', 8], sir: ['SIR', 'Ilustración especial rara (SIR)', 9],
  fut: ['Futuristas', 'Futurista', 10], mhr: ['Dorada', 'Hiperrara dorada', 11], bw: ['Black White', 'Rara Black White', 12], rgb: ['Mew RGB', 'Rara RGB', 13]
};
// Versiones de una misma carta, con el nombre que usan Collectr y TCGplayer. La primera de cada carta es la de siempre.
const VERSION = {
  n: 'Normal', h: 'Holo', r: 'Reverse Holo', p: 'Poké Ball Pattern', m: 'Master Ball Pattern', c: 'Cosmos Holo', x: 'Non-Holo', i: 'Cracked Ice Holo', a: 'Sello 30 aniversario',
  t: 'Sello', g: 'GameStop', e: 'EB Games', w: 'What’s Your Favorite', o: 'Pokéween', f: 'Fossil Museum', j: 'Jumbo', k: 'Pokémon Center', s: 'Staff', d: 'Winner'
};
const DE_SOBRE = ['r', 'p', 'm']; // las que salen en los sobres y tienen su propio filtro
const corto = nom => nom.replace(' Pattern', '');
const TIPO = { planta: 'Planta', fuego: 'Fuego', agua: 'Agua', rayo: 'Rayo', psiquico: 'Psíquico', lucha: 'Lucha', oscuro: 'Oscuridad', metal: 'Metal', dragon: 'Dragón', incoloro: 'Incoloro', hada: 'Hada', partidario: 'Partidario', objeto: 'Objeto', estadio: 'Estadio', herramienta: 'Herramienta', energia: 'Energía especial' };
const ESPECIAL = new Set(['ur', 'ir', 'sir', 'fut', 'mhr', 'bw', 'rgb', 'cla']);
const PESO = 19.93; // pesos por dólar; lo pone precios/actualiza.mjs

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
const ico = n => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
const miles = n => Math.round(n).toLocaleString('es-MX');
const pesos = usd => '$' + miles(Math.max(1, usd * PESO));
const llano = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9/]+/g, ' ').trim();
const plural = (n, uno, varios) => n === 1 ? uno : varios;
// En el celular, el nombre de cada colección va en dos líneas para que quepan más
const dosLineas = s => s.split(' ').map(p => `<span>${p}</span>`).join(' ');
const calma = matchMedia('(prefers-reduced-motion: reduce)');
const suma = l => l.reduce((a, b) => a + b, 0), tope = n => Math.min(999, Math.max(0, n | 0));

const cartas = CARTAS.map((x, i) => {
  const c = { i, set: x[0], id: x[1], num: x[2], nom: x[3], es: x[4], rareza: x[5], tipo: x[6], ilus: x[7], usd: x[8], tcg: x[9] };
  c.k = COL[c.set].id + '-' + c.id;
  c.numero = parseInt(c.num.replace(/^\D+/, ''), 10);
  // Lo marcado se guarda por el lugar que ocupa cada versión: las nuevas siempre van al final
  c.ver = [[x[10], c.usd], ...(x[11] || [])].map(([id, usd, tcg, enTcg]) => ({ id, usd, tcg: tcg || c.tcg, enTcg, nom: id === 't' ? 'Sello ' + COL[c.set].nom : VERSION[id] }));
  const t = c.tipo.startsWith('energia-') ? 'Energía ' + TIPO[c.tipo.slice(8)] : TIPO[c.tipo];
  c.tipoNom = t;
  if (c.rareza === 'pik') c.serie = +c.id - 22; // los Pikachu traen además su propio conteo: 08/30
  c.texto = ' ' + llano([c.nom, c.es, c.num, c.set === PROMOS ? c.id + ' ' + c.numero : c.set === ENERGIAS ? `${c.num.slice(4)} ${c.numero} ${c.num.replace(' ', '')}` : c.num.replace(/^0+/, ''), c.serie ? `${String(c.serie).padStart(2, '0')}/30 ${c.serie}/30` : '', t, c.ilus, RAREZA[c.rareza][0], RAREZA[c.rareza][1]].join(' '));
  return c;
});
const porClave = new Map(cartas.map(c => [c.k, c]));
const deCol = COL.map((_, s) => cartas.filter(c => c.set === s));
// Qué versiones de sobre trae cada colección. En 30 aniversario hay pocas Reverse Holo y solo vienen en mazos: ahí no va el filtro
const hayDe = deCol.map(l => DE_SOBRE.filter(v => l.filter(c => c.ver.some(x => x.id === v)).length > 9));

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
// Un número por versión. Un número solo, como se guardaba antes de separar las versiones, es de la primera.
const porVersion = (c, x) => c.ver.map((_, i) => tope(Array.isArray(x) ? x[i] : i ? 0 : x));
// La marca de una carta con la forma correcta. b: la busco. n: cuántas tengo en total. v: cuántas de cada versión. t: cuándo se marcó.
// x: cuántas ya se exportaron a Collectr. d y h: qué día fue la última y cuántas salieron ese día.
function renglon(c, d) {
  const v = porVersion(c, d.v === undefined ? d.n : d.v), uno = l => c.ver.length > 1 ? l : l[0];
  // Un celular con la página sin actualizar solo cambia el total: la diferencia se ajusta en la primera versión y, si no alcanza, en las demás
  let dif = tope(d.n) - suma(v);
  for (let i = 0; dif && i < v.length; i++) { const n = Math.max(0, v[i] + dif); dif -= n - v[i]; v[i] = n; }
  const r = { b: d.b ? 1 : 0, n: suma(v), t: Number.isFinite(d.t) && d.t < 9e15 ? d.t : 1 }, ex = porVersion(c, d.x);
  if (v.length > 1) r.v = v; // siempre completo: la nube junta campo por campo y uno que falte se quedaría con lo de antes
  if (suma(ex)) r.x = uno(ex);
  if (/^\d{4}-\d{1,2}-\d{1,2}$/.test(d.d)) { r.d = d.d; r.h = uno(porVersion(c, d.h)); }
  return r;
}
function limpia(x) { // solo entra lo que tiene la forma correcta
  const r = {};
  if (x && typeof x === 'object') for (const k in x) { const c = porClave.get(k), d = x[k]; if (c && d && typeof d === 'object') r[k] = renglon(c, d); }
  return r;
}
const iguales = (a, b) => ['b', 'n', 'v', 'x', 'd', 'h'].every(p => JSON.stringify(a[p] || 0) === JSON.stringify(b[p] || 0));
// Junta dos versiones de lo guardado: por cada carta gana la marca más reciente. Devuelve las claves que cambiaron aquí.
function junta(otras) {
  const nuevas = [];
  for (const [k, d] of Object.entries(limpia(otras))) {
    const a = E.cartas[k];
    // Con la misma hora gana la que sí trae separadas las versiones: la otra pasó por una página sin actualizar
    if (!a || d.t > a.t || (d.t === a.t && a.v && d.n === a.n && d.v[0] < a.v[0])) { if (!a || !iguales(a, d)) nuevas.push(k); E.cartas[k] = d; }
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
const copias = c => { const d = de(c); return porVersion(c, d.v || d.n); }; // cuántas tengo de cada versión
const otras = c => suma(copias(c).slice(1)), deVer = (c, id) => suma(copias(c).filter((_, i) => c.ver[i].id === id)), valeDe = c => copias(c).reduce((s, n, i) => s + n * c.ver[i].usd, 0);
// La hora de cada marca nunca va para atrás: si un celular trae el reloj adelantado, el otro de todos modos puede corregirla
const cuando = c => Math.max(Date.now(), de(c).t + 1);
let pidioPersistir = false;
function cambia(c, d) {
  E.cartas[c.k] = renglon(c, { ...de(c), ...d, ...(d.v ? { n: suma(d.v) } : {}), t: cuando(c) });
  guarda(); refresca(c); pintaBanda(); pintaFiltros();
  if (window.nube) nube.sube(c.k);
  if (!pidioPersistir) { pidioPersistir = true; try { navigator.storage?.persist?.(); } catch (e) { /* opcional */ } }
}
const hoyEs = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
const hoyDe = c => { const d = de(c); return porVersion(c, d.d === hoyEs() ? d.h : 0); };
const mias = []; // las que marqué yo desde que abrí la página («carta versión»), para deshacer solo lo mío
const quitaMia = k => { const i = mias.lastIndexOf(k); if (i >= 0) mias.splice(i, 1); };

/* ---------- Acciones ---------- */
function busco(c) {
  const b = de(c).b ? 0 : 1;
  cambia(c, { b });
  avisa(b ? `Apartaste ${c.nom}` : `Quitaste ${c.nom} de las que buscas`, () => cambia(c, { b: b ? 0 : 1 }));
}
const conVersion = (c, i) => i ? `${c.nom} ${corto(c.ver[i].nom)}` : c.nom;
function salio(c, i, n) { // n: cuántas tienes ahora de esa versión
  const v = copias(c), h = hoyDe(c), antes = v[i], hoy = h[i], k = c.k + ' ' + i;
  v[i] = tope(n); h[i] = Math.max(0, hoy + v[i] - antes);
  const mas = v[i] > antes;
  if (mas) mias.push(k); else quitaMia(k);
  cambia(c, { v, d: hoyEs(), h });
  return () => { const w = copias(c), g = hoyDe(c); w[i] = antes; g[i] = hoy; if (mas) quitaMia(k); cambia(c, { v: w, d: hoyEs(), h: g }); };
}

/* ---------- Cuántas tengo de cada versión ---------- */
// Un renglón por versión con sus botones de menos y más. Con «elige», tocar el nombre además enseña esa versión en 3D.
function pintaVersiones(e, c, elige) {
  if (e.dataset.k !== c.k) {
    e.dataset.k = c.k;
    e.innerHTML = c.ver.map((v, i) => {
      const t = `<span><b>${v.nom}</b><small>≈\u00a0${pesos(v.usd)}</small></span>`;
      return `<div class="version de-${v.id}" data-i="${i}">${elige ? `<button type="button" class="cual">${t}</button>` : `<span class="cual">${t}</span>`}<span class="paso"><button type="button" data-mas="-1" aria-label="Quitar una ${v.nom}">−</button><output aria-label="Tienes"></output><button type="button" data-mas="1" aria-label="Agregar una ${v.nom}">+</button></span></div>`;
    }).join('');
  }
  const v = copias(c);
  [...e.children].forEach((f, i) => {
    f.querySelector('output').textContent = v[i]; f.querySelector('[data-mas="-1"]').disabled = !v[i];
    if (elige) f.querySelector('.cual').setAttribute('aria-pressed', visor.i === i);
  });
}
// Devuelve la versión a la que le sumaste una, o nada
function masMenos(e, c) {
  const b = e.target.closest('[data-mas]'); if (!b) return;
  const i = +b.closest('.version').dataset.i, m = +b.dataset.mas; salio(c, i, copias(c)[i] + m);
  if (m > 0) return i;
  if (b.disabled) b.parentNode.lastElementChild.focus({ preventScroll: true });
}
// Panel de abajo: sale al tocar la palomita o los destellos de una carta, sin tapar la lista
const contador = { c: null, raf: 0 };
function abreContador(c) {
  contador.c = c; $('c-nom').textContent = c.nom; $('c-num').textContent = c.num;
  pintaVersiones($('c-ver'), c); $('contador').hidden = false; document.body.classList.add('contando');
  const alto = $('contador').offsetHeight, r = celdas.get(c.k).getBoundingClientRect(), sobra = r.bottom - (innerHeight - alto - 10);
  document.body.style.setProperty('--sobre', alto + 12 + 'px');
  if (sobra > 0) scrollBy({ top: sobra, behavior: calma.matches ? 'auto' : 'smooth' });
}
function cierraContador() { if (!contador.c) return; contador.c = null; $('contador').hidden = true; document.body.classList.remove('contando'); document.body.style.removeProperty('--sobre'); }
$('c-ver').onclick = e => { if (contador.c) masMenos(e, contador.c); };
$('c-cierra').onclick = cierraContador;
addEventListener('keydown', e => { if (e.key === 'Escape') cierraContador(); });
// Si la carta ya salió de la pantalla, el panel se quita solo
addEventListener('scroll', () => {
  if (contador.c && !contador.raf) contador.raf = requestAnimationFrame(() => {
    contador.raf = 0; const e = contador.c && celdas.get(contador.c.k); if (!e) return;
    const r = e.getBoundingClientRect(); if (!e.isConnected || r.bottom < 0 || r.top > innerHeight) cierraContador();
  });
}, { passive: true });
// La primera vez la marca; si ya la tienes, solo abre el panel. Con varias versiones más, ahí se elige cuál.
function toca(c, otra) {
  if (otra ? c.ver.length === 2 && !copias(c)[1] : !copias(c)[0]) salio(c, otra ? 1 : 0, 1);
  abreContador(c);
}

/* ---------- Ilustraciones ---------- */
// Primero TCGdex y, si falla, TCGplayer. En las doradas va al revés: solo la de TCGplayer trae las líneas grabadas de la carta.
// Las versiones con su propio número en TCGplayer tienen ahí su foto; si falta, se ve la de siempre.
function fuentes(c, grande, i) {
  const foto = (id, g) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_${g ? 'in_1000x1000' : '400w'}.jpg`, t = foto(c.tcg, grande), v = c.ver[i || 0].tcg;
  let l = grande ? [t, foto(c.tcg)] : [t];
  if (COL[c.set].dex && /^\d+$/.test(c.id)) { const d = `https://assets.tcgdex.net/en/${COL[c.set].dex}/${c.id}/${grande ? 'high' : 'low'}.webp`; l = c.rareza === 'mhr' ? [t, d] : [d, t]; }
  return v === c.tcg ? l : [foto(v, grande), ...l];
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
const boton = (c, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'ver'; b.dataset.k = c.k; b.setAttribute('aria-label', `Ver ${c.nom}, ${c.num}`); b.innerHTML = `<span class="hueco">${esc(c.nom)}<br>${esc(c.num)}</span>`; b.append(imagen(c)); if (i) { b.dataset.i = i; b.insertAdjacentHTML('beforeend', `<span class="luz">${ico('brillo')}</span>`); } return b; };

/* ---------- Reja ---------- */
const celdas = new Map();
function celda(c) {
  let e = celdas.get(c.k);
  if (e) return e;
  e = document.createElement('article');
  e.className = 'celda'; e.dataset.k = c.k;
  e.append(boton(c));
  e.insertAdjacentHTML('beforeend', `<p class="nom" title="${esc(c.nom)}">${esc(c.nom)}</p><p class="dat"><span>${esc(c.num)}</span><span>${pesos(c.usd)}</span></p>
    <div class="marcas"><button class="m-b" aria-label="Busco ${esc(c.nom)}, ${esc(c.num)}">${ico('estrella')}</button><button class="m-s">${ico('palomita')}<b></b></button>${c.ver.length > 1 ? `<button class="m-r">${ico('brillo')}<b></b></button>` : ''}</div>`);
  celdas.set(c.k, e); marca(e, c);
  return e;
}
function marca(e, c) {
  const d = de(c), v = copias(c), n = v[0], r = otras(c);
  e.classList.toggle('tengo', d.n > 0); e.classList.toggle('foil', v.some((k, i) => (k || !i) && acabadoDe(c, i) !== 'nada'));
  e.querySelector('.m-b').setAttribute('aria-pressed', !!d.b);
  const pon = (b, n, que) => { b.setAttribute('aria-pressed', n > 0); b.classList.toggle('muchas', n > 9); b.lastElementChild.textContent = n || ''; b.setAttribute('aria-label', `${c.nom}, ${c.num}${que}: ${n ? 'tienes ' + n : 'no la tienes'}`); };
  pon(e.querySelector('.m-s'), n, ', ' + c.ver[0].nom); if (c.ver.length > 1) pon(e.querySelector('.m-r'), r, ', ' + (c.ver.length > 2 ? 'otras versiones' : c.ver[1].nom));
}
function refresca(c) {
  const e = celdas.get(c.k); if (e) marca(e, c);
  if (contador.c === c) pintaVersiones($('c-ver'), c);
  if ($('visor').open && visor.c === c) pintaMarcasVisor();
  if ($('alta').open) { pintaHallada(); pintaHoy(); }
}

/* ---------- Filtros ---------- */
const ui = Object.assign({ col: 0, estado: 'todas', rarezas: [], orden: 'num', atenua: false, giro: false }, leeLS(LLAVE_UI) || {});
// La colección abierta se recuerda por su clave. Antes de Perfect Order se guardaba solo su lugar
ui.col = Math.max(0, COL.findIndex(c => c.id === (ui.id || ['30', 'cri', 'pbl', 'dlr', 'blk', 'wht', 'mep'][ui.col])));
if (ui.estado === 'brillosas') ui.estado = 'r'; // así se llamaba antes
const guardaUI = () => { ui.id = COL[ui.col].id; ponLS(LLAVE_UI, ui); };
const ESTADOS = [
  ['todas', 'Todas', () => true], ['busco', 'Las que busco', c => de(c).b, 'Las que buscamos'], ['tengo', 'Ya me salieron', c => de(c).n > 0, 'Ya nos salieron'],
  ['faltan', 'Me faltan', c => !de(c).n, 'Nos faltan'], ...DE_SOBRE.map(v => [v, corto(VERSION[v]), c => deVer(c, v) > 0]), ['repetidas', 'Repetidas', c => copias(c).some(n => n > 1)]
];
const sinFiltro = s => DE_SOBRE.includes(ui.estado) && !hayDe[s].includes(ui.estado); // esa colección no trae la versión que se estaba filtrando
if (sinFiltro(ui.col)) ui.estado = 'todas';
const pasa = (c, partes) => partes.every(p => c.texto.includes(' ' + p));
let visibles = [];
function filtra(col) {
  const partes = llano($('busca').value).split(' ').filter(Boolean), est = (ESTADOS.find(e => e[0] === ui.estado) || ESTADOS[0])[2];
  let l = deCol[col].filter(c => est(c) && (!ui.rarezas.length || ui.rarezas.includes(c.rareza)) && pasa(c, partes));
  // Si escribe un número exacto, esa carta va primero
  const n = $('busca').value.trim().replace(/^0+(?=\d)/, '');
  const pr = c => (/^\d+$/.test(n) && String(c.set === ENERGIAS ? c.numero : parseInt(c.id, 10)) === n) || c.num.toLowerCase() === n.toLowerCase() ? 0 : 1;
  const orden = { num: (a, b) => a.i - b.i, caras: (a, b) => b.usd - a.usd, raras: (a, b) => RAREZA[b.rareza][2] - RAREZA[a.rareza][2] || a.i - b.i, nom: (a, b) => a.nom.localeCompare(b.nom, 'es') || a.i - b.i }[ui.orden];
  return l.sort((a, b) => (n ? pr(a) - pr(b) : 0) || orden(a, b));
}
function pinta() {
  const { color, tinta } = COL[ui.col]; document.body.style.setProperty('--c', color); document.body.style.setProperty('--ct', tinta);
  document.body.classList.toggle('atenua', ui.atenua);
  document.querySelector('meta[name=theme-color]').content = color;
  for (const b of $('tabs').children) { const s = +b.dataset.col === ui.col; b.setAttribute('aria-selected', s); b.tabIndex = s ? 0 : -1; }
  pintaBanda(); pintaFiltros(); pintaReja();
}
function pintaReja() {
  cierraContador(); visibles = filtra(ui.col);
  $('reja').replaceChildren(...visibles.map(celda));
  for (const c of visibles) marca(celdas.get(c.k), c);
  pintaNota();
}
function pintaNota() {
  const q = $('busca').value.trim(), n = $('nota'), v = $('vacio');
  const sueltas = visibles.filter(c => !de(c).n);
  let t = `${visibles.length} ${plural(visibles.length, 'carta', 'cartas')}`;
  if (ui.estado === 'busco' && sueltas.length) t += `. Comprar ${plural(sueltas.length, 'la que te falta', 'las ' + sueltas.length + ' que te faltan')} sale en ≈\u00a0${pesos(sueltas.reduce((s, c) => s + c.usd, 0))}`;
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
    }[ui.estado] || (DE_SOBRE.includes(ui.estado) ? [`Aún no marcas ninguna ${corto(VERSION[ui.estado])}. Toca los destellos de una carta para anotarla.`, 'Ver todas'] : ['No hay cartas con estos filtros.', 'Ver todas']);
    v.innerHTML = `<p>${msg}</p><button class="boton" type="button" data-limpia>${bot}</button>`;
  }
}
function pintaBanda() {
  const nombre = enSerie() ? 'Nuestras cartas' : 'Mis cartas'; document.querySelector('h1').textContent = nombre; document.title = nombre + ' Pokémon';
  const l = deCol[ui.col], t = l.filter(c => de(c).n), falta = l.length - t.length;
  $('tengo').textContent = t.length; $('deTotal').textContent = `de ${l.length}`;
  $('barra').style.width = (t.length / l.length * 100) + '%';
  const dos = enSerie(), n = suma(t.map(c => de(c).n)), vale = pesos(suma(t.map(valeDe)));
  const cuenta = {}; for (const c of t) copias(c).forEach((k, i) => { const v = c.ver[i]; if (i && k) (cuenta[v.id] ||= [0, corto(v.nom)])[0] += k; });
  const mas = Object.keys(VERSION).filter(v => cuenta[v]).map(v => cuenta[v].join(' ')); // «3 Reverse Holo», «1 Poké Ball»…
  const cuantas = `${dos ? 'Llevan' : 'Llevas'} ${n} ${plural(n, 'copia', 'copias')}${mas.length ? ` (${mas.join(', ')})` : ''} y ${plural(n, 'vale', 'valen')} ≈\u00a0${vale}.`;
  $('resumen').textContent = !t.length ? (dos ? 'Marquen las que ya salieron y aquí ven su avance.' : 'Marca las que ya te salieron y aquí ves tu avance.') : `${!falta ? 'Colección completa.' : `${dos ? 'Les' : 'Te'} ${plural(falta, 'falta', 'faltan')} ${falta}.`} ${cuantas}`;
}
function pintaFiltros() {
  const l = deCol[ui.col];
  $('estados').innerHTML = ESTADOS.filter(([k]) => !DE_SOBRE.includes(k) || hayDe[ui.col].includes(k)).map(([k, n, f, dos]) => `<button type="button" data-estado="${k}" aria-pressed="${ui.estado === k}">${enSerie() && dos || n}<small>${l.filter(f).length}</small></button>`).join('');
  const hay = [...new Set(l.map(c => c.rareza))].sort((a, b) => RAREZA[b][2] - RAREZA[a][2]);
  $('rarezas').hidden = hay.length < 2;
  $('rarezas').innerHTML = hay.map(r => { const g = l.filter(c => c.rareza === r), t = g.filter(c => de(c).n).length; return `<button type="button" data-rareza="${r}" aria-pressed="${ui.rarezas.includes(r)}" aria-label="${RAREZA[r][1]}, ${t} de ${g.length}">${RAREZA[r][0]}<small>${t}/${g.length}</small></button>`; }).join('');
}
function conScroll(id, f) { const e = $(id), x = e.scrollLeft; f(); e.scrollLeft = x; }
// La colección elegida queda a la vista aunque no quepan todas
const centra = (b, ya) => b.parentNode.scrollTo({ left: b.offsetLeft - (b.parentNode.clientWidth - b.offsetWidth) / 2, behavior: ya || calma.matches ? 'auto' : 'smooth' });
function cambiaCol(s) {
  ui.col = s; const hay = new Set(deCol[s].map(c => c.rareza)); ui.rarezas = ui.rarezas.filter(r => hay.has(r));
  if (sinFiltro(s)) ui.estado = 'todas';
  guardaUI(); $('estados').scrollLeft = $('rarezas').scrollLeft = 0; pinta(); centra($('tabs').children[s]);
}

$('tabs').innerHTML = COL.map((c, s) => `<button type="button" role="tab" data-col="${s}" aria-controls="reja" style="background:${c.color};color:${c.tinta}">${dosLineas(c.nom)}</button>`).join('');
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) cambiaCol(+b.dataset.col); };
$('tabs').onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { cambiaCol((ui.col + d + COL.length) % COL.length); $('tabs').children[ui.col].focus(); } };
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
  if (b.classList.contains('m-b')) busco(c); else if (b.classList.contains('m-s')) toca(c); else if (b.classList.contains('m-r')) toca(c, true); else abreVisor(c, visibles, b);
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
const visor = { lista: [], c: null, i: 0, x: 0, y: 0, mx: 0, my: 0, toca: false, est: 0, raf: 0, t: 0, brillo: undefined, caja: null };
const giro = { va: false, b0: null, g0: null, x: 0, y: 0 };
const entre = (v, a, b) => Math.min(b, Math.max(a, v));
function abreVisor(c, lista, desde, fiesta, i) { // i: qué versión enseña; si no se dice, la primera que tengas
  cierraContador();
  visor.lista = lista && lista.length ? lista : [c];
  const v = $('visor'), r = desde && desde.getBoundingClientRect();
  if (ui.giro) enciendeGiro(true);
  ponCarta(c, desde && desde.querySelector('img'), i);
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
  const cara = $('v-carta').firstElementChild, foil = acabadoDe(visor.c, visor.i) !== 'nada';
  cara.classList.toggle('plano', foil && !visor.brillo); cara.classList.toggle('brilla', foil && !!visor.brillo);
}
addEventListener('resize', () => { if ($('visor').open) mide(); });
$('visor').addEventListener('scroll', () => { if ($('visor').open) mide(); }, { passive: true });
let pideImg = 0;
const rarezaNom = c => RAREZA[c.rareza][1].toLowerCase().replace('(sir)', '(SIR)').replace('rgb', 'RGB').replace('pikachu', 'Pikachu').replace('black white', 'Black White');
function ponCarta(c, mini, i) {
  visor.c = c;
  const j = visor.lista.indexOf(c), n = visor.lista.length, varias = c.ver.length > 1;
  $('v-lugar').textContent = n > 1 ? `${j + 1} de ${n}` : COL[c.set].nom;
  $('v-ant').style.visibility = $('v-sig').style.visibility = n > 1 ? '' : 'hidden';
  $('v-nom').textContent = c.nom;
  $('v-sub').textContent = `${c.num}, ${rarezaNom(c)}${varias ? c.ilus ? `. Ilustra ${c.ilus}` : '' : ', ' + c.ver[0].nom}`;
  $('v-hueco').textContent = c.nom;
  $('visor').classList.toggle('varias', varias); $('visor').style.setProperty('--ficha', varias ? 262 + 58 * c.ver.length + 'px' : '356px');
  const img = $('v-img'), chica = mini && mini.complete && mini.naturalWidth ? mini.currentSrc : ''; // primero la miniatura que ya está cargada
  if (chica) img.src = chica; else img.removeAttribute('src');
  img.style.visibility = chica ? '' : 'hidden'; visor.foto = '';
  ponVersion(i !== undefined ? i : Math.max(0, copias(c).findIndex(n => n > 0)));
}
// Cómo se reconoce cada versión y de dónde sale
function pista(c, i) {
  const v = c.ver[i].id, energia = c.set === ENERGIAS;
  if (energia && !i) return 'No brilla.';
  if (energia && v === 'r') return c.id[0] === 'm' ? 'Es la que brilla.' : c.numero < 9 ? 'Brilla con Poké Balls en el fondo. Salió en los sobres de Shrouded Fable.' : 'Es la que brilla. Sale en los sobres de Black Bolt y White Flare.';
  if (energia && v === 'h') return 'Es la que brilla. Sale en los sobres de Prismatic Evolutions.';
  return {
    n: 'No brilla.', h: i ? 'Brilla el dibujo. Viene en la Unova Poster Collection.' : c.rareza === 'r' ? 'Brilla solo el dibujo.' : c.set === PROMOS ? 'Es la que casi siempre sale.' : 'Es la que sale en los sobres.',
    r: 'Brilla todo menos el dibujo.' + (c.set ? '' : ' Viene en los mazos del 30 aniversario.'), p: 'Brilla con Poké Balls en el fondo.', m: 'Brilla con Master Balls en el fondo.',
    c: energia ? 'Brilla con burbujas. Salió con la colección 151.' : 'Brilla con burbujas en el dibujo. Viene en blísteres.', x: 'Sin brillo. Viene en la Build & Battle Box.', i: 'Brilla como hielo quebrado. Salió en la Ultra Premium Collection de Terapagos ex.',
    a: `${energia ? 'Holo' : 'Reverse Holo'} con el logo del 30 aniversario. Viene en los mazos de Espeon ex y Umbreon ex.`, t: 'Con el logo de la expansión. ' + (/^(blk|wht)$/.test(COL[c.set].id) ? 'Viene en la Unova Heavy Hitters Premium Collection.' : 'Era regalo en tiendas.'),
    g: 'Con el sello de GameStop. Era regalo al comprar ahí.', e: 'Con el sello de EB Games. Era regalo al comprar ahí.', w: 'Con el sello «What’s Your Favorite?» del 30 aniversario. Era regalo en tiendas.', o: 'Con la calabaza de Pikachu. La daban en los eventos de Halloween.',
    f: 'Sin brillo y con el Pikachu explorador, de la exposición Pokémon Fossil Museum.', j: 'La gigante que viene en la caja.', k: 'Con el sello de Pokémon Center. Viene en su Elite Trainer Box.', s: 'Con el sello Staff. Era para quienes organizan los torneos.', d: 'Con el sello Winner. Era para quien ganaba el torneo.'
  }[v];
}
function ponVersion(i) {
  const c = visor.c, v = c.ver[visor.i = i], varias = c.ver.length > 1, u = COL[c.set].uno[i ? v.id : c.rareza], sale = u ? `1 de ${miles(u)} sobres` : '';
  const d = varias ? [] : [['Vale', `≈\u00a0${pesos(c.usd)}`]];
  if (sale && !varias) d.push(['Sale en', sale]);
  if (c.ilus && !varias) d.push(['Ilustra', c.ilus]);
  $('v-datos').innerHTML = d.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('');
  $('v-pista').textContent = varias ? pista(c, i) + (i && sale ? ` Sale en ${sale}.` : '') : '';
  $('v-liga').href = `https://www.tcgplayer.com/product/${v.tcg}`;
  pintaMarcasVisor();
  // Luego la foto grande; las versiones sin foto propia usan la misma
  const img = $('v-img'), turno = ++pideImg, f = fuentes(c, true, i);
  if (visor.foto !== f[0]) {
    const trae = j => { if (j >= f.length) return; const g = new Image(); g.referrerPolicy = 'no-referrer'; g.onload = () => { if (turno === pideImg) { img.src = f[j]; img.style.visibility = ''; visor.foto = f[0]; } }; g.onerror = () => trae(j + 1); g.src = f[j]; };
    trae(0);
  }
  if (visor.brillo !== undefined && $('visor').open) mide();
}
function pintaMarcasVisor() {
  const c = visor.c, d = de(c), varias = c.ver.length > 1;
  $('v-busco').setAttribute('aria-pressed', !!d.b);
  $('v-busco').lastElementChild.textContent = d.b ? 'La buscas' : 'La busco';
  $('v-salio').hidden = varias || d.n > 0; $('v-cuenta').hidden = varias || !d.n; $('v-ver').hidden = !varias;
  $('v-n').textContent = `${enSerie() ? 'Tienen' : 'Tienes'} ${d.n}`;
  if (varias) pintaVersiones($('v-ver'), c, true);
}
function mueve(d) { const l = visor.lista, i = l.indexOf(visor.c); if (l.length > 1) { const c = l[(i + d + l.length) % l.length], e = celdas.get(c.k); ponCarta(c, e && e.querySelector('img')); } }
$('v-ant').onclick = () => mueve(-1); $('v-sig').onclick = () => mueve(1);
$('visor').onkeydown = e => { if (e.key === 'ArrowLeft') mueve(-1); else if (e.key === 'ArrowRight') mueve(1); };
$('v-busco').onclick = () => cambia(visor.c, { b: de(visor.c).b ? 0 : 1 });
$('v-salio').onclick = () => { salio(visor.c, 0, 1); estalla(); $('v-mas').focus({ preventScroll: true }); };
$('v-mas').onclick = () => { salio(visor.c, 0, de(visor.c).n + 1); estalla(); };
$('v-menos').onclick = () => { salio(visor.c, 0, de(visor.c).n - 1); if (!de(visor.c).n) $('v-salio').focus({ preventScroll: true }); };
$('v-ver').onclick = e => {
  const b = e.target.closest('.cual'); if (b) { ponVersion(+b.parentNode.dataset.i); return; }
  const i = masMenos(e, visor.c); if (i !== undefined) { if (i !== visor.i) ponVersion(i); estalla(); }
};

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
  if (visor.brillo) visor.brillo.pinta(acabadoDe(visor.c, visor.i), visor.x, visor.y, s, visor.est, .92);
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
  if (/^\d{1,3}$/.test(t)) return [...deCol[col].filter(c => c.numero === +t), ...deCol[col].filter(c => c.serie === +t)];
  const p = llano(t).split(' ').filter(Boolean), en = l => l.filter(c => pasa(c, p));
  return p.length ? [...en(deCol[col]), ...en(cartas.filter(c => c.set !== col))].slice(0, 24) : [];
}
function abreAlta() {
  cierraContador(); alta.col = ui.col; alta.grupo = ''; $('a-num').value = ''; alta.res = []; alta.c = null;
  $('alta').showModal(); $('alta').scrollTop = 0; pintaAlta(); centra($('a-col').children[alta.col], true); $('a-num').focus();
}
function pintaAlta() {
  $('alta').style.setProperty('--c', COL[alta.col].color); $('alta').style.setProperty('--ct', COL[alta.col].tinta);
  if (!$('a-col').children.length) $('a-col').innerHTML = COL.map((c, s) => `<button type="button" data-s="${s}">${dosLineas(c.nom)}</button>`).join('');
  for (const b of $('a-col').children) b.setAttribute('aria-pressed', +b.dataset.s === alta.col);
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
  const d = de(c), dos = enSerie(), marcaTxt = d.b && !d.n ? (dos ? 'La estaban buscando' : 'La estabas buscando') : d.n ? `Ya ${dos ? 'tienen' : 'tienes'} ${cuantasDe(c)}` : dos ? 'Todavía no la tienen' : 'Nueva para ti';
  if (halladaDe !== c) {
    halladaDe = c;
    r.innerHTML = `<div class="hallada"><div class="h-img"></div><div><h3>${esc(c.nom)}</h3><p>${esc(c.num)}, ${esc(rarezaNom(c))}</p><p>≈\u00a0${pesos(c.usd)}${c.ilus ? `. Ilustra ${esc(c.ilus)}` : ''}</p><span class="marca"></span>${c.ver.length > 1 ? '<p class="me">Me salió la</p>' : ''}<div class="cuales">${c.ver.map((v, i) => `<button class="boton de-${i ? v.id : 'base'}" type="${i ? 'button' : 'submit'}" data-v="${i}">${c.ver.length > 1 ? corto(v.nom) : ico('palomita') + 'Me salió'}</button>`).join('')}</div></div></div>`;
    r.querySelector('.h-img').append(boton(c));
    const o = alta.res.filter(x => x !== c);
    if (o.length) { r.insertAdjacentHTML('beforeend', '<div class="otras"><p>También podría ser</p><div class="tira"></div></div>'); r.querySelector('.tira').append(...o.map(x => boton(x))); }
  }
  const m = r.querySelector('.marca'); m.textContent = marcaTxt; m.classList.toggle('si', !!d.b && !d.n);
}
// «2», o «1 Normal y 2 Reverse Holo» cuando hay varias versiones
const cuantasDe = c => c.ver.length < 2 ? de(c).n : copias(c).map((n, i) => n ? `${n} ${corto(c.ver[i].nom)}` : '').filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' y $1');
const deHoy = () => cartas.filter(c => de(c).d === hoyEs()).sort((a, b) => de(a).t - de(b).t).flatMap(c => hoyDe(c).flatMap((n, i) => Array(n).fill([c, i]))); // [carta, versión]
function pintaHoy() {
  const l = deHoy(), h = $('a-hoy'), k = l.map(([c, i]) => c.i + '.' + i).join();
  h.hidden = !l.length; if (!l.length) { h.dataset.n = ''; return; }
  if (h.dataset.n === k) return;
  h.dataset.n = k;
  h.innerHTML = `<h3>Hoy ${enSerie() ? 'llevan' : 'llevas'} ${l.length} ${plural(l.length, 'carta', 'cartas')}, ≈\u00a0${pesos(suma(l.map(([c, i]) => c.ver[i].usd)))}</h3><div class="tira"></div>${mias.length || !enSerie() ? '<button type="button" class="linea" data-ultima>Deshacer la última</button>' : ''}`;
  h.querySelector('.tira').append(...l.slice(-14).reverse().map(([c, i]) => boton(c, i)));
}
$('b-alta').onclick = abreAlta;
$('a-num').oninput = () => { alta.grupo = ''; alta.res = halla($('a-num').value, alta.col); alta.c = alta.res[0] || null; for (const b of $('a-grupos').children) b.setAttribute('aria-pressed', false); pintaHallada(); };
$('a-col').onclick = e => { const b = e.target.closest('button'); if (!b) return; alta.col = +b.dataset.s; alta.grupo = ''; alta.res = halla($('a-num').value, alta.col); alta.c = alta.res[0] || null; pintaAlta(); centra(b); $('a-num').focus(); };
$('a-grupos').onclick = e => { const b = e.target.closest('button'); if (!b) return; alta.grupo = alta.grupo === b.dataset.g ? '' : b.dataset.g; $('a-num').value = ''; $('a-num').blur(); alta.c = null; alta.res = alta.grupo ? deCol[0].filter(c => c.rareza === alta.grupo) : []; pintaAlta(); };
$('a-res').onclick = e => { const v = e.target.closest('[data-v]'); if (v && +v.dataset.v) { agrega(+v.dataset.v); return; } const b = e.target.closest('.ver'); if (!b) return; const c = porClave.get(b.dataset.k); if (c === alta.c) abreVisor(c, [c], b); else { alta.c = c; if (alta.grupo) alta.res = [c]; pintaHallada(); $('alta').scrollTo({ top: 0, behavior: 'smooth' }); } };
$('a-form').onsubmit = e => { e.preventDefault(); agrega(0); };
function agrega(i) {
  const c = alta.c; if (!c) return;
  const la = $('a-res').querySelector('.hallada .ver'), deshace = salio(c, i, copias(c)[i] + 1);
  $('a-num').value = ''; alta.grupo = ''; alta.res = []; alta.c = null;
  if (ESPECIAL.has(c.rareza) || c.ver[i].id === 'm') { abreVisor(c, [c], la, true, i); pintaAlta(); }
  else { avisa(`Te salió ${conVersion(c, i)}`, deshace); pintaAlta(); $('a-num').focus(); }
}
$('a-hoy').onclick = e => {
  const b = e.target.closest('.ver'); if (b) { const c = porClave.get(b.dataset.k); abreVisor(c, [c], b, false, +b.dataset.i || 0); return; }
  if (e.target.closest('[data-ultima]')) {
    const m = mias.length ? mias[mias.length - 1].split(' ') : null, [c, i] = m ? [porClave.get(m[0]), +m[1]] : deHoy().pop() || [];
    if (c && copias(c)[i]) { salio(c, i, copias(c)[i] - 1); avisa(`Quitaste ${conVersion(c, i)}`); }
  }
};
// Al volver de ver la carta, el número queda listo para la siguiente (soltar y tomar el campo hace que sí reciba el teclado)
$('visor').addEventListener('close', () => { if ($('alta').open) setTimeout(() => { $('a-num').blur(); $('a-num').focus(); }, 60); });

/* ---------- Ajustes, respaldo y lista ---------- */
$('b-ajustes').onclick = () => { cierraContador(); pintaAjustes(); $('ajustes').showModal(); };
function pintaPie() {
  const l = cartas.filter(c => de(c).n), b = cartas.filter(c => de(c).b), n = suma(l.map(c => de(c).n));
  $('j-pie').textContent = `${enSerie() ? 'Llevan' : 'Llevas'} ${l.length} ${plural(l.length, 'carta distinta', 'cartas distintas')}${n > l.length ? `, ${n} copias en total,` : ''} y ${enSerie() ? 'buscan' : 'buscas'} ${b.length}.`;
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
const RAREZA_TCG = { c: 'Common', u: 'Uncommon', r: 'Rare', rr: 'Double Rare', ur: 'Ultra Rare', ir: 'Illustration Rare', sir: 'Special Illustration Rare', mhr: 'Mega Hyper Rare', fut: 'Futuristic Rare', rgb: 'RGB Rare', pik: 'Pikachu Rare', cla: 'Classic Collection', ene: 'Futuristic Rare', eb: 'Common', bw: 'Black White Rare', pro: 'Promo' };
const RAREZA_JP = { ir: 'Art Rare', ur: 'Super Rare', sir: 'Special Art Rare', mhr: 'Mega Ultra Rare' }; // allá, las japonesas llevan otro nombre
const NOMBRE_TCG = { 716157: 'Metagross (Delta Species)', 716158: 'Genesect EX (Team Plasma)', 716198: 'Gengar (Prime)', 716199: 'Darkrai & Cresselia Legend (Top)', 716200: 'Darkrai & Cresselia Legend (Bottom)', 716202: 'N (Supporter)',
  726550: 'Legendary Pyroduct (Left)', 726722: 'Legendary Pyroduct (Right)', 726551: 'Legendary Summit (Left)', 726721: 'Legendary Summit (Right)', 726786: 'Legendary Trench (Left)', 726552: 'Legendary Trench (Right)',
  709216: 'Delicious Onigiri', 709217: 'Adventuring Lantern', 709250: 'Adventuring Lantern', 709224: 'Legendary Marine Trench', 709225: 'Legendary Marine Trench', 709226: 'Legendary Summit', 709227: 'Legendary Summit', 709228: 'Legendary Lava Tube', 709229: 'Legendary Lava Tube',
  693458: 'Bubbly W Energy', 693506: 'Magnetic M Energy', 693527: 'Nitro R Energy', 728057: 'Bubbly W Energy', 728058: 'Growing G Energy', 728059: 'Nitro R Energy' };
// Allá, las que no salen en sobres están en sus propios grupos
const GRUPO_TCG = { c: ['Blister Exclusives', 'BLE'], x: ['Deck Exclusives', 'PR'], a: ['Deck Exclusives', 'PR'], j: ['Jumbo Cards', 'PR'], k: ['ME: Mega Evolution Promo', 'MEP'], s: ['ME: Mega Evolution Promo', 'MEP'], d: ['ME: Mega Evolution Promo', 'MEP'] };
function coleccionTcg(c, i) {
  const v = c.ver[i];
  if (c.set === ENERGIAS) return v.id === 'r' && v.enTcg ? ['SV: Shrouded Fable', 'SFA'] : c.id[0] === 'm' ? ['MEE: Mega Evolution Energies', 'MEE'] : COL[c.set].tcg;
  if (v.enTcg) return !c.set && v.id === 'r' ? GRUPO_TCG.x : GRUPO_TCG[v.id] || ['Miscellaneous Cards & Products', 'MCAP'];
  return c.rareza === 'cla' ? ['ME: 30th Celebration Classic Collection', '30C'] : c.rareza === 'ene' ? ['MEE: Mega Evolution Energies', 'MEE'] : COL[c.set].tcg;
}
const numeroTcg = c => c.set === PROMOS ? c.id : c.set === ENERGIAS ? c.num.slice(4) : c.num;
function nombreTcg(c, i) {
  const v = c.ver[i]; if (v.enTcg) return v.enTcg;
  return (NOMBRE_TCG[c.tcg] || c.nom.replace(/é/g, 'e').replace('♀', ' F') + (c.set === PROMOS || c.set === ENERGIAS ? ' - ' + numeroTcg(c) : c.rareza === 'ene' ? ` - ${c.num} (30th Celebration)` : '')) + (COL[c.set].jp && (c.tipo === 'estadio' || deCol[c.set].some(o => o !== c && o.nom === c.nom)) ? ' - ' + c.num : '') + ({ p: ' (Poke Ball Pattern)', m: ' (Master Ball Pattern)' }[v.id] || '');
}
// El nombre de la impresión, como lo tiene TCGplayer. Dos promos que sí brillan están allá como Normal
const impresion = (c, i) => { const v = c.ver[i], b = c.ver[0].id; return [654598, 713270].includes(v.tcg) || /^[nxf]$/.test(v.id) || (/^[sd]$/.test(v.id) && b === 'n') ? 'Normal' : /^[ro]$/.test(v.id) || (v.id === 'a' && c.set !== ENERGIAS) ? 'Reverse Holofoil' : 'Holofoil'; };
// Cada renglón: carta, versión y cuántas faltan por mandar
const porExportar = todo => cartas.flatMap(c => { const ya = porVersion(c, todo ? 0 : de(c).x); return copias(c).map((n, i) => [c, i, Math.max(0, n - ya[i])]); }).filter(([, , n]) => n);
function csvCollectr(lista) {
  const campo = v => /[",\r\n]/.test(v) ? '"' + String(v).replace(/"/g, '""') + '"' : v;
  const filas = lista.map(([c, i, n]) => {
    const nombre = nombreTcg(c, i), [col, clave] = coleccionTcg(c, i);
    return [n, nombre, nombre, col, numeroTcg(c), clave, impresion(c, i), 'Near Mint', COL[c.set].jp ? 'Japanese' : 'English', COL[c.set].jp && RAREZA_JP[c.rareza] || RAREZA_TCG[c.rareza], c.ver[i].tcg];
  });
  return [['Quantity', 'Name', 'Simple Name', 'Set', 'Card Number', 'Set Code', 'Printing', 'Condition', 'Language', 'Rarity', 'Product ID'], ...filas].map(f => f.map(campo).join(',')).join('\r\n') + '\r\n';
}
function pintaExporta() {
  const todo = $('x-todo').checked, lista = porExportar(todo), n = suma(lista.map(l => l[2])), ya = cartas.some(c => de(c).x);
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
  const van = [...new Set(lista.map(([c]) => c))];
  for (const c of van) E.cartas[c.k] = renglon(c, { ...de(c), x: copias(c), t: cuando(c) });
  guarda(); if (window.nube) nube.sube(...van.map(c => c.k));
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
  si.onclick = () => { for (const c of l) E.cartas[c.k] = renglon(c, { ...de(c), n: 1, t: cuando(c) }); guarda(); if (window.nube) nube.sube(...l.map(c => c.k)); p.remove(); cambiaCol(l[0].set); avisa(plural(l.length, 'Carta marcada', `${l.length} cartas marcadas`)); };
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
  const l = limpia(otras), antes = {}; for (const k in l) antes[k] = copias(porClave.get(k));
  const nuevas = junta(l); if (!nuevas.length) return l;
  guarda();
  if (nuevas.length > 12) pinta(); else { nuevas.forEach(k => refresca(porClave.get(k))); pintaBanda(); pintaFiltros(); }
  if ($('ajustes').open) pintaPie();
  const s = envivo ? nuevas.flatMap(k => { const c = porClave.get(k); return copias(c).flatMap((n, i) => n > antes[k][i] ? [[c, i]] : []); }) : [];
  if (s.length) {
    const [c, i] = s[0];
    avisa(s.length > 1 ? `Acaban de salir ${s.length} cartas` : antes[c.k][i] ? `Salió repetida: ${conVersion(c, i)}` : `Acaba de salir ${conVersion(c, i)}`);
    for (const [c] of s) { const e = celdas.get(c.k); if (e) { e.classList.remove('recien'); void e.offsetWidth; e.classList.add('recien'); } }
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
}
const guardado = leeLS(LLAVE); toma(guardado);
{ const c = new URLSearchParams(location.search).get('c'); if (esClave(c)) abreSerie(c); else if (enSerie()) abreSerie(claveSerie()); }
pinta(); centra($('tabs').children[ui.col], true); pintaGiro(); saluda(); propone(); addEventListener('hashchange', propone);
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
