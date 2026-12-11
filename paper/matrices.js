// Module 3A: Raw Held-Out N×N Similarity Matrix Heatmaps (Audio · Video · Text)
// Enforces ONE fixed global color scale across modalities (never independent autoscaling),
// Sort by Recording vs. Sort by Class, visible block boundaries, synchronized 3-panel hover inspector,
// and standalone vector [SVG] / [PNG 300dpi] / [CSV] export.
import { esc, encName, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

let matrixKind = 'cosine';          // 'cosine' (default, fixed [-1,+1]) | 'centered_kernel' (K / ||K||_F, off-diag shared scale)
let orderMode = 'by_recording';     // 'by_recording' | 'by_class'
let showBlocks = true;
let audioEncSel = '';
let lockedCell = null;              // { r, c } in display order

// Diverging Rosetta color scale: Blue (#0070e0) -> Off-white (#f8f9fa) -> Crimson (#e2405a)
function divergeRgb(val, minV, maxV) {
  const absMax = Math.max(Math.abs(minV), Math.abs(maxV), 1e-6);
  const t = Math.max(-1, Math.min(1, val / absMax));
  if (t >= 0) {
    // #f8f9fa (248,249,250) -> #e2405a (226,64,90)
    const r = Math.round(248 + (226 - 248) * t);
    const g = Math.round(249 + (64 - 249) * t);
    const b = Math.round(250 + (90 - 250) * t);
    return `rgb(${r},${g},${b})`;
  }
  const u = -t;
  // #f8f9fa (248,249,250) -> #0070e0 (0,112,224)
  const r = Math.round(248 + (0 - 248) * u);
  const g = Math.round(249 + (112 - 249) * u);
  const b = Math.round(250 + (224 - 250) * u);
  return `rgb(${r},${g},${b})`;
}

const fmt3 = (v) => (typeof v === 'number' && Number.isFinite(v) ? v.toFixed(3) : '—');
const clip = (s, n = 44) => {
  const t = String(s || '');
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

function renderHeatmapCanvas(canvas, mat, perm, blocks, scaleMin, scaleMax, hover) {
  if (!canvas || !mat) return;
  const n = perm.length;
  const rect = canvas.getBoundingClientRect();
  const size = Math.max(220, Math.round(rect.width || 300));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  if (canvas.width !== size * dpr || canvas.height !== size * dpr) {
    canvas.width = size * dpr;
    canvas.height = size * dpr;
  }
  const g = canvas.getContext('2d');
  g.save();
  g.scale(dpr, dpr);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, size, size);

  const cell = size / n;
  for (let r = 0; r < n; r += 1) {
    const rowArr = mat[perm[r]];
    const y = r * cell;
    for (let c = 0; c < n; c += 1) {
      g.fillStyle = divergeRgb(rowArr[perm[c]], scaleMin, scaleMax);
      g.fillRect(c * cell, y, Math.ceil(cell), Math.ceil(cell));
    }
  }

  // Recording / class block boundaries (subtle so heatmap cells stand out clearly)
  if (showBlocks && Array.isArray(blocks) && blocks.length > 1 && blocks.length < n) {
    g.strokeStyle = 'rgba(26, 25, 23, 0.18)';
    g.lineWidth = 0.6;
    for (const blk of blocks) {
      if (blk.start > 0 && blk.start < n) {
        const pos = Math.round(blk.start * cell) + 0.5;
        g.beginPath();
        g.moveTo(pos, 0); g.lineTo(pos, size);
        g.moveTo(0, pos); g.lineTo(size, pos);
        g.stroke();
      }
    }
  }

  // Synchronized crosshair for hovered / locked cell
  if (hover && hover.r >= 0 && hover.r < n && hover.c >= 0 && hover.c < n) {
    const cx = hover.c * cell, cy = hover.r * cell;
    g.strokeStyle = 'rgba(28, 25, 23, 0.72)';
    g.lineWidth = 1.2;
    g.strokeRect(0, cy, size, cell);
    g.strokeRect(cx, 0, cell, size);
    g.strokeStyle = '#1c1917';
    g.lineWidth = 2;
    g.strokeRect(cx, cy, cell, cell);
  }
  g.restore();
}

export function renderSimilarityMatrices(ctx) {
  const mount = document.getElementById('similarity-matrices-mount');
  if (!mount) return;

  const ds = ctx.activeDataset;
  if (ctx.stage2Loading && !ctx.similarityMatrices) {
    mount.innerHTML = `<div class="fig-card"><p class="rs-loading">Loading raw N×N similarity matrices…</p></div>`;
    mount.setAttribute('aria-busy', 'true');
    return;
  }
  const smRoot = ctx.similarityMatrices;
  const smDs = smRoot?.datasets?.[ds?.id];

  if (!smRoot || !smDs || !smDs.modalities) {
    mount.innerHTML = `<div class="fig-card"><div class="pp-empty">Raw held-out N×N similarity matrices (<code>../prh/similarity-matrices.json</code>) not published for <b>${esc(ds?.name || ctx.dataset)}</b>.</div></div>`;
    mount.setAttribute('aria-busy', 'false');
    return;
  }

  const audioKeys = Object.keys(smDs.modalities).filter((k) => smDs.modalities[k]?.modality === 'audio');
  const pairAudio = String(ctx.pair || '').split('->')[0];
  if (!audioEncSel || !audioKeys.includes(audioEncSel)) {
    audioEncSel = audioKeys.includes(pairAudio) ? pairAudio : (audioKeys[0] || '');
  }

  const panels = [
    ...(audioEncSel && smDs.modalities[audioEncSel] ? [{ key: audioEncSel, label: `Audio · ${encName(audioEncSel, ctx.index, ctx.tier1Encoders)}`, mod: smDs.modalities[audioEncSel] }] : []),
    ...(smDs.modalities.vjepa ? [{ key: 'vjepa', label: `Video · ${encName('vjepa', ctx.index, ctx.tier1Encoders)}`, mod: smDs.modalities.vjepa }] : []),
    ...(smDs.modalities.qwen ? [{ key: 'qwen', label: `Text · ${encName('qwen', ctx.index, ctx.tier1Encoders)}`, mod: smDs.modalities.qwen }] : []),
  ];

  const orderObj = smDs.orders?.[orderMode] || smDs.orders?.by_recording || { indices: smDs.events.map((_, i) => i), blocks: [] };
  const perm = orderObj.indices || [];
  const blocks = orderObj.blocks || [];
  const n = perm.length;

  const resolveMat = (mod, kind) => {
    if (!mod) return null;
    if (kind === 'cosine') return mod.cosine || null;
    return mod.centered_kernel_normalized || mod.normalized_centered_kernel || mod.centered_kernel || null;
  };
  const hasNormKernel = panels.some((p) => Boolean(p.mod?.centered_kernel_normalized || p.mod?.normalized_centered_kernel));
  const kernelScaleObj = smRoot.global_scale?.centered_kernel_normalized
    || smRoot.global_scale?.normalized_centered_kernel
    || smRoot.global_scale?.centered_kernel;
  const gScale = matrixKind === 'cosine'
    ? (smRoot.global_scale?.cosine || { min: -1, max: 1, symmetric_abs: 1 })
    : (kernelScaleObj || { min: -0.35, max: 0.35, symmetric_abs: 0.35 });

  let scaleAbs = 1;
  if (matrixKind === 'cosine') {
    scaleAbs = gScale.off_diagonal_symmetric_abs || gScale.symmetric_abs || 1;
  } else {
    scaleAbs = gScale.off_diagonal_symmetric_abs || gScale.off_diagonal_max_abs || gScale.off_diagonal_max || null;
    if (!scaleAbs) {
      // Fallback: compute shared off-diagonal max across all modalities in this cohort so diagonal doesn't wash out contrast
      let offMax = 0;
      for (const mod of Object.values(smDs.modalities || {})) {
        const m = resolveMat(mod, 'centered_kernel');
        if (!Array.isArray(m)) continue;
        for (let i = 0; i < m.length; i += 1) {
          for (let j = 0; j < m[i].length; j += 1) {
            if (i !== j) offMax = Math.max(offMax, Math.abs(m[i][j] || 0));
          }
        }
      }
      scaleAbs = offMax > 1e-6 ? offMax : (gScale.symmetric_abs || Math.max(Math.abs(gScale.min || 0), Math.abs(gScale.max || 0), 1));
    }
  }
  const kindLabel = matrixKind === 'cosine'
    ? 'Cosine Similarity (fixed [−1, +1])'
    : (hasNormKernel ? 'Normalized Centered Kernel (K / ‖K‖_F, off-diag scale)' : 'Centered Kernel (K = X_c X_cᵀ, off-diag scale)');

  if (!lockedCell || lockedCell.r >= n || lockedCell.c >= n) {
    // Default to off-diagonal cell inside first multi-event block if available, else (0, 1)
    const multiBlk = blocks.find((b) => b.count >= 2);
    lockedCell = multiBlk ? { r: multiBlk.start, c: multiBlk.start + 1 } : { r: 0, c: Math.min(1, n - 1) };
  }

  const wrPairKey = `${audioEncSel || 'eat'}->vjepa`;
  const wr = smDs.within_recording_summary?.[wrPairKey] || Object.values(smDs.within_recording_summary || {})[0] || null;
  const wrNote = wr
    ? `<div class="q-chip-strip" style="margin-top:0">
        <span class="q-chip ${wr.cka_within_p != null && wr.cka_within_p > 0.05 ? 'is-warn' : 'is-teal'}"><span class="q-k">Within-Rec Control (${esc(smDs.name)})</span> CKA <b>${fmt3(wr.cka_observed)}</b> vs. null <b>${fmt3(wr.cka_within_null_mean)}</b> (<i>p</i>=${wr.cka_within_p != null ? wr.cka_within_p.toPrecision(2) : '—'})</span>
        <span class="q-chip">Mutual top-10 <b>${wr.mknn_observed != null ? `${(100 * wr.mknn_observed).toFixed(1)}%` : '—'}</b> (<i>p</i>=${wr.mknn_within_p != null ? wr.mknn_within_p.toPrecision(2) : '—'})</span>
        <span class="q-chip is-guard">${smDs.has_multi_event_recordings ? 'Sort by Recording exposes diagonal room blocks' : '1 clip/rec (no multi-clip blocks)'}</span>
      </div>`
    : '';

  const blockConstantChip = smDs.is_class_label_text
    ? `<span class="q-chip is-guard">Qwen3 block squares = identical discrete class strings</span>`
    : '';

  const audioOptions = audioKeys.map((k) =>
    `<option value="${esc(k)}"${k === audioEncSel ? ' selected' : ''}>${esc(encName(k, ctx.index, ctx.tier1Encoders))}</option>`
  ).join('');

  const dsBtns = (ctx.datasets || []).map((d) =>
    `<button type="button" class="seg-btn" data-mx-ds="${esc(d.id)}" aria-pressed="${d.id === ds.id}">${esc(d.name)}</button>`
  ).join('');

  mount.innerHTML = `<div class="fig-card" id="fig-matrices">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 2.4 · Raw Similarity Matrices</span>
        <h3 class="fig-title">Held-out N×N pairwise similarity matrices — ${esc(smDs.name)} (N = ${n})</h3>
      </div>
      ${exportToolbarHtml('fig-matrices')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-guard">Shared Fixed Global Scale: <b>[−${scaleAbs.toFixed(2)}, +${scaleAbs.toFixed(2)}]</b> (${matrixKind === 'cosine' ? 'Cosine' : 'Off-diagonal K/‖K‖_F'})</span>
      <span class="q-chip">Zero-fit raw embeddings · Click any cell to inspect pair</span>
      ${blockConstantChip}
    </div>

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="Matrix cohort">${dsBtns}</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">
        <div class="seg-group" role="group" aria-label="Matrix type">
          <button type="button" class="seg-btn" data-mx-kind="cosine" aria-pressed="${matrixKind === 'cosine'}">Cosine ([−1, +1])</button>
          <button type="button" class="seg-btn" data-mx-kind="centered_kernel" aria-pressed="${matrixKind === 'centered_kernel'}">Normalized Kernel (K / ‖K‖<sub>F</sub>)</button>
        </div>
        <div class="seg-group" role="group" aria-label="Matrix ordering">
          <button type="button" class="seg-btn" data-mx-order="by_recording" aria-pressed="${orderMode === 'by_recording'}">By Recording (${smDs.n_test_sources})</button>
          <button type="button" class="seg-btn" data-mx-order="by_class" aria-pressed="${orderMode === 'by_class'}">By Class / Text</button>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.65rem;align-items:center">
        <label style="display:inline-flex;align-items:center;gap:0.35rem">Audio
          <select id="mx-audio-sel">${audioOptions}</select>
        </label>
        <label style="display:inline-flex;align-items:center;gap:0.3rem;cursor:pointer">
          <input type="checkbox" id="mx-show-blocks" ${showBlocks ? 'checked' : ''}> Block lines
        </label>
      </div>
    </div>

    ${wrNote}

    <div class="mx-colorbar-row">
      <div class="mx-colorbar">
        <span>Fixed Global Scale (${esc(kindLabel)}):</span>
        <div class="mx-bar-wrap" aria-label="Diverging color scale from -${scaleAbs.toFixed(2)} through 0 to +${scaleAbs.toFixed(2)}">
          <span class="mx-bar-grad" aria-hidden="true"></span>
          <div class="mx-bar-ticks">
            <span>−${scaleAbs.toFixed(2)}</span>
            <span>0</span>
            <span>+${scaleAbs.toFixed(2)}</span>
          </div>
        </div>
      </div>
      <span style="color:var(--ink-muted)">Hover to preview · Click any cell to lock crosshair and play both clips below</span>
    </div>

    <div class="mx-grid">
      ${panels.map((p, idx) => `<div class="mx-panel">
        <div class="mx-panel-head">
          <strong>${esc(p.label)}</strong>
          <span class="badge">${esc(p.mod.protocol_tag || p.mod.modality)}</span>
        </div>
        <div class="mx-canvas-wrap">
          <canvas class="mx-canvas" data-mx-canvas="${idx}" aria-label="${esc(`${p.label} ${n}x${n} similarity matrix`)}"></canvas>
        </div>
      </div>`).join('')}
    </div>

    <div id="mx-inspector-host"></div>
  </div>`;

  const canvases = [...mount.querySelectorAll('[data-mx-canvas]')];
  const inspectorHost = document.getElementById('mx-inspector-host');

  function drawAll(activeCell) {
    panels.forEach((p, idx) => {
      renderHeatmapCanvas(canvases[idx], resolveMat(p.mod, matrixKind), perm, blocks, -scaleAbs, scaleAbs, activeCell);
    });
  }

  function renderInspector(cellPos, isLocked) {
    if (!inspectorHost || !cellPos) return;
    const i = perm[cellPos.r];
    const j = perm[cellPos.c];
    const evA = smDs.events[i];
    const evB = smDs.events[j];
    if (!evA || !evB) return;

    const sameRec = evA.source_id && evA.source_id === evB.source_id;
    const sameTxt = evA.text && evA.text === evB.text;
    const valsHtml = panels.map((p) => {
      const m = resolveMat(p.mod, matrixKind);
      const v = m?.[i]?.[j];
      return `<span><b>${esc(p.label.split(' · ')[0])}:</b> ${fmt3(v)}</span>`;
    }).join(' · ');

    const analytic = isAnalyticOnly(ctx);
    const cardHtml = (tag, ev) => `<div class="clip-card" style="padding:0.6rem 0.75rem">
      <h4><span>${tag}</span><code>${esc(ev.id)}</code></h4>
      ${analytic ? '' : `<blockquote class="clip-quote" style="font-size:0.94rem;margin:0.2rem 0">“${esc(ev.text || ev.id)}”</blockquote>`}
      <div class="clip-meta">Rec <code>${esc(ev.source_id)}</code>${analytic && sameTxt ? ' · <span class="badge badge-core">Same Label Class</span>' : ''}</div>
      ${!analytic && isLocked && ev.video ? (isMediaAvailable(ctx, ev.video) ? `<video controls playsinline preload="none" src="${esc(ev.video)}#t=0.1" style="max-height:135px"></video>` : mediaOmittedHtml(ctx, 'Video')) : ''}
      ${!analytic && isLocked && ev.audio ? (isMediaAvailable(ctx, ev.audio) ? `<audio controls preload="none" src="${esc(ev.audio)}" style="height:30px"></audio>` : mediaOmittedHtml(ctx, 'Audio')) : ''}
    </div>`;

    inspectorHost.innerHTML = `<div class="mx-inspector">
      <div class="mx-inspector-meta">
        <span><b>Cell (${cellPos.r + 1}, ${cellPos.c + 1})</b>${i === j ? ' (diagonal self-pair)' : ''} · ${valsHtml}</span>
        <span style="display:inline-flex;gap:0.35rem;flex-wrap:wrap">
          ${sameRec ? '<span class="badge badge-warn">Same Recording</span>' : '<span class="badge badge-paired">Different Recordings</span>'}
          ${sameTxt ? '<span class="badge badge-core">Same Label Class</span>' : ''}
          ${!isLocked ? `<span class="badge">${analytic ? 'Click cell to lock pair' : 'Click cell to lock &amp; reveal media players'}</span>` : '<span class="badge badge-accent">Locked</span>'}
        </span>
      </div>
      ${cardHtml(`Row Clip (#${cellPos.r + 1})`, evA)}
      ${cardHtml(`Column Clip (#${cellPos.c + 1})`, evB)}
    </div>`;
  }

  drawAll(lockedCell);
  renderInspector(lockedCell, true);

  canvases.forEach((canvas) => {
    const posOf = (e) => {
      const rect = canvas.getBoundingClientRect();
      const c = Math.max(0, Math.min(n - 1, Math.floor(((e.clientX - rect.left) / rect.width) * n)));
      const r = Math.max(0, Math.min(n - 1, Math.floor(((e.clientY - rect.top) / rect.height) * n)));
      return { r, c };
    };
    canvas.addEventListener('mousemove', (e) => {
      const pos = posOf(e);
      drawAll(pos);
      renderInspector(pos, false);
    });
    canvas.addEventListener('mouseleave', () => {
      drawAll(lockedCell);
      renderInspector(lockedCell, true);
    });
    canvas.addEventListener('click', (e) => {
      lockedCell = posOf(e);
      drawAll(lockedCell);
      renderInspector(lockedCell, true);
    });
  });

  // Wire controls
  mount.querySelectorAll('[data-mx-ds]').forEach((b) => b.addEventListener('click', () => {
    lockedCell = null;
    ctx.actions.setDataset(b.dataset.mxDs);
  }));
  mount.querySelectorAll('[data-mx-kind]').forEach((b) => b.addEventListener('click', () => {
    matrixKind = b.dataset.mxKind;
    renderSimilarityMatrices(ctx);
  }));
  mount.querySelectorAll('[data-mx-order]').forEach((b) => b.addEventListener('click', () => {
    orderMode = b.dataset.mxOrder;
    lockedCell = null;
    renderSimilarityMatrices(ctx);
  }));
  mount.querySelector('#mx-audio-sel')?.addEventListener('change', (e) => {
    audioEncSel = e.target.value;
    renderSimilarityMatrices(ctx);
  });
  mount.querySelector('#mx-show-blocks')?.addEventListener('change', (e) => {
    showBlocks = e.target.checked;
    drawAll(lockedCell);
  });

  // Vector SVG export of all 3 heatmaps on the shared global color scale!
  function buildMatricesSvg() {
    const cellPx = Math.max(2.6, Math.min(6, 210 / n));
    const mapSize = cellPx * n;
    const gap = 22, topH = 26, legH = 28;
    const W = Math.ceil(panels.length * mapSize + (panels.length - 1) * gap);
    const H = Math.ceil(topH + mapSize + legH);
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const parts = [];
    panels.forEach((p, pi) => {
      const ox = pi * (mapSize + gap);
      parts.push(`<text x="${(ox + mapSize / 2).toFixed(1)}" y="15" text-anchor="middle" font-size="11" font-weight="700" fill="#1c1917">${esc(p.label)}</text>`);
      const mat = resolveMat(p.mod, matrixKind);
      for (let r = 0; r < n; r += 1) {
        const rowArr = mat[perm[r]];
        for (let c = 0; c < n; c += 1) {
          parts.push(`<rect x="${(ox + c * cellPx).toFixed(2)}" y="${(topH + r * cellPx).toFixed(2)}" width="${(cellPx + 0.15).toFixed(2)}" height="${(cellPx + 0.15).toFixed(2)}" fill="${divergeRgb(rowArr[perm[c]], -scaleAbs, scaleAbs)}"/>`);
        }
      }
      if (showBlocks && blocks.length > 1 && blocks.length < n) {
        for (const blk of blocks) {
          if (blk.start > 0 && blk.start < n) {
            const d = blk.start * cellPx;
            parts.push(`<line x1="${(ox + d).toFixed(1)}" y1="${topH}" x2="${(ox + d).toFixed(1)}" y2="${(topH + mapSize).toFixed(1)}" stroke="#1a1917" stroke-opacity="0.18" stroke-width="0.5"/>`);
            parts.push(`<line x1="${ox.toFixed(1)}" y1="${(topH + d).toFixed(1)}" x2="${(ox + mapSize).toFixed(1)}" y2="${(topH + d).toFixed(1)}" stroke="#1a1917" stroke-opacity="0.18" stroke-width="0.5"/>`);
          }
        }
      }
      parts.push(`<rect x="${ox.toFixed(1)}" y="${topH}" width="${mapSize.toFixed(1)}" height="${mapSize.toFixed(1)}" fill="none" stroke="#1c1917" stroke-width="1"/>`);
    });
    parts.push(`<text x="${W / 2}" y="${H - 7}" text-anchor="middle" font-size="9.5" fill="#57524a">Fixed Global Scale [${(-scaleAbs).toFixed(2)}, +${scaleAbs.toFixed(2)}] · Ordered ${orderMode === 'by_recording' ? 'by Recording' : 'by Class / Text'} · N = ${n} held-out events</text>`);
    svg.innerHTML = parts.join('');
    return svg;
  }

  wireExportToolbar(document.getElementById('fig-matrices'), {
    slug: () => `fig3a-matrices-${smDs.name.toLowerCase().replace(/\s+/g, '-')}-${matrixKind}-${orderMode}`,
    getSvg: buildMatricesSvg,
    getMeta: () => ({
      title: `Fig. 3A: Raw Held-Out N×N Similarity Matrices — ${smDs.name}`,
      subtitle: `${kindLabel} · Fixed global scale [−${scaleAbs.toFixed(2)}, +${scaleAbs.toFixed(2)}] · ${orderMode}`,
      footer: `Sight · Sound · Text · Cohort ${smDs.cohort_sha256.slice(0, 12)}`,
    }),
    getCsv: () => {
      const headers = ['Row_Order', 'Row_ID', 'Row_Rec', 'Col_Order', 'Col_ID', 'Col_Rec', 'Same_Rec', ...panels.map((p) => p.key)];
      const rows = [];
      for (let r = 0; r < n; r += 1) {
        for (let c = r; c < n; c += 1) {
          const i = perm[r], j = perm[c];
          rows.push([
            r + 1, smDs.events[i].id, smDs.events[i].source_id,
            c + 1, smDs.events[j].id, smDs.events[j].source_id,
            smDs.events[i].source_id === smDs.events[j].source_id ? 'yes' : 'no',
            ...panels.map((p) => fmt3(resolveMat(p.mod, matrixKind)?.[i]?.[j])),
          ]);
        }
      }
      return { headers, rows };
    },
  });

  mount.setAttribute('aria-busy', 'false');
}
