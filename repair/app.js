(() => {
  const bar = document.querySelector('.mbar'), hero = document.querySelector('.hero-actions');
  if ('IntersectionObserver' in window) new IntersectionObserver(([e]) => bar.classList.toggle('on', !e.isIntersecting && e.boundingClientRect.top < 0)).observe(hero); else bar.classList.add('on');
  const form = document.getElementById('form');
  const msg = document.getElementById('form-msg');
  const date = document.getElementById('f-date');
  const t = new Date(); t.setDate(t.getDate() + 1);
  date.min = t.toISOString().slice(0, 10);
  const fields = [['f-name', 'e-name'], ['f-tel', 'e-tel'], ['f-dev', 'e-dev'], ['f-date', 'e-date']];
  function check(id, eid) {
    const el = document.getElementById(id), er = document.getElementById(eid);
    const ok = el.checkValidity();
    el.setAttribute('aria-invalid', ok ? 'false' : 'true'); er.hidden = ok; return ok;
  }
  fields.forEach(([id, eid]) => document.getElementById(id).addEventListener('blur', () => check(id, eid)));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = fields.filter(([id, eid]) => !check(id, eid));
    if (bad.length) { document.getElementById(bad[0][0]).focus(); msg.hidden = true; return; }
    msg.hidden = false;
    msg.textContent = '這是示範網站，預約資料不會送出。正式版會把預約直接傳到店家的 LINE 官方帳號。';
  });
})();
