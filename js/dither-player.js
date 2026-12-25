/**
 * dither-player.js — Vanilla JS port of @wolfie2007's Dither Music Player
 * Features:
 *  - Real WebGL 8x8 Bayer ordered dither shader over the active album artwork
 *  - Smooth dotted equalizer & seek bar (canvas, peak-hold + hover time tooltip)
 *  - Pointer tilt + parallax depth on desktop
 *  - Clean integer mm:ss formatting (fixes fractional second display bug)
 */
window.DitherPlayer = (() => {
  const VERT = 'attribute vec2 a_pos; void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }';
  const FRAG = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_cell;
    uniform float u_bias;
    uniform float u_hasTex;
    uniform float u_aspect;
    uniform sampler2D u_tex;

    float bayer2(vec2 p) {
      vec2 c = floor(mod(p, 2.0));
      return mod(c.x * 2.0 + c.y * 3.0, 4.0);
    }
    float bayer8(vec2 p) {
      float b0 = bayer2(p);
      float b1 = bayer2(floor(p * 0.5));
      float b2 = bayer2(floor(p * 0.25));
      return (b2 * 16.0 + b1 * 4.0 + b0 + 0.5) / 64.0;
    }
    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }
    float lum(vec3 c) {
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      l = pow(max(l, 0.0), 0.9);
      return clamp((l - 0.5) * 1.25 + 0.5, 0.0, 1.0);
    }
    vec2 coverUv(vec2 uv, vec2 res, float texAspect) {
      float cardAspect = res.x / max(res.y, 1.0);
      vec2 s = uv;
      if (cardAspect > texAspect) {
        s.y = uv.y * (texAspect / cardAspect);
      } else {
        s.x = (uv.x - 0.5) * (cardAspect / max(texAspect, 0.01)) + 0.5;
      }
      return clamp(s, 0.0, 1.0);
    }
    void main() {
      vec2 frag = vec2(gl_FragCoord.x, u_resolution.y - gl_FragCoord.y);
      vec2 cellIdx = floor(frag / u_cell);
      vec2 cellCenter = (cellIdx + 0.5) * u_cell;
      vec2 uv = clamp(cellCenter / u_resolution, 0.0, 1.0);

      float vMask = 1.0;
      if (uv.y > 0.55) vMask = mix(0.24, 0.0, smoothstep(0.55, 0.74, uv.y));
      else if (uv.y > 0.30) vMask = mix(0.85, 0.24, smoothstep(0.30, 0.55, uv.y));
      else vMask = mix(1.0, 0.85, smoothstep(0.0, 0.30, uv.y));
      if (vMask <= 0.001) { gl_FragColor = vec4(0.0); return; }

      float b = bayer8(cellIdx);
      vec3 rgb = u_hasTex > 0.5 ? texture2D(u_tex, coverUv(uv, u_resolution, u_aspect)).rgb : vec3(0.95);
      float L = u_hasTex > 0.5 ? lum(rgb) : (0.2 + 0.25 * hash12(cellIdx));
      float gray = dot(rgb, vec3(0.299, 0.587, 0.114));
      vec3 dotCol = clamp(mix(vec3(gray), rgb, 1.25), 0.0, 1.0);

      float r = 0.45 * u_cell * smoothstep(-0.08, 0.08, L + u_bias - b);
      float d = length(frag - cellCenter);
      float circle = 1.0 - smoothstep(r - 0.65, r + 0.65, d);
      float alpha = circle * vMask * (u_hasTex > 0.5 ? 0.42 : 0.12);
      gl_FragColor = vec4(dotCol * alpha, alpha);
    }
  `;

  const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
  const PAUSE_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>';

  function fmt(sec) {
    const safe = Math.max(0, Math.floor(Number.isFinite(sec) ? sec : 0));
    const m = Math.floor(safe / 60);
    const s = safe % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  }

  function mount(root, { audio, onToggle, onPrev, onNext }) {
    if (!root) return null;

    root.className = 'dmp-card';
    root.innerHTML = `
      <canvas class="dmp-dither" id="dmpDither" aria-hidden="true"></canvas>
      <div class="dmp-content">
        <div class="dmp-top">
          <div class="dmp-art" id="dmpArtWrap">
            <img id="dmpArt" src="https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/3c/9a/61/3c9a61c4-8365-605c-7024-32cb1846cb41/26UMGIM25361.rgb.jpg/600x600bb.jpg" alt="Albüm kapağı" crossorigin="anonymous" decoding="async">
          </div>
          <div class="dmp-meta">
            <div class="dmp-title" id="dmpTitle">GÜNAH</div>
            <div class="dmp-artist" id="dmpArtist">Aksan</div>
          </div>
        </div>

        <div class="dmp-eq-wrap" id="dmpEqWrap" role="slider" tabindex="0" aria-label="İlerleme çubuğu" aria-valuemin="0" aria-valuemax="30" aria-valuenow="0">
          <canvas class="dmp-eq-canvas" id="dmpEqCanvas" aria-hidden="true"></canvas>
          <span class="dmp-hover-time" id="dmpHoverTime">0:00</span>
        </div>

        <div class="dmp-controls">
          <span class="dmp-time" id="dmpCurTime">0:00</span>
          <div class="dmp-btns">
            <button type="button" class="dmp-btn" id="dmpPrev" aria-label="Önceki parça">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6l-8.5 6z"/></svg>
            </button>
            <button type="button" class="dmp-btn dmp-play" id="dmpPlay" aria-label="Oynat veya durdur">${PLAY_SVG}</button>
            <button type="button" class="dmp-btn" id="dmpNext" aria-label="Sonraki parça">
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z"/></svg>
            </button>
          </div>
          <span class="dmp-time dmp-time-end" id="dmpDurTime">0:30</span>
        </div>
      </div>
    `;

    const ditherCanvas = root.querySelector('#dmpDither');
    const eqWrap = root.querySelector('#dmpEqWrap');
    const eqCanvas = root.querySelector('#dmpEqCanvas');
    const hoverTimeEl = root.querySelector('#dmpHoverTime');
    const artWrap = root.querySelector('#dmpArtWrap');
    const artImg = root.querySelector('#dmpArt');
    const titleEl = root.querySelector('#dmpTitle');
    const artistEl = root.querySelector('#dmpArtist');
    const playBtn = root.querySelector('#dmpPlay');
    const curTimeEl = root.querySelector('#dmpCurTime');
    const durTimeEl = root.querySelector('#dmpDurTime');

    let isPlaying = false;
    let hoverRatio = null;
    let lastArtSrc = '';
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = matchMedia('(pointer: fine)').matches;

    /* ---- WebGL Bayer Dither setup ---- */
    let gl = null;
    let glProg = null;
    let glTex = null;
    let glUniforms = {};
    let hasTex = 0;
    let texAspect = 1;

    try {
      gl = ditherCanvas.getContext('webgl', { alpha: true, premultipliedAlpha: true });
      if (gl) {
        const comp = (type, src) => {
          const sh = gl.createShader(type);
          gl.shaderSource(sh, src);
          gl.compileShader(sh);
          return sh;
        };
        glProg = gl.createProgram();
        gl.attachShader(glProg, comp(gl.VERTEX_SHADER, VERT));
        gl.attachShader(glProg, comp(gl.FRAGMENT_SHADER, FRAG));
        gl.linkProgram(glProg);
        gl.useProgram(glProg);

        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(glProg, 'a_pos');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

        glTex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, glTex);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));

        ['u_resolution', 'u_cell', 'u_bias', 'u_hasTex', 'u_aspect', 'u_tex'].forEach((u) => {
          glUniforms[u] = gl.getUniformLocation(glProg, u);
        });
        gl.uniform1i(glUniforms.u_tex, 0);
      }
    } catch {
      gl = null;
    }

    function drawDither(bias = 0) {
      if (!gl || !glProg) return;
      const w = root.clientWidth || 360;
      const h = root.clientHeight || 260;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.max(1, Math.round(w * dpr));
      const ph = Math.max(1, Math.round(h * dpr));
      if (ditherCanvas.width !== pw || ditherCanvas.height !== ph) {
        ditherCanvas.width = pw;
        ditherCanvas.height = ph;
      }
      gl.viewport(0, 0, pw, ph);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, glTex);
      gl.uniform2f(glUniforms.u_resolution, pw, ph);
      gl.uniform1f(glUniforms.u_cell, 3.0 * dpr);
      gl.uniform1f(glUniforms.u_bias, bias);
      gl.uniform1f(glUniforms.u_hasTex, hasTex);
      gl.uniform1f(glUniforms.u_aspect, texAspect);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }

    function uploadArtwork(src) {
      if (!src || src === lastArtSrc) return;
      lastArtSrc = src;
      artImg.src = src;
      if (!gl) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          texAspect = (img.naturalWidth || 1) / Math.max(1, img.naturalHeight || 1);
          gl.bindTexture(gl.TEXTURE_2D, glTex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          hasTex = 1;
          drawDither(0);
        } catch {
          hasTex = 0;
        }
      };
      img.src = src;
    }

    /* ---- Dot Equalizer & Seek Bar ---- */
    const eqCtx = eqCanvas.getContext('2d');
    const colHeights = new Float32Array(120);
    let rafId = 0;

    function drawEq(nowMs) {
      const w = eqWrap.clientWidth || 320;
      const h = eqWrap.clientHeight || 58;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (eqCanvas.width !== Math.round(w * dpr) || eqCanvas.height !== Math.round(h * dpr)) {
        eqCanvas.width = Math.round(w * dpr);
        eqCanvas.height = Math.round(h * dpr);
      }
      eqCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      eqCtx.clearRect(0, 0, w, h);

      const pitch = 5;
      const cols = Math.max(12, Math.min(100, Math.floor(w / pitch)));
      const offsetX = (w - cols * pitch) * 0.5 + pitch * 0.5;
      const baseY = h - 6;
      const dur = audio.duration > 0 ? audio.duration : 30;
      const ratio = Math.max(0, Math.min(1, (audio.currentTime || 0) / dur));
      const playCol = ratio * (cols - 1);
      const t = nowMs * 0.004;
      const maxRows = 10;

      for (let c = 0; c < cols; c++) {
        const x = offsetX + c * pitch;
        const played = c <= playCol;
        const hovering = hoverRatio !== null && Math.abs(c / (cols - 1) - hoverRatio) < 0.03;

        // Baseline dot
        eqCtx.fillStyle = played ? 'rgba(255,255,255,0.95)' : hovering ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.22)';
        eqCtx.beginPath();
        eqCtx.arc(x, baseY, played ? 1.3 : 1.0, 0, Math.PI * 2);
        eqCtx.fill();

        // Active spectrum wave around playhead while playing
        let targetH = 0;
        if (isPlaying && !reduce) {
          const dist = Math.abs(c - playCol);
          if (dist < 14) {
            const env = Math.exp(-(dist * dist) / 48);
            const wave = 0.45 + 0.35 * Math.sin(t * 1.9 + c * 0.72) + 0.2 * Math.cos(t * 2.9 - c * 1.15);
            targetH = env * wave * maxRows;
          }
        }
        colHeights[c] += (targetH - colHeights[c]) * 0.22;
        const rows = Math.floor(colHeights[c]);
        for (let r = 1; r <= rows; r++) {
          const a = 0.92 - (r / maxRows) * 0.6;
          eqCtx.fillStyle = `rgba(255,255,255,${a.toFixed(2)})`;
          eqCtx.beginPath();
          eqCtx.arc(x, baseY - r * 4.5, 1.25, 0, Math.PI * 2);
          eqCtx.fill();
        }
      }

      if (isPlaying && !reduce) {
        const bassPulse = 0.04 * (0.5 + 0.5 * Math.sin(t * 2.4));
        artWrap.style.transform = `scale(${(1 + bassPulse * 0.4).toFixed(4)})`;
        drawDither(bassPulse);
        rafId = requestAnimationFrame(drawEq);
      } else {
        artWrap.style.transform = 'scale(1)';
        rafId = 0;
      }
    }

    function kickEq() {
      if (!rafId) rafId = requestAnimationFrame(drawEq);
    }

    /* ---- Events ---- */
    playBtn.addEventListener('click', () => onToggle && onToggle());
    root.querySelector('#dmpPrev').addEventListener('click', () => onPrev && onPrev());
    root.querySelector('#dmpNext').addEventListener('click', () => onNext && onNext());

    const seekFromEvent = (e) => {
      const rect = eqWrap.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      return ratio;
    };

    eqWrap.addEventListener('pointermove', (e) => {
      hoverRatio = seekFromEvent(e);
      const dur = audio.duration > 0 ? audio.duration : 30;
      hoverTimeEl.textContent = fmt(hoverRatio * dur);
      hoverTimeEl.style.left = `${Math.max(20, Math.min(eqWrap.clientWidth - 20, hoverRatio * eqWrap.clientWidth))}px`;
      hoverTimeEl.classList.add('is-shown');
      if (!isPlaying) requestAnimationFrame(drawEq);
    });
    eqWrap.addEventListener('pointerleave', () => {
      hoverRatio = null;
      hoverTimeEl.classList.remove('is-shown');
      if (!isPlaying) requestAnimationFrame(drawEq);
    });
    eqWrap.addEventListener('click', (e) => {
      const ratio = seekFromEvent(e);
      const dur = audio.duration > 0 ? audio.duration : 30;
      audio.currentTime = ratio * dur;
      curTimeEl.textContent = fmt(audio.currentTime);
      requestAnimationFrame(drawEq);
    });

    if (fine && !reduce) {
      root.addEventListener('pointermove', (e) => {
        const rect = root.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        root.style.transform = `perspective(900px) rotateX(${(-ny * 2.2).toFixed(2)}deg) rotateY(${(nx * 2.2).toFixed(2)}deg)`;
      });
      root.addEventListener('pointerleave', () => {
        root.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)';
      });
    }

    function update({ title, artist, cover, playing, currentTime, duration }) {
      if (title) titleEl.textContent = title;
      if (artist) artistEl.textContent = artist;
      if (cover) uploadArtwork(cover.replace('1200x1200bb', '600x600bb'));
      isPlaying = Boolean(playing);
      playBtn.innerHTML = isPlaying ? PAUSE_SVG : PLAY_SVG;
      curTimeEl.textContent = fmt(currentTime);
      durTimeEl.textContent = fmt(duration > 0 ? duration : 30);
      if (isPlaying) kickEq();
      else requestAnimationFrame(drawEq);
    }

    requestAnimationFrame(drawEq);
    uploadArtwork(artImg.src);

    return { update };
  }

  return { mount, fmt };
})();
