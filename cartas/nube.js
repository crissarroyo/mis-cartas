'use strict';
// Guardado en la cuenta de Google (Firebase). Es opcional: sin sesión, todo sigue en el aparato.
// Cada quien lee y escribe solo su propio documento: colecciones/{su cuenta}. Lo cuidan las reglas de la base.
window.nube = (() => {
  const CFG = { apiKey: 'AIzaSyDMAZbLlMrwwygPI-2m6fszxyJlyniF3zY', authDomain: 'mis-cartas-tcg.firebaseapp.com', projectId: 'mis-cartas-tcg', appId: '1:858897879188:web:dfe5c293a1a45bed522481' };
  const CDN = 'https://www.gstatic.com/firebasejs/10.14.1/', RECUERDA = 'mis-cartas-nube';
  let auth = null, db = null, yo = null, listo = null, corta = null, subeT = 0, subiendo = false, error = '', aldia = false;
  const pend = new Set();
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
    if (/permission-denied/.test(c)) return 'Tu cuenta entró, pero la base de datos no aceptó guardar. Tus marcas siguen en este aparato.';
    if (/network|unavailable/.test(c)) return 'Sin internet. En cuanto vuelva, se sube lo pendiente.';
    return 'No se pudo conectar con tu cuenta (' + (c || 'error') + ').';
  }
  function cambioCuenta(u) {
    if (corta) { corta(); corta = null; }
    yo = u; aldia = false;
    try { if (u) localStorage.setItem(RECUERDA, '1'); else localStorage.removeItem(RECUERDA); } catch (e) { /* nada */ }
    if (u) {
      error = ''; cambiaDueno(u.uid);
      corta = db.collection('colecciones').doc(u.uid).onSnapshot(s => {
        const remoto = limpia((s.data() || {}).cartas), nuevas = junta(remoto);
        if (nuevas.length) { guarda(); pinta(); }
        if (!s.metadata.fromCache) {
          const falta = Object.keys(E.cartas).filter(k => !remoto[k] || remoto[k].t < E.cartas[k].t);
          if (falta.length && !s.metadata.hasPendingWrites) sube(...falta); else if (!falta.length) aldia = true;
        }
        pintaTodo();
      }, e => { error = explica(e); pintaTodo(); });
    }
    pintaTodo();
  }
  function sube(...ks) {
    if (!yo) return;
    ks.forEach(k => pend.add(k)); aldia = false; pintaTodo();
    clearTimeout(subeT); subeT = setTimeout(manda, 600);
  }
  async function manda() {
    if (!yo || subiendo || !pend.size) return;
    subiendo = true; const ks = [...pend]; pend.clear();
    try {
      await db.collection('colecciones').doc(yo.uid).set({ v: 1, cartas: Object.fromEntries(ks.map(k => [k, E.cartas[k]])), actualizado: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
      error = ''; if (!pend.size) aldia = true;
    } catch (e) { ks.forEach(k => pend.add(k)); error = explica(e); }
    subiendo = false; pintaTodo();
    if (pend.size && !error) manda();
  }
  addEventListener('online', () => { if (pend.size) manda(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden' && pend.size) { clearTimeout(subeT); manda(); } });
  function pintaTodo() {
    document.getElementById('donde').textContent = !yo ? 'Se guarda en este aparato' : error ? 'Guardado aquí, pendiente en tu cuenta' : aldia ? 'Guardado en tu cuenta de Google' : 'Guardando en tu cuenta…';
    if (document.getElementById('ajustes').open) pintaPanel();
  }
  function pintaPanel() {
    const p = document.getElementById('j-nube');
    const h = yo
      ? `<h3>${error ? 'Pendiente de subir' : aldia ? 'Guardado en tu cuenta' : 'Guardando en tu cuenta…'}</h3><p>${esc(yo.email || yo.displayName || '')}</p>${error ? `<p class="mal">${esc(error)}</p>` : '<p>Entra con esta misma cuenta en otro aparato y ahí aparece tu colección.</p>'}<button type="button" class="linea" data-n="sale">Salir de la cuenta</button>`
      : `<h3>Guarda tu colección en tu cuenta de Google</h3><p>Así la ves en cualquier aparato y no se pierde si cambias de celular. Sin cuenta también funciona, pero solo aquí.</p>${error ? `<p class="mal">${esc(error)}</p>` : ''}<button type="button" class="boton" data-n="${auth ? 'entra' : 'otra'}"${auth || error ? '' : ' disabled'}>${auth ? 'Entrar con Google' : error ? 'Reintentar' : 'Preparando…'}</button>`;
    if (p.dataset.h !== h) { p.innerHTML = h; p.dataset.h = h; }
  }
  document.getElementById('j-nube').onclick = async e => {
    const b = e.target.closest('[data-n]'); if (!b) return;
    if (b.dataset.n === 'otra') { error = ''; pintaPanel(); prepara().then(pintaPanel, x => { error = explica(x); pintaPanel(); }); return; }
    if (b.dataset.n === 'sale') { try { if (pend.size) await manda(); await auth.signOut(); } catch (x) { error = explica(x); } pintaTodo(); return; }
    error = ''; pintaPanel();
    try { const g = new firebase.auth.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); await auth.signInWithPopup(g); } catch (x) { error = explica(x); pintaTodo(); }
  };
  document.getElementById('donde').onclick = () => document.getElementById('b-ajustes').click();
  let recuerda = false; try { recuerda = localStorage.getItem(RECUERDA) === '1'; } catch (e) { /* nada */ }
  if (recuerda) { document.getElementById('donde').textContent = 'Conectando con tu cuenta…'; prepara().catch(e => { error = explica(e); document.getElementById('donde').textContent = 'Guardado en este aparato'; }); }
  return {
    sube,
    pinta() { error = yo ? error : ''; pintaPanel(); prepara().then(pintaPanel, e => { error = explica(e); pintaPanel(); }); }
  };
})();
