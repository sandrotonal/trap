/**
 * app.js — render + scroll sahneleri + hamburger menü + inline SVG ikonlar + lightbox
 */
(() => {
  'use strict';

  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mmss = (s) => {
    const safe = Math.max(0, Math.floor(Number.isFinite(Number(s)) ? Number(s) : 0));
    return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
  };
  const yt = (id, q) => `https://i.ytimg.com/vi/${encodeURIComponent(id)}/${q}.jpg`;

  /* Gerçek monokrom SVG marka ikonları */
  const ICONS = {
    spotify: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.43a.62.62 0 0 1-.86.2c-2.36-1.44-5.33-1.77-8.83-.97a.62.62 0 1 1-.28-1.22c3.83-.87 7.12-.5 9.77 1.12.3.18.38.57.2.87zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.7-1.66-6.82-2.14-10.01-1.17a.78.78 0 1 1-.45-1.5c3.65-1.11 8.18-.57 11.27 1.33.37.23.49.71.26 1.08zm.11-2.83C14.67 8.95 9.33 8.77 6.24 9.71a.93.93 0 1 1-.54-1.78c3.55-1.08 9.45-.87 13.17 1.34a.93.93 0 0 1-.96 1.61z"/></svg>',
    applemusic: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.7 3.04l-9.9 2A1.5 1.5 0 0 0 7.6 6.5v8.87a3.25 3.25 0 1 0 1.5 2.74V10.1l8.4-1.7v5.36a3.25 3.25 0 1 0 1.5 2.74V4.5a1.5 1.5 0 0 0-1.3-1.46z"/></svg>',
    youtubemusic: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 15.6a5.6 5.6 0 1 1 0-11.2 5.6 5.6 0 0 1 0 11.2zm0-10a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8zM10.4 14.8V9.2l4.8 2.8-4.8 2.8z"/></svg>',
    deezer: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.2 5h4.3v2.2h-4.3V5zm0 3.1h4.3v2.2h-4.3V8.1zm0 3.1h4.3v2.2h-4.3v-2.2zm0 3.1h4.3v2.2h-4.3v-2.2zm0 3.1h4.3V19h-4.3v-1.6zM12 8.1h4.3v2.2H12V8.1zm0 3.1h4.3v2.2H12v-2.2zm0 3.1h4.3v2.2H12v-2.2zm0 3.1h4.3V19H12v-1.6zM6.8 11.2h4.3v2.2H6.8v-2.2zm0 3.1h4.3v2.2H6.8v-2.2zm0 3.1h4.3V19H6.8v-1.6zM1.6 14.3h4.3v2.2H1.6v-2.2zm0 3.1h4.3V19H1.6v-1.6z"/></svg>',
    tidal: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 6.5L8.25 10.25 4.5 6.5 8.25 2.75 12 6.5zm7.5 0L15.75 10.25 12 6.5l3.75-3.75L19.5 6.5zM4.5 14L.75 10.25 4.5 6.5 8.25 10.25 4.5 14zm7.5 0l-3.75 3.75L12 21.5l3.75-3.75L12 14zm7.5-7.5l3.75 3.75L19.5 14l-3.75-3.75L19.5 6.5zM12 6.5l3.75 3.75L12 14l-3.75-3.75L12 6.5z"/></svg>',
    amazonmusic: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3a9 9 0 0 0-8.66 6.5l1.93.55A7 7 0 0 1 12 5a7 7 0 0 1 6.73 5.05l1.93-.55A9 9 0 0 0 12 3zm-6.1 10.8c3.6 2.8 8.6 2.8 12.2 0l1.1 1.4c-4.2 3.3-10.2 3.3-14.4 0l1.1-1.4zm12.9-1.2l2.1 1.1-1.3 2-.9-.5.5-.8-1.4-.6.9-1.2zM8 10.5h8v2H8v-2z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4h-9zm4.5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-2.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.76-1.77C18.28 5 12 5 12 5s-6.28 0-7.84.43A2.5 2.5 0 0 0 2.4 7.2C2 8.77 2 12 2 12s0 3.23.4 4.8a2.5 2.5 0 0 0 1.76 1.77C5.72 19 12 19 12 19s6.28 0 7.84-.43a2.5 2.5 0 0 0 1.76-1.77c.4-1.57.4-4.8.4-4.8s0-3.23-.4-4.8zM10 15V9l5.2 3L10 15z"/></svg>',
    x: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>'
  };

  let lenis = null;
  let albums = [];
  let videos = [];
  let stageItems = [];
  let shownAlbum = 0;
  let videoIndex = 0;
  let videoTrigger = null;
  let lightboxIdx = 0;
  let menuOpen = false;
  const audio = new Audio();
  audio.preload = 'none';
  let now = { a: -1, t: -1 };

  let discCascadeApi = null;

  /* ---------- Diskografi (eski yatay kayan 5 albüm tasarımı) ---------- */
  function renderCovers() {
    const track = $('#musicTrack');
    if (track) {
      track.insertAdjacentHTML('beforeend', albums.map((a, i) => `
        <figure class="cover">
          <button type="button" class="cover-btn" data-album="${i}" data-cursor="PARÇALAR" aria-label="${esc(a.title)} parçalarını aç">
            <img src="${esc(a.cover.replace('1200x1200bb', '1000x1000bb'))}" alt="${esc(a.title)} albüm kapağı" width="1000" height="1000" decoding="async">
          </button>
          <figcaption class="cover-meta">
            <span class="cover-title">${esc(a.title)}</span>
            <span class="cover-sub">${esc(a.type)} · ${esc(a.year)}</span>
          </figcaption>
        </figure>`).join(''));

      track.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-album]');
        if (!btn) return;
        renderTracks(Number(btn.dataset.album));
        goTo('#tracks');
      });
    }

    /* GÜNAH (DELUXE) 3D CD Disc Cascade Carousel */
    const cascadeEl = $('#gunahCascade');
    if (cascadeEl && window.DiscCascade) {
      const deluxeIdx = Math.max(0, albums.findIndex((a) => /günah/i.test(a.title)));
      const deluxeAlbum = albums[deluxeIdx];
      if (deluxeAlbum) {
        discCascadeApi = window.DiscCascade.mount(cascadeEl, {
          album: deluxeAlbum,
          isTrackPlaying: (ti) => now.a === deluxeIdx && now.t === ti && !audio.paused,
          onPlayTrack: (ti) => {
            if (shownAlbum !== deluxeIdx) renderTracks(deluxeIdx);
            playTrack(ti, deluxeIdx);
          }
        });
      }
    }
  }

  /* ---------- Parçalar + WebGL Dither Music Player ---------- */
  let ditherApi = null;

  function updateDeckUI() {
    if (!ditherApi) return;
    const playing = !audio.paused && now.a >= 0 && now.t >= 0;
    const currentAlbum = now.a >= 0 ? albums[now.a] : albums[shownAlbum];
    const currentTrack = now.a >= 0 ? currentAlbum?.tracks[now.t] : albums[shownAlbum]?.tracks[0];
    if (!currentAlbum || !currentTrack) return;

    ditherApi.update({
      title: currentTrack.title,
      artist: currentTrack.artists || 'Aksan',
      cover: currentAlbum.cover,
      playing,
      currentTime: audio.currentTime || 0,
      duration: audio.duration > 0 ? audio.duration : 30
    });
  }

  function renderTracks(i) {
    const a = albums[i];
    if (!a) return;
    shownAlbum = i;
    $('#tracksTitle').textContent = a.title;
    $('#tracksSub').textContent = `${a.type} · ${a.year} · ${a.tracks.length} parça`;
    $('#tracksApple').href = a.appleUrl || '#';
    $('#tracksApple').innerHTML = ICONS.applemusic;
    $('#tracksSpotify').innerHTML = ICONS.spotify;

    $('#trackList').innerHTML = a.tracks.map((t, ti) => {
      const feat = t.artists && t.artists !== 'Aksan' ? `<span class="feat">${esc(t.artists)}</span>` : '';
      return `<li><button type="button" class="track" data-track="${ti}" data-cursor="DİNLE">
        <span class="no">${String(t.no).padStart(2, '0')}</span>
        <b>${esc(t.title)}${feat}</b>
        <em>${mmss(t.seconds || 0)}</em>
        <i></i>
      </button></li>`;
    }).join('');
    markTracks();
    updateDeckUI();
  }

  function markTracks() {
    $$('#trackList .track').forEach((row, ti) => {
      const active = now.a === shownAlbum && now.t === ti;
      row.classList.toggle('is-on', active);
      if (!active) row.querySelector('i').style.width = '0';
    });
  }

  function playTrack(ti, albumIdx = shownAlbum) {
    const t = albums[albumIdx]?.tracks[ti];
    if (!t || !t.preview) return;
    const same = now.a === albumIdx && now.t === ti;
    if (same && !audio.paused) {
      audio.pause();
      updateDeckUI();
      return;
    }
    if (!same) {
      audio.src = t.preview;
      now = { a: albumIdx, t: ti };
    }
    audio.play().catch((err) => console.warn('[audio]', err.message));
    markTracks();
    updateDeckUI();
  }

  function stepTrack(delta) {
    const aIdx = now.a >= 0 ? now.a : shownAlbum;
    const list = albums[aIdx]?.tracks || [];
    if (!list.length) return;
    const base = now.t >= 0 ? now.t : 0;
    const next = (base + delta + list.length) % list.length;
    if (aIdx === shownAlbum) {
      playTrack(next, aIdx);
    } else {
      playTrack(next, aIdx);
    }
  }

  function initAudio() {
    const ditherMount = $('#ditherPlayerMount');
    if (ditherMount && window.DitherPlayer) {
      ditherApi = window.DitherPlayer.mount(ditherMount, {
        audio,
        onToggle: () => {
          if (now.a >= 0 && now.t >= 0) playTrack(now.t, now.a);
          else playTrack(0, shownAlbum);
        },
        onPrev: () => stepTrack(-1),
        onNext: () => stepTrack(1)
      });
    }

    $('#trackList').addEventListener('click', (e) => {
      const row = e.target.closest('[data-track]');
      if (row) playTrack(Number(row.dataset.track));
    });

    audio.addEventListener('play', () => { updateDeckUI(); discCascadeApi?.syncPlayLabel(); });
    audio.addEventListener('pause', () => { updateDeckUI(); discCascadeApi?.syncPlayLabel(); });
    audio.addEventListener('timeupdate', () => {
      if (!audio.duration) return;
      const pct = (audio.currentTime / audio.duration) * 100;
      updateDeckUI();
      if (now.a === shownAlbum) {
        const bar = $$('#trackList .track')[now.t]?.querySelector('i');
        if (bar) bar.style.width = `${pct}%`;
      }
    });
    audio.addEventListener('ended', () => stepTrack(1));
  }

  /* ---------- Klipler ---------- */
  function renderVideos() {
    $('#videoStage').innerHTML = videos.map((v, i) =>
      `<img src="${yt(v.id, 'maxresdefault')}" alt="${esc(v.title)} klip kapağı" class="${i === 0 ? 'is-on' : ''}" ${i > 1 ? 'loading="lazy"' : ''} onerror="this.onerror=null;this.src='${yt(v.id, 'hqdefault')}'">`
    ).join('') + '<button type="button" class="video-play" id="videoPlay" data-cursor="OYNAT" aria-label="Klibi oynat">Oynat</button>';

    $('#videoIndex').innerHTML = videos.map((v, i) =>
      `<li><button type="button" data-video="${i}" class="${i === 0 ? 'is-on' : ''}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(v.title)}</button></li>`
    ).join('');

    $('#videoIndex').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-video]');
      if (!btn) return;
      const i = Number(btn.dataset.video);
      if (videoTrigger) {
        const { start, end } = videoTrigger;
        scrollToY(start + ((i + 0.5) / videos.length) * (end - start));
      } else {
        setVideo(i);
      }
    });
    $('#videoStage').addEventListener('click', (e) => { if (e.target.closest('#videoPlay')) playVideo(); });
    setVideo(0);
  }

  function setVideo(i) {
    const v = videos[i];
    if (!v) return;
    videoIndex = i;
    $$('#videoStage img').forEach((img, k) => img.classList.toggle('is-on', k === i));
    $$('#videoIndex button').forEach((b, k) => b.classList.toggle('is-on', k === i));
    $('#videoMeta').textContent = `${v.artists} · ${v.channel}`;
    $('#videoLink').href = v.url || `https://www.youtube.com/watch?v=${v.id}`;
    $('#videoStage iframe')?.remove();
    $('#videoPlay').hidden = false;
  }

  function playVideo() {
    const v = videos[videoIndex];
    if (!v) return;
    audio.pause();
    $('#videoPlay').hidden = true;
    $('#videoStage').insertAdjacentHTML('beforeend',
      `<iframe src="https://www.youtube.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&modestbranding=1" title="${esc(v.title)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe>`);
  }

  /* ---------- Sahne Lightbox ---------- */
  function initLightbox() {
    stageItems = $$('#stageGrid .fig').map((fig) => {
      const img = $('img', fig);
      const cap = $('figcaption', fig);
      return { src: img.getAttribute('src'), alt: img.alt, cap: cap ? cap.textContent : '' };
    });

    const lb = $('#lightbox');
    const body = $('#lightboxBody');
    const count = $('#lightboxCount');
    const capEl = $('#lightboxCap');

    const open = (idx) => {
      lightboxIdx = (idx + stageItems.length) % stageItems.length;
      const item = stageItems[lightboxIdx];
      body.innerHTML = `<img src="${esc(item.src)}" alt="${esc(item.alt)}">`;
      count.textContent = `${String(lightboxIdx + 1).padStart(2, '0')} / ${String(stageItems.length).padStart(2, '0')}`;
      capEl.textContent = item.cap;
      lb.classList.add('is-open');
      lb.setAttribute('aria-hidden', 'false');
      if (lenis) lenis.stop();
      else document.body.style.overflow = 'hidden';
    };

    const close = () => {
      if (!lb.classList.contains('is-open')) return;
      lb.classList.remove('is-open');
      lb.setAttribute('aria-hidden', 'true');
      body.innerHTML = '';
      if (lenis) lenis.start();
      else document.body.style.overflow = '';
    };

    $$('[data-lightbox]').forEach((btn) => {
      btn.addEventListener('click', () => open(Number(btn.dataset.lightbox)));
    });
    $('#lightboxClose').addEventListener('click', close);
    $('#lightboxPrev').addEventListener('click', () => open(lightboxIdx - 1));
    $('#lightboxNext').addEventListener('click', () => open(lightboxIdx + 1));
    lb.addEventListener('click', (e) => { if (e.target === lb) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') open(lightboxIdx - 1);
      if (e.key === 'ArrowRight') open(lightboxIdx + 1);
    });
  }

  /* ---------- İletişim & Gerçek Sosyal Medya İkonları ---------- */
  function renderLinks(socials, email) {
    const iconLink = (x) => {
      const svg = ICONS[x.icon] || '';
      return `<a class="icon-link" href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" data-cursor="GİT">${svg}<span>${esc(x.name)}</span></a>`;
    };
    const iconOnly = (x) => {
      const svg = ICONS[x.icon] || '';
      return `<a href="${esc(x.url)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(x.name)}">${svg}</a>`;
    };

    $('#streamLinks').innerHTML = (socials.streaming || []).map(iconLink).join('');
    $('#socialLinks').innerHTML = (socials.social || []).map(iconLink).join('');
    $('#mobileSocials').innerHTML = [...(socials.social || []), (socials.streaming || [])[0]].filter(Boolean).map(iconOnly).join('');

    $('#mailLink').href = `mailto:${email}`;
    $('#mailLink').textContent = email;

    $('#copyMail').addEventListener('click', async (e) => {
      try {
        await navigator.clipboard.writeText(email);
        e.currentTarget.textContent = 'Kopyalandı';
      } catch {
        e.currentTarget.textContent = email;
      }
      setTimeout(() => { $('#copyMail').textContent = 'Adresi kopyala'; }, 2000);
    });
  }

  /* ---------- Mobil Hamburger Menü ---------- */
  function initMenu() {
    const btn = $('#menuBtn');
    const menu = $('#mobileMenu');
    if (!btn || !menu) return;

    const setState = (state) => {
      menuOpen = state;
      btn.classList.toggle('is-open', state);
      btn.setAttribute('aria-expanded', String(state));
      menu.classList.toggle('is-open', state);
      menu.setAttribute('aria-hidden', String(!state));
      if (lenis) {
        if (state) lenis.stop();
        else lenis.start();
      } else {
        document.body.style.overflow = state ? 'hidden' : '';
      }
    };

    btn.addEventListener('click', () => setState(!menuOpen));
    menu.querySelectorAll('a[data-go]').forEach((a) => {
      a.addEventListener('click', () => setState(false));
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && menuOpen) setState(false);
    });
  }

  /* ---------- Gezinme ---------- */
  function scrollToY(y) {
    if (lenis) lenis.scrollTo(y, { duration: 1.2 });
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' });
  }

  function goTo(sel) {
    const el = $(sel);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { duration: 1.2 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }

  /* ---------- Scroll sahneleri ---------- */
  function initScroll() {
    if (reduce || !window.gsap || !window.ScrollTrigger) {
      document.documentElement.classList.add('is-static');
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    if (window.Lenis) {
      lenis = new Lenis({ duration: 1.1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    }

    // Açılış
    gsap.from('.hero-word .mask > span', { yPercent: 110, duration: 1.2, ease: 'power4.out', delay: 0.1 });
    gsap.from('.hero-meta', { opacity: 0, duration: 0.9, delay: 0.6 });

    // Hero
    const frames = gsap.utils.toArray('.hero-frame');
    gsap.set(frames.slice(1), { clipPath: 'inset(100% 0% 0% 0%)' });
    const hero = gsap.timeline({ scrollTrigger: { trigger: '#hero', start: 'top top', end: '+=240%', pin: true, scrub: 0.5 } });
    frames.forEach((f, i) => {
      hero.fromTo(f.querySelector('img'), { scale: 1 }, { scale: 1.1, ease: 'none', duration: 1 }, i === 0 ? 0 : '<');
      if (frames[i + 1]) hero.to(frames[i + 1], { clipPath: 'inset(0% 0% 0% 0%)', ease: 'none', duration: 1 }, '<');
    });
    hero.to('.hero-cue', { opacity: 0, duration: 0.2 }, 0);

    // Başlık maskeleri
    gsap.utils.toArray('[data-reveal] .mask > span').forEach((el) => {
      gsap.from(el, { yPercent: 110, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
    });

    // Diskografi: eski yatay kaydırma (5 albüm kapağı)
    const track = $('#musicTrack');
    if (track) {
      const dist = () => Math.max(0, track.scrollWidth - document.documentElement.clientWidth);
      gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: '#music', start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true }
      });
    }

    // Klipler: pin
    videoTrigger = ScrollTrigger.create({
      trigger: '#videos', start: 'top top', end: `+=${videos.length * 55}%`, pin: true,
      onUpdate: (self) => {
        const i = Math.min(videos.length - 1, Math.floor(self.progress * videos.length));
        if (i !== videoIndex) setVideo(i);
      }
    });

    // Sahne 3x3: zarif fade-up stagger
    gsap.from('#stageGrid .fig', {
      y: 28,
      opacity: 0,
      duration: 0.75,
      ease: 'power3.out',
      stagger: 0.06,
      scrollTrigger: { trigger: '#stageGrid', start: 'top 82%', once: true }
    });

    addEventListener('load', () => ScrollTrigger.refresh());
  }

  /* ---------- İmleç + çerez + bağlantılar ---------- */
  function initChrome() {
    document.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-go]');
      if (!a) return;
      e.preventDefault();
      goTo(a.getAttribute('href'));
    });

    const cookie = $('#cookie');
    const KEY = 'aksan_cookie';
    let saved = null;
    try { saved = localStorage.getItem(KEY); } catch { saved = null; }
    if (!saved) setTimeout(() => cookie.classList.add('is-on'), 1200);
    const decide = (v) => {
      try { localStorage.setItem(KEY, v); } catch { /* depolama kapalı */ }
      cookie.classList.remove('is-on');
    };
    $('#cookieYes').addEventListener('click', () => decide('accepted'));
    $('#cookieNo').addEventListener('click', () => decide('rejected'));

    if (!finePointer) return;
    const cur = $('#cursor');
    const label = $('#cursorLabel');
    let x = -50, y = -50, tx = -50, ty = -50, seen = false;
    document.addEventListener('mousemove', (e) => {
      tx = e.clientX; ty = e.clientY;
      if (!seen) { seen = true; x = tx; y = ty; cur.classList.add('is-on'); }
    });
    document.addEventListener('mouseleave', () => { seen = false; cur.classList.remove('is-on', 'is-big'); });
    document.addEventListener('mouseover', (e) => {
      const t = e.target.closest('[data-cursor]');
      if (t) { label.textContent = t.dataset.cursor; cur.classList.add('is-big'); }
    });
    document.addEventListener('mouseout', (e) => {
      const from = e.target.closest('[data-cursor]');
      const to = e.relatedTarget && e.relatedTarget.closest ? e.relatedTarget.closest('[data-cursor]') : null;
      if (from && from !== to) cur.classList.remove('is-big');
    });
    (function tick() {
      x += (tx - x) * 0.2; y += (ty - y) * 0.2;
      cur.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      requestAnimationFrame(tick);
    })();
  }

  /* ---------- Başlat ---------- */
  document.addEventListener('DOMContentLoaded', async () => {
    try {
      const data = await window.AksanData.loadAll();
      albums = data.albums;
      videos = data.videos;
      renderCovers();
      if (albums.length) renderTracks(0);
      initAudio();
      renderVideos();
      initLightbox();
      renderLinks(data.socials, data.config.bookingEmail || 'aksanmusic@gmail.com');
      initMenu();
      initChrome();
      initScroll();
    } catch (err) {
      console.error('[AKSAN] başlatma hatası:', err);
    }
  });
})();
