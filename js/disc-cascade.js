/**
 * disc-cascade.js — 3D CD Disc Cascade Carousel dedicated to GÜNAH (DELUXE)
 * Each of the 15 real tracks is a spinning 3D CD with two-spring physics,
 * metallic hub ring, holographic sheen, drag/flick/keys, Katalog dropdown,
 * and direct 30-second real audio preview playback on click.
 */
window.DiscCascade = (() => {
  const wrapIndex = (i, n) => (n <= 0 ? 0 : ((i % n) + n) % n);
  const indexAt = (pos, n, loop) => {
    if (n <= 0) return 0;
    const i = Math.round(pos);
    return loop ? wrapIndex(i, n) : Math.min(Math.max(i, 0), n - 1);
  };
  const offsetOf = (i, pos, n, loop) => {
    const d = i - pos;
    return loop && n > 0 ? d - n * Math.round(d / n) : d;
  };
  const rubber = (pos, n) => {
    if (pos < 0) return pos / 3;
    if (pos > n - 1) return n - 1 + (pos - (n - 1)) / 3;
    return pos;
  };
  const springOf = (bounce, duration) => {
    const b = Math.min(Math.max(bounce, 0), 0.9);
    return { omega: (2 * Math.PI) / Math.max(duration, 0.1), slide: 1 - b / 2, tilt: 1 - b };
  };
  const springStep = (x, v, target, omega, zeta, dt) => {
    const steps = Math.max(1, Math.ceil(dt / (1 / 240)));
    const h = dt / steps;
    for (let k = 0; k < steps; k++) {
      v += (-omega * omega * (x - target) - 2 * zeta * omega * v) * h;
      x += v * h;
    }
    return [x, v];
  };
  const releaseTarget = (pos, velocity, n, loop) => {
    const here = Math.round(pos);
    let t = Math.round(pos + velocity * 0.2);
    t = Math.min(Math.max(t, here - 3), here + 3);
    return loop ? t : Math.min(Math.max(t, 0), n - 1);
  };
  const targetFor = (i, target, n, loop) => {
    if (!loop) return Math.min(Math.max(i, 0), n - 1);
    const here = Math.round(target);
    let d = i - wrapIndex(here, n);
    d -= n * Math.round(d / n);
    return here + d;
  };
  const poseOf = (dx, d, c) => {
    const near = Math.min(d, 2.2);
    return {
      x: dx * c.spacing,
      y: -dx * c.rise,
      z: near * c.depth,
      yaw: c.yaw + d * c.fan,
      roll: d * c.roll,
      zIndex: 100 + Math.round(d * 10),
      opacity: d < -2.5 ? Math.max(0, 1 - (-d - 2.5) / 1.2) : 1,
      hidden: dx < -4 || dx > 2.8,
    };
  };
  const pad = (n) => (n < 10 ? '0' + n : '' + n);
  const mmss = (s) => `${Math.floor((s || 0) / 60)}:${String((s || 0) % 60).padStart(2, '0')}`;
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* Real artwork map for GÜNAH (DELUXE) tracks — zero stock images */
  const ART_FALLBACK_POOL = [
    'aksan_resim/Günah_albüm/6050655721252130372.jpg',
    'aksan_resim/Günah_albüm/6050655721252130373.jpg',
    'aksan_resim/Günah_albüm/6050655721252130374.jpg',
    'aksan_resim/Günah_albüm/6050655721252130375.jpg',
    'aksan_resim/Günah_albüm/6050655721252130376.jpg',
    'aksan_resim/Günah_albüm/6050655721252130377.jpg',
  ];

  const TRACK_ART_BY_TITLE = {
    'Felaket': 'aksan_resim/yeni/aksan_felaket.jpg',
    'Benim Yüzümden': 'aksan_resim/yeni/aksan_benim_yuzumden.jpg',
    'Ölene Dek': 'aksan_resim/yeni/aksan_olene_dek.jpg',
    'Miras': 'aksan_resim/yeni/aksan_miras.jpg',
    'Daha Koyu': 'aksan_resim/yeni/aksan_daha_koyu.jpg',
  };

  function artForTrack(track, index, albumCover) {
    if (TRACK_ART_BY_TITLE[track.title]) return TRACK_ART_BY_TITLE[track.title];
    if (index === 0 && albumCover) return albumCover.replace('1200x1200bb', '600x600bb');
    return ART_FALLBACK_POOL[index % ART_FALLBACK_POOL.length];
  }

  function discHubSvg(uid) {
    return `
      <svg class="dcc-hub" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <linearGradient id="${uid}metal" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stop-color="#fbfbfc"/>
            <stop offset=".45" stop-color="#a9adb3"/>
            <stop offset=".55" stop-color="#eef0f2"/>
            <stop offset="1" stop-color="#8f949a"/>
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r="35.5" fill="none" stroke="url(#${uid}metal)" stroke-width="4"/>
        <circle cx="100" cy="100" r="25.5" fill="rgba(232,235,239,.82)" stroke="rgba(232,235,239,.82)" stroke-width="16"/>
        <circle cx="100" cy="100" r="17.6" fill="none" stroke="rgba(255,255,255,.95)" stroke-width="1.4"/>
        <circle cx="100" cy="100" r="22" fill="none" stroke="rgba(0,0,0,.12)" stroke-width=".6"/>
        <circle cx="100" cy="100" r="27" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="1.6"/>
        <circle cx="100" cy="100" r="28.6" fill="none" stroke="rgba(0,0,0,.1)" stroke-width=".6"/>
        <circle cx="100" cy="100" r="33.3" fill="none" stroke="rgba(0,0,0,.16)" stroke-width=".7"/>
        <circle cx="100" cy="100" r="99.3" fill="none" stroke="rgba(255,255,255,.4)" stroke-width="1.2"/>
      </svg>`;
  }

  function discPrintSvg(track, albumTitle, uid) {
    const label = String(track.title || '').toUpperCase();
    const fine = `${albumTitle} · ${pad(track.no)} · ${track.artists || 'AKSAN'}`.toUpperCase();
    const fs = Math.max(7.5, Math.min(18, 172 / (Math.max(label.length, 1) * 0.56)));
    return `
      <svg viewBox="0 0 200 200" aria-hidden="true" style="max-width:none">
        <defs>
          <path id="${uid}top" d="M28 100a72 72 0 1 1 144 0"/>
          <path id="${uid}bot" d="M14 100a86 86 0 0 0 172 0"/>
        </defs>
        <text fill="#ffffff" font-size="${fs.toFixed(1)}" font-weight="700" text-anchor="middle" stroke="rgba(0,0,0,0.6)" stroke-width="1.8" paint-order="stroke">
          <textPath href="#${uid}top" startOffset="50%">${esc(label)}</textPath>
        </text>
        <text fill="#ffffff" font-size="4.9" letter-spacing="0.85" text-anchor="middle" opacity="0.92" stroke="rgba(0,0,0,0.6)" stroke-width="1" paint-order="stroke">
          <textPath href="#${uid}bot" startOffset="50%">${esc(fine.length > 84 ? fine.slice(0, 82) + '…' : fine)}</textPath>
        </text>
      </svg>`;
  }

  function mount(root, { album, onPlayTrack, isTrackPlaying }) {
    if (!root || !album || !Array.isArray(album.tracks) || album.tracks.length === 0) return null;

    const tracks = album.tracks;
    const n = tracks.length;
    const cfg = {
      n,
      loop: true,
      spacing: 1.02,
      rise: 0.24,
      depth: 0.42,
      yaw: 22,
      fan: -10,
      tilt: -6,
      roll: 110,
      bounce: 0.22,
      duration: 0.9,
    };

    const E = {
      a: 0,
      va: 0,
      b: 0,
      vb: 0,
      target: 0,
      active: 0,
      raf: 0,
      last: 0,
      size: 320,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      drag: null,
      clickBlock: false,
      wheel: 0,
      wheelAt: 0,
      stepAt: 0,
      menuOpen: false,
    };

    root.classList.add('dcc-root');
    root.setAttribute('role', 'region');
    root.setAttribute('aria-roledescription', 'carousel');
    root.setAttribute('aria-label', `${album.title} parça diskleri`);
    root.setAttribute('tabindex', '0');
    root.setAttribute('data-spin', '');

    root.innerHTML = `
      <div class="dcc-frame" aria-hidden="true"></div>

      <nav class="dcc-nav" data-dcc-ui aria-label="${esc(album.title)} parça dizini">
        <span class="dcc-eyebrow">${esc(album.title)}</span>
        <div class="dcc-menu" data-dcc-menu>
          <button type="button" class="dcc-menubtn" id="dccMenuBtn" aria-haspopup="true" aria-expanded="false" aria-controls="dccMenuList">
            Parçalar
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <ul class="dcc-list" id="dccMenuList" hidden>
            ${tracks
              .map(
                (t, k) => `
              <li>
                <button type="button" class="dcc-opt" data-dcc-go="${k}" ${k === 0 ? 'aria-current="true"' : ''}>
                  <span class="dcc-optn">${pad(t.no)}</span>
                  <span class="dcc-optt">${esc(t.title)}</span>
                  <span class="dcc-opty">${mmss(t.seconds)}</span>
                </button>
              </li>`
              )
              .join('')}
          </ul>
        </div>
      </nav>

      <div class="dcc-head" id="dccHead"></div>

      <div class="dcc-stage" id="dccStage">
        ${tracks
          .map((t, i) => {
            const uid = `dccT${i}`;
            const imgSrc = artForTrack(t, i, album.cover);
            return `
            <button type="button" class="dcc-slide" data-dcc-slide="${i}" ${i === 0 ? 'data-active' : ''} aria-label="${esc(t.title)}">
              <span class="dcc-tilt">
                <span class="dcc-shade"></span>
                <span class="dcc-edge"></span>
                <span class="dcc-disc">
                  <span class="dcc-roll">
                    <span class="dcc-idle">
                      <img src="${esc(imgSrc)}" alt="${esc(t.title)}" draggable="false" loading="${i > 3 ? 'lazy' : 'eager'}" decoding="async" width="600" height="600">
                      ${discPrintSvg(t, album.title, uid)}
                    </span>
                  </span>
                  ${discHubSvg(uid)}
                  <span class="dcc-sheen"></span>
                </span>
              </span>
            </button>`;
          })
          .join('')}
      </div>

      <div class="dcc-hint" data-dcc-ui>
        <button type="button" class="dcc-open-btn" id="dccPlayActive">Önizleme çal</button>
        <span>Sürükle · ← →</span>
      </div>

      <div class="dcc-ctl" data-dcc-ui>
        <button type="button" class="dcc-btn" id="dccPrev" aria-label="Önceki parça">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>
        </button>
        <span class="dcc-count" aria-hidden="true"><b id="dccCur">01</b> / ${pad(n)}</span>
        <button type="button" class="dcc-btn" id="dccNext" aria-label="Sonraki parça">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>
        </button>
      </div>
    `;

    const stage = root.querySelector('#dccStage');
    const head = root.querySelector('#dccHead');
    const curEl = root.querySelector('#dccCur');
    const playBtn = root.querySelector('#dccPlayActive');
    const menuBtn = root.querySelector('#dccMenuBtn');
    const menuList = root.querySelector('#dccMenuList');
    const slideEls = Array.from(root.querySelectorAll('.dcc-slide'));

    const syncPlayLabel = () => {
      if (!playBtn) return;
      const playing = typeof isTrackPlaying === 'function' && isTrackPlaying(E.active);
      playBtn.textContent = playing ? 'Durdur' : 'Önizleme çal';
    };

    const renderHead = () => {
      const t = tracks[E.active];
      if (!t) return;
      head.innerHTML = `
        <h2 class="dcc-title dcc-in">${esc(t.title)}</h2>
        <dl class="dcc-dl">
          <div class="dcc-row dcc-in" style="--i:1"><dt>Albüm</dt><dd>${esc(album.title)}</dd></div>
          <div class="dcc-row dcc-in" style="--i:2"><dt>Sanatçı</dt><dd>${esc(t.artists || 'Aksan')}</dd></div>
          <div class="dcc-row dcc-in" style="--i:3"><dt>Süre</dt><dd>${mmss(t.seconds)}</dd></div>
          <div class="dcc-row dcc-in" style="--i:4"><dt>Parça</dt><dd>${pad(t.no)} / ${pad(n)}</dd></div>
        </dl>
      `;
      curEl.textContent = pad(E.active + 1);
      slideEls.forEach((el, i) => {
        el.toggleAttribute('data-active', i === E.active);
        el.setAttribute('aria-current', i === E.active ? 'true' : 'false');
        el.tabIndex = i === E.active ? 0 : -1;
      });
      menuList.querySelectorAll('.dcc-opt').forEach((opt, i) => {
        if (i === E.active) opt.setAttribute('aria-current', 'true');
        else opt.removeAttribute('aria-current');
      });
      syncPlayLabel();
    };

    const paint = () => {
      for (let i = 0; i < slideEls.length; i++) {
        const p = poseOf(offsetOf(i, E.a, cfg.n, cfg.loop), offsetOf(i, E.b, cfg.n, cfg.loop), cfg);
        const el = slideEls[i];
        el.style.transform = `translate3d(calc(${p.x.toFixed(4)} * var(--dcc-s)), calc(${p.y.toFixed(4)} * var(--dcc-s)), calc(${p.z.toFixed(4)} * var(--dcc-s))) rotateZ(${cfg.tilt}deg) rotateY(${p.yaw.toFixed(3)}deg) rotateX(8deg)`;
        el.style.zIndex = String(p.zIndex);
        el.style.opacity = p.opacity < 1 ? p.opacity.toFixed(3) : '';
        el.style.visibility = p.hidden || p.opacity <= 0 ? 'hidden' : '';
        el.style.setProperty('--dcc-roll', `${p.roll.toFixed(2)}deg`);
        el.style.setProperty('--dcc-glint', `${(p.yaw * 3 + p.x * 40).toFixed(1)}deg`);
      }
    };

    const tick = (now) => {
      const dt = Math.min((now - (E.last || now)) / 1000, 1 / 20);
      E.last = now;
      const s = springOf(cfg.bounce, cfg.duration);
      if (E.reduced && !E.drag) {
        E.a = E.b = E.target;
        E.va = E.vb = 0;
      } else {
        if (!E.drag) [E.a, E.va] = springStep(E.a, E.va, E.target, s.omega, s.slide, dt);
        [E.b, E.vb] = springStep(E.b, E.vb, E.a, s.omega * 1.05, s.tilt, dt);
      }
      paint();
      const settled = !E.drag && Math.abs(E.a - E.target) < 1e-3 && Math.abs(E.va) < 1e-2 && Math.abs(E.b - E.a) < 1e-3 && Math.abs(E.vb) < 1e-2;
      if (settled) {
        E.a = E.b = E.target;
        E.va = E.vb = 0;
        paint();
        E.raf = 0;
        E.last = 0;
        return;
      }
      E.raf = requestAnimationFrame(tick);
    };

    const kick = () => {
      if (!E.raf) E.raf = requestAnimationFrame(tick);
    };

    const setTarget = (t) => {
      E.target = cfg.loop ? t : Math.min(Math.max(t, 0), cfg.n - 1);
      const nextActive = indexAt(E.target, cfg.n, cfg.loop);
      if (nextActive !== E.active) {
        E.active = nextActive;
        renderHead();
      }
      kick();
    };

    const goTo = (i) => setTarget(targetFor(i, E.target, cfg.n, cfg.loop));
    const step = (by) => setTarget(Math.round(E.target) + by);

    const setMenu = (open) => {
      E.menuOpen = open;
      menuBtn.setAttribute('aria-expanded', String(open));
      menuList.hidden = !open;
    };

    const measure = () => { E.size = stage.offsetWidth || 320; };
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(stage);

    root.querySelector('#dccPrev').addEventListener('click', () => step(-1));
    root.querySelector('#dccNext').addEventListener('click', () => step(1));
    playBtn.addEventListener('click', () => {
      if (onPlayTrack) onPlayTrack(E.active);
      syncPlayLabel();
    });
    menuBtn.addEventListener('click', () => setMenu(!E.menuOpen));
    menuList.addEventListener('click', (e) => {
      const opt = e.target.closest('[data-dcc-go]');
      if (!opt) return;
      setMenu(false);
      goTo(Number(opt.dataset.dccGo));
    });
    document.addEventListener('pointerdown', (e) => {
      if (E.menuOpen && !e.target.closest('[data-dcc-menu]')) setMenu(false);
    });

    slideEls.forEach((el, i) => {
      el.addEventListener('click', () => {
        if (E.clickBlock) return;
        if (i === E.active) {
          if (onPlayTrack) onPlayTrack(i);
          syncPlayLabel();
        } else {
          goTo(i);
        }
      });
    });

    root.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('[data-dcc-ui]')) return;
      E.drag = { id: e.pointerId, x0: e.clientX, pos0: E.a, moved: false, samples: [{ t: e.timeStamp, x: e.clientX }] };
    });

    root.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'mouse' && !(E.drag && E.drag.moved)) {
        const st = stage.getBoundingClientRect();
        const cx = Math.max(-1, Math.min(1, (e.clientX - (st.left + st.width / 2)) / st.width));
        const cy = Math.max(-1, Math.min(1, (e.clientY - (st.top + st.height / 2)) / st.height));
        root.style.setProperty('--dcc-px', cx.toFixed(3));
        root.style.setProperty('--dcc-py', cy.toFixed(3));
      }
      const d = E.drag;
      if (!d || d.id !== e.pointerId) return;
      const dx = e.clientX - d.x0;
      if (!d.moved) {
        if (Math.abs(dx) < 6) return;
        d.moved = true;
        d.x0 = e.clientX;
        d.pos0 = E.a;
        E.va = 0;
        root.setPointerCapture(e.pointerId);
        root.setAttribute('data-dragging', '');
      }
      const raw = d.pos0 - (e.clientX - d.x0) / (E.size * cfg.spacing);
      E.a = cfg.loop ? raw : rubber(raw, cfg.n);
      d.samples.push({ t: e.timeStamp, x: e.clientX });
      if (d.samples.length > 6) d.samples.shift();
      const nextActive = indexAt(E.a, cfg.n, cfg.loop);
      if (nextActive !== E.active) {
        E.active = nextActive;
        renderHead();
      }
      kick();
    });

    const endDrag = (e) => {
      const d = E.drag;
      if (!d || d.id !== e.pointerId) return;
      E.drag = null;
      if (!d.moved) return;
      root.removeAttribute('data-dragging');
      E.clickBlock = true;
      setTimeout(() => { E.clickBlock = false; }, 0);
      const first = d.samples[0];
      const last = d.samples[d.samples.length - 1];
      const ms = Math.max(last.t - first.t, 1);
      const v = e.type === 'pointercancel' ? 0 : (-(last.x - first.x) / ms / (E.size * cfg.spacing)) * 1000;
      E.va = v;
      setTarget(releaseTarget(E.a, v, cfg.n, cfg.loop));
    };

    root.addEventListener('pointerup', endDrag);
    root.addEventListener('pointercancel', endDrag);
    root.addEventListener('pointerleave', () => {
      root.style.setProperty('--dcc-px', '0');
      root.style.setProperty('--dcc-py', '0');
    });

    root.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        const now = performance.now();
        if (now - E.wheelAt > 160) E.wheel = 0;
        E.wheelAt = now;
        E.wheel += e.deltaX;
        if (Math.abs(E.wheel) > 50 && now - E.stepAt > 320) {
          step(Math.sign(E.wheel));
          E.wheel = 0;
          E.stepAt = now;
        }
      },
      { passive: false }
    );

    root.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && E.menuOpen) {
        setMenu(false);
        return;
      }
      if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'Home') { e.preventDefault(); goTo(0); }
      else if (e.key === 'End') { e.preventDefault(); goTo(n - 1); }
    });

    renderHead();
    paint();
    return { goTo, step, syncPlayLabel };
  }

  return { mount };
})();
