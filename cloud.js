// Cloud sync for the offline planner app (Firebase). Loads before the planner script.
// It gives the planner the same tiny db interface the Claude page has:
//   db.doc('days/2026-12-13').set(obj)   and   db.collection('days').onSnapshot(ok, bad)
// Data lives at users/{uid}/{collection}/{id}. Without a config or before sign-in, the planner saves on the phone only.
(() => {
  const cfg = window.FIREBASE_CONFIG;
  let give; const dbP = new Promise(r => { give = r; });
  window.claude = { use: n => n === 'db' ? dbP : Promise.reject(new Error('not in app')) };
  const C = window.PLANNER_CLOUD = { on: !!(cfg && window.firebase), user: null };
  if (!C.on) { give(null); return; }
  firebase.initializeApp(cfg);
  const auth = firebase.auth(), fs = firebase.firestore();
  const persist = fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});
  const tell = () => document.dispatchEvent(new Event('planner-auth'));
  let started = false;
  async function uploadLocal(base) {
    // first sign-in on this phone: send up whatever the cloud does not have yet
    let S; try { S = JSON.parse(localStorage.getItem('lifeplanner') || 'null'); } catch (e) {}
    if (!S) return;
    for (const c of Object.keys(S)) {
      const ids = Object.keys(S[c] || {}); if (!ids.length) continue;
      let have = new Set();
      try { have = new Set((await base.collection(c).get()).docs.map(d => d.id)); } catch (e) { return; }
      ids.filter(id => !have.has(id)).forEach(id => base.collection(c).doc(id).set(S[c][id]).catch(() => {}));
    }
  }
  auth.onAuthStateChanged(async u => {
    C.user = u; tell();
    if (!u || started) return; started = true;
    await persist;
    const base = fs.collection('users').doc(u.uid);
    if (!localStorage.getItem('lp-up-' + u.uid)) { await uploadLocal(base); try { localStorage.setItem('lp-up-' + u.uid, '1'); } catch (e) {} }
    give({
      // offline the write waits in the phone's queue; the planner must not wait for the server
      doc: p => { const i = p.indexOf('/'); const ref = base.collection(p.slice(0, i)).doc(p.slice(i + 1)); return { set: v => { ref.set(v).catch(e => console.warn(e)); return Promise.resolve(); } }; },
      collection: c => ({ onSnapshot: (ok, bad) => base.collection(c).onSnapshot(ok, bad) }),
    });
  });
  C.signIn = async () => {
    const p = new firebase.auth.GoogleAuthProvider();
    try { await auth.signInWithPopup(p); }
    catch (e) { if (/popup/.test(e.code || '')) await auth.signInWithRedirect(p); else throw e; }
  };
  C.signOut = () => auth.signOut().then(() => location.reload());
})();
