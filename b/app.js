(() => {
  const d = document, b = d.body;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Kopf verkleinern beim Scrollen
  const hdr = d.querySelector('.hdr');
  // Parallax-Elemente
  const par = [...d.querySelectorAll('[data-speed]')];
  let ticking = false;
  const tick = () => {
    ticking = false;
    const y = scrollY, h = innerHeight;
    hdr && hdr.classList.toggle('small', y > 60);
    if (reduce) return;
    for (const el of par) {
      const host = el.closest('.wide,.split-r,.band,.masonry') || el;
      const r = host.getBoundingClientRect();
      if (r.bottom < -200 || r.top > h + 200) continue;
      const c = (r.top + r.height / 2 - h / 2) / h; // -1..1 um die Mitte
      const sp = parseFloat(el.dataset.speed) || 0;
      el.style.transform = `translate3d(0,${(c * sp * -100).toFixed(2)}%,0)`;
    }
  };
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
  addEventListener('resize', tick);
  tick();

  // Einblenden
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
  }), { rootMargin: '0px 0px -8% 0px' });
  d.querySelectorAll('[data-reveal]').forEach((el, i) => {
    el.style.transitionDelay = (el.closest('.feats,.cards') ? (i % 3) * 0.08 : 0) + 's';
    io.observe(el);
  });

  // Menü
  const burger = d.querySelector('.burger'), menu = d.getElementById('menu');
  const setMenu = open => {
    b.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
    menu.setAttribute('aria-hidden', !open);
  };
  burger && burger.addEventListener('click', () => setMenu(!b.classList.contains('menu-open')));
  menu && menu.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && b.classList.contains('menu-open')) setMenu(false); });

  // Leistungs-Slider
  const track = d.querySelector('.svc-track');
  d.querySelectorAll('.svc-nav .sq').forEach(btn => btn.addEventListener('click', () => {
    const card = track.querySelector('.svc');
    track.scrollBy({ left: (card.offsetWidth + 20) * +btn.dataset.dir, behavior: reduce ? 'auto' : 'smooth' });
  }));

  // Leistungskarten: Kreis-Öffnung am Eintrittspunkt, Neigung zur Maus
  if (matchMedia('(hover: hover)').matches && !reduce) d.querySelectorAll('.svc').forEach(c => {
    const pos = ev => { const r = c.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height]; };
    const lim = v => Math.max(0, Math.min(1, v));
    const origin = (x, y) => { c.style.setProperty('--mx', (lim(x) * 100).toFixed(1) + '%'); c.style.setProperty('--my', (lim(y) * 100).toFixed(1) + '%'); };
    // Startpunkt ohne Animation setzen, dann erst öffnen: sonst wandert der Kreis aus der Mitte
    const snapTo = (x, y) => { c.classList.add('snap'); origin(x, y); void c.offsetWidth; c.classList.remove('snap'); };
    c.addEventListener('pointerenter', ev => { const [x, y] = pos(ev); snapTo(x, y); c.classList.add('open', 'is-hot'); });
    c.addEventListener('pointermove', ev => {
      const [x, y] = pos(ev);
      c.style.setProperty('--ry', ((x - .5) * 8).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((.5 - y) * 6).toFixed(2) + 'deg');
    });
    c.addEventListener('pointerleave', ev => {
      const [x, y] = pos(ev); snapTo(x, y); c.classList.remove('open', 'is-hot');
      c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg');
    });
  });

  // Markenfilter
  const fb = [...d.querySelectorAll('.filters button')];
  fb.forEach(btn => btn.addEventListener('click', () => {
    const v = btn.dataset.brand;
    fb.forEach(x => x.setAttribute('aria-pressed', x === btn));
    d.querySelectorAll('.list').forEach(list => {
      let n = 0;
      list.querySelectorAll('.card').forEach(c => { const on = v === 'alle' || c.dataset.brand === v; c.hidden = !on; n += on; });
      list.hidden = !n && !list.querySelector('.filters');
    });
  }));

  // Akkordeon mit Höhe
  d.querySelectorAll('.acc details').forEach(det => {
    const sum = det.querySelector('summary'), ans = det.querySelector('.ans');
    sum.addEventListener('click', e => {
      if (reduce) return;
      e.preventDefault();
      if (det.open) {
        ans.animate([{ height: ans.offsetHeight + 'px' }, { height: '0px' }], { duration: 380, easing: 'cubic-bezier(.45,.05,.25,1)' }).onfinish = () => det.open = false;
      } else {
        det.open = true;
        ans.animate([{ height: '0px' }, { height: ans.offsetHeight + 'px' }], { duration: 420, easing: 'cubic-bezier(.45,.05,.25,1)' });
      }
    });
  });

  // Lightbox
  const gal = [...d.querySelectorAll('.gallery img')];
  let lb, im, k = 0, last;
  const show = i => { k = (i + gal.length) % gal.length; im.src = gal[k].dataset.full || gal[k].src; im.alt = gal[k].alt; };
  const close = () => { lb.classList.remove('on'); last && last.focus(); };
  const build = () => {
    lb = d.createElement('div');
    lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', 'Bildansicht');
    lb.innerHTML = '<img alt="" width="1600" height="1067"><button class="x" aria-label="Schließen">×</button><button class="pv" aria-label="Vorheriges Bild">‹</button><button class="nx" aria-label="Nächstes Bild">›</button>';
    b.append(lb); im = lb.querySelector('img');
    lb.querySelector('.x').onclick = close;
    lb.querySelector('.pv').onclick = () => show(k - 1);
    lb.querySelector('.nx').onclick = () => show(k + 1);
    lb.addEventListener('click', e => { if (e.target === lb) close(); });
  };
  gal.forEach((g, i) => g.parentElement.addEventListener('click', () => {
    if (!lb) build();
    last = g.parentElement; show(i); requestAnimationFrame(() => lb.classList.add('on')); lb.querySelector('.x').focus();
  }));
  addEventListener('keydown', e => {
    if (!lb || !lb.classList.contains('on')) return;
    if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') show(k - 1); if (e.key === 'ArrowRight') show(k + 1);
  });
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
