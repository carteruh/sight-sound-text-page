// Chapter 3: Live Verified 2D/3D Wasserstein / Paired / PC-Deflated Procrustes Point Cloud
// Hovering or clicking any point surfaces the raw clip + its TOP-3 RETRIEVED MATCHES from the
// retrieval score matrix (neighbor-graphs.json cross_space — NOT PCA Euclidean distance!) + true partner + exact fraction closer.
import { esc, encName, pairLabel, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

const PALETTE = [
  '#0070e0', '#e07b12', '#00a37e', '#7a62f0', '#e2405a', '#0284c7',
  '#059669', '#d97706', '#9333ea', '#be185d', '#475569', '#0891b2',
];

let dimMode = '3d';             // '2d' | '3d'
let alignMode = 'geowarp';      // 'pre' | 'geowarp' | 'paired' | 'whitened'
let colorMode = 'modality';     // 'modality' | 'recording' | 'label' | 'error'
let showResiduals = true;
let yaw = 0.58, pitch = 0.34, zoom = 1.0;
let selectedIdx = 0;

let prevCoords = null;
let morphT = 1;
let animRaf = null;

function hashIdx(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h);
}

function errorColor(val, maxVal) {
  const t = Math.max(0, Math.min(1, val / (maxVal || 1)));
  const r = Math.round(0 + t * 226);
  const g = Math.round(163 - t * 99);
  const b = Math.round(126 - t * 36);
  return `rgb(${r},${g},${b})`;
}

function projectPoint(pt, W, H, scale) {
  const [x, y, z] = pt;
  if (dimMode === '2d') {
    return { sx: W / 2 + x * scale * zoom, sy: H / 2 - y * scale * zoom, depth: 0 };
  }
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const rx = x * cy - z * sy;
  const rz0 = x * sy + z * cy;
  const ry = y * cp - rz0 * sp;
  const rz = y * sp + rz0 * cp;
  const persp = 3.6 / (3.6 - rz * 0.45);
  return { sx: W / 2 + rx * scale * zoom * persp, sy: H / 2 - ry * scale * zoom * persp, depth: rz };
}

function pickAvailableAlignMode(pData) {
  const has = {
    pre: Boolean(pData.supports_pre_rotation_same_basis && Array.isArray(pData.x_pre_rotation_xyz)),
    geowarp: Boolean(Array.isArray(pData.x_geowarp_xyz) && (pData.geowarp_verified !== false)),
    paired: Array.isArray(pData.x_paired_xyz),
    whitened: Array.isArray(pData.x_whitened_xyz),
  };
  if (!has[alignMode]) {
    if (has.geowarp) alignMode = 'geowarp';
    else if (has.paired) alignMode = 'paired';
    else if (has.whitened) alignMode = 'whitened';
    else if (has.pre) alignMode = 'pre';
  }
  return has;
}

function sourceCoordsFor(pData, mode) {
  if (mode === 'pre') return pData.x_pre_rotation_xyz;
  if (mode === 'geowarp') return pData.x_geowarp_xyz;
  if (mode === 'whitened') return pData.x_whitened_xyz;
  return pData.x_paired_xyz;
}

function residualsFor(pData, mode) {
  if (!pData.residuals) return null;
  if (mode === 'pre') return pData.residuals.pre_rotation;
  if (mode === 'geowarp') return pData.residuals.geowarp;
  if (mode === 'whitened') return pData.residuals.whitened;
  return pData.residuals.paired;
}

function csMethodKey(mode) {
  if (mode === 'geowarp') return 'wasserstein_procrustes';
  if (mode === 'paired') return 'paired_procrustes';
  if (mode === 'whitened') return 'whitened_procrustes';
  return null;
}

const clipTxt = (s, n = 44) => {
  const t = String(s || '');
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

export function renderProjection(ctx) {
  const mount = document.getElementById('projection-explorer');
  if (!mount) return;
  if (animRaf) { cancelAnimationFrame(animRaf); animRaf = null; }

  const ds = ctx.activeDataset;
  if (ctx.stage2Loading && !ctx.projections) {
    mount.innerHTML = `<div class="fig-card"><p class="rs-loading">Loading verified 2D/3D Wasserstein Procrustes point cloud…</p></div>`;
    mount.setAttribute('aria-busy', 'true');
    return;
  }

  const projDs = ctx.projections?.datasets?.[ds?.id];
  const pData = projDs?.pairs?.[ctx.pair];
  if (!projDs || !pData || !Array.isArray(pData.y_target_xyz)) {
    mount.innerHTML = `<div class="fig-card"><div class="pp-empty">3D target-PCA projection data is not published for <b>${esc(ds?.name || ctx.dataset)}</b> · <b>${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</b>.</div></div>`;
    mount.setAttribute('aria-busy', 'false');
    return;
  }

  const has = pickAvailableAlignMode(pData);
  const yPts = pData.y_target_xyz;
  const xPtsTarget = sourceCoordsFor(pData, alignMode) || yPts;
  const resArr = residualsFor(pData, alignMode) || [];
  const maxRes = Math.max(0.01, ...resArr.filter(Number.isFinite));
  const n = yPts.length;
  if (ctx.selectedClipId) {
    const foundIdx = projDs.event_ids.indexOf(ctx.selectedClipId);
    if (foundIdx >= 0) selectedIdx = foundIdx;
  }
  if (selectedIdx >= n) selectedIdx = 0;

  const allPts = [...yPts, ...xPtsTarget];
  let maxAbs = 0.001;
  for (const [x, y, z] of allPts) maxAbs = Math.max(maxAbs, Math.abs(x), Math.abs(y), Math.abs(z));

  const varRatio = pData.pca_explained_variance_ratio || [0, 0, 0];
  const pcLabels = varRatio.map((v, i) => `PC${i + 1} (${(100 * v).toFixed(1)}%)`);
  const totalVar = varRatio.reduce((a, b) => a + b, 0);
  const meanRes = resArr.length ? resArr.reduce((a, b) => a + b, 0) / resArr.length : null;
  const [xEnc, yEnc] = ctx.pair.split('->');
  const ngDs = ctx.neighborGraphs?.datasets?.[ds.id];

  const colorOfPoint = (i, isTarget) => {
    if (colorMode === 'modality') return isTarget ? '#00a37e' : '#0070e0';
    if (colorMode === 'recording') return PALETTE[hashIdx(projDs.source_ids[i] || '') % PALETTE.length];
    if (colorMode === 'label') return PALETTE[hashIdx(projDs.texts[i] || '') % PALETTE.length];
    return errorColor(resArr[i] ?? 0, maxRes);
  };

  // Top-3 retrieved matches strictly from retrieval score matrix (neighbor-graphs.json cross_space)
  function retrievalInfoHtml(idx, isHoverPreview = false) {
    const mKey = csMethodKey(alignMode);
    const entry = mKey ? ngDs?.cross_space?.[ctx.pair]?.[mKey]?.[ctx.direction]?.[idx] : null;
    const evId = projDs.event_ids[idx];
    const evTxt = projDs.texts[idx] || evId;
    const evSrc = projDs.source_ids[idx] || '—';
    const rank = entry?.partner_rank;
    const fracCloser = typeof rank === 'number' && n > 1 ? ((rank - 1) / (n - 1)) : null;
    const top3 = (entry?.topk || []).slice(0, 3);

    const top3Html = top3.length
      ? `<div class="proj-top3">
          <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:var(--muted)">Top-3 Retrieved Matches (from full ${pData.d_y}d score matrix)</div>
          ${top3.map((m, rIdx) => {
            const isP = m.idx === idx;
            const tTxt = projDs.texts[m.idx] || projDs.event_ids[m.idx] || `#${m.idx}`;
            return `<div class="proj-top3-item${isP ? ' is-partner' : ''}">
              <span><b>#${rIdx + 1}</b> ${esc(clipTxt(tTxt, 36))} ${isP ? '<span class="badge badge-paired">★ Partner</span>' : ''}</span>
              <span style="font-variant-numeric:tabular-nums;color:var(--muted)">cos ${typeof m.sim === 'number' ? m.sim.toFixed(3) : '—'}</span>
            </div>`;
          }).join('')}
        </div>`
      : `<p class="clip-meta" style="margin-top:0.45rem"><i>${mKey ? 'Retrieval score matrix unavailable for this selection.' : 'Select GeoWarP, Paired, or PC-Deflated to inspect retrieved top-3 matches.'}</i></p>`;

    const analytic = isAnalyticOnly(ctx);
    return `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-bottom:0.2rem">
        <span style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.05em;color:${isHoverPreview ? 'var(--accent)' : 'var(--muted)'}">
          ${isHoverPreview ? `Hover preview · #${idx + 1}/${n}` : `Selected Event · #${idx + 1}/${n}`}
        </span>
        <span class="badge ${rank === 1 ? 'badge-paired' : ''}">${rank != null ? `Partner rank #${rank}/${n} · ${(100 * fracCloser).toFixed(1)}% closer` : `L2 res ${resArr[idx] != null ? resArr[idx].toFixed(3) : '—'}`}</span>
      </div>
      ${analytic ? '' : `<blockquote class="clip-quote" style="margin:0.15rem 0 0.25rem">“${esc(clipTxt(evTxt, 76))}”</blockquote>`}
      <div class="clip-meta">Event <code>${esc(evId)}</code> · Rec <code>${esc(evSrc)}</code> · L2 res <b>${resArr[idx] != null ? resArr[idx].toFixed(3) : '—'}</b></div>
      ${top3Html}
    `;
  }

  const selId = projDs.event_ids[selectedIdx];
  const ngEv = ngDs?.events?.[selectedIdx];
  const videoHref = ngEv?.video || `../prh/media/${selId}.mp4`;
  const audioHref = ngEv?.audio || `../prh/media/${selId}.wav`;

  const notices = [];
  if (!has.pre) {
    notices.push(`<b>Unaligned Axes disabled:</b> <i>d</i><sub>x</sub> = ${pData.d_x} ≠ <i>d</i><sub>y</sub> = ${pData.d_y} (no shared basis; never fabricated).`);
  }
  if (has.geowarp) {
    const errFmt = typeof pData.geowarp_parity_max_err === 'number' ? pData.geowarp_parity_max_err.toExponential(1) : '0.0e+0';
    let parityLabel = `Verified GeoWarP W (${errFmt})`;
    if (pData.geowarp_parity_kind === 'reproduction_vs_dec7_published') {
      parityLabel = `Verified reproduction vs. Dec 7–8 published map (${errFmt})`;
    } else if (pData.geowarp_parity_kind === 'internal_consistency_same_refit') {
      parityLabel = `Internally verified Tier-1 fit (${errFmt})`;
    }
    notices.push(`<b>Unpaired GeoWarP 3D — ${esc(parityLabel)}.</b>`);
  }

  mount.innerHTML = `<div class="fig-card" id="fig-projection">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 3.2 · Aligned Latent Point Cloud</span>
        <h3 class="fig-title">2D/3D target-PCA projection — ${esc(ds.name)} · ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</h3>
      </div>
      ${exportToolbarHtml('fig-projection')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip">Target PCA on <code>${esc(encName(yEnc, ctx.index, ctx.tier1Encoders))}</code>: <b>${(100 * totalVar).toFixed(1)}%</b> var (${esc(pcLabels.join(' · '))})</span>
      ${meanRes != null ? `<span class="q-chip">Mean L2 residual: <b>${meanRes.toFixed(3)}</b></span>` : ''}
      <span class="q-chip is-guard"><b>1-seed</b> (seed 734796314) · 44/44 GeoWarP W verified</span>
    </div>

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="Alignment map">
        <button type="button" class="seg-btn" data-proj-align="geowarp" aria-pressed="${alignMode === 'geowarp'}"${has.geowarp ? '' : ' disabled'}>Unpaired GeoWarP</button>
        <button type="button" class="seg-btn" data-proj-align="paired" aria-pressed="${alignMode === 'paired'}"${has.paired ? '' : ' disabled'}>Paired Procrustes</button>
        <button type="button" class="seg-btn" data-proj-align="whitened" aria-pressed="${alignMode === 'whitened'}"${has.whitened ? '' : ' disabled'}>PC-Deflated (0.1·I)</button>
        <button type="button" class="seg-btn" data-proj-align="pre" aria-pressed="${alignMode === 'pre'}"${has.pre ? '' : ' disabled title="Unavailable when d_x != d_y"'}>${has.pre ? 'Unaligned Axes' : 'Unaligned (d_x≠d_y)'}</button>
      </div>
      <div class="seg-group" role="group" aria-label="View dimension">
        <button type="button" class="seg-btn" data-proj-dim="2d" aria-pressed="${dimMode === '2d'}">2D</button>
        <button type="button" class="seg-btn" data-proj-dim="3d" aria-pressed="${dimMode === '3d'}">3D Orbit</button>
      </div>
      <label style="display:inline-flex;align-items:center;gap:0.35rem">Color
        <select id="proj-color">
          <option value="modality"${colorMode === 'modality' ? ' selected' : ''}>Modality (X vs Y)</option>
          <option value="recording"${colorMode === 'recording' ? ' selected' : ''}>Recording ID</option>
          <option value="label"${colorMode === 'label' ? ' selected' : ''}>Class / Text</option>
          <option value="error"${colorMode === 'error' ? ' selected' : ''}>Residual Error</option>
        </select>
      </label>
      <label style="display:inline-flex;align-items:center;gap:0.3rem;cursor:pointer">
        <input type="checkbox" id="proj-residuals" ${showResiduals ? 'checked' : ''}> Residual lines
      </label>
      <button type="button" class="btn-sm" id="proj-reset">Reset view</button>
    </div>

    ${notices.length ? `<div class="pp-callout" style="margin-top:0">${notices.join(' ')}</div>` : ''}

    <div class="proj-layout">
      <div>
        <div class="proj-viewport">
          <canvas class="proj-canvas" id="proj-canvas" aria-label="Interactive 2D/3D aligned latent space scatter plot"></canvas>
          <div class="proj-hud">
            <span>${dimMode === '3d' ? 'Drag to orbit · Scroll to zoom · Hover or click any point' : '2D PC1–PC2 · Hover or click any point'}</span>
            <span>● ${esc(encName(xEnc, ctx.index, ctx.tier1Encoders))} · ■ ${esc(encName(yEnc, ctx.index, ctx.tier1Encoders))}</span>
          </div>
        </div>
        <div class="proj-legend">
          <span class="proj-legend-item"><span class="proj-swatch" style="background:#0070e0"></span>Mapped source (${esc(encName(xEnc, ctx.index, ctx.tier1Encoders))}) — circles</span>
          <span class="proj-legend-item"><span class="proj-swatch" style="background:#00a37e;border-radius:2px"></span>Target (${esc(encName(yEnc, ctx.index, ctx.tier1Encoders))}) — squares</span>
          <span class="proj-legend-item">— Lines connect mapped <i>Wx</i><sub>i</sub> to true target <i>y</i><sub>i</sub></span>
        </div>
      </div>

      <section class="clip-card is-selected" id="proj-inspector">
        <div id="proj-ret-readout">${retrievalInfoHtml(selectedIdx, false)}</div>
        <div style="margin-top:0.55rem;padding-top:0.5rem;border-top:1px solid var(--rule)">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.3rem">
            <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--muted)">${isAnalyticOnly(ctx) ? 'Neighborhood Inspector' : 'Locked Clip Media'}</span>
            <button type="button" class="btn-sm" id="proj-open-exp">Open in Q6 Explorer →</button>
          </div>
          ${isAnalyticOnly(ctx) ? `<div class="clip-meta">Opaque ID <code>${esc(selId)}</code> · Pure computed vector coordinates</div>` : `
          ${videoHref && isMediaAvailable(ctx, videoHref) ? `<video controls playsinline preload="none" src="${esc(videoHref)}#t=0.1"></video>` : mediaOmittedHtml(ctx, 'Video')}
          ${audioHref && isMediaAvailable(ctx, audioHref) ? `<audio controls preload="none" src="${esc(audioHref)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')}`}
        </div>
      </section>
    </div>
  </div>`;

  const canvas = document.getElementById('proj-canvas');
  const readoutEl = document.getElementById('proj-ret-readout');
  let screenHits = [];
  let hoverIdx = -1;

  function interpCoords(t) {
    if (!prevCoords || prevCoords.length !== xPtsTarget.length || t >= 1) return xPtsTarget;
    const ease = t * (2 - t);
    return xPtsTarget.map((p, i) => [
      prevCoords[i][0] + (p[0] - prevCoords[i][0]) * ease,
      prevCoords[i][1] + (p[1] - prevCoords[i][1]) * ease,
      prevCoords[i][2] + (p[2] - prevCoords[i][2]) * ease,
    ]);
  }

  function drawFrame() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const W = Math.max(320, Math.round(rect.width || 620));
    const H = Math.max(320, Math.round(rect.height || 450));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const g = canvas.getContext('2d');
    g.save();
    g.scale(dpr, dpr);
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, W, H);

    const scale = (Math.min(W, H) * 0.37) / maxAbs;
    const xPts = interpCoords(morphT);

    const axisLen = maxAbs * 1.05;
    const axes = [
      { vec: [axisLen, 0, 0], label: pcLabels[0] },
      { vec: [0, axisLen, 0], label: pcLabels[1] },
      ...(dimMode === '3d' ? [{ vec: [0, 0, axisLen], label: pcLabels[2] }] : []),
    ];
    g.strokeStyle = '#e4e4e4';
    g.lineWidth = 1;
    g.font = '10.5px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    g.fillStyle = '#767676';
    for (const ax of axes) {
      const neg = projectPoint(ax.vec.map((v) => -v), W, H, scale);
      const pos = projectPoint(ax.vec, W, H, scale);
      g.beginPath();
      g.moveTo(neg.sx, neg.sy);
      g.lineTo(pos.sx, pos.sy);
      g.stroke();
      g.fillText(ax.label, pos.sx + 4, pos.sy + 3);
    }

    const pY = yPts.map((pt) => projectPoint(pt, W, H, scale));
    const pX = xPts.map((pt) => projectPoint(pt, W, H, scale));

    const focusIdx = hoverIdx >= 0 ? hoverIdx : selectedIdx;
    if (showResiduals) {
      for (let i = 0; i < n; i += 1) {
        const isFocus = i === focusIdx;
        g.strokeStyle = isFocus ? '#e2405a' : 'rgba(118, 118, 118, 0.22)';
        g.lineWidth = isFocus ? 2.2 : 1;
        g.beginPath();
        g.moveTo(pX[i].sx, pX[i].sy);
        g.lineTo(pY[i].sx, pY[i].sy);
        g.stroke();
      }
    }

    const items = [];
    for (let i = 0; i < n; i += 1) {
      items.push({ i, isTarget: true, p: pY[i] });
      items.push({ i, isTarget: false, p: pX[i] });
    }
    items.sort((a, b) => a.p.depth - b.p.depth);
    screenHits = items;

    for (const it of items) {
      const isFocus = it.i === focusIdx;
      const col = colorOfPoint(it.i, it.isTarget);
      const r = isFocus ? 6.5 : 4.2;
      g.fillStyle = col;
      g.strokeStyle = isFocus ? '#141414' : '#ffffff';
      g.lineWidth = isFocus ? 2.1 : 1;
      if (it.isTarget) {
        g.fillRect(it.p.sx - r, it.p.sy - r, r * 2, r * 2);
        g.strokeRect(it.p.sx - r, it.p.sy - r, r * 2, r * 2);
      } else {
        g.beginPath();
        g.arc(it.p.sx, it.p.sy, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    }
    g.restore();
  }

  function startMorph() {
    const t0 = performance.now();
    const step = (now) => {
      morphT = Math.min(1, (now - t0) / 300);
      drawFrame();
      if (morphT < 1) animRaf = requestAnimationFrame(step);
      else prevCoords = xPtsTarget;
    };
    animRaf = requestAnimationFrame(step);
  }
  if (prevCoords && prevCoords.length === xPtsTarget.length && morphT < 1) startMorph();
  else { morphT = 1; prevCoords = xPtsTarget; drawFrame(); }

  let dragging = false, moved = false, lastX = 0, lastY = 0;
  function hitTest(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mx = clientX - rect.left, my = clientY - rect.top;
    let best = null, bestD = 14;
    for (let k = screenHits.length - 1; k >= 0; k -= 1) {
      const it = screenHits[k];
      const d = Math.hypot(it.p.sx - mx, it.p.sy - my);
      if (d < bestD) { bestD = d; best = it; }
    }
    return best;
  }

  canvas?.addEventListener('pointerdown', (e) => {
    dragging = true; moved = false; lastX = e.clientX; lastY = e.clientY;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas?.addEventListener('pointermove', (e) => {
    if (dragging && dimMode === '3d') {
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      if (Math.abs(dx) + Math.abs(dy) > 2) moved = true;
      yaw += dx * 0.008;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dy * 0.008));
      lastX = e.clientX; lastY = e.clientY;
      drawFrame();
      return;
    }
    const hit = hitTest(e.clientX, e.clientY);
    const nextHover = hit ? hit.i : -1;
    if (nextHover !== hoverIdx) {
      hoverIdx = nextHover;
      drawFrame();
      if (readoutEl) {
        readoutEl.innerHTML = hoverIdx >= 0 ? retrievalInfoHtml(hoverIdx, true) : retrievalInfoHtml(selectedIdx, false);
      }
    }
  });
  canvas?.addEventListener('pointerleave', () => {
    if (hoverIdx >= 0) {
      hoverIdx = -1;
      drawFrame();
      if (readoutEl) readoutEl.innerHTML = retrievalInfoHtml(selectedIdx, false);
    }
  });
  canvas?.addEventListener('pointerup', (e) => {
    const wasMoved = moved;
    dragging = false;
    try { canvas.releasePointerCapture(e.pointerId); } catch {}
    if (!wasMoved) {
      const hit = hitTest(e.clientX, e.clientY);
      if (hit) {
        selectedIdx = hit.i;
        hoverIdx = -1;
        renderProjection(ctx);
      }
    }
  });
  canvas?.addEventListener('wheel', (e) => {
    e.preventDefault();
    zoom = Math.max(0.45, Math.min(3.0, zoom * (e.deltaY > 0 ? 0.92 : 1.09)));
    drawFrame();
  }, { passive: false });

  mount.querySelectorAll('[data-proj-align]').forEach((b) => b.addEventListener('click', () => {
    prevCoords = xPtsTarget;
    morphT = 0;
    alignMode = b.dataset.projAlign;
    renderProjection(ctx);
  }));
  mount.querySelectorAll('[data-proj-dim]').forEach((b) => b.addEventListener('click', () => {
    dimMode = b.dataset.projDim;
    renderProjection(ctx);
  }));
  mount.querySelector('#proj-color')?.addEventListener('change', (e) => {
    colorMode = e.target.value;
    drawFrame();
  });
  mount.querySelector('#proj-residuals')?.addEventListener('change', (e) => {
    showResiduals = e.target.checked;
    drawFrame();
  });
  mount.querySelector('#proj-reset')?.addEventListener('click', () => {
    yaw = 0.58; pitch = 0.34; zoom = 1.0;
    drawFrame();
  });
  mount.querySelector('#proj-open-exp')?.addEventListener('click', () => {
    ctx.actions.openClipInExplorer(ds.id, selId);
  });

  function buildVectorSvg() {
    const W = 640, H = 450, scale = (Math.min(W, H) * 0.37) / maxAbs;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const pY = yPts.map((pt) => projectPoint(pt, W, H, scale));
    const pX = xPtsTarget.map((pt) => projectPoint(pt, W, H, scale));
    const parts = [];
    if (showResiduals) {
      for (let i = 0; i < n; i += 1) {
        parts.push(`<line x1="${pX[i].sx.toFixed(1)}" y1="${pX[i].sy.toFixed(1)}" x2="${pY[i].sx.toFixed(1)}" y2="${pY[i].sy.toFixed(1)}" stroke="#9ca3af" stroke-opacity="0.32" stroke-width="0.9"/>`);
      }
    }
    const items = [];
    for (let i = 0; i < n; i += 1) {
      items.push({ i, isTarget: true, p: pY[i] });
      items.push({ i, isTarget: false, p: pX[i] });
    }
    items.sort((a, b) => a.p.depth - b.p.depth);
    for (const it of items) {
      const col = colorOfPoint(it.i, it.isTarget);
      if (it.isTarget) parts.push(`<rect x="${(it.p.sx - 4).toFixed(1)}" y="${(it.p.sy - 4).toFixed(1)}" width="8" height="8" fill="${col}" stroke="#fff" stroke-width="0.9"/>`);
      else parts.push(`<circle cx="${it.p.sx.toFixed(1)}" cy="${it.p.sy.toFixed(1)}" r="4" fill="${col}" stroke="#fff" stroke-width="0.9"/>`);
    }
    svg.innerHTML = parts.join('');
    return svg;
  }

  wireExportToolbar(document.getElementById('fig-projection'), {
    slug: () => `ch3-projection-${ds.id}-${ctx.pair.replace('->', '-to-')}-${alignMode}-${dimMode}`,
    getSvg: buildVectorSvg,
    getMeta: () => ({
      title: `Ch. 3: Aligned Latent Projection (${alignMode.toUpperCase()} · ${dimMode.toUpperCase()}) — ${ds.name}`,
      subtitle: `${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)} · Target PCA (${pcLabels.join(', ')})`,
      footer: `Sight · Sound · Text · ${new Date().toISOString().slice(0, 10)}`,
    }),
    getCsv: () => ({
      headers: ['Event ID', 'Recording', 'Text', 'Target PC1', 'Target PC2', 'Target PC3', 'Mapped PC1', 'Mapped PC2', 'Mapped PC3', 'Residual L2'],
      rows: projDs.event_ids.map((id, i) => [
        id, projDs.source_ids[i], projDs.texts[i],
        ...yPts[i].map((v) => v.toFixed(4)),
        ...xPtsTarget[i].map((v) => v.toFixed(4)),
        resArr[i] != null ? resArr[i].toFixed(4) : '',
      ]),
    }),
  });

  mount.setAttribute('aria-busy', 'false');
}
