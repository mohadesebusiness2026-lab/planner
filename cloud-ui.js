// Sign-in row under the status line (app only)
(() => {
  const C = window.PLANNER_CLOUD, st = document.getElementById('status');
  if (!C || !C.on || !st) return;
  const box = document.createElement('div'); box.className = 'acct'; st.after(box);
  const draw = () => {
    box.textContent = '';
    if (C.user) {
      const s = document.createElement('span'); s.textContent = (navigator.onLine ? '☁️ همگام با ابر: ' : '📴 آفلاین؛ وقتی وصل شدی همگام می‌شه · ') + (C.user.email || ''); box.append(s);
      const b = document.createElement('button'); b.type = 'button'; b.className = 'lnk'; b.textContent = 'خروج'; b.onclick = () => { if (confirm('از حساب خارج بشی؟')) C.signOut(); }; box.append(b);
    } else {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'ib'; b.textContent = '☁️ ورود با گوگل برای ذخیره‌ی ابری';
      b.onclick = async () => { b.disabled = true; try { await C.signIn(); } catch (e) { alert(navigator.onLine ? 'ورود نشد: ' + (e.code || e.message) : 'برای ورود اینترنت لازمه.'); } b.disabled = false; };
      box.append(b);
    }
  };
  document.addEventListener('planner-auth', draw); addEventListener('online', draw); addEventListener('offline', draw); draw();
})();
