/* ==========================================================================
   Banderas Publicitarias Express — script.js
   Un solo bucle rAF compartido · todo con respaldo (el contenido es visible
   por defecto; los efectos solo lo mejoran).
   ========================================================================== */

/* Único lugar donde vive el número de WhatsApp (lada 52 + 10 dígitos). */
const WHATSAPP_NUMBER = "528447001236";

(() => {
  'use strict';

  /* ---------- Utilidades ---------- */
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeIO = t => (t < .5 ? 8 * t ** 4 : 1 - Math.pow(-2 * t + 2, 4) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const root = document.documentElement;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(pointer: fine)').matches;
  const hasAnime = () => typeof window.anime === 'function';

  let vw = innerWidth, vh = innerHeight, y = scrollY, lastY = -1, dirty = true;
  const scrollMods = [];
  const animMods = [];

  const waUrl = msg => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`;
  const hasWA = Boolean(WHATSAPP_NUMBER && WHATSAPP_NUMBER.trim());

  /* ---------- WhatsApp: enlaces y respaldo si no hay número ---------- */
  function initWA() {
    if (!hasWA) {
      root.classList.add('no-wa');
      const f = $('#contactForm');
      if (f) {
        const btn = $('#fSend'); if (btn) btn.hidden = true;
        const m = $('.micro', f); if (m) m.textContent = 'Muy pronto podrás escribirnos desde aquí.';
      }
      return;
    }
    $$('[data-wa]').forEach(a => {
      a.setAttribute('href', waUrl(a.getAttribute('data-wa')));
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener');
    });
    const bub = $('#waBubble');
    if (bub) {
      setTimeout(() => { bub.classList.add('show'); setTimeout(() => bub.classList.remove('show'), 6500); }, 6000);
    }
  }

  /* ---------- Cargador «Izando bandera» ---------- */
  function runLoader(done) {
    const L = $('#loader');
    if (!L) { done(); return; }
    const cnt = $('#ldCount'), rise = $('#ldRise'), mark = $('#ldMark');
    L.classList.add('ld-js');
    const dur = reduce ? 300 : 1700;
    const t0 = performance.now();
    let finished = false;
    const finish = () => {
      if (finished) return; finished = true;
      L.classList.add('open');
      setTimeout(() => { L.classList.add('gone'); root.classList.remove('is-loading'); done(); }, 520);
    };
    const step = now => {
      const k = clamp((now - t0) / dur);
      const e = reduce ? k : easeIO(k);
      if (rise) rise.style.transform = `translateY(${(1 - e) * 100}%)`;
      if (mark) mark.style.bottom = `calc(${e * 100}% - ${e * 12}px)`;
      if (cnt) cnt.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (k < 1) requestAnimationFrame(step); else finish();
    };
    requestAnimationFrame(step);
    setTimeout(finish, 2100); // respaldo si rAF se pausa
  }

  /* ---------- Hero: entrada por letras ---------- */
  let heroChars = [];
  function splitTitle() {
    const h = $('#heroTitle');
    if (!h) return;
    (function walk(node) {
      Array.from(node.childNodes).forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
            Array.from(tok).forEach(c => { const s = document.createElement('span'); s.className = 'ch'; s.textContent = c; w.appendChild(s); heroChars.push(s); });
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('swoosh')) walk(n);
      });
    })(h);
    if (!reduce) heroChars.forEach(c => { c.style.opacity = '0'; });
  }
  function heroIn() {
    root.classList.add('hero-in');
    if (reduce || !heroChars.length) { heroChars.forEach(c => { c.style.opacity = ''; }); return; }
    if (hasAnime()) {
      window.anime({ targets: heroChars, translateY: [60, 0], opacity: [0, 1], delay: window.anime.stagger(28), duration: 900, easing: 'easeOutExpo' });
    } else {
      heroChars.forEach((c, i) => { c.style.transition = `opacity .6s ${i * 28}ms, transform .6s ${i * 28}ms`; c.style.opacity = '1'; });
    }
    setTimeout(() => heroChars.forEach(c => { c.style.opacity = '1'; c.style.transform = 'none'; }), 3500);
  }

  /* ---------- Revelado: IntersectionObserver + respaldo por geometría ---------- */
  const pending = new Set();
  function startCount(el) {
    const target = parseFloat(el.dataset.count), suf = el.dataset.suf || '';
    if (reduce || isNaN(target)) { el.textContent = target + suf; return; }
    const o = { v: 0 };
    if (hasAnime()) {
      window.anime({ targets: o, v: target, duration: 1600, easing: 'easeOutExpo', round: 1, update: () => { el.textContent = Math.round(o.v) + suf; }, complete: () => { el.textContent = target + suf; } });
    } else {
      const t0 = performance.now();
      const f = n => { const k = clamp((n - t0) / 1400); el.textContent = Math.round(target * easeOut(k)) + suf; if (k < 1) requestAnimationFrame(f); };
      requestAnimationFrame(f);
    }
  }
  function reveal(el) {
    if (!pending.has(el)) return;
    pending.delete(el);
    el.classList.add('in');
    $$('[data-count]', el).forEach(startCount);
  }
  function revealGeo() {
    pending.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.top < vh * 0.92 && r.bottom > 0) reveal(el);
    });
  }
  function initReveal() {
    const els = $$('[data-reveal]');
    els.forEach(el => { if (el.dataset.delay) el.style.setProperty('--d', el.dataset.delay); });
    if (reduce) { els.forEach(el => { pending.add(el); reveal(el); }); $$('[data-count]').forEach(startCount); return; }
    els.forEach(el => pending.add(el));
    // El mapa y las tarjetas con SVG también cuelgan del mismo mecanismo.
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(en => { if (en.isIntersecting) { reveal(en.target); io.unobserve(en.target); } });
      }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
      els.forEach(el => io.observe(el));
    }
    let ticking = false;
    const onMove = () => { if (ticking) return; ticking = true; requestAnimationFrame(() => { ticking = false; revealGeo(); }); };
    addEventListener('scroll', onMove, { passive: true });
    addEventListener('resize', onMove);
    addEventListener('load', () => setTimeout(revealGeo, 2000));
    setTimeout(revealGeo, 2000);
    setTimeout(revealGeo, 4500);
  }

  /* ---------- Navegación, menú y progreso ---------- */
  const hdr = $('#hdr');
  function initNav() {
    const btn = $('#menuBtn'), menu = $('#menu');
    const setMenu = open => {
      root.classList.toggle('menu-open', open);
      if (btn) { btn.setAttribute('aria-expanded', String(open)); btn.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú'); }
      if (menu) menu.setAttribute('aria-hidden', String(!open));
    };
    if (btn) btn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
    $$('a', menu || document).forEach(a => a.addEventListener('click', () => setMenu(false)));
    addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });
    addEventListener('resize', () => { if (innerWidth >= 900) setMenu(false); });

    const links = $$('.nav-d a');
    const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
    const bar = $('#progBar'), pole = $('#poleFlag');
    let poleH = 0, celebrated = false;
    scrollMods.push(() => {
      if (hdr) hdr.classList.toggle('scrolled', y > 40);
      const max = Math.max(1, root.scrollHeight - vh);
      const pr = clamp(y / max);
      if (bar) bar.style.transform = `scaleX(${pr})`;
      if (pole && innerWidth >= 1100) {
        if (!poleH) poleH = pole.parentElement.getBoundingClientRect().height;
        pole.style.transform = `translateY(${-pr * (poleH - 48)}px)`;
        if (pr > .995 && !celebrated) { celebrated = true; const r = pole.getBoundingClientRect(); burst(r.left, r.top, 36); }
        if (pr < .9) celebrated = false;
      }
      let act = -1;
      secs.forEach((s, i) => { const r = s.getBoundingClientRect(); if (r.top < vh * .45 && r.bottom > vh * .3) act = i; });
      links.forEach((a, i) => a.classList.toggle('act', i === act));
    });
    addEventListener('resize', () => { poleH = 0; });
    const up = $('#upBtn');
    if (up) up.addEventListener('click', e => { e.preventDefault(); scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }); });
  }

  /* ---------- Confeti de banderines (canvas) ---------- */
  const cv = $('#confetti');
  const cx = cv ? cv.getContext('2d') : null;
  let parts = [];
  function sizeConfetti() { if (!cv) return; cv.width = innerWidth; cv.height = innerHeight; }
  function burst(x, yy, n) {
    if (!cx || reduce) return;
    const cols = ['#E3162A', '#FFC914', '#2F8CE6', '#D81B8C', '#fff'];
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 7;
      parts.push({ x, y: yy, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 5, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], s: 8 + Math.random() * 8, life: 1 });
    }
  }
  animMods.push((t, dt) => {
    if (!cx) return;
    if (!parts.length) { if (cv.dataset.on) { cx.clearRect(0, 0, cv.width, cv.height); cv.dataset.on = ''; } return; }
    cv.dataset.on = '1';
    cx.clearRect(0, 0, cv.width, cv.height);
    const k = dt / 16;
    parts = parts.filter(p => p.life > 0 && p.y < cv.height + 40);
    parts.forEach(p => {
      p.vy += .22 * k; p.x += p.vx * k; p.y += p.vy * k; p.vx *= .99; p.r += p.vr * k; p.life -= .006 * k;
      cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.globalAlpha = Math.max(0, p.life); cx.fillStyle = p.c;
      cx.beginPath(); cx.moveTo(0, -p.s / 2); cx.lineTo(p.s * .7, 0); cx.lineTo(0, p.s / 2); cx.closePath(); cx.fill();
      cx.restore();
    });
  });

  /* ---------- Hero: parallax, viento y ondulación real ---------- */
  function initHero() {
    const hero = $('#inicio'), scene = $('#scene');
    if (!hero || !scene) return;
    if (!reduce && innerWidth >= 900) hero.classList.add('fx');
    const layers = $$('.layer[data-depth]', scene);
    let tx = 0, ty = 0, px = 0, py = 0, usePointer = false, visible = true;
    scene.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      usePointer = true;
      const r = scene.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - .5) * 2;
      ty = ((e.clientY - r.top) / r.height - .5) * 2;
    });
    scene.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

    const turb = $('#waveTurb');
    let frame = 0;

    // Canvas de viento
    const c = $('#wind');
    const ctx = c && !reduce ? c.getContext('2d') : null;
    let W = 0, H = 0, streaks = [], pennants = [];
    function sizeWind() {
      if (!ctx) return;
      const r = c.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2);
      W = r.width; H = r.height; c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      streaks = Array.from({ length: 40 }, () => ({ x: Math.random() * W, y: Math.random() * H * .8, len: 40 + Math.random() * 90, v: 30 + Math.random() * 80, amp: 2 + Math.random() * 6, ph: Math.random() * 6, a: .15 + Math.random() * .35, blue: Math.random() > .5 }));
      pennants = Array.from({ length: 14 }, (_, i) => ({ x: Math.random() * W, y: H * (.08 + Math.random() * .6), v: 18 + Math.random() * 26, amp: 10 + Math.random() * 18, ph: Math.random() * 6, s: 9 + Math.random() * 8, c: ['#E3162A', '#FFC914', '#2F8CE6'][i % 3], r: Math.random() * 6 }));
    }
    sizeWind();
    addEventListener('resize', sizeWind);
    if ('IntersectionObserver' in window) new IntersectionObserver(en => { visible = en[0].isIntersecting; }).observe(hero);

    animMods.push((t, dt) => {
      if (!visible) return;
      // Parallax (puntero o oscilación automática en táctil)
      if (!usePointer) { tx = Math.sin(t / 2200) * .8; ty = Math.cos(t / 3100) * .5; }
      px = lerp(px, tx, .06); py = lerp(py, ty, .06);
      const prog = clamp(y / vh);
      layers.forEach(l => {
        const d = parseFloat(l.dataset.depth) || 0;
        let s = '';
        const sc = l.dataset.scale ? 1 + .12 * prog : 1;
        s = `translate3d(${(px * d * 26).toFixed(2)}px,${(py * d * 14 - y * d * .12).toFixed(2)}px,0)` + (sc !== 1 ? ` scale(${sc.toFixed(3)})` : '');
        l.style.transform = s;
      });
      // Ondulación de la tela (solo escritorio con filtro SVG)
      if (turb && hero.classList.contains('fx') && (frame++ % 2 === 0)) {
        const f = .008 + Math.sin(t / 1400) * .003, g = .02 + Math.cos(t / 1900) * .006;
        turb.setAttribute('baseFrequency', `${f.toFixed(4)} ${g.toFixed(4)}`);
      }
      if (!ctx) return;
      ctx.clearRect(0, 0, W, H);
      const k = dt / 1000;
      ctx.lineWidth = 1.2; ctx.lineCap = 'round';
      streaks.forEach(s => {
        s.x += s.v * k; if (s.x - s.len > W) { s.x = -20; s.y = Math.random() * H * .8; }
        ctx.strokeStyle = s.blue ? `rgba(47,140,230,${s.a})` : `rgba(255,255,255,${s.a + .2})`;
        ctx.beginPath();
        for (let i = 0; i <= s.len; i += 6) {
          const xx = s.x - s.len + i, yy = s.y + Math.sin((xx) * .03 + s.ph + t * .002) * s.amp;
          i ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
        }
        ctx.stroke();
      });
      pennants.forEach(p => {
        p.x += p.v * k; if (p.x > W + 20) { p.x = -20; p.y = H * (.08 + Math.random() * .6); }
        const yy = p.y + Math.sin(p.x * .02 + p.ph + t * .0015) * p.amp;
        ctx.save(); ctx.translate(p.x, yy); ctx.rotate(Math.sin(t * .003 + p.ph) * .5 + p.r * .1); ctx.fillStyle = p.c; ctx.globalAlpha = .85;
        ctx.beginPath(); ctx.moveTo(0, -p.s / 2); ctx.lineTo(p.s, 0); ctx.lineTo(0, p.s / 2); ctx.closePath(); ctx.fill(); ctx.restore();
      });
    });
  }

  /* ---------- Medición de secciones ---------- */
  const M = {};
  const absTop = el => el.getBoundingClientRect().top + scrollY;
  let catPinned = false, catMax = 0;
  function measure() {
    vw = innerWidth; vh = innerHeight;
    const cat = $('#catalogo'), track = $('#catTrack');
    if (cat && track) {
      catPinned = !reduce && vw >= 900;
      cat.classList.toggle('pinned', catPinned);
      if (catPinned) {
        track.style.transform = '';
        catMax = Math.max(0, track.scrollWidth - vw);
        cat.style.height = (catMax + vh) + 'px';
      } else { cat.style.height = ''; track.style.transform = ''; catMax = 0; }
    }
    [['alt', '#altura'], ['exist', '#existencias'], ['cat', '#catalogo'], ['proc', '#procWrap'], ['calle', '#calle']].forEach(([k, s]) => {
      const el = $(s); if (el) M[k] = { el, top: absTop(el), h: el.offsetHeight };
    });
    M.gal = $$('.gf[data-reveal=mask]').filter(f => $('.par', f)).map(f => ({ f, par: $('.par', f), sp: parseFloat($('.par', f).dataset.speed) || 1, top: absTop(f), h: f.offsetHeight }));
    dirty = true;
    buildProc();
    sizeConfetti();
  }

  /* ---------- S3: scrub de la bandera ---------- */
  function initAlt() {
    const sec = $('#altura'); if (!sec) return;
    const stage = $('#altStage'), cnt = $('#altCount');
    const cards = [$('#altC1'), $('#altC2'), $('#altC3')], ps = [$('#altP1'), $('#altP2'), $('#altP3')];
    if (reduce) return;
    let lastStep = -1;
    scrollMods.push(ch => {
      const m = M.alt; if (!m || !ch) return;
      const range = Math.max(1, m.h - vh);
      const p = clamp((y - m.top) / range);
      const pf = easeIO(clamp((p - .33) / .37));
      const pc = easeOut(clamp((p - .7) / .3));
      sec.style.setProperty('--p', p.toFixed(4));
      sec.style.setProperty('--pf', pf.toFixed(4));
      sec.style.setProperty('--pc', pc.toFixed(4));
      if (cnt) cnt.textContent = String(Math.round(pf * 300)).padStart(3, '0');
      const step = p < .33 ? 0 : p < .7 ? 1 : 2;
      if (step !== lastStep) { cards.forEach((c, i) => c && c.classList.toggle('on', i === step)); lastStep = step; }
      stage.classList.toggle('lit', pc > .55);
      ps[0] && ps[0].style.setProperty('--k', clamp(p / .33)); ps[1] && ps[1].style.setProperty('--k', clamp((p - .33) / .37)); ps[2] && ps[2].style.setProperty('--k', clamp((p - .7) / .3));
    });
  }

  /* ---------- S5: la foto que se abre ---------- */
  function initExist() {
    const stage = $('#existStage'), copy = $('#existCopy'), frame = stage && $('.exist-frame', stage);
    if (!stage) return;
    root.classList.add('js-live');
    let shown = null;
    scrollMods.push(ch => {
      const m = M.exist; if (!m || !ch) return;
      const p = clamp((y - m.top) / Math.max(1, m.h - vh));
      const e = easeIO(clamp(p / .7));
      const mob = vw < 900;
      const w0 = mob ? vw * .54 : vw * .34, h0 = vh * (mob ? .46 : .52);
      stage.style.setProperty('--fw', lerp(w0, vw, e).toFixed(1) + 'px');
      stage.style.setProperty('--fh', lerp(h0, vh, e).toFixed(1) + 'px');
      stage.style.setProperty('--fr', lerp(40, 0, e).toFixed(1) + 'px');
      stage.style.setProperty('--fs', lerp(1.25, 1, e).toFixed(3));
      stage.style.setProperty('--e', e.toFixed(3));
      stage.style.setProperty('--vo', clamp((p - .5) / .3).toFixed(3));
      const on = p > .55;
      if (on !== shown) { shown = on; copy && copy.classList.toggle('show', on); }
    });
    if (frame) { /* los valores viven en el contenedor (variables CSS heredadas) */
      frame.style.width = 'var(--fw)'; frame.style.height = 'var(--fh)'; frame.style.borderRadius = 'var(--fr)';
    }
  }

  /* ---------- S6: pista horizontal ---------- */
  function initCat() {
    const track = $('#catTrack'), cnt = $('#catCount'), bar = $('#catBar'), flag = $('#catFlag');
    if (!track) return;
    const total = $$('.cat-card', track).length;
    const setP = p => {
      const idx = clamp(Math.round(p * (total - 1)) + 1, 1, total);
      if (cnt) cnt.textContent = String(idx).padStart(2, '0');
      if (bar) bar.style.transform = `scaleX(${Math.max(.08, p)})`;
      if (flag) flag.style.left = Math.max(8, p * 100) + '%';
    };
    scrollMods.push(ch => {
      const m = M.cat; if (!m || !catPinned || !ch) return;
      const p = clamp((y - m.top) / Math.max(1, m.h - vh));
      track.style.transform = `translate3d(${(-p * catMax).toFixed(1)}px,0,0)`;
      setP(p);
    });
    track.addEventListener('scroll', () => {
      if (catPinned) return;
      setP(clamp(track.scrollLeft / Math.max(1, track.scrollWidth - track.clientWidth)));
    }, { passive: true });
  }

  /* ---------- S8: parallax de galería ---------- */
  function initGallery() {
    scrollMods.push(ch => {
      if (!M.gal || !ch) return;
      const desk = vw >= 900 && !reduce;
      M.gal.forEach(g => {
        if (!desk) { g.par.style.transform = ''; return; }
        const d = (g.top + g.h / 2) - (y + vh / 2);
        if (Math.abs(d) > vh * 1.5) return;
        g.par.style.transform = `translate3d(0,${(d * (1 - g.sp) * .35).toFixed(1)}px,0)`;
      });
    });
  }

  /* ---------- S9: línea del proceso ---------- */
  let procLen = 0;
  function buildProc() {
    const wrap = $('#procWrap'), svg = $('#procSvg'), base = $('#procBase'), path = $('#procPath');
    if (!wrap || !svg || !base || !path) return;
    const H = Math.max(200, wrap.offsetHeight);
    svg.setAttribute('height', H);
    let d = 'M20 0', yy = 0, i = 0;
    while (yy < H) {
      const seg = Math.min(160, H - yy), dir = i % 2 ? -1 : 1;
      d += ` C ${20 + 14 * dir} ${yy + seg * .25}, ${20 - 14 * dir} ${yy + seg * .75}, 20 ${yy + seg}`;
      yy += seg; i++;
    }
    base.setAttribute('d', d); path.setAttribute('d', d);
    procLen = path.getTotalLength();
    path.style.strokeDasharray = procLen; path.style.strokeDashoffset = procLen;
    wrap.classList.add('has-line');
  }
  function initProc() {
    const wrap = $('#procWrap'); if (!wrap) return;
    const path = $('#procPath'), mark = $('#procMark'), steps = $$('.step', wrap);
    scrollMods.push(ch => {
      const m = M.proc; if (!m || !ch || !procLen) return;
      const prog = clamp((y + vh * .6 - m.top) / m.h);
      path.style.strokeDashoffset = procLen * (1 - prog);
      const pt = path.getPointAtLength(procLen * prog);
      mark.setAttribute('transform', `translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)})`);
      const yy = prog * m.h;
      steps.forEach(s => s.classList.toggle('on', yy >= s.offsetTop + 10));
    });
  }

  /* ---------- Marquee con velocidad de scroll ---------- */
  function initMarquee() {
    const tracks = $$('.marq-track');
    if (!tracks.length || reduce) return;
    root.classList.add('js-live');
    const st = tracks.map(t => ({ t, dir: parseFloat(t.dataset.dir) || -1, pos: 0, w: 0, paused: false }));
    const meas = () => st.forEach(s => { s.w = s.t.scrollWidth / 2; if (s.dir > 0 && s.pos === 0) s.pos = -s.w; });
    meas(); addEventListener('resize', meas); addEventListener('load', meas);
    st.forEach(s => { s.t.parentElement.addEventListener('pointerenter', () => { s.paused = true; }); s.t.parentElement.addEventListener('pointerleave', () => { s.paused = false; }); });
    let vel = 0, ly = scrollY;
    animMods.push((t, dt) => {
      const dy = Math.abs(scrollY - ly); ly = scrollY;
      vel = lerp(vel, dy / Math.max(dt, 1) * 1000, .08);
      const speed = 60 + Math.min(vel * .35, 520);
      st.forEach(s => {
        if (!s.w) return;
        if (!s.paused) s.pos += s.dir * speed * dt / 1000;
        if (s.pos <= -s.w) s.pos += s.w;
        if (s.pos > 0) s.pos -= s.w;
        s.t.style.transform = `translate3d(${s.pos.toFixed(1)}px,0,0)`;
      });
    });
  }

  /* ---------- Tarjetas: foco de luz, inclinación 3D, botones magnéticos, cursor ---------- */
  function initPointerFx() {
    if (!fine) return;
    $$('.card').forEach(c => {
      c.addEventListener('pointermove', e => {
        const r = c.getBoundingClientRect();
        const mx = e.clientX - r.left, my = e.clientY - r.top;
        c.style.setProperty('--mx', mx + 'px'); c.style.setProperty('--my', my + 'px');
        if (c.hasAttribute('data-tilt') && !reduce) {
          const rx = ((my / r.height) - .5) * -12, ry = ((mx / r.width) - .5) * 12;
          c.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
        }
      });
      c.addEventListener('pointerleave', () => { c.style.transform = ''; });
    });
    if (!reduce) {
      $$('.btn[data-magnet]').forEach(b => {
        b.addEventListener('pointermove', e => {
          const r = b.getBoundingClientRect();
          b.style.setProperty('--tx', clamp((e.clientX - (r.left + r.width / 2)) / r.width * 16, -8, 8).toFixed(1) + 'px');
          b.style.setProperty('--ty', clamp((e.clientY - (r.top + r.height / 2)) / r.height * 16, -8, 8).toFixed(1) + 'px');
        });
        b.addEventListener('pointerleave', () => { b.style.setProperty('--tx', '0px'); b.style.setProperty('--ty', '0px'); });
      });
      // Cursor propio
      const dot = $('#curDot'), ring = $('#curRing');
      if (!dot || !ring) return;
      let mx = -100, my = -100, rx = -100, ry = -100;
      addEventListener('pointermove', e => {
        if (e.pointerType === 'touch') return;
        mx = e.clientX; my = e.clientY; root.classList.add('has-cur');
        const t = e.target.closest ? e.target.closest('a,button,[data-wa]') : null;
        ring.classList.toggle('big', !!(t && (t.matches('[data-wa]') || t.classList.contains('btn'))));
        const dark = e.target.closest && e.target.closest('.sec-dark,.exist,.giros,.foot,.alt-card .btn');
        ring.classList.toggle('lite', !!dark); dot.classList.toggle('lite', !!dark);
      }, { passive: true });
      document.addEventListener('mouseleave', () => root.classList.remove('has-cur'));
      animMods.push(() => {
        rx = lerp(rx, mx, .16); ry = lerp(ry, my, .16);
        dot.style.transform = `translate3d(${mx}px,${my}px,0)`;
        ring.style.transform = `translate3d(${rx}px,${ry}px,0)`;
      });
    }
  }

  /* ---------- Configurador ---------- */
  function initConfigurator() {
    const input = $('#cfgName'); if (!input) return;
    const textEl = $('#cfgText'), pf = $('#cfgPf'), len = $('#cfgLen'), live = $('#cfgLive'), cta = $('#cfgCta');
    const st = { name: 'MI MARCA', giro: '', color: '#E3162A', cn: 'rojo' };
    let prev = '';
    const lum = hex => { const n = parseInt(hex.slice(1), 16); return (.299 * (n >> 16) + .587 * ((n >> 8) & 255) + .114 * (n & 255)) / 255; };
    function render() {
      const name = (st.name || 'MI MARCA').toUpperCase().slice(0, 14);
      const k = clamp(Math.floor(270 / name.length), 14, 30);
      pf.style.setProperty('--c', st.color);
      pf.style.setProperty('--tc', lum(st.color) > .6 ? '#0A1640' : '#fff');
      textEl.style.setProperty('--k', k);
      if (name !== prev) {
        textEl.innerHTML = '';
        const fresh = [];
        Array.from(name).forEach((c, i) => {
          const s = document.createElement('span'); s.textContent = c === ' ' ? '\u00A0' : c; textEl.appendChild(s);
          if (c !== prev[i]) fresh.push(s);
        });
        prev = name;
        if (!reduce && hasAnime() && fresh.length) {
          window.anime({ targets: fresh, translateY: [-34, 0], opacity: [0, 1], scale: [1.6, 1], delay: window.anime.stagger(40), duration: 650, easing: 'easeOutBack' });
        }
      }
      if (len) len.textContent = name === 'MI MARCA' && !st.name ? '0' : String(st.name.length);
      if (live) live.textContent = `Vista previa: bandera ${st.cn} con el texto ${name}${st.giro ? ', giro ' + st.giro : ''}.`;
      if (cta && hasWA) cta.setAttribute('href', waUrl(`Hola, quiero esta bandera: nombre «${name}», giro ${st.giro || 'por definir'}, color ${st.cn}. ¿Me ayudan a afinar el diseño?`));
    }
    input.addEventListener('input', () => { st.name = input.value.slice(0, 14); render(); });
    $$('#cfgChips button').forEach(b => b.addEventListener('click', () => {
      $$('#cfgChips button').forEach(x => x.classList.remove('on')); b.classList.add('on');
      st.giro = b.dataset.giro; render();
    }));
    $$('#cfgColors button').forEach(b => b.addEventListener('click', () => {
      $$('#cfgColors button').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
      st.color = b.dataset.color; st.cn = b.dataset.cn; render();
    }));
    render();
  }

  /* ---------- Acordeón ---------- */
  function initFaq() {
    const items = $$('.faq-item');
    items.forEach(it => {
      const b = $('.faq-q', it);
      b.addEventListener('click', () => {
        const open = b.getAttribute('aria-expanded') === 'true';
        items.forEach(o => { $('.faq-q', o).setAttribute('aria-expanded', 'false'); o.classList.remove('open'); });
        if (!open) { b.setAttribute('aria-expanded', 'true'); it.classList.add('open'); }
      });
    });
  }

  /* ---------- Póster 3D del contacto ---------- */
  function initPoster() {
    const p = $('#poster'); if (!p) return;
    const stage = p.closest('.poster-stage');
    if (!fine || reduce) return;
    stage.addEventListener('pointermove', e => {
      const r = stage.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, yy = (e.clientY - r.top) / r.height - .5;
      p.style.transform = `rotateY(${(x * 20).toFixed(1)}deg) rotateX(${(-yy * 20).toFixed(1)}deg)`;
    });
    stage.addEventListener('pointerleave', () => { p.style.transform = ''; });
  }

  /* ---------- Formulario → WhatsApp ---------- */
  function initForm() {
    const f = $('#contactForm'); if (!f) return;
    const n = $('#fNombre'), g = $('#fGiro'), need = $('#fNec'), en = $('#eNombre'), eg = $('#eGiro');
    const check = (inp, err, msg) => {
      const bad = inp.value.trim().length < 2;
      err.textContent = bad ? msg : ''; inp.closest('.field').classList.toggle('bad', bad); inp.setAttribute('aria-invalid', String(bad));
      return !bad;
    };
    n.addEventListener('blur', () => check(n, en, 'Dinos cómo te llamas.'));
    g.addEventListener('blur', () => check(g, eg, 'Cuéntanos el giro de tu negocio.'));
    f.addEventListener('submit', e => {
      e.preventDefault();
      if (!hasWA) return;
      const a = check(n, en, 'Dinos cómo te llamas.'), b = check(g, eg, 'Cuéntanos el giro de tu negocio.');
      if (!a || !b) { (a ? g : n).focus(); return; }
      const extra = need.value.trim() ? need.value.trim() + ' ' : '';
      const msg = `Hola, soy ${n.value.trim()}. Tengo un negocio de ${g.value.trim()}. ${extra}Quiero que mi negocio se vea más, ¿me cotizan mi bandera?`;
      const r = $('#fSend').getBoundingClientRect();
      burst(r.left + r.width / 2, r.top, 70);
      const w = window.open(waUrl(msg), '_blank', 'noopener');
      if (!w) location.href = waUrl(msg);
    });
  }

  /* ---------- Bucle compartido ---------- */
  function loop() {
    let last = performance.now();
    const frame = now => {
      const dt = Math.min(now - last, 64); last = now;
      y = scrollY;
      const ch = y !== lastY || dirty;
      for (let i = 0; i < scrollMods.length; i++) scrollMods[i](ch);
      for (let i = 0; i < animMods.length; i++) animMods[i](now, dt);
      lastY = y; dirty = false;
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  /* ---------- Arranque ---------- */
  function safe(fn) { try { fn(); } catch (err) { console.warn('[init]', err); } }
  function init() {
    safe(initWA);
    safe(splitTitle);
    safe(initReveal);
    safe(initNav);
    safe(initHero);
    safe(initExist);
    safe(initAlt);
    safe(initCat);
    safe(initGallery);
    safe(initProc);
    safe(initMarquee);
    safe(initPointerFx);
    safe(initConfigurator);
    safe(initFaq);
    safe(initPoster);
    safe(initForm);
    safe(sizeConfetti);
    safe(measure);
    // Galería: la palabra gigante la mueve CSS donde hay soporte; aquí no hace falta nada más.
    addEventListener('resize', () => { safe(measure); });
    addEventListener('load', () => { safe(measure); setTimeout(() => safe(measure), 1200); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => safe(measure));
    setTimeout(() => safe(measure), 800);
    addEventListener('scroll', () => { dirty = dirty; }, { passive: true });
    loop();
    // Cargador y entrada del hero (con respaldo)
    let started = false;
    const go = () => { if (started) return; started = true; safe(heroIn); };
    runLoader(go);
    setTimeout(go, 2800);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
