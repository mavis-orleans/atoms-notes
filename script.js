/* ==========================================================================
   Atoms — interactive notes (Class 12 Physics, Chapter 12)
   Vanilla JS, no dependencies. Everything runs locally from index.html.
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------ *
   *  Helpers
   * ------------------------------------------------------------------ */
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

  const SUPS = { '-': '⁻', '+': '', '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  const sup = (value) => String(value).split('').map((ch) => (ch in SUPS ? SUPS[ch] : ch)).join('');

  /** Format a number in scientific notation with a real × and proper superscripts. */
  function sci(value, digits = 2) {
    if (!Number.isFinite(value)) return '—';
    if (value === 0) return '0';
    const sign = value < 0 ? '−' : '';
    const abs = Math.abs(value);
    let exp = Math.floor(Math.log10(abs));
    let mant = abs / Math.pow(10, exp);
    const p = Math.pow(10, digits);
    mant = Math.round(mant * p) / p;
    if (mant >= 10) { mant /= 10; exp += 1; }
    return `${sign}${mant.toFixed(digits)} × 10${sup(exp)}`;
  }

  /** Signed fixed-decimal number using a proper minus sign. Avoids "−0.00". */
  function fmtSigned(value, digits = 2) {
    const threshold = 0.5 * Math.pow(10, -digits);
    const clean = Math.abs(value) < threshold ? 0 : value;
    return `${clean < 0 ? '−' : ''}${Math.abs(clean).toFixed(digits)}`;
  }

  const reduceMotion = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  /** Approximate visible colour for a wavelength in nm (clamped to 380–750). */
  function wavelengthToRgb(wl) {
    const w = clamp(wl, 380, 750);
    let r = 0, g = 0, b = 0;
    if (w < 440) { r = -(w - 440) / (440 - 380); b = 1; }
    else if (w < 490) { g = (w - 440) / (490 - 440); b = 1; }
    else if (w < 510) { g = 1; b = -(w - 510) / (510 - 490); }
    else if (w < 580) { r = (w - 510) / (580 - 510); g = 1; }
    else if (w < 645) { r = 1; g = -(w - 645) / (645 - 580); }
    else { r = 1; }

    let factor = 1;
    if (w < 420) factor = 0.4 + 0.6 * (w - 380) / 40;
    else if (w > 700) factor = 0.4 + 0.6 * (750 - w) / 50;

    const conv = (c) => Math.round(255 * Math.pow(clamp(c * factor, 0, 1), 0.82));
    return [conv(r), conv(g), conv(b)];
  }

  function colourName(wl) {
    if (wl < 380) return 'ultraviolet';
    if (wl < 450) return 'violet';
    if (wl < 495) return 'blue';
    if (wl < 570) return 'green';
    if (wl < 590) return 'yellow';
    if (wl < 630) return 'orange';
    return 'red';
  }

  function svgEl(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
    if (text !== null) node.textContent = text;
    return node;
  }

  function svgText(x, y, text, className, extra = {}) {
    return svgEl('text', Object.assign({ x, y, class: className }, extra), text);
  }

  /* ------------------------------------------------------------------ *
   *  Range sliders: paint the filled part of the track
   * ------------------------------------------------------------------ */
  function paintRange(input) {
    if (!input || input.type !== 'range') return;
    const min = parseFloat(input.min || '0');
    const max = parseFloat(input.max || '100');
    const val = parseFloat(input.value);
    const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
    input.style.setProperty('--pct', `${clamp(pct, 0, 100).toFixed(2)}%`);
  }

  function initRanges() {
    $$('input[type="range"]').forEach((input) => {
      paintRange(input);
      input.addEventListener('input', () => paintRange(input));
    });
  }

  /* ------------------------------------------------------------------ *
   *  Top bar: scroll progress, active section, print
   * ------------------------------------------------------------------ */
  function initTopbar() {
    const printBtn = $('#printBtn');
    if (printBtn) printBtn.addEventListener('click', () => window.print());

    const bar = $('#scrollBar');
    const topbar = $('#topbar');
    const nav = $('.topnav');
    const links = $$('.topnav a');
    const sections = links
      .map((a) => document.getElementById((a.getAttribute('href') || '').slice(1)))
      .filter(Boolean);
    let ticking = false;
    let lastActive = '';

    function update() {
      const doc = document.documentElement;
      const max = doc.scrollHeight - window.innerHeight;
      if (bar) bar.style.width = `${max > 4 ? clamp(window.scrollY / max, 0, 1) * 100 : 0}%`;

      const headH = topbar ? topbar.offsetHeight : 0;
      const probeY = window.scrollY + headH + Math.min(150, window.innerHeight * 0.28);
      let activeId = '';
      const atBottom = window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
      if (atBottom && sections.length) {
        activeId = sections[sections.length - 1].id;
      } else {
        for (const section of sections) {
          const top = section.getBoundingClientRect().top + window.scrollY;
          if (top <= probeY) activeId = section.id;
        }
      }

      links.forEach((link) => {
        const on = activeId !== '' && link.getAttribute('href') === `#${activeId}`;
        link.classList.toggle('is-active', on);
        if (on) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      });

      if (activeId !== lastActive) {
        lastActive = activeId;
        if (activeId && nav && nav.scrollWidth > nav.clientWidth + 4) {
          const link = links.find((a) => a.getAttribute('href') === `#${activeId}`);
          if (link) {
            const lr = link.getBoundingClientRect();
            const nr = nav.getBoundingClientRect();
            const target = nav.scrollLeft + (lr.left - nr.left) - (nav.clientWidth - lr.width) / 2;
            nav.scrollTo({ left: Math.max(0, target), behavior: reduceMotion.matches ? 'auto' : 'smooth' });
          }
        }
      }
    }

    function requestUpdate() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        ticking = false;
        update();
      });
    }

    window.addEventListener('scroll', requestUpdate, { passive: true });
    window.addEventListener('resize', requestUpdate);
    update();
  }

  /* ------------------------------------------------------------------ *
   *  Print: open every <details> while printing, restore afterwards
   * ------------------------------------------------------------------ */
  function initPrint() {
    let autoOpened = [];
    window.addEventListener('beforeprint', () => {
      autoOpened = $$('details').filter((d) => !d.open);
      autoOpened.forEach((d) => { d.open = true; });
    });
    window.addEventListener('afterprint', () => {
      autoOpened.forEach((d) => { d.open = false; });
      autoOpened = [];
    });
  }

  /* ------------------------------------------------------------------ *
   *  Hero: pudding ↔ nucleus model switch
   * ------------------------------------------------------------------ */
  function initModelToggle() {
    const card = $('#modelCard');
    if (!card) return;
    const buttons = $$('.mode-btn', card);
    const tag = $('#modelTag');
    const caption = $('#modelCaption');
    const copy = {
      thomson: {
        tag: 'Thomson · 1898',
        caption: 'Positive charge spread evenly through the atom, with electrons embedded like seeds in a watermelon. No nucleus — no way to bounce an α-particle straight back.'
      },
      rutherford: {
        tag: 'Rutherford · 1911',
        caption: 'Almost all the mass and positive charge sit in a tiny nucleus, with electrons orbiting far outside. Most of the atom is empty space — and an α-particle can bounce straight back.'
      }
    };

    function setMode(mode) {
      if (!copy[mode]) return;
      card.dataset.mode = mode;
      buttons.forEach((btn) => {
        const on = btn.dataset.mode === mode;
        btn.classList.toggle('is-active', on);
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      if (tag) tag.textContent = copy[mode].tag;
      if (caption) caption.textContent = copy[mode].caption;
    }

    buttons.forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
  }


  /* ------------------------------------------------------------------ *
   *  Theme toggle (light default, optional dark glass theme)
   * ------------------------------------------------------------------ */
  function initTheme() {
    const root = document.documentElement;
    const button = $('#themeToggle');
    const meta = document.querySelector('meta[name="theme-color"]');
    const lightColor = '#f4efe4';
    const darkColor = '#08101d';
    const read = () => {
      try { return localStorage.getItem('notes-theme'); } catch (err) { return null; }
    };
    const write = (value) => {
      try { localStorage.setItem('notes-theme', value); } catch (err) { /* file:// or private mode */ }
    };
    const apply = (theme) => {
      const isDark = theme === 'dark';
      if (isDark) root.setAttribute('data-theme', 'dark');
      else root.removeAttribute('data-theme');
      if (meta) meta.setAttribute('content', isDark ? darkColor : lightColor);
      if (button) {
        button.setAttribute('aria-pressed', String(isDark));
        button.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
        button.title = isDark ? 'Switch to light theme' : 'Switch to dark theme';
        const label = button.querySelector('span');
        if (label) label.textContent = isDark ? 'Light' : 'Dark';
      }
    };
    apply(read() === 'dark' ? 'dark' : 'light');
    if (button) {
      button.addEventListener('click', () => {
        const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        write(next);
        apply(next);
      });
    }
    window.addEventListener('storage', (event) => {
      if (event.key === 'notes-theme') apply(event.newValue === 'dark' ? 'dark' : 'light');
    });
  }

  initTheme();
  initRanges();
  initTopbar();
  initPrint();
  initModelToggle();

  /* ------------------------------------------------------------------ *
   *  Interactive lab 01 — Rutherford scattering
   *  Dimensionless units: L = d/2 = kZe²/K, T = L/v₀, K = ½mv₀².
   *  Equation of motion: r'' = r / |r|³   (Coulomb repulsion).
   * ------------------------------------------------------------------ */
  const H_BAR = 1.054571817e-34;
  const H_PLANCK = 6.63e-34;
  const E_CHARGE = 1.6e-19;
  const C_LIGHT = 3e8;
  const HC_EV_NM = 1240;
  const RYDBERG_EV = 13.6;

  function initAlphaLab() {
    const lab = $('#alphaLab');
    if (!lab) return;

    const bSlider = $('#alphaB');
    const eSlider = $('#alphaEnergy');
    const targetSel = $('#alphaTarget');
    const bOut = $('#alphaBOut');
    const eOut = $('#alphaEnergyOut');
    const thetaEl = $('#alphaTheta');
    const rminEl = $('#alphaRmin');
    const dEl = $('#alphaD');
    const bRead = $('#alphaBRead');
    const statusEl = $('#alphaStatus');
    const pill = $('#alphaPill');
    const stageNote = $('#alphaStageNote');
    const ghostsEl = $('#alphaGhosts');
    const trailEl = $('#alphaTrail');
    const dotEl = $('#alphaDot');
    const graphEl = $('#alphaGraph');
    const presetBtns = $$('[data-alpha-preset]', lab);
    if (!bSlider || !eSlider || !targetSel || !trailEl || !graphEl) return;

    const NX = 470, NY = 190;
    const PX_PER_FM = 1.35;
    const B_MAX = 120;
    const KE_FM = 1.44; // k e² in MeV·fm
    const TARGETS = {
      '79': { name: 'gold', Z: 79 },
      '47': { name: 'silver', Z: 47 },
      '29': { name: 'copper', Z: 29 },
      '13': { name: 'aluminium', Z: 13 }
    };
    const GHOST_B = [6, 16, 30, 48, 72, 100];

    const dFm = (Z, K) => (2 * KE_FM * Z) / K;
    const thetaDeg = (d, b) => (b <= 0 ? 180 : 2 * Math.atan(d / (2 * b)) * 180 / Math.PI);
    const rminFm = (d, b) => (d / 2) * (1 + Math.sqrt(1 + Math.pow((2 * b) / d, 2)));

    /** Integrate one trajectory in dimensionless units and return pixel points. */
    function trajectory(d, b) {
      const L = d / 2;
      const pxPerU = L * PX_PER_FM;
      const bU = b / L;
      const rStart = 300;
      const v0 = Math.sqrt(Math.max(2 - 4 / rStart, 0.01));
      const y0 = bU / v0;
      const x0 = -Math.sqrt(Math.max(rStart * rStart - y0 * y0, 1));
      let x = x0, y = y0, vx = v0, vy = 0, t = 0;
      const points = [];
      let lastPx = -1e9, lastPy = -1e9;

      const accel = (px, py) => {
        const r2 = px * px + py * py;
        const inv = 1 / (r2 * Math.sqrt(r2));
        return [px * inv, py * inv];
      };

      for (let step = 0; step < 14000; step += 1) {
        const r = Math.hypot(x, y);
        const X = NX + x * pxPerU;
        const Y = NY - y * pxPerU;
        if (Math.hypot(X - lastPx, Y - lastPy) > 1.2) {
          points.push([X, Y]);
          lastPx = X; lastPy = Y;
        }
        // Stop once the path has left the stage: to the right, top/bottom,
        // or back out to the left after a rebound (vx < 0).
        if (t > 1 && (X > 760 || Y < -90 || Y > 470 || (X < -90 && vx < 0))) break;
        if (t > 4000) break;

        const h = clamp(0.02 * r, 0.0015, 1.0);
        // RK4 on [x, y, vx, vy], with a = r / |r|³
        const a1 = accel(x, y);
        const k1 = [vx, vy, a1[0], a1[1]];
        const a2 = accel(x + h * 0.5 * k1[0], y + h * 0.5 * k1[1]);
        const k2 = [vx + h * 0.5 * k1[2], vy + h * 0.5 * k1[3], a2[0], a2[1]];
        const a3 = accel(x + h * 0.5 * k2[0], y + h * 0.5 * k2[1]);
        const k3 = [vx + h * 0.5 * k2[2], vy + h * 0.5 * k2[3], a3[0], a3[1]];
        const a4 = accel(x + h * k3[0], y + h * k3[1]);
        const k4 = [vx + h * k3[2], vy + h * k3[3], a4[0], a4[1]];
        x += (h / 6) * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]);
        y += (h / 6) * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1]);
        vx += (h / 6) * (k1[2] + 2 * k2[2] + 2 * k3[2] + k4[2]);
        vy += (h / 6) * (k1[3] + 2 * k2[3] + 2 * k3[3] + k4[3]);
        t += h;
      }
      return points;
    }

    function pathFrom(points) {
      if (!points.length) return '';
      return `M ${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}`;
    }

    function drawGhosts(d) {
      if (!ghostsEl) return;
      ghostsEl.innerHTML = '';
      GHOST_B.forEach((b) => {
        const pts = trajectory(d, b);
        ghostsEl.appendChild(svgEl('path', {
          d: pathFrom(pts),
          fill: 'none',
          stroke: 'rgba(245, 196, 81, 0.24)',
          'stroke-width': '1.4',
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round'
        }));
      });
    }

    function drawGraph(d, b, theta) {
      const x0 = 46, x1 = 424, y0 = 22, y1 = 198;
      const xOf = (v) => x0 + (v / B_MAX) * (x1 - x0);
      const yOf = (deg) => y1 - ((deg - 0) / 180) * (y1 - y0);
      const parts = [];

      // grid
      [45, 90, 135].forEach((deg) => {
        parts.push(`<line class="graph-grid" x1="${x0}" y1="${yOf(deg).toFixed(1)}" x2="${x1}" y2="${yOf(deg).toFixed(1)}"/>`);
      });
      [30, 60, 90].forEach((v) => {
        parts.push(`<line class="graph-grid" x1="${xOf(v).toFixed(1)}" y1="${y0}" x2="${xOf(v).toFixed(1)}" y2="${y1}"/>`);
      });

      // axes
      parts.push(`<line class="graph-axis" x1="${x0}" y1="${y1}" x2="${x1}" y2="${y1}"/>`);
      parts.push(`<line class="graph-axis" x1="${x0}" y1="${y1}" x2="${x0}" y2="${y0}"/>`);

      // ticks + labels
      [0, 30, 60, 90, 120].forEach((v) => {
        parts.push(`<line class="graph-axis" x1="${xOf(v).toFixed(1)}" y1="${y1}" x2="${xOf(v).toFixed(1)}" y2="${y1 + 4}"/>`);
        parts.push(`<text class="graph-text" x="${xOf(v).toFixed(1)}" y="${y1 + 16}" text-anchor="middle">${v}</text>`);
      });
      [0, 45, 90, 135, 180].forEach((deg) => {
        parts.push(`<line class="graph-axis" x1="${x0 - 4}" y1="${yOf(deg).toFixed(1)}" x2="${x0}" y2="${yOf(deg).toFixed(1)}"/>`);
        parts.push(`<text class="graph-text" x="${x0 - 8}" y="${(yOf(deg) + 3).toFixed(1)}" text-anchor="end">${deg}°</text>`);
      });
      parts.push(`<text class="graph-axis-title" x="${(x0 + x1) / 2}" y="${y1 + 35}" text-anchor="middle">IMPACT PARAMETER b (fm)</text>`);
      parts.push(`<text class="graph-axis-title" x="12" y="${(y0 + y1) / 2}" text-anchor="middle" transform="rotate(-90 12 ${(y0 + y1) / 2})">SCATTERING ANGLE θ</text>`);

      // θ(b) curve
      const seg = [];
      for (let v = 0; v <= B_MAX; v += 2) {
        seg.push(`${xOf(v).toFixed(1)} ${yOf(thetaDeg(d, v)).toFixed(1)}`);
      }
      parts.push(`<path class="graph-curve" d="M ${seg.join(' L ')}"/>`);

      // marker
      const mx = xOf(b), my = yOf(theta);
      parts.push(`<line class="graph-marker-line" x1="${mx.toFixed(1)}" y1="${my.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${y1}"/>`);
      parts.push(`<line class="graph-marker-line" x1="${x0}" y1="${my.toFixed(1)}" x2="${mx.toFixed(1)}" y2="${my.toFixed(1)}"/>`);
      parts.push(`<circle class="graph-marker" cx="${mx.toFixed(1)}" cy="${my.toFixed(1)}" r="5"/>`);
      const nearTop = my < y0 + 26;
      const lblX = clamp(mx + (mx > x1 - 70 ? -8 : 10), x0 + 6, x1 - 6);
      const anchor = mx > x1 - 70 ? 'end' : 'start';
      const lblY = nearTop ? my + 18 : clamp(my - 10, y0 + 14, y1 - 6);
      parts.push(`<text class="graph-text graph-text--hot" x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="${anchor}">θ = ${theta.toFixed(1)}°</text>`);
      graphEl.innerHTML = parts.join('');
    }

    function presetB(kind, d) {
      if (kind === 'headon') return 0;
      if (kind === 'right') return Math.round((d / 2) * 2) / 2; // nearest 0.5 fm → θ ≈ 90°
      return Math.round(d * 1.5 * 2) / 2; // glancing ≈ 37°
    }

    function syncPresetButtons(d, b) {
      presetBtns.forEach((btn) => {
        const target = presetB(btn.dataset.alphaPreset, d);
        btn.classList.toggle('is-active', Math.abs(target - b) < 0.26);
      });
    }

    function fmtB(v) {
      return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1);
    }

    function update(recomputeGhosts = false) {
      const Z = parseFloat(targetSel.value);
      const target = TARGETS[targetSel.value] || TARGETS['79'];
      const K = parseFloat(eSlider.value);
      const b = clamp(parseFloat(bSlider.value), 0, B_MAX);
      const d = dFm(Z, K);
      const theta = thetaDeg(d, b);
      const rmin = rminFm(d, b);

      if (recomputeGhosts) drawGhosts(d);

      const pts = trajectory(d, b);
      trailEl.setAttribute('d', pathFrom(pts));

      // Reference lines for the impact parameter: the undeviated path at height b
      // and the perpendicular gap from the nucleus axis.
      const yImpact = NY - b * PX_PER_FM;
      const incomingEl = $('#alphaIncoming', lab);
      const impactEl = $('#alphaImpactLine', lab);
      const bLabelEl = $('#alphaBLabel', lab);
      if (incomingEl) {
        incomingEl.setAttribute('y1', yImpact.toFixed(1));
        incomingEl.setAttribute('y2', yImpact.toFixed(1));
        incomingEl.setAttribute('x2', String(NX - 26));
        incomingEl.setAttribute('opacity', b > 0.5 ? '1' : '0');
      }
      if (impactEl) {
        impactEl.setAttribute('x1', String(NX - 26));
        impactEl.setAttribute('x2', String(NX - 26));
        impactEl.setAttribute('y1', NY.toFixed(1));
        impactEl.setAttribute('y2', yImpact.toFixed(1));
        impactEl.setAttribute('opacity', b > 0.5 ? '1' : '0');
      }
      if (bLabelEl) {
        bLabelEl.setAttribute('x', String(NX - 32));
        bLabelEl.setAttribute('y', ((NY + yImpact) / 2 + 4).toFixed(1));
        bLabelEl.setAttribute('text-anchor', 'end');
        bLabelEl.setAttribute('opacity', b > 0.5 ? '1' : '0');
      }
      if (dotEl && pts.length) {
        // Put the glowing marker at the point of closest approach to the nucleus.
        let shown = pts[0];
        let best = Infinity;
        pts.forEach(([px, py]) => {
          const dist = Math.hypot(px - NX, py - NY);
          if (dist < best) { best = dist; shown = [px, py]; }
        });
        dotEl.setAttribute('transform', `translate(${shown[0].toFixed(1)} ${shown[1].toFixed(1)})`);
      }

      if (bOut) bOut.textContent = `${fmtB(b)} fm`;
      if (eOut) eOut.textContent = `${K.toFixed(1)} MeV`;
      if (thetaEl) thetaEl.textContent = theta.toFixed(1);
      if (rminEl) rminEl.textContent = rmin.toFixed(1);
      if (dEl) dEl.textContent = d.toFixed(1);
      if (bRead) bRead.textContent = fmtB(b);
      if (pill) pill.textContent = `${target.name} · ${K.toFixed(1)} MeV`;
      if (stageNote) stageNote.textContent = `closest approach ${rmin.toFixed(1)} fm`;
      if (statusEl) {
        if (b === 0) {
          statusEl.innerHTML = `<strong>Head-on shot.</strong> The α stops at the closest-approach distance d = ${d.toFixed(1)} fm and bounces straight back (θ = 180°). Notice that d is far larger than the actual nuclear radius — the α turns back without touching the nucleus.`;
        } else {
          statusEl.innerHTML = `At <strong>b = ${fmtB(b)} fm</strong> the α is deflected through <strong>θ = ${theta.toFixed(1)}°</strong>. Its closest approach is ${rmin.toFixed(1)} fm, while the head-on distance is d = ${d.toFixed(1)} fm. ${theta > 90 ? 'A large-angle bounce needs a tiny, massive nucleus.' : theta > 20 ? 'A moderate deflection: the α passed outside the head-on distance.' : 'A glancing pass: the α barely feels the nucleus.'}`;
        }
      }
      drawGraph(d, b, theta);
      syncPresetButtons(d, b);
      paintRange(bSlider);
    }

    bSlider.addEventListener('input', () => update(false));
    eSlider.addEventListener('input', () => update(true));
    targetSel.addEventListener('change', () => update(true));

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const Z = parseFloat(targetSel.value);
        const K = parseFloat(eSlider.value);
        const d = dFm(Z, K);
        bSlider.value = String(clamp(presetB(btn.dataset.alphaPreset, d), 0, B_MAX));
        update(false);
      });
    });

    update(true);
  }

  /* ------------------------------------------------------------------ *
   *  Interactive lab 02 — Bohr orbit explorer
   * ------------------------------------------------------------------ */
  function initBohrLab() {
    const lab = $('#bohrLab');
    if (!lab) return;
    const slider = $('#bohrN');
    const nOut = $('#bohrNOut');
    const eEl = $('#bohrE');
    const rEl = $('#bohrR');
    const vEl = $('#bohrV');
    const ionEl = $('#bohrIon');
    const rMini = $('#bohrRadiusMini');
    const vMini = $('#bohrSpeedMini');
    const iMini = $('#bohrIonMini');
    const pill = $('#bohrPill');
    const statusEl = $('#bohrStatus');
    const stageNote = $('#bohrStageNote');
    const scene = $('#bohrScene');
    const graph = $('#bohrGraph');
    const presetBtns = $$('[data-bohr-preset]', lab);
    if (!slider || !scene || !graph) return;

    const A0_NM = 0.0529;
    const V1 = 2.18e6;
    const CX = 320, CY = 170;
    const SCHEMATIC_R = [40, 60, 80, 98, 114, 128];

    function eToY(E) {
      const pts = [[-14, 208], [-3.4, 150], [-1.0, 100], [-0.3, 62], [0.8, 26]];
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [e1, y1] = pts[i];
        const [e2, y2] = pts[i + 1];
        if (E <= e2 || i === pts.length - 2) {
          return y1 + ((E - e1) / (e2 - e1)) * (y2 - y1);
        }
      }
      return pts[pts.length - 1][1];
    }

    function drawScene(n, rSchematic) {
      scene.innerHTML = '';
      // all allowed orbits
      for (let k = 1; k <= 6; k += 1) {
        const r = SCHEMATIC_R[k - 1];
        const on = k === n;
        scene.appendChild(svgEl('circle', {
          cx: CX, cy: CY, r,
          class: `bohr-orbit${on ? ' is-on' : ''}`
        }));
        const lx = CX;
        const ly = CY - r - 6;
        scene.appendChild(svgText(lx.toFixed(1), ly.toFixed(1), `n=${k}`, `bohr-orbit-num${on ? ' is-on' : ''}`, { 'text-anchor': 'middle' }));
      }
      // central proton
      scene.appendChild(svgEl('circle', { cx: CX, cy: CY, r: 16, class: 'bohr-proton-glow' }));
      scene.appendChild(svgEl('circle', { cx: CX, cy: CY, r: 6.5, class: 'bohr-proton' }));
      scene.appendChild(svgText(CX, CY + 21, 'proton', 'bohr-centre-label', { 'text-anchor': 'middle' }));

      // revolving electron group (rotates about the nucleus)
      const rotor = svgEl('g', { class: 'bohr-rotor' });
      rotor.style.animationDuration = `${(6 + n * 1.9).toFixed(1)}s`;
      rotor.appendChild(svgEl('line', { x1: CX, y1: CY, x2: CX + rSchematic, y2: CY, class: 'bohr-radius-line' }));
      rotor.appendChild(svgEl('circle', { cx: CX + rSchematic, cy: CY, r: 13, class: 'bohr-electron-glow' }));
      rotor.appendChild(svgEl('circle', { cx: CX + rSchematic, cy: CY, r: 5, class: 'bohr-electron' }));
      scene.appendChild(rotor);
    }

    function drawGraph(n) {
      const x0 = 58, x1 = 392;
      const parts = [];
      const yLimit = eToY(0);
      parts.push(`<rect class="graph-continuum" x="${x0}" y="${eToY(0.8).toFixed(1)}" width="${x1 - x0}" height="${(yLimit - eToY(0.8)).toFixed(1)}"/>`);
      parts.push(`<text class="graph-text" x="${x1}" y="${(eToY(0.8) + 10).toFixed(1)}" text-anchor="end">continuum · free electron</text>`);
      const levels = [1, 2, 3, 4, 5, 6];
      levels.forEach((k) => {
        const E = -RYDBERG_EV / (k * k);
        const y = eToY(E);
        const on = k === n;
        parts.push(`<line class="graph-level${on ? ' is-on' : ''}" x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}"/>`);
        parts.push(`<text class="graph-text${on ? ' graph-text--hot' : ''}" x="${x0 - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end">n=${k}</text>`);
        parts.push(`<text class="graph-text${on ? ' graph-text--hot' : ''}" x="${x1 + 8}" y="${(y + 3).toFixed(1)}" text-anchor="start">${fmtSigned(E, 2)}</text>`);
        if (on) parts.push(`<circle class="graph-dot" cx="${x0 + 10}" cy="${y.toFixed(1)}" r="4"/>`);
      });
      parts.push(`<line class="graph-level graph-level--limit" x1="${x0}" y1="${yLimit.toFixed(1)}" x2="${x1}" y2="${yLimit.toFixed(1)}"/>`);
      parts.push(`<text class="graph-text" x="${x0 - 8}" y="${(yLimit + 3).toFixed(1)}" text-anchor="end">∞</text>`);
      parts.push(`<text class="graph-text" x="${x1 + 8}" y="${(yLimit + 3).toFixed(1)}" text-anchor="start">0</text>`);
      parts.push(`<text class="graph-axis-title" x="${(x0 + x1) / 2}" y="238" text-anchor="middle">Eₙ = −13.6 / n² eV · SPACING SCHEMATIC</text>`);
      graph.innerHTML = parts.join('');
    }

    function update() {
      const n = parseInt(slider.value, 10);
      const rNm = n * n * A0_NM;
      const rPm = rNm * 1000;
      const v = V1 / n;
      const E = -RYDBERG_EV / (n * n);
      const ion = RYDBERG_EV / (n * n);

      if (nOut) nOut.textContent = String(n);
      if (eEl) eEl.textContent = fmtSigned(E, 2);
      if (rEl) rEl.textContent = rPm.toFixed(1);
      if (vEl) vEl.textContent = sci(v, 2);
      if (ionEl) ionEl.textContent = ion.toFixed(2);
      if (rMini) rMini.textContent = `${rNm.toFixed(rNm < 0.1 ? 4 : 3)} nm`;
      if (vMini) vMini.textContent = `${sci(v, 2)} m s⁻¹`;
      if (iMini) iMini.textContent = `${ion.toFixed(2)} eV`;
      if (pill) pill.textContent = n === 1 ? 'n = 1 · ground state' : `n = ${n} · excited state`;
      if (stageNote) stageNote.textContent = `schematic spacing — real rₙ = ${rNm.toFixed(3)} nm = ${n}²a₀`;
      if (statusEl) {
        if (n === 1) {
          statusEl.innerHTML = `<strong>Ground state.</strong> r₁ = 52.9 pm = a₀, v₁ = 2.18 × 10⁶ m s⁻¹, E₁ = −13.60 eV. Removing the electron from here takes the full <strong>13.60 eV</strong> — the ionisation energy of hydrogen.`;
        } else {
          statusEl.innerHTML = `<strong>n = ${n}.</strong> r = ${n}²a₀ = ${rPm.toFixed(1)} pm (${n * n}× the ground-state radius) and v = v₁/${n} = ${sci(v, 2)} m s⁻¹. E = −13.60/${n * n} = ${fmtSigned(E, 2)} eV, so only <strong>${ion.toFixed(2)} eV</strong> is needed to ionise from this level.`;
        }
      }
      drawScene(n, SCHEMATIC_R[n - 1]);
      drawGraph(n);
      presetBtns.forEach((btn) => btn.classList.toggle('is-active', parseInt(btn.dataset.bohrPreset, 10) === n));
      paintRange(slider);
    }

    slider.addEventListener('input', update);
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        slider.value = btn.dataset.bohrPreset;
        update();
      });
    });
    update();
  }

  /* ------------------------------------------------------------------ *
   *  Interactive lab 03 — hydrogen line generator
   * ------------------------------------------------------------------ */
  function initSpecLab() {
    const lab = $('#spectrumLab');
    if (!lab) return;
    const upper = $('#specUpper');
    const lower = $('#specLower');
    const deEl = $('#specDE');
    const lamEl = $('#specLambda');
    const nuEl = $('#specNu');
    const seriesEl = $('#specSeries');
    const seriesNote = $('#specSeriesNote');
    const colourEl = $('#specColourName');
    const swatch = $('#specSwatch');
    const pill = $('#specPill');
    const stageNote = $('#specStageNote');
    const statusEl = $('#specStatus');
    const marker = $('#specMarker');
    const markerLabel = $('#specMarkerLabel');
    const scaleNote = $('#specScaleNote');
    const scene = $('#specScene');
    const presetBtns = $$('[data-spec-preset]', lab);
    if (!upper || !lower || !scene || !deEl) return;

    const SERIES = { 1: 'Lyman', 2: 'Balmer', 3: 'Paschen', 4: 'Brackett', 5: 'Pfund' };
    const GREEK = ['α', 'β', 'γ', 'δ', 'ε', 'ζ'];

    function specY(E) {
      const pts = [[-14, 318], [-3.4, 235], [-1.0, 165], [-0.3, 110], [0.8, 50]];
      for (let i = 0; i < pts.length - 1; i += 1) {
        const [e1, y1] = pts[i];
        const [e2, y2] = pts[i + 1];
        if (E <= e2 || i === pts.length - 2) {
          return y1 + ((E - e1) / (e2 - e1)) * (y2 - y1);
        }
      }
      return pts[pts.length - 1][1];
    }

    function fillLowerOptions(ni, wanted) {
      const current = wanted !== undefined ? wanted : parseInt(lower.value, 10);
      lower.innerHTML = '';
      for (let k = 1; k < ni; k += 1) {
        const opt = document.createElement('option');
        opt.value = String(k);
        opt.textContent = `n = ${k}`;
        lower.appendChild(opt);
      }
      if (current >= 1 && current < ni) lower.value = String(current);
      else lower.value = String(ni - 1);
      paintRange(lower);
    }

    function photonColour(lam) {
      if (lam < 380) return { hex: '#b79bff', visible: false, kind: 'ultraviolet' };
      if (lam > 700) return { hex: '#ff9b85', visible: false, kind: 'infrared' };
      const [r, g, b] = wavelengthToRgb(lam);
      const mix = (c) => Math.round(c + (255 - c) * 0.12);
      return { hex: `rgb(${mix(r)}, ${mix(g)}, ${mix(b)})`, visible: true, kind: colourName(lam) };
    }

    function drawScene(ni, nf, lam, DE, colHex) {
      const x0 = 88, x1 = 300;
      const yUpper = specY(-RYDBERG_EV / (ni * ni));
      const yLower = specY(-RYDBERG_EV / (nf * nf));
      const yLimit = specY(0);
      const parts = [];

      // continuum band above E = 0
      parts.push(`<rect x="${x0}" y="30" width="${x1 - x0}" height="${(yLimit - 30).toFixed(1)}" fill="rgba(99,214,194,0.07)"/>`);
      parts.push(`<text x="${x0 + 8}" y="46" fill="rgba(255,255,255,0.38)" font-family="var(--font-mono)" font-size="9">continuum (E ≥ 0)</text>`);

      // levels 1..6 and ∞
      for (let k = 1; k <= 6; k += 1) {
        const E = -RYDBERG_EV / (k * k);
        const y = specY(E);
        const hot = k === ni || k === nf;
        parts.push(`<line x1="${x0}" y1="${y.toFixed(1)}" x2="${x1}" y2="${y.toFixed(1)}" stroke="${hot ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.26)'}" stroke-width="${hot ? 2 : 1.3}" stroke-linecap="round"/>`);
        parts.push(`<text x="${x0 - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" fill="${hot ? '#fff' : 'rgba(255,255,255,0.5)'}" font-family="var(--font-mono)" font-size="9.5" font-weight="${hot ? 600 : 500}">n=${k}</text>`);
        parts.push(`<text x="${x1 + 8}" y="${(y + 3).toFixed(1)}" text-anchor="start" fill="${hot ? '#fff' : 'rgba(255,255,255,0.45)'}" font-family="var(--font-mono)" font-size="9">${fmtSigned(E, 2)}</text>`);
      }
      parts.push(`<line x1="${x0}" y1="${yLimit.toFixed(1)}" x2="${x1}" y2="${yLimit.toFixed(1)}" stroke="#63d6c2" stroke-width="1.3" stroke-dasharray="5 4"/>`);
      parts.push(`<text x="${x0 - 8}" y="${(yLimit + 3).toFixed(1)}" text-anchor="end" fill="rgba(255,255,255,0.5)" font-family="var(--font-mono)" font-size="9.5">∞</text>`);
      parts.push(`<text x="${x1 + 8}" y="${(yLimit + 3).toFixed(1)}" text-anchor="start" fill="rgba(255,255,255,0.45)" font-family="var(--font-mono)" font-size="9">0</text>`);

      // transition arrow
      const ax = 198;
      parts.push(`<line x1="${ax}" y1="${yUpper.toFixed(1)}" x2="${ax}" y2="${(yLower - 8).toFixed(1)}" stroke="#f5c451" stroke-width="2.4" stroke-linecap="round"/>`);
      parts.push(`<path d="M ${ax} ${yLower.toFixed(1)} L ${ax - 6} ${(yLower - 11).toFixed(1)} L ${ax + 6} ${(yLower - 11).toFixed(1)} Z" fill="#f5c451"/>`);
      parts.push(`<circle cx="${ax}" cy="${yUpper.toFixed(1)}" r="5.5" fill="#8fb0ff" stroke="#fff" stroke-width="1.6"/>`);
      parts.push(`<text x="${ax + 12}" y="${(yUpper - 8).toFixed(1)}" fill="rgba(255,255,255,0.72)" font-family="var(--font-mono)" font-size="9.5">nᵢ = ${ni}</text>`);
      parts.push(`<text x="${ax + 12}" y="${(yLower - 12).toFixed(1)}" fill="rgba(255,255,255,0.72)" font-family="var(--font-mono)" font-size="9.5">n_f = ${nf}</text>`);
      parts.push(`<text x="${ax - 10}" y="${((yUpper + yLower) / 2 + 4).toFixed(1)}" text-anchor="end" fill="#f5c451" font-family="var(--font-mono)" font-size="10.5" font-weight="600">ΔE = ${DE.toFixed(2)} eV</text>`);

      // heading over the photon
      parts.push(`<text x="490" y="112" text-anchor="middle" fill="rgba(255,255,255,0.46)" font-family="var(--font-mono)" font-size="8.5" letter-spacing="1">ONE PHOTON OUT</text>`);

      // photon wave
      const waveX0 = 372, waveX1 = 610, waveY = 168, amp = 15;
      const cycles = clamp(2400 / lam, 1.5, 8);
      const wave = [];
      const samples = 110;
      for (let i = 0; i <= samples; i += 1) {
        const t = i / samples;
        const x = waveX0 + t * (waveX1 - waveX0);
        const y = waveY - amp * Math.sin(2 * Math.PI * cycles * t);
        wave.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
      }
      parts.push(`<path d="${wave.join(' ')}" fill="none" stroke="${colHex}" stroke-width="10" stroke-linecap="round" opacity="0.16"/>`);
      parts.push(`<path d="${wave.join(' ')}" class="spec-wave" stroke="${colHex}"/>`);
      // photon arrow at the right edge
      parts.push(`<path d="M 612 150 L 626 168 L 612 186 Z" fill="${colHex}" opacity="0.9"/>`);

      parts.push(`<text x="490" y="226" text-anchor="middle" fill="#fff" font-family="var(--font-mono)" font-size="11.5" font-weight="600">hν = ${DE.toFixed(2)} eV</text>`);
      parts.push(`<text x="490" y="245" text-anchor="middle" fill="${colHex}" font-family="var(--font-mono)" font-size="10">λ = ${lam < 200 ? lam.toFixed(1) : Math.round(lam)} nm</text>`);
      scene.innerHTML = parts.join('');
    }

    function update() {
      const ni = parseInt(upper.value, 10);
      let nf = parseInt(lower.value, 10);
      if (!(nf >= 1 && nf < ni)) { nf = ni - 1; lower.value = String(nf); }

      const DE = RYDBERG_EV * (1 / (nf * nf) - 1 / (ni * ni));
      const lam = HC_EV_NM / DE;
      // Keep ν consistent with the displayed λ: ν = c/λ.
      const nu = C_LIGHT / (lam * 1e-9);
      const series = SERIES[nf] || `n_f = ${nf}`;
      const greek = GREEK[ni - nf - 1] || '';
      const lineName = `${series} ${greek}`;
      const col = photonColour(lam);
      const lamText = lam < 200 ? lam.toFixed(1) : String(Math.round(lam));

      if (deEl) deEl.textContent = DE.toFixed(2);
      if (lamEl) lamEl.textContent = lamText;
      if (nuEl) nuEl.textContent = sci(nu, 2);
      if (seriesEl) seriesEl.textContent = series;
      if (seriesNote) seriesNote.innerHTML = `n<sub>f</sub> = ${nf} · ${lineName}`;
      if (colourEl) colourEl.textContent = col.visible ? `${col.kind} · visible` : `${col.kind} · invisible`;
      if (swatch) {
        swatch.style.background = col.hex;
        swatch.style.boxShadow = `0 0 12px ${col.hex}55`;
      }
      if (pill) pill.textContent = `${ni} → ${nf} · ${series}`;
      if (stageNote) {
        stageNote.textContent = col.visible
          ? `${col.kind} line — visible`
          : lam < 380 ? 'ultraviolet — invisible to the eye' : 'infrared — invisible to the eye';
      }
      if (statusEl) {
        const vis = col.visible
          ? `The colour is ${col.kind}, so this line is visible.`
          : lam < 380
            ? 'This wavelength is in the ultraviolet — invisible to the eye.'
            : 'This wavelength is in the infrared — invisible to the eye.';
        statusEl.innerHTML = `<strong>${ni} → ${nf} (${lineName}).</strong> The electron loses ΔE = ${DE.toFixed(2)} eV, so one photon leaves with hν = ${DE.toFixed(2)} eV, λ = ${lamText} nm and ν = ${sci(nu, 2)} Hz. ${vis}`;
      }

      if (marker && markerLabel) {
        const visible = lam >= 380 && lam <= 700;
        const pos = clamp(((lam - 380) / 320) * 100, 0, 100);
        marker.classList.toggle('is-off', !visible);
        markerLabel.classList.toggle('is-off', !visible);
        if (visible) {
          marker.style.setProperty('--pos', `${pos.toFixed(2)}%`);
          markerLabel.style.setProperty('--pos', `${clamp(pos, 8, 92).toFixed(2)}%`);
          markerLabel.textContent = `${lamText} nm`;
        }
      }
      if (scaleNote) {
        if (lam < 380) scaleNote.textContent = `λ = ${lamText} nm lies below 380 nm: ultraviolet, so it falls outside this visible strip.`;
        else if (lam > 700) scaleNote.textContent = `λ = ${lamText} nm lies beyond 700 nm: infrared, so it falls outside this visible strip.`;
        else scaleNote.textContent = `In the visible range: the ${col.kind} ${lineName} line at ${lamText} nm.`;
      }

      drawScene(ni, nf, lam, DE, col.hex);

      presetBtns.forEach((btn) => {
        const [a, b] = btn.dataset.specPreset.split('-').map(Number);
        btn.classList.toggle('is-active', a === ni && b === nf);
      });
    }

    upper.addEventListener('change', () => {
      fillLowerOptions(parseInt(upper.value, 10));
      update();
    });
    lower.addEventListener('change', update);

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const [ni, nf] = btn.dataset.specPreset.split('-').map(Number);
        upper.value = String(ni);
        fillLowerOptions(ni, nf);
        update();
      });
    });

    fillLowerOptions(parseInt(upper.value, 10), parseInt(lower.value, 10));
    update();
  }

  /* ------------------------------------------------------------------ *
   *  Interactive lab 04 — standing waves on a circular orbit
   * ------------------------------------------------------------------ */
  function initWaveLab() {
    const lab = $('#waveLab');
    if (!lab) return;
    const slider = $('#waveN');
    const nOut = $('#waveNOut');
    const countEl = $('#waveCount');
    const fitEl = $('#waveFit');
    const fitNote = $('#waveFitNote');
    const fitBox = $('#waveFitBox');
    const rEl = $('#waveR');
    const lamEl = $('#waveLambda');
    const pill = $('#wavePill');
    const stageNote = $('#waveStageNote');
    const statusEl = $('#waveStatus');
    const scene = $('#waveScene');
    const presetBtns = $$('[data-wave-preset]', lab);
    if (!slider || !scene) return;

    const CX = 320, CY = 170, R = 95, AMP = 26;
    const A0_NM = 0.0529;

    function fmtN(v) {
      return Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)) : v.toFixed(1);
    }

    function update() {
      const n = parseFloat(slider.value);
      const whole = Math.abs(n - Math.round(n)) < 1e-9;
      const rNm = n * n * A0_NM;
      const lamNm = 2 * Math.PI * A0_NM * n;

      if (nOut) nOut.textContent = fmtN(n);
      if (countEl) countEl.textContent = fmtN(n);
      if (fitEl) fitEl.textContent = whole ? 'Yes' : 'No';
      if (fitNote) fitNote.textContent = whole ? 'resonant' : 'cancels';
      if (fitBox) fitBox.classList.toggle('is-bad', !whole);
      if (rEl) rEl.textContent = rNm.toFixed(3);
      if (lamEl) lamEl.textContent = lamNm.toFixed(3);
      if (pill) pill.textContent = whole ? `n = ${Math.round(n)} · closed wave` : `n = ${fmtN(n)} · misfit`;
      if (stageNote) {
        stageNote.textContent = whole
          ? `${Math.round(n)} whole wavelength${Math.round(n) === 1 ? '' : 's'} fit exactly`
          : 'ends out of step — the wave cancels itself';
      }
      if (statusEl) {
        if (whole) {
          statusEl.innerHTML = `<strong>n = ${Math.round(n)}.</strong> Exactly ${Math.round(n)} de Broglie wavelength${Math.round(n) === 1 ? '' : 's'} fit${Math.round(n) === 1 ? 's' : ''} around the orbit — the wave closes on itself, so it is a standing wave. For hydrogen this is the n = ${Math.round(n)} Bohr orbit: r = n²a₀ = ${rNm.toFixed(3)} nm and λ = 2πr/n = ${lamNm.toFixed(3)} nm.`;
        } else {
          statusEl.innerHTML = `<strong>n = ${fmtN(n)}.</strong> The wave returns to its starting point exactly out of step with itself, so the ends do not meet — destructive interference cancels it. No standing wave, no allowed orbit: Bohr’s quantum number must be a whole number. (The radius shown is the hypothetical n²a₀ value for comparison.)`;
        }
      }

      // build the wave path
      const samples = 360;
      const pts = [];
      for (let i = 0; i <= samples; i += 1) {
        const a = (i / samples) * Math.PI * 2;
        const r = R + AMP * Math.cos(n * a);
        pts.push([CX + r * Math.cos(a), CY - r * Math.sin(a)]);
      }
      const dPath = `M ${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L ')}${whole ? ' Z' : ''}`;

      const parts = [];
      parts.push(`<circle class="wave-ref" cx="${CX}" cy="${CY}" r="${R}"/>`);
      parts.push(`<path class="wave-path${whole ? '' : ' is-misfit'}" d="${dPath}"/>`);
      if (whole) {
        parts.push(`<circle cx="${CX + R + AMP}" cy="${CY}" r="4.5" fill="#63d6c2"/>`);
      } else {
        parts.push(`<circle class="wave-seam" cx="${CX + R + AMP}" cy="${CY}" r="5.5"/>`);
        parts.push(`<circle class="wave-seam" cx="${CX + R - AMP}" cy="${CY}" r="5.5"/>`);
        parts.push(`<line x1="${CX + R - AMP}" y1="${CY + 26}" x2="${CX + R + AMP}" y2="${CY + 26}" stroke="rgba(255,179,159,0.75)" stroke-width="1.6"/>`);
        parts.push(`<text class="wave-label" x="${CX + R}" y="${CY + 44}" text-anchor="middle">ends miss by 2A</text>`);
      }
      parts.push(`<text class="wave-center" x="${CX}" y="${CY + 8}" text-anchor="middle">n = ${fmtN(n)}</text>`);
      if (whole) {
        parts.push(`<text class="wave-label" x="${CX + R + AMP + 12}" y="${CY + 4}">join</text>`);
      }
      scene.innerHTML = parts.join('');

      presetBtns.forEach((btn) => btn.classList.toggle('is-active', Math.abs(parseFloat(btn.dataset.wavePreset) - n) < 1e-9));
      paintRange(slider);
    }

    slider.addEventListener('input', update);
    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        slider.value = btn.dataset.wavePreset;
        update();
      });
    });
    update();
  }

  initAlphaLab();
  initBohrLab();
  initSpecLab();
  initWaveLab();

  // On narrow screens the stage scrolls horizontally; start with the key part
  // of each diagram in view rather than the empty left edge.
  function centreLabStages() {
    $$('.lab-stage').forEach((stage) => {
      const max = stage.scrollWidth - stage.clientWidth;
      if (max > 4) stage.scrollLeft = Math.round(max / 2);
    });
  }
  centreLabStages();
  window.addEventListener('load', centreLabStages);

  /* ------------------------------------------------------------------ *
   *  10-question quick quiz
   * ------------------------------------------------------------------ */
  function initQuiz() {
    const root = $('#quiz');
    if (!root) return;
    const body = $('#quizBody');
    const result = $('#quizResult');
    const counter = $('#quizCounter');
    const topicEl = $('#quizTopic');
    const questionEl = $('#quizQuestion');
    const optionsEl = $('#quizOptions');
    const feedbackEl = $('#quizFeedback');
    const nextBtn = $('#quizNext');
    const scoreEl = $('#quizScore');
    const progressBar = $('#quizProgressBar');
    const resultNum = $('#resultNum');
    const resultTitle = $('#resultTitle');
    const resultMsg = $('#resultMsg');
    const resultReview = $('#resultReview');
    const retryBtn = $('#quizRetry');
    if (!body || !result || !optionsEl || !nextBtn) return;

    const QUESTIONS = [
      {
        topic: 'Atomic models',
        q: 'Rutherford’s nuclear model concluded that most of an atom’s volume is…',
        options: ['Positive charge spread uniformly', 'Empty space', 'Filled with electrons', 'The nucleus itself'],
        answer: 1,
        explain: 'The nucleus is 10⁴–10⁵ times smaller than the atom. Nearly all the mass and positive charge sit in that tiny nucleus, so most of the atom is empty space.'
      },
      {
        topic: 'Alpha scattering',
        q: 'About 1 in 8000 α-particles was deflected by more than 90°. This is evidence that…',
        options: [
          'Electrons are heavier than α-particles',
          'Positive charge and most of the mass are concentrated in a tiny nucleus',
          'Gold atoms are unstable',
          'α-particles carry no charge'
        ],
        answer: 1,
        explain: 'A large-angle bounce needs a strong repulsive force from a very compact positive charge. A diffuse positive cloud could not turn an energetic α-particle back.'
      },
      {
        topic: 'Impact parameter',
        q: 'For a head-on encounter (b = 0), the α-particle…',
        options: [
          'Passes straight through undeflected',
          'Is deflected through 90°',
          'Stops momentarily and reverses direction (θ = 180°)',
          'Goes into orbit around the nucleus'
        ],
        answer: 2,
        explain: 'At b = 0 all the kinetic energy becomes electrostatic potential energy at distance d; the α stops for an instant and then repulsion sends it straight back.'
      },
      {
        topic: 'Closest approach',
        q: 'The distance of closest approach d of an α-particle to a nucleus is proportional to…',
        options: ['Z / K', 'K / Z', 'Z × K', '1 / (Z × K)'],
        answer: 0,
        explain: 'd = 2Ze²/(4πε₀K): more nuclear charge (larger Z) pushes the α farther away; a more energetic α (larger K) gets closer.'
      },
      {
        topic: 'Ground-state energies',
        q: 'For hydrogen in its ground state (E = −13.6 eV), the kinetic and potential energies are…',
        options: [
          'K = 13.6 eV, U = −27.2 eV',
          'K = −13.6 eV, U = 27.2 eV',
          'K = 6.8 eV, U = −6.8 eV',
          'K = 27.2 eV, U = −13.6 eV'
        ],
        answer: 0,
        explain: 'For a circular Coulomb orbit K = −E and U = 2E. With E = −13.6 eV: K = +13.6 eV and U = −27.2 eV.'
      },
      {
        topic: 'Bohr postulates',
        q: 'Which of these is <em>not</em> one of Bohr’s postulates?',
        options: [
          'Electrons revolve in stationary orbits without radiating energy',
          'Angular momentum is quantised as L = nh/2π',
          'A photon is emitted with hν = Eᵢ − E_f when the electron jumps down',
          'An electron can occupy any orbit with any value of angular momentum'
        ],
        answer: 3,
        explain: 'Bohr’s key restriction is that only orbits with L = nh/2π (n = 1, 2, 3, …) are allowed. All the other statements are his three postulates.'
      },
      {
        topic: 'Excitation energy',
        q: 'The minimum energy needed to excite a hydrogen atom from n = 1 to n = 3 is about…',
        options: ['10.2 eV', '12.09 eV', '13.6 eV', '1.51 eV'],
        answer: 1,
        explain: 'ΔE = 13.6(1 − 1/3²) = 13.6 × 8/9 = 12.09 eV. (10.2 eV only reaches n = 2; 13.6 eV ionises the atom.)'
      },
      {
        topic: 'Ionising an excited atom',
        q: 'A hydrogen atom is already in the n = 2 state. The energy needed to ionise it is…',
        options: ['13.6 eV', '10.2 eV', '3.40 eV', '1.51 eV'],
        answer: 2,
        explain: 'E₂ = −13.6/2² = −3.40 eV, so only 3.40 eV is needed to lift the electron from n = 2 to E = 0. The 13.6 eV value applies only from the ground state.'
      },
      {
        topic: 'Spectral lines',
        q: 'In hydrogen, an electron drops from n = 3 to n = 2. The emitted photon has a wavelength of about…',
        options: ['122 nm', '656 nm', '102.6 nm', '1875 nm'],
        answer: 1,
        explain: 'ΔE = 13.6(1/4 − 1/9) = 1.89 eV, so λ = 1240/1.89 ≈ 656 nm — the red Balmer α line.'
      },
      {
        topic: 'de Broglie standing waves',
        q: 'Bohr’s angular-momentum condition L = nh/2π follows from requiring that…',
        options: [
          'The electron’s speed is the same in every orbit',
          'A whole number of de Broglie wavelengths fits around the orbit',
          'The orbit radius is an integer multiple of a₀',
          'The electron never radiates energy'
        ],
        answer: 1,
        explain: '2πrₙ = nλ with λ = h/(mvₙ) rearranges to m vₙ rₙ = nh/2π. Only circular standing waves with a whole number of wavelengths close on themselves.'
      }
    ];

    const LETTERS = ['A', 'B', 'C', 'D'];
    const total = QUESTIONS.length;
    let index = 0;
    let score = 0;
    let locked = false;
    let answers = [];

    function updateScore() {
      if (scoreEl) scoreEl.textContent = `${score} / ${total}`;
    }

    function renderQuestion() {
      locked = false;
      const q = QUESTIONS[index];
      if (counter) counter.textContent = `Question ${index + 1} of ${total}`;
      if (topicEl) topicEl.textContent = q.topic;
      if (questionEl) questionEl.innerHTML = q.q;
      if (feedbackEl) {
        feedbackEl.innerHTML = '';
        feedbackEl.className = 'quiz-feedback';
      }
      if (progressBar) progressBar.style.width = `${(index / total) * 100}%`;

      optionsEl.innerHTML = '';
      q.options.forEach((option, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'quiz-option';
        btn.dataset.index = String(i);
        btn.innerHTML = `<span class="quiz-option-letter">${LETTERS[i]}</span><span class="quiz-option-text">${option}</span>`;
        btn.addEventListener('click', () => selectAnswer(i));
        optionsEl.appendChild(btn);
      });

      nextBtn.disabled = true;
      nextBtn.textContent = index === total - 1 ? 'See results →' : 'Next question →';
    }

    function selectAnswer(choice) {
      if (locked) return;
      locked = true;
      const q = QUESTIONS[index];
      const correct = choice === q.answer;
      answers[index] = { choice, correct };
      if (correct) {
        score += 1;
        updateScore();
      }

      $$('.quiz-option', optionsEl).forEach((btn, i) => {
        btn.disabled = true;
        if (i === q.answer) btn.classList.add('is-correct');
        else if (i === choice) btn.classList.add('is-wrong');
        else btn.classList.add('is-dim');
      });

      if (feedbackEl) {
        feedbackEl.className = `quiz-feedback ${correct ? 'is-correct' : 'is-wrong'}`;
        const lead = correct
          ? '<strong>Correct.</strong>'
          : `<strong>Not quite — the answer is ${LETTERS[q.answer]}.</strong>`;
        feedbackEl.innerHTML = `${lead} ${q.explain}`;
      }
      if (progressBar) progressBar.style.width = `${((index + 1) / total) * 100}%`;
      nextBtn.disabled = false;
      nextBtn.focus({ preventScroll: true });
    }

    function showResult() {
      body.hidden = true;
      result.hidden = false;
      if (resultNum) resultNum.textContent = String(score);

      let title = '';
      let msg = '';
      if (score === total) {
        title = 'Perfect score. Exam-ready.';
        msg = 'Every model, energy level and wavelength landed. Go collect the marks.';
      } else if (score >= 8) {
        title = 'Strong work — nearly there.';
        msg = 'You have the big ideas. Re-read the explanations for the ones you missed and you’re set.';
      } else if (score >= 5) {
        title = 'Decent base — tighten the calculations.';
        msg = 'The picture is there. Focus on energy-level arithmetic: 13.6/n², excitation and ionisation from the correct starting level.';
      } else {
        title = 'Worth another pass.';
        msg = 'Go back through the scattering result, Bohr’s three postulates and the energy ladder, then try again. The labs build the intuition fast.';
      }
      if (resultTitle) resultTitle.textContent = title;
      if (resultMsg) resultMsg.textContent = msg;

      if (resultReview) {
        resultReview.innerHTML = QUESTIONS.map((q, i) => {
          const ok = answers[i] && answers[i].correct;
          return `<span class="review-chip ${ok ? 'is-correct' : 'is-wrong'}" title="${q.topic}">Q${i + 1} ${ok ? '✓' : '✕'}</span>`;
        }).join('');
      }
      if (progressBar) progressBar.style.width = '100%';
      if (retryBtn) retryBtn.focus({ preventScroll: true });
    }

    nextBtn.addEventListener('click', () => {
      if (!locked) return;
      if (index < total - 1) {
        index += 1;
        renderQuestion();
        const first = $('.quiz-option', optionsEl);
        if (first) first.focus({ preventScroll: true });
      } else {
        showResult();
      }
    });

    if (retryBtn) {
      retryBtn.addEventListener('click', () => {
        index = 0;
        score = 0;
        locked = false;
        answers = [];
        updateScore();
        result.hidden = true;
        body.hidden = false;
        renderQuestion();
        const first = $('.quiz-option', optionsEl);
        if (first) first.focus({ preventScroll: true });
      });
    }

    renderQuestion();
  }

  initQuiz();
})();
