'use strict';
// Guardado en la nube (Firebase, proyecto «Mis cartas»). Es opcional: sin esto, todo sigue en el aparato.
//  - Con cuenta de Google: colecciones/{la cuenta}. Solo la ve su dueño.
//  - Compartida: series/{clave al azar}. Entra quien tiene la liga; las claves no se pueden consultar ni adivinar.
window.nube = (() => {
  const CFG = { apiKey: 'AIzaSyDMAZbLlMrwwygPI-2m6fszxyJlyniF3zY', authDomain: 'mis-cartas-tcg.firebaseapp.com', projectId: 'mis-cartas-tcg', appId: '1:858897879188:web:dfe5c293a1a45bed522481' };
  const CDN = 'https://www.gstatic.com/firebasejs/10.14.1/', RECUERDA = 'mis-cartas-nube';
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let auth = null, db = null, yo = null, listo = null, corta = null, subeT = 0, subiendo = false, error = '', aldia = false, viva = false;
  const pend = new Set();
  const ahora = () => firebase.firestore.FieldValue.serverTimestamp();
  const trae = u => new Promise((si, no) => { const s = document.createElement('script'); s.src = CDN + u; s.onload = si; s.onerror = () => no({ code: 'network' }); document.head.append(s); });
  function prepara() {
    if (!listo) listo = (async () => {
      await trae('firebase-app-compat.js');
      await Promise.all([trae('firebase-auth-compat.js'), trae('firebase-firestore-compat.js')]);
      if (!firebase.apps.length) firebase.initializeApp(CFG);
      auth = firebase.auth(); auth.languageCode = 'es'; db = firebase.firestore();
      auth.onAuthStateChanged(cambioCuenta);
    })().catch(e => { listo = null; throw e; });
    return listo;
  }
  function explica(e) {
    const c = String((e && e.code) || '');
    if (/popup-closed|cancelled-popup/.test(c)) return '';
    if (/unauthorized-domain/.test(c)) return 'A esta página todavía le falta permiso en Firebase para usar cuentas de Google. Mientras, todo se guarda en este aparato.';
    if (/popup-blocked|operation-not-supported/.test(c)) return 'El navegador no dejó abrir la ventana de Google. Ábrela en Safari o Chrome, no desde el ícono, e intenta otra vez.';
    if (/permission-denied/.test(c)) return 'La base de datos no aceptó guardar. Tus marcas siguen en este aparato.';
    if (/network|unavailable/.test(c)) return 'Sin internet. En cuanto vuelva, se sube lo pendiente.';
    return 'No se pudo conectar (' + (c || 'error') + ').';
  }

  // El documento de la colección que está abierta
  const activa = () => claveSerie() ? db.collection('series').doc(claveSerie()) : yo && E.dueno === yo.uid ? db.collection('colecciones').doc(yo.uid) : null;
  const envio = ks => ({ v: 1, cartas: limpia(Object.fromEntries(ks.map(k => [k, E.cartas[k]]))), actualizado: ahora() });
  const faltan = remoto => Object.keys(E.cartas).filter(k => !remoto[k] || remoto[k].t < E.cartas[k].t);

  function escucha() {
    if (corta) { corta(); corta = null; }
    clearTimeout(subeT); pend.clear(); aldia = viva = false; error = '';
    if (!claveSerie() && !yo) { pintaTodo(); return; }
    if (!db) { prepara().then(() => { if (!corta) escucha(); }, e => { error = explica(e); pintaTodo(); }); pintaTodo(); return; }
    const doc = activa(), id = E.dueno; if (!doc) { pintaTodo(); return; }
    let primera = true;
    corta = doc.onSnapshot(s => {
      if (E.dueno !== id) return; // ya se abrió otra colección
      const x = s.data() || {}, real = !s.metadata.fromCache;
      if (claveSerie() && real && !s.exists) { salSerie(false); escucha(); avisa('Esa liga no abre ninguna colección. Pide que te la manden otra vez.'); return; }
      const remoto = recibe(x.cartas, real && !primera) || {};
      if (real && primera && !claveSerie() && esClave(x.serie) && x.serie !== E.salida) { // la cuenta estaba en una compartida
        const f = faltan(remoto); if (f.length) doc.set(envio(f), { merge: true }).catch(() => { /* queda en el aparato */ });
        abreSerie(x.serie); avisa('Se abrió tu colección compartida'); return;
      }
      if (real) {
        primera = false; viva = true; const f = faltan(remoto);
        if (f.length && !s.metadata.hasPendingWrites) sube(...f); else if (!f.length) { aldia = true; error = ''; }
      }
      pintaTodo();
    }, e => { if (E.dueno !== id) return; error = explica(e); pintaTodo(); });
    pintaTodo();
  }
  function cambioCuenta(u) {
    yo = u;
    try { if (u) localStorage.setItem(RECUERDA, '1'); else localStorage.removeItem(RECUERDA); } catch (e) { /* nada */ }
    if (claveSerie()) { recuerda(); pintaTodo(); return; } // sigue en la compartida
    if (u) cambiaDueno(u.uid);
    escucha();
  }
  function sube(...ks) {
    if (!claveSerie() && !yo) return;
    ks.forEach(k => pend.add(k)); aldia = false; pintaTodo();
    clearTimeout(subeT); subeT = setTimeout(manda, claveSerie() ? 150 : 600);
  }
  async function manda() {
    const doc = db && activa(); if (!doc || subiendo || !pend.size) return;
    subiendo = true; const ks = [...pend], id = E.dueno; pend.clear();
    try {
      await doc.set(envio(ks), { merge: true });
      if (E.dueno === id) { error = ''; if (!pend.size) aldia = true; }
    } catch (e) { if (E.dueno === id) { ks.forEach(k => pend.add(k)); error = explica(e); } }
    subiendo = false; pintaTodo();
    if (pend.size && !error) manda();
  }

  /* Compartida */
  function nuevaClave() { let r = ''; while (r.length < 22) for (const x of crypto.getRandomValues(new Uint8Array(32))) if (x < 248 && r.length < 22) r += ABC[x % 62]; return r; }
  async function creaSerie() {
    const clave = nuevaClave(), tope = new Promise((_, no) => setTimeout(() => no({ code: 'unavailable' }), 12000));
    await Promise.race([prepara().then(() => db.collection('series').doc(clave).set({ v: 1, cartas: limpia(E.cartas), actualizado: ahora() })), tope]);
    return clave;
  }
  async function recuerda() { // la cuenta de Google recuerda qué compartida está abierta
    if (!yo) return;
    const clave = claveSerie(), doc = db.collection('colecciones').doc(yo.uid);
    try { if (clave && ((await doc.get()).data() || {}).serie === clave) return; await doc.set({ v: 1, serie: clave, actualizado: ahora() }, { merge: true }); } catch (e) { /* se intenta la próxima vez */ }
  }

  addEventListener('online', () => { if (!corta && (claveSerie() || yo)) escucha(); else if (pend.size) manda(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pend.size) { clearTimeout(subeT); manda(); } });
  function pintaTodo() {
    $('donde').textContent = claveSerie()
      ? error ? 'Compartida, pendiente de subir' : aldia ? 'Colección compartida' : viva ? 'Colección compartida, guardando…' : 'Colección compartida, conectando…'
      : !yo ? 'Se guarda en este aparato' : error ? 'Guardado aquí, pendiente en tu cuenta' : aldia ? 'Guardado en tu cuenta de Google' : 'Guardando en tu cuenta…';
    if ($('ajustes').open) pintaPanel();
  }
  function pintaPanel() {
    const p = $('j-nube'), dos = enSerie(), mal = error ? `<p class="mal">${esc(error)}</p>` : '';
    const h = yo
      ? `<h3>${dos ? 'Tu cuenta recuerda esta colección' : error ? 'Pendiente de subir' : aldia ? 'Guardado en tu cuenta' : 'Guardando en tu cuenta…'}</h3><p>${esc(yo.email || yo.displayName || '')}</p>${mal || `<p>Entra con esta misma cuenta en otro aparato y ${dos ? 'se abre sola.' : 'ahí aparece tu colección.'}</p>`}<button type="button" class="linea" data-n="sale">Salir de la cuenta</button>`
      : `<h3>${dos ? 'Guarda la liga en tu cuenta de Google' : 'Guarda tu colección en tu cuenta de Google'}</h3><p>${dos ? 'Si cambias de celular, entras y vuelves a esta colección. No es obligatorio.' : 'Así la ves en cualquier aparato y no se pierde si cambias de celular. Sin cuenta también funciona, pero solo aquí.'}</p>${mal}<button type="button" class="boton" data-n="${auth ? 'entra' : 'otra'}"${auth || error ? '' : ' disabled'}>${auth ? 'Entrar con Google' : error ? 'Reintentar' : 'Preparando…'}</button>`;
    if (p.dataset.h !== h) { p.innerHTML = h; p.dataset.h = h; }
  }
  $('j-nube').onclick = async e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    if (b.dataset.n === 'otra') { error = ''; pintaPanel(); prepara().then(() => { if (claveSerie() && !corta) escucha(); pintaPanel(); }, x => { error = explica(x); pintaPanel(); }); return; }
    if (b.dataset.n === 'sale') { try { if (pend.size) await manda(); await auth.signOut(); } catch (x) { error = explica(x); } pintaTodo(); return; }
    error = ''; pintaPanel();
    try { const g = new firebase.auth.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); await auth.signInWithPopup(g); } catch (x) { error = explica(x); pintaTodo(); }
  };
  $('donde').onclick = () => $('b-ajustes').click();
  let habiaCuenta = false; try { habiaCuenta = localStorage.getItem(RECUERDA) === '1'; } catch (e) { /* nada */ }
  if (claveSerie()) escucha();
  else if (habiaCuenta) { $('donde').textContent = 'Conectando con tu cuenta…'; prepara().catch(e => { error = explica(e); $('donde').textContent = 'Guardado en este aparato'; }); }
  return {
    sube, escucha, creaSerie, recuerda, cuenta: () => yo ? yo.uid : '',
    manda: () => Promise.race([manda(), new Promise(r => setTimeout(r, 2500))]),
    pinta() { if (!yo && !claveSerie()) error = ''; pintaPanel(); prepara().then(pintaPanel, e => { error = explica(e); pintaPanel(); }); }
  };
})();
