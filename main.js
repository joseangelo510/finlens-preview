/* Finlens homepage, v2. No dependencies. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;

  /* ---------- headline words ---------- */
  $$('.split').forEach(el => {
    const label = el.getAttribute('aria-label') || el.textContent.trim().replace(/\s+/g, ' ');
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.append(' '); return; }
          const w = document.createElement('span');
          w.className = 'w';
          w.setAttribute('aria-hidden', 'true');
          const s = document.createElement('span');
          s.textContent = part;
          s.style.setProperty('--wi', i++);
          w.append(s);
          frag.append(w);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(el);
    el.setAttribute('aria-label', label);
  });

  /* ---------- reveal on scroll ---------- */
  const seen = new IntersectionObserver(entries => entries.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
  }), { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
  $$('.reveal, .split:not(.hiw-title), .sock').forEach(el => seen.observe(el));

  const hero = $('.hero');
  requestAnimationFrame(() => requestAnimationFrame(() => hero && hero.classList.add('is-ready')));

  /* ---------- header menus ---------- */
  const dds = $$('.has-dd');
  let closeT;
  const setDd = (d, on, by) => {
    d.classList.toggle('is-open', on);
    $('.dd-label', d).setAttribute('aria-expanded', on);
    if (on) d.dataset.by = by; else delete d.dataset.by;
  };
  const closeDds = except => dds.forEach(d => d !== except && setDd(d, false));
  dds.forEach(d => {
    const btn = $('.dd-label', d);
    d.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      clearTimeout(closeT); closeDds(d); setDd(d, true, 'hover');
    });
    d.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      closeT = setTimeout(() => setDd(d, false), 160);
    });
    btn.addEventListener('click', () => {
      const open = d.classList.contains('is-open');
      if (open && d.dataset.by !== 'hover') setDd(d, false);
      else { closeDds(d); setDd(d, true, 'click'); }
    });
    d.addEventListener('focusout', e => { if (!d.contains(e.relatedTarget)) setDd(d, false); });
    d.addEventListener('keydown', e => {
      if (e.key === 'Escape' && d.classList.contains('is-open')) { setDd(d, false); btn.focus(); }
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.has-dd')) closeDds(); });

  const menuBtn = $('.act--menu');
  const mNav = $('#mobile-nav');
  const setMenu = on => {
    if (!menuBtn || !mNav) return;
    mNav.hidden = !on;
    menuBtn.setAttribute('aria-expanded', on);
    menuBtn.setAttribute('aria-label', on ? 'Close menu' : 'Open menu');
    root.classList.toggle('nav-open', on);
  };
  if (menuBtn) {
    menuBtn.addEventListener('click', () => setMenu(mNav.hidden));
    mNav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !mNav.hidden) { setMenu(false); menuBtn.focus(); } });
    matchMedia('(min-width: 981px)').addEventListener('change', e => e.matches && setMenu(false));
  }

  /* ---------- investor marquee ---------- */
  const track = $('.lm-track');
  if (track) {
    const set = track.innerHTML;
    track.insertAdjacentHTML('beforeend', set + set + set);
    $$('li', track).slice(5).forEach(li => { li.setAttribute('aria-hidden', 'true'); $('img', li).alt = ''; });
    if (!reduce.matches) track.classList.add('is-run');
  }

  /* ---------- hero video ---------- */
  const video = $('#hero-video');
  const vToggle = $('.video-toggle');
  if (video && vToggle) {
    let userPaused = reduce.matches;
    const sync = () => {
      const paused = video.paused;
      vToggle.setAttribute('aria-pressed', paused);
      vToggle.setAttribute('aria-label', paused ? 'Play video' : 'Pause video');
      $('use', vToggle).setAttribute('href', paused ? '#i-play' : '#i-pause');
    };
    if (userPaused) video.pause();
    vToggle.addEventListener('click', () => {
      if (video.paused) { userPaused = false; video.play().catch(() => {}); } else { userPaused = true; video.pause(); }
    });
    video.addEventListener('play', sync);
    video.addEventListener('pause', sync);
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!userPaused) video.play().catch(() => {}); } else video.pause();
    }, { threshold: 0.15 }).observe(video);
    sync();
  }

  /* ---------- outcomes carousel ---------- */
  $$('[data-carousel]').forEach(c => {
    const stats = $$('.oc-stat', c), quotes = $$('.oc-quote', c), bars = $$('.oc-progress i', c);
    const DUR = 7000;
    let i = 0, timer, inView = false, held = false;
    const running = () => inView && !held && !reduce.matches;
    const arm = () => {
      clearTimeout(timer);
      bars.forEach((b, k) => {
        b.classList.remove('is-active', 'is-static');
        if (k !== i) return;
        if (reduce.matches) b.classList.add('is-static');
        else if (inView) { void b.offsetWidth; b.classList.add('is-active'); }
      });
      c.classList.toggle('is-held', held);
      if (running()) timer = setTimeout(() => show(i + 1), DUR);
    };
    const show = n => {
      i = (n + stats.length) % stats.length;
      [stats, quotes].forEach(list => list.forEach((el, k) => {
        el.classList.toggle('is-active', k === i);
        el.setAttribute('aria-hidden', k !== i);
      }));
      arm();
    };
    $('[data-prev]', c).addEventListener('click', () => show(i - 1));
    $('[data-next]', c).addEventListener('click', () => show(i + 1));
    const hold = on => { if (held !== on) { held = on; arm(); } };
    c.addEventListener('pointerenter', e => e.pointerType === 'mouse' && hold(true));
    c.addEventListener('pointerleave', e => e.pointerType === 'mouse' && hold(false));
    c.addEventListener('focusin', () => hold(true));
    c.addEventListener('focusout', e => { if (!c.contains(e.relatedTarget)) hold(false); });
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; arm(); }, { threshold: 0.4 }).observe(c);
    show(0);
  });

  /* ---------- platform accordion ---------- */
  const pf = $('[data-features]');
  if (pf) {
    const items = $$('.pf-item', pf), shots = $$('.pf-shot', pf);
    let cur = 0, timer, auto = true, inView = false;
    const arm = () => {
      clearTimeout(timer);
      const run = auto && inView && !reduce.matches;
      pf.classList.remove('is-auto');
      if (!run) return;
      void pf.offsetWidth;
      pf.classList.add('is-auto');
      timer = setTimeout(() => open(cur + 1), 8000);
    };
    const open = (n, user) => {
      cur = (n + items.length) % items.length;
      items.forEach((it, k) => {
        it.classList.toggle('is-open', k === cur);
        $('.pf-btn', it).setAttribute('aria-expanded', k === cur);
      });
      shots.forEach((s, k) => s.classList.toggle('is-active', k === cur));
      if (user) auto = false;
      arm();
    };
    items.forEach((it, k) => $('.pf-btn', it).addEventListener('click', () => open(k, true)));
    new IntersectionObserver(([e]) => { inView = e.isIntersecting; arm(); }, { threshold: 0.3 }).observe(pf);
    $$('[data-feature]').forEach(a => a.addEventListener('click', () => { open(+a.dataset.feature, true); closeDds(); }));
  }

  /* ---------- roi calculator ---------- */
  const acc = $('#roi-acc'), cli = $('#roi-cli'), rate = $('#roi-rate');
  if (acc && cli && rate) {
    const money = v => {
      if (v >= 1e6) return '$' + (v / 1e6).toFixed(1).replace(/\.0$/, '') + 'M';
      if (v >= 1e3) return '$' + Math.round(v / 1e3) + 'k';
      return '$' + Math.round(v);
    };
    const calc = () => {
      const a = +acc.value, c = +cli.value, r = +rate.value;
      const hrs = a * c * 6, val = hrs * r, add = Math.round(a * c / 8);
      $('#roi-acc-out').textContent = a;
      $('#roi-cli-out').textContent = c;
      $('#roi-rate-out').textContent = '$' + r + ' / hr';
      $('#roi-hrs').textContent = hrs.toLocaleString('en-US') + ' hrs';
      $('#roi-val').textContent = money(val);
      $('#roi-ann').textContent = money(val * 12);
      $('#roi-add').textContent = '+' + add + (add === 1 ? ' client' : ' clients');
      [acc, cli, rate].forEach(el => el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100).toFixed(2) + '%'));
    };
    [acc, cli, rate].forEach(el => el.addEventListener('input', calc));
    calc();
  }

  /* ---------- how it works ---------- */
  const hiw = $('.hiw');
  const H = hiw && {
    stage: $('.hiw-stage', hiw), frames: $$('.hf', hiw), steps: $$('.hiw-step', hiw), dias: $$('.hiw-dia', hiw),
    title: $('.hiw-title', hiw), headIn: $('.hiw-head-in', hiw), head: $('.hiw-head', hiw),
    endIn: $('.hiw-end-in', hiw), end: $('.hiw-end', hiw),
    slotT: $('.hiw-slot--title', hiw), slotD: $('.hiw-slot--dia', hiw), slotE: $('.hiw-slot--end', hiw),
    pin: null, m: null
  };
  const pinMQ = matchMedia('(min-width: 1000px) and (min-height: 600px)');
  const diaSeen = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('is-on', e.isIntersecting)), { threshold: 0.35 });

  function hiwMeasure() {
    if (!H || !H.pin) return;
    const y = scrollY, vh = innerHeight;
    const cs = getComputedStyle(root);
    const hdr = parseFloat(cs.getPropertyValue('--hdr')) || 85;
    const gut = parseFloat(cs.getPropertyValue('--gut')) || 48;
    const sw = H.stage.clientWidth, sh = vh - hdr;
    const centers = H.steps.map(s => { const r = s.getBoundingClientRect(); return r.top + y + r.height / 2; });
    const cardW = 404;
    let H0 = Math.min(612, sh - 150);
    const W0 = Math.min(720, sw - cardW - gut - 150, H0 * 1.22);
    H0 = Math.min(H0, W0 / 1.05);
    H.m = { top: hiw.getBoundingClientRect().top + y, hdr, sh, vh, centers, stepH: H.steps[0].offsetHeight, W0, H0, shift: Math.max(0, (cardW + gut) / 2 - 60) };
  }
  function hiwMode() {
    if (!H) return;
    const want = pinMQ.matches && !reduce.matches;
    if (want !== H.pin) {
      H.pin = want;
      hiw.classList.toggle('is-pin', want);
      if (want) {
        H.slotT.append(H.headIn);
        H.dias.forEach((d, k) => {
          diaSeen.unobserve(d); d.classList.remove('is-on');
          d.style.setProperty('--c', H.steps[k].style.getPropertyValue('--c'));
          H.slotD.append(d);
        });
        H.slotE.append(H.endIn);
        seen.unobserve(H.title);
        H.title.classList.remove('is-in');
      } else {
        H.head.append(H.headIn);
        H.dias.forEach((d, k) => { H.steps[k].prepend(d); d.removeAttribute('style'); diaSeen.observe(d); });
        H.end.append(H.endIn);
        H.title.classList.remove('is-in');
        seen.observe(H.title);
      }
    }
    hiwMeasure();
  }
  function hiwUpdate(y) {
    if (!H || !H.pin || !H.m) return;
    const m = H.m, n = H.frames.length;
    if (y < m.top - m.vh * 1.2 || y > m.centers[n - 1] + m.vh * 1.6) return;
    const c = y + m.hdr + m.sh / 2;
    let t;
    if (c <= m.centers[0]) t = (c - m.centers[0]) / m.stepH;
    else if (c >= m.centers[n - 1]) t = n - 1 + (c - m.centers[n - 1]) / m.stepH;
    else {
      let k = 0;
      while (k < n - 2 && c > m.centers[k + 1]) k++;
      t = k + (c - m.centers[k]) / (m.centers[k + 1] - m.centers[k]);
    }
    const intro = clamp((y - (m.top - m.vh * 0.62)) / (m.vh * 0.78));
    const outro = t > n - 0.4;
    const ov = outro ? 1 : clamp((-0.2 - t) / 0.55);
    const te = outro ? 0 : Math.max(t, 0);
    const outIn = outro ? clamp((t - (n - 0.4)) / 0.3) : 1;
    const cx = -m.shift * (1 - ov);
    H.stage.classList.toggle('is-over', ov > 0.5);
    H.frames.forEach((f, k) => {
      const d = k - te;
      const ak = clamp(intro * (1 + 0.16 * n) - k * 0.16);
      const ease = 1 - Math.pow(1 - ak, 3);
      let s, o;
      if (d >= 0) { s = 1 - d * lerp(0.17, 0.05, ov); o = lerp(1 - Math.min(d, 4) * 0.17, 1, ov); }
      else { s = 1 + (-d) * 1.25; o = 1 + d * 2.6; }
      o = clamp(o) * ease * outIn;
      const st = f.style;
      st.setProperty('--w', (m.W0 * s * lerp(0.86, 1, ease)).toFixed(1));
      st.setProperty('--h', (m.H0 * s * lerp(0.86, 1, ease)).toFixed(1));
      st.setProperty('--o', o.toFixed(3));
      st.setProperty('--r', ((1 - ease) * (22 - k * 3)).toFixed(2));
      st.setProperty('--cx', cx.toFixed(1));
      f.classList.toggle('is-active', !outro && ov < 0.5 && Math.abs(d) < 0.5);
    });
    H.dias.forEach((dia, k) => {
      const d = k - t;
      const o = outro ? 0 : clamp(1.32 - Math.abs(d) * 2.2) * (1 - ov);
      dia.style.setProperty('--o', o.toFixed(3));
      dia.style.setProperty('--sc', (1 - d * 0.3).toFixed(3));
      dia.classList.toggle('is-on', o > 0.3);
    });
    H.slotD.style.setProperty('--cx', cx.toFixed(1));
    H.slotD.style.setProperty('--dw', (m.W0 * 0.84).toFixed(0));
    H.slotT.style.setProperty('--to', (outro ? 0 : clamp((-0.5 - t) / 0.3)).toFixed(3));
    H.title.classList.toggle('is-in', intro > 0.55 && !outro && t < -0.45);
    const eo = clamp((t - (n - 0.2)) / 0.25);
    H.slotE.style.setProperty('--eo', eo.toFixed(3));
    H.slotE.classList.toggle('is-on', eo > 0.02);
  }

  /* ---------- scroll-driven pieces ---------- */
  const hbars = $('.hbars');
  const hbarEls = hbars ? $$('i', hbars) : [];
  let heroH = 0, ticking = false;
  const update = () => {
    ticking = false;
    const y = scrollY, vh = innerHeight;
    if (hero && y < heroH + 100) {
      const p = reduce.matches ? 1 : clamp(y / Math.max(1, heroH - vh * 0.3));
      hero.style.setProperty('--hp', p.toFixed(4));
      hero.style.setProperty('--g', (0.34 + 0.66 * p).toFixed(4));
      hero.style.setProperty('--sy', reduce.matches ? 0 : Math.min(y, 1000).toFixed(1));
    }
    if (hbars) {
      const r = hbars.getBoundingClientRect();
      if (r.top < vh + 50 && r.bottom > -50) {
        const p = reduce.matches ? 1 : clamp((vh - r.top) / (vh * 0.62 + r.height * 0.4));
        hbarEls.forEach((b, k) => b.style.setProperty('--s', clamp(p * 1.75 - (hbarEls.length - 1 - k) * 0.25).toFixed(4)));
      }
    }
    hiwUpdate(y);
  };
  const queue = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', queue, { passive: true });
  let rT;
  const relayout = () => { hiwMode(); heroH = hero ? hero.offsetHeight : 0; update(); };
  addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(relayout, 120); });
  addEventListener('load', relayout);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(relayout);
  pinMQ.addEventListener('change', relayout);
  reduce.addEventListener('change', relayout);
  relayout();

  if (hero && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    hero.addEventListener('pointermove', e => {
      if (reduce.matches) return;
      const r = hero.getBoundingClientRect();
      hero.style.setProperty('--mx', ((e.clientX - r.left) / r.width * 2 - 1).toFixed(3));
      hero.style.setProperty('--my', clamp((e.clientY - r.top) / Math.min(r.height, innerHeight) * 2 - 1, -1, 1).toFixed(3));
    });
  }

  /* ---------- preview label ----------
     Shown wherever the page is not served from finlens.app itself, so a staged
     copy is never mistaken for the live site. It disappears on its own at launch. */
  if (!/(^|\.)finlens\.app$/.test(location.hostname)) {
    const tag = document.createElement('p');
    tag.className = 'preview-tag';
    tag.textContent = 'Design preview · not the live Finlens site';
    document.body.appendChild(tag);
  }
})();
