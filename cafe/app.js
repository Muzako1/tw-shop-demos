(() => {
  const en = {
    "skip": "Skip to main content",
    "nav.story": "About", "nav.menu": "Menu", "nav.visit": "Visit",
    "hero.t1": "The window café", "hero.t2": "down the lane",
    "hero.lede": "Lane 22, Wenzhou Street. A small roastery café with six seats at the window. Pour-over from NT$180, beans roasted every Tuesday.",
    "cta.line": "Book a window seat on LINE", "cta.menu": "See today's menu",
    "hero.hours": "Open from 10:00 Tuesday to Sunday, closed Mondays",
    "story.h": "A 1970s ground floor, turned into one long bar",
    "story.p1": "In 2019 we took over the ground floor of an old walk-up off Wenzhou Street. We kept the terrazzo floor and the green iron window grilles, and turned the living room into a seven-metre bar.",
    "story.p2": "There is no two-hour limit and no one hurrying you out. Sit by the window and tell us whether you feel like something bright or something sweet today.",
    "f1.t": "Seats", "f1.d": "6 at the window, 8 at the bar",
    "f2.t": "Roasting", "f2.d": "Tuesdays, 3 kg at a time",
    "f3.t": "On the shelf", "f3.d": "Ethiopia, Kenya, Alishan",
    "menu.h": "Menu",
    "menu.note": "Prices in New Taiwan dollars, tax included. One drink per guest. Oat milk +NT$20.",
    "m.pour": "Pour-over", "m.esp": "Espresso", "m.nocof": "Not coffee", "m.sweet": "Something sweet",
    "menu.pair": "After 2 pm, add any dessert to a drink and take NT$30 off.",
    "gal.h": "A day at the bar",
    "visit.h": "Visit and opening hours",
    "visit.addr": "Lane 22, Wenzhou St, Da'an District, Taipei 106",
    "visit.how": "8 minutes' walk from MRT Taipower Building, Exit 3. Look for the green window grilles.",
    "hours.cap": "Opening hours",
    "d.mon": "Monday", "closed": "Closed", "d.tf": "Tuesday to Friday", "d.ss": "Saturday and Sunday", "d.last": "Last orders",
    "cta.ig": "Today's cakes on Instagram",
    "visit.rule": "Window seats can be booked on LINE a day ahead and are held for 15 minutes. Bar seats are first come, first served.",
    "map.load": "Show Google Map", "map.open": "Open in Google Maps",
    "foot.demo": "Design concept. The café, address, menu and prices are fictional.", "foot.photo": "Photos:",
    "alt.window": "Afternoon window seat with a small round table, two stools and a plant",
    "alt.bar": "Pour-over gear on the bar and baristas at work",
    "alt.pour": "Pour-over coffee poured from a glass server into a white cup",
    "alt.counter": "Grinders and an espresso machine on a tiled counter",
    "alt.latte": "A barista holding a cup of latte art",
    "alt.drip": "A gooseneck kettle pouring into a dripper over a glass server",
    "alt.cake": "Pound cake and a hot drink on a wooden table",
    "alt.roaster": "A small coffee roaster in front of a red brick wall",
    "alt.lane": "A Taipei lane with a scooter passing"
  };
  const zh = {};
  const root = document.documentElement;
  const btn = document.getElementById('lang');
  const nodes = document.querySelectorAll('[data-i18n]');
  const alts = document.querySelectorAll('[data-i18n-alt]');
  nodes.forEach(n => zh[n.dataset.i18n] = n.textContent);
  alts.forEach(n => zh[n.dataset.i18nAlt] = n.alt);
  const meta = { zh: [document.title, 'zh-Hant-TW', 'EN', 'EN，切換為英文'], en: ['Sill Coffee | Pour-over café on Wenzhou Street, Taipei', 'en', '中文', '中文, switch to Chinese'] };
  function set(lang) {
    const d = lang === 'en' ? en : zh;
    nodes.forEach(n => { const v = d[n.dataset.i18n]; if (v) n.textContent = v; });
    alts.forEach(n => { const v = d[n.dataset.i18nAlt]; if (v) n.alt = v; });
    root.dataset.lang = lang; root.lang = meta[lang][1]; document.title = meta[lang][0];
    btn.textContent = meta[lang][2]; btn.setAttribute('aria-label', meta[lang][3]);
    try { localStorage.setItem('sill-lang', lang); } catch (e) {}
  }
  btn.addEventListener('click', () => set(root.dataset.lang === 'en' ? 'zh' : 'en'));
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem('sill-lang'); } catch (e) {}
  if ((q || saved) === 'en') set('en');

  const map = document.getElementById('map');
  document.getElementById('map-load').addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = 'https://www.google.com/maps?q=%E5%8F%B0%E5%8C%97%E5%B8%82%E5%A4%A7%E5%AE%89%E5%8D%80%E6%BA%AB%E5%B7%9E%E8%A1%97&output=embed&hl=' + (root.dataset.lang === 'en' ? 'en' : 'zh-TW');
    f.title = root.dataset.lang === 'en' ? 'Map of Wenzhou Street, Taipei' : '溫州街位置地圖';
    f.loading = 'lazy'; f.referrerPolicy = 'no-referrer-when-downgrade';
    map.prepend(f); map.classList.add('loaded'); f.focus();
  });
})();
