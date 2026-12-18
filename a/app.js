/* DIE KLASSIK AGENTUR · Bewegung (scroll-gekoppelt nach dwell.au) */
(() => {
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = t => 1 - Math.pow(1 - t, 3);
  const fmt = n => Math.round(n).toLocaleString('de-DE');

  /* ---- Text zerlegen ---- */
  function splitChars(el) {
    if (el.dataset.done) return; el.dataset.done = 1;
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...n.textContent].forEach(c => {
            if (c === ' ') { frag.append(' '); return; }
            const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; s.setAttribute('aria-hidden', 'true'); frag.append(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
  }
  function splitWords(el) {
    const words = el.textContent.trim().split(/\s+/);
    el.setAttribute('aria-label', el.textContent.trim());
    el.innerHTML = words.map(w => `<span class="wd" aria-hidden="true">${w}</span>`).join(' ');
  }
  $$('[data-split=ch]').forEach(splitChars);
  $$('.scene p').forEach(splitWords);

  /* ---- Hero-Einlauf ---- */
  const hero = $('.hero');
  if (hero && !RM) {
    $$('.hero .ch').forEach((c, i) => c.animate(
      [{ opacity: 0, transform: 'translateY(.35em) scale(.9)' }, { opacity: 1, transform: 'none' }],
      { duration: 1100, delay: 250 + i * 38, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
    $$('.hero-card,.hero-sub,.hero-scroll,.hero .eyebrow').forEach((e, i) => e.animate(
      [{ opacity: 0, transform: (e.classList.contains('hero-card') ? 'translate(-50%,-46%) scale(.96)' : 'translateY(16px)') }, { opacity: 1 }],
      { duration: 1200, delay: 700 + i * 120, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
  }

  /* ---- Reveal + Zähler ---- */
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target; el.classList.add('in', 'on');
    if (el.dataset.count) countUp(el, 0, +el.dataset.count, 1600);
    io.unobserve(el);
  }), { rootMargin: '0px 0px -12% 0px' });
  $$('[data-reveal],[data-count],.drawing,.panel-h').forEach(e => io.observe(e));

  function countUp(el, from, to, dur = 1100) {
    if (RM) { el.textContent = fmt(to); return; }
    const t0 = performance.now();
    const step = t => { const k = ease(clamp((t - t0) / dur)); el.textContent = fmt(from + (to - from) * k); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* ---- Scroll-Schleife ---- */
  const stage = $('.stage'), scenes = stage ? $$('.scene', stage) : [];
  const steps = $('.steps');
  const sbThumb = $('.sb i');
  const dock = $('.dock');
  const foot = $('.foot');
  const hdr = $('.hdr');
  const par = $$('[data-speed]');
  const rings = $('.rings svg');
  let lastY = scrollY, vh = innerHeight;
  addEventListener('resize', () => { vh = innerHeight; tick(); });

  const secProg = el => { const r = el.getBoundingClientRect(); return clamp(-r.top / (r.height - vh)); };

  function tick() {
    const y = scrollY, max = document.documentElement.scrollHeight - vh;
    if (sbThumb) sbThumb.style.transform = `translateY(${(max > 0 ? y / max : 0) * vh * .92}px)`;
    if (hdr) hdr.classList.toggle('hide', y > lastY + 2 && y > vh * .6 && !document.body.classList.contains('menu-open'));
    if (y < lastY - 2) hdr && hdr.classList.remove('hide');
    lastY = y;
    if (dock && foot) dock.classList.toggle('away', foot.getBoundingClientRect().top < vh * .9);
    if (RM) { if (stage) scenes.forEach(s => { s.style.opacity = 1; }); return; }

    // Hero: Wörter driften mit eigenem Tempo, Bühne dunkelt ab
    if (hero) {
      const trk = $('.hero-track'), pin = trk ? trk.offsetHeight - vh : 0;
      const p = clamp((y - pin) / vh);
      $$('.hero .w').forEach((w, i) => { w.style.transform = `translate3d(0,${-p * vh * [.32, .18, .08][i % 3]}px,0)`; });
      const veil = $('.hero-veil'); if (veil && !hero.classList.contains('sub')) veil.style.opacity = (p * .95).toFixed(3);
      const media = $('.hero .frame-media'); if (media) media.style.transform = `translate3d(0,${p * vh * .14}px,0)`;
      const card = $('.hero-card'); if (card) card.style.transform = `translate(-50%,calc(-50% + ${-p * vh * .12}px)) scale(${1 - p * .06})`;
    }

    // Bühne: Szenen nacheinander, Wort für Wort
    if (stage) {
      const p = secProg(stage), n = scenes.length;
      scenes.forEach((s, i) => {
        const t = clamp(p * n - i);
        const last = i === n - 1;
        const fin = clamp((t - .06) / .12), fout = last ? 0 : clamp((t - .86) / .12);
        const o = (i === 0 ? clamp(t * 6 + .2) : fin) * (1 - fout);
        s.style.opacity = o.toFixed(3);
        s.classList.toggle('on', o > .5);
        const wds = $$('.wd', s);
        if (wds.length) { const lit = Math.floor(clamp((t - .08) / .5) * wds.length + .001); wds.forEach((w, k) => w.classList.toggle('lit', k < lit)); }
        const sp = $('.split', s);
        if (sp) {
          const e = ease(clamp((t - .05) / .4));
          const [a, , b] = sp.children;
          a.style.transform = `translate3d(${-(1 - e) * 14}vw,0,0)`; b.style.transform = `translate3d(${(1 - e) * 14}vw,0,0)`;
          a.style.opacity = b.style.opacity = e;
          sp.classList.toggle('on', e > .7);
          if (last) s.style.transform = `translate3d(0,${-clamp((t - .9) / .1) * 20}vh,0)`;
        }
      });
      if (rings) rings.style.transform = `rotate(${p * 140}deg)`;
    }

    // Leistungen: drei Zustände, gepinnt
    if (steps) {
      const p = secProg(steps), k = Math.min(2, Math.floor(p * 3 * .999 + .0001));
      if (steps.dataset.k != k) {
        steps.dataset.k = k;
        ['.steps-h h2', '.steps-card img', '.steps-copy>div', '.steps-dots i'].forEach(sel => $$(sel, steps).forEach((e, i) => e.classList.toggle('on', i === k)));
        const num = $('.steps-num', steps); if (num) num.textContent = `0${k + 1} / 03`;
      }
    }

    // Parallax
    par.forEach(el => {
      const r = el.parentElement.getBoundingClientRect();
      const c = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0,${c * +el.dataset.speed * 100}px,0)`;
    });
  }
  let raf = 0;
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; tick(); }); }, { passive: true });
  tick();
  if (steps) { const i = 0; ['.steps-h h2', '.steps-card img', '.steps-copy>div', '.steps-dots i'].forEach(sel => $$(sel, steps).forEach((e, j) => e.classList.toggle('on', j === i))); }

  /* ---- Menü ---- */
  const mb = $('.menu-btn'), menu = $('.menu');
  if (mb && menu) {
    const set = open => { document.body.classList.toggle('menu-open', open); mb.setAttribute('aria-expanded', open); menu.setAttribute('aria-hidden', !open); if (open) $('a', menu).focus(); };
    mb.addEventListener('click', () => set(!document.body.classList.contains('menu-open')));
    addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { set(false); mb.focus(); } });
    $$('a', menu).forEach(a => a.addEventListener('click', () => set(false)));
  }

  /* ---- Bestandskarte (Startseite) ---- */
  const gc = $('.gcard');
  if (gc) {
    const data = JSON.parse($('#cars-data').textContent);
    const tabs = $$('.tabs button', gc), imgs = $$('.gcard-img img', gc), price = $('.gcard-price b', gc);
    let cur = 0;
    const show = i => {
      if (i === cur) return;
      const d = data[i];
      tabs.forEach((t, k) => { t.setAttribute('aria-selected', k === i); t.tabIndex = k === i ? 0 : -1; });
      imgs.forEach((im, k) => im.classList.toggle('on', k === i));
      countUp(price, data[cur].price, d.price, 900);
      $('.gcard-name', gc).textContent = d.name;
      $('.gcard-meta', gc).innerHTML = d.meta.map(m => `<span class="mono">${m}</span>`).join('');
      const l = $('.gcard-link', gc); l.href = d.url; l.setAttribute('aria-label', `Exposé ${d.name}`);
      cur = i;
    };
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => show(i));
      t.addEventListener('keydown', e => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length; tabs[n].focus(); show(n); } });
    });
    let auto = RM ? 0 : setInterval(() => show((cur + 1) % data.length), 5200);
    gc.addEventListener('pointerenter', () => clearInterval(auto));
    gc.addEventListener('focusin', () => clearInterval(auto));
  }

  /* ---- Filter (Fahrzeuge) ---- */
  $$('.filters').forEach(f => {
    const bs = $$('button', f);
    bs.forEach(b => b.addEventListener('click', () => {
      bs.forEach(x => x.setAttribute('aria-pressed', x === b));
      const v = b.dataset.brand;
      // zur Klickzeit suchen: die Galerie legt beim Start Kopien der Karten an
      $$('.list .card').forEach(c => { c.hidden = !(v === 'alle' || c.dataset.brand === v); });
      // die Liste mit der Filterleiste bleibt immer stehen
      $$('.list').forEach(l => { const any = $$('.card:not([hidden])', l).length; l.hidden = !any && !$('.filters', l); });
    }));
  });

  /* ---- Akkordeon mit Höhe ---- */
  $$('.acc details').forEach(d => {
    const s = $('summary', d), a = $('.ans', d);
    s.addEventListener('click', e => {
      if (RM) return; e.preventDefault();
      if (d.open) {
        const h = a.offsetHeight;
        a.animate([{ height: h + 'px' }, { height: '0px' }], { duration: 360, easing: 'cubic-bezier(.45,0,.55,1)' }).onfinish = () => { d.open = false; };
      } else {
        d.open = true; const h = a.offsetHeight;
        a.animate([{ height: '0px' }, { height: h + 'px' }], { duration: 420, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  /* ---- Ziehen im Verkauft-Streifen ---- */
  $$('.strip').forEach(st => {
    let down = false, x0 = 0, s0 = 0, moved = 0;
    st.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; moved = 0; x0 = e.clientX; s0 = st.scrollLeft; st.classList.add('drag'); });
    addEventListener('pointermove', e => { if (!down) return; moved = Math.abs(e.clientX - x0); st.scrollLeft = s0 - (e.clientX - x0); });
    addEventListener('pointerup', () => { down = false; st.classList.remove('drag'); });
    st.addEventListener('click', e => { if (moved > 6) e.preventDefault(); }, true);
  });

  /* ---- Lightbox ---- */
  const gal = $$('.gallery button');
  if (gal.length) {
    const lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Bildergalerie');
    lb.innerHTML = '<img alt=""><button class="x glass mono" aria-label="Schließen">✕</button><button class="pv glass mono" aria-label="Vorheriges Bild">←</button><button class="nx glass mono" aria-label="Nächstes Bild">→</button><span class="cnt mono"></span>';
    document.body.append(lb);
    let i = 0, opener;
    const img = $('img', lb);
    const go = k => { i = (k + gal.length) % gal.length; const g = $('img', gal[i]); img.src = g.dataset.full || g.src; img.alt = g.alt; $('.cnt', lb).textContent = `${i + 1} / ${gal.length}`; };
    const close = () => { lb.classList.remove('open'); opener && opener.focus(); };
    gal.forEach((b, k) => b.addEventListener('click', () => { opener = b; go(k); lb.classList.add('open'); $('.x', lb).focus(); }));
    $('.x', lb).onclick = close; $('.pv', lb).onclick = () => go(i - 1); $('.nx', lb).onclick = () => go(i + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
    addEventListener('keydown', e => { if (!lb.classList.contains('open')) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowRight') go(i + 1); if (e.key === 'ArrowLeft') go(i - 1); });
  }

  /* ---- Uhr Münster ---- */
  const clk = $('[data-clock]');
  if (clk) { const f = new Intl.DateTimeFormat('de-DE', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Berlin' }); const u = () => { clk.textContent = f.format(new Date()); }; u(); setInterval(u, 15000); }
})();

// Hero-Bildfolge: Der Hero bleibt stehen, jedes Scrollstück zieht das nächste Bild von unten herein
(() => {
  const d = document, r = d.querySelector('[data-reel]'); if (!r) return;
  const track = r.closest('.hero-track'), S = [...r.querySelectorAll('.reel-s')], n = S.length, ui = d.querySelector('.reel-ui');
  if (!track || !ui || n < 2) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { track.classList.add('static'); ui.hidden = true; return; }
  const bars = [...ui.querySelectorAll('.reel-bars i')], num = ui.querySelector('.reel-num'), cap = ui.querySelector('.reel-cap');
  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const load = s => { const im = s.querySelector('img'); if (im.dataset.src) { im.src = im.dataset.src; im.removeAttribute('data-src'); } };
  const pad = x => String(x).padStart(2, '0');
  let last = -1, queued = false;
  const upd = () => {
    queued = false;
    const hero = track.firstElementChild, top = parseFloat(getComputedStyle(hero).top) || 0;
    const len = track.offsetHeight - hero.offsetHeight;
    const f = clamp((top - track.getBoundingClientRect().top) / Math.max(len, 1)) * (n - 1);
    for (let i = 1; i < n; i++) {
      const s = S[i], t = ease(clamp((f - (i - 1) - .12) / .76));
      if (f > i - 1.6) load(s);
      s.style.clipPath = `inset(${((1 - t) * 100).toFixed(2)}% 0 0 0)`;
      s.firstElementChild.style.transform = `translate3d(0,${(-(1 - t) * 18).toFixed(2)}%,0) scale(${(1.16 - .16 * t).toFixed(4)})`;
      // das verdeckte Bild sinkt leicht zurück
      const prev = S[i - 1];
      prev.style.transform = `scale(${(1 - .07 * t).toFixed(4)})`;
      prev.style.filter = t > 0 && t < 1 ? `brightness(${(1 - .45 * t).toFixed(3)})` : '';
    }
    const k = Math.min(n - 1, Math.round(f));
    bars.forEach((b, i) => b.style.setProperty('--f', i === 0 ? 1 : clamp((f - (i - 1) - .12) / .76).toFixed(3)));
    if (k !== last) {
      last = k; num.textContent = pad(k + 1) + ' / ' + pad(n);
      const c = S[k].dataset.cap; cap.hidden = !c;
      if (c) { cap.textContent = c; cap.href = S[k].dataset.href; }
    }
  };
  const req = () => { if (!queued) { queued = true; requestAnimationFrame(upd); } };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', req);
  addEventListener('load', () => load(S[1]));
  upd();
})();

// Fahrzeug-Galerie zum Wischen. Prinzip und Erfahrungswerte aus der Team-Galerie von REHAB FIVE (r5-live/js/team.js):
// die Mitte steht gerade, hell und beschriftet, nach außen kippen die Karten weg. Gemessen wird in Layout-Koordinaten
// (offsetLeft), weil die gedrehten Karten keine brauchbaren Kanten liefern.
(() => {
  const flach = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-cf]').forEach(cf => {
    const rail = cf.querySelector('.cf-rail'), bar = cf.querySelector('.cf-bar i');
    const prevB = cf.querySelector('.cf-prev'), nextB = cf.querySelector('.cf-next');
    const karten = [...rail.children], N = karten.length;
    if (!N) return;

    // Rundlauf: drei Sätze, die echten Karten bleiben der mittlere (nur sie tragen Fokus und Vorlesereihenfolge)
    const klonsatz = () => {
      const f = document.createDocumentFragment();
      karten.forEach(k => {
        const c = k.cloneNode(true);
        c.dataset.klon = '1'; c.setAttribute('aria-hidden', 'true');
        c.querySelectorAll('a,button').forEach(a => { a.tabIndex = -1; });
        f.appendChild(c);
      });
      return f;
    };
    rail.insertBefore(klonsatz(), karten[0]);
    rail.appendChild(klonsatz());
    const alle = [...rail.children];

    let satz = 0, loop = false, knapp = false;
    const offen = () => alle.filter(k => !k.hidden && (loop || !k.dataset.klon));
    const echt = () => karten.filter(k => !k.hidden);
    const messSatz = () => {
      const j = karten.findIndex(k => !k.hidden);
      satz = j < 0 ? 0 : alle[N + j].offsetLeft - alle[j].offsetLeft;
    };
    // Zwei verschieden weite Fenster: die Pfeile holen ihr Ziel ins enge zurück, die Nachführung beim Scrollen greift
    // erst außerhalb des weiten. Mit nur einem Fenster schoben sich beide gegenseitig zurück (team.js, 05.10.2026).
    const ENG = 0.5, WEIT = 0.25;
    const versetze = () => {
      if (!loop || !satz) return 0;
      const d = rail.scrollLeft < satz * WEIT ? satz : rail.scrollLeft > satz * (2 - WEIT) ? -satz : 0;
      if (d) rail.scrollLeft += d;
      return d;
    };

    // Passt die Auswahl ins Bild? Dann keine Reihe: alle gerade nebeneinander, ohne Pfeile.
    const platzbedarf = () => {
      const s = echt(); if (!s.length) return 0;
      const g = parseFloat(getComputedStyle(rail).columnGap) || 0;
      return s.reduce((a, k) => a + k.offsetWidth, 0) + g * (s.length - 1);
    };
    const modus = () => {
      const n = echt().length;
      const passt = platzbedarf() <= rail.getBoundingClientRect().width - 48;
      const art = passt ? 'gruppe' : (n && n <= 3 && innerWidth < 700 ? 'stapel' : 'reihe');
      knapp = art !== 'reihe';
      rail.dataset.modus = art; cf.dataset.modus = art;
      if (knapp) { loop = false; satz = 0; rail.dataset.loop = '0'; }
      else {
        rail.dataset.loop = '1'; messSatz();
        loop = satz > rail.clientWidth;
        if (!loop) { satz = 0; rail.dataset.loop = '0'; }
      }
      return knapp;
    };

    const mess = () => {
      if (knapp) return;
      if (loop && satz) {
        const p = (((rail.scrollLeft - satz) % satz) + satz) % satz;
        bar.style.transform = `scaleX(${(p / satz).toFixed(4)})`;
        prevB.disabled = nextB.disabled = false;
        return;
      }
      const rest = rail.scrollWidth - rail.clientWidth;
      bar.style.transform = `scaleX(${rest > 0 ? rail.scrollLeft / rest : 1})`;
      prevB.disabled = rail.scrollLeft < 4; nextB.disabled = rail.scrollLeft > rest - 4;
    };
    const schritt = () => { const s = offen(); return s[1] ? s[1].offsetLeft - s[0].offsetLeft : (s[0]?.offsetWidth || 300); };

    const zuruecksetzen = k => {
      k.classList.remove('is-mitte');
      const d = k.firstElementChild; if (d) { d.style.transform = ''; d.style.filter = ''; }
      k.style.zIndex = '';
    };
    const raum = () => {
      alle.forEach(k => { if (k.hidden) zuruecksetzen(k); });
      if (knapp) { offen().forEach(k => { zuruecksetzen(k); k.classList.add('is-mitte'); }); return; }
      const blick = rail.scrollLeft + rail.clientWidth / 2, raster = schritt();
      offen().forEach(k => {
        const t = Math.max(-2.4, Math.min(2.4, (k.offsetLeft + k.offsetWidth / 2 - blick) / raster));
        const weg = Math.abs(t);
        k.classList.toggle('is-mitte', weg < 0.35);
        if (flach) return;
        const d = k.firstElementChild;
        // Zug nach innen im Quadrat, Größe linear: so bleiben die sichtbaren Kanten aneinander
        d.style.transform = `perspective(1500px) translateX(${(-t * weg * raster * 0.135).toFixed(1)}px) translateZ(${(-weg * 120).toFixed(1)}px) rotateY(${(-t * 17).toFixed(2)}deg) scale(${(1 - weg * 0.19).toFixed(3)})`;
        d.style.filter = `brightness(${(1 - weg * 0.21).toFixed(3)}) saturate(${Math.max(0, 1 - weg * 0.48).toFixed(3)})`;
        k.style.zIndex = String(40 - Math.round(weg * 8));
      });
    };

    // Startpunkt: erste Fahrzeugkarte in der Mitte, links davon liegt im Rundlauf schon der vorige Satz
    const anfang = () => {
      if (modus()) { rail.scrollLeft = 0; return; }
      const s = offen(); if (!s.length) return;
      if (loop) { const z = echt()[0]; if (z) rail.scrollLeft = z.offsetLeft + z.offsetWidth / 2 - rail.clientWidth / 2; return; }
      const raster = schritt(), platz = Math.max(0, Math.floor((rail.clientWidth / raster - 1) / 2));
      const z = s[Math.min(platz, s.length - 1)];
      rail.scrollLeft = z.offsetLeft + z.offsetWidth / 2 - rail.clientWidth / 2;
    };

    let angefordert = false, zieht = false, startX = 0, startL = 0, weit = false;
    const zeichne = () => { angefordert = false; modus(); mess(); raum(); };
    const anfordern = () => { if (!angefordert) { angefordert = true; requestAnimationFrame(zeichne); } };
    rail.addEventListener('scroll', () => { const d = versetze(); if (d) startL += d; anfordern(); }, { passive: true });
    addEventListener('resize', anfordern);

    // Pfeile: absolutes Ziel über die Kartenmitte, damit auch ein unterbrochener Doppelklick auf einer Karte landet
    const ruecke = d => {
      const s = offen(); if (!s.length) return;
      const ziel = rail.scrollLeft + rail.clientWidth / 2 + d * schritt();
      let z = s[0], best = Infinity;
      for (const k of s) { const ab = Math.abs(k.offsetLeft + k.offsetWidth / 2 - ziel); if (ab < best) { best = ab; z = k; } }
      let links = z.offsetLeft + z.offsetWidth / 2 - rail.clientWidth / 2;
      if (loop && satz) {
        while (links < satz * ENG) { rail.scrollLeft += satz; links += satz; }
        while (links > satz * (2 - ENG)) { rail.scrollLeft -= satz; links -= satz; }
      }
      rail.scrollTo({ left: links, behavior: flach ? 'auto' : 'smooth' });
    };
    prevB.addEventListener('click', () => ruecke(-1));
    nextB.addEventListener('click', () => ruecke(1));
    rail.addEventListener('keydown', e => {
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!d) return;
      e.preventDefault(); ruecke(d);
    });

    // Ziehen mit der Maus. Touch kann der Browser selbst. Kein setPointerCapture (sonst kommt der Klick nie an).
    rail.addEventListener('dragstart', e => e.preventDefault());
    rail.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || knapp) return;
      zieht = true; weit = false; startX = e.clientX; startL = rail.scrollLeft;
      rail.classList.add('is-zieht');
    });
    addEventListener('pointermove', e => {
      if (!zieht) return;
      const d = e.clientX - startX;
      if (Math.abs(d) > 4) weit = true;
      if (weit) { e.preventDefault(); rail.scrollLeft = startL - d; }
    });
    addEventListener('pointerup', () => {
      if (!zieht) return;
      zieht = false; rail.classList.remove('is-zieht');
      setTimeout(() => { weit = false; }, 0);
    });
    // Nach einem Zug kein Klick. Ein Klick auf eine Seitenkarte holt sie erst in die Mitte, statt gleich das Exposé zu öffnen.
    rail.addEventListener('click', e => {
      if (weit) { e.preventDefault(); e.stopPropagation(); return; }
      const k = e.target.closest('.card');
      if (!k || knapp || k.classList.contains('is-mitte')) return;
      e.preventDefault();
      const links = k.offsetLeft + k.offsetWidth / 2 - rail.clientWidth / 2;
      rail.scrollTo({ left: links, behavior: flach ? 'auto' : 'smooth' });
    }, true);

    // Markenfilter blendet Karten aus: danach neu einrichten
    let neu = 0;
    new MutationObserver(() => { cancelAnimationFrame(neu); neu = requestAnimationFrame(() => { anfang(); zeichne(); }); })
      .observe(cf, { subtree: true, attributes: true, attributeFilter: ['hidden'] });

    zeichne(); anfang(); zeichne();
    addEventListener('load', () => { anfang(); zeichne(); });
  });
})();
