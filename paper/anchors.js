// Chapter 4: Few-Pair Alignment (1,500-Fit 5-Seed Known-Pair Anchor Sweep)
// Interactive Known Pairs Slider (k = 0, 1, 2, 5, 10, 20, 50, 100) + 4-dataset 5-seed curves
// explicitly labeled "Mean of 5 seeds (min–max whiskers)" and strictly isolating Tier-1 encoders.
import { esc, pairLabel } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

const STORAGE_KEY = 'sst_anchor_metric_v5';
const DEFAULT_ANCHORS = [0, 1, 2, 5, 10, 20, 50, 100];

const C = {
  ink: '#141414',
  muted: '#5f5f5f',
  subtle: '#767676',
  grid: '#eef0f3',
  axis: '#a3a3a3',
  gw: '#0070e0',
  orth: '#e07b12',
  chance: '#6b7280',
  ceil: '#e2405a',
};

const METRICS = {
  foscttm: { id: 'foscttm', label: 'FOSCTTM (%) ↓', field: 'foscttm', scale: 100, unit: '%', isGain: false, hint: 'lower is better' },
  top1: { id: 'top1', label: 'Exact R@1 (%) ↑', field: 'top1', scale: 100, unit: '%', isGain: false, hint: 'higher is better' },
  recall5: { id: 'recall5', label: 'Exact R@5 (%) ↑', field: 'recall5', scale: 100, unit: '%', isGain: false, hint: 'higher is better' },
  recall10: { id: 'recall10', label: 'Exact R@10 (%) ↑', field: 'recall10', scale: 100, unit: '%', isGain: false, hint: 'higher is better' },
  class_top1: { id: 'class_top1', label: 'Class Top-1 (%) ↑', field: 'class_top1', scale: 100, unit: '%', isGain: false, hint: 'higher is better' },
  gain: { id: 'gain', label: 'Gain vs. 0 (pp) ↑', field: 'foscttm', scale: 100, unit: 'pp', isGain: true, hint: 'higher is better (matched seeds)' },
};

let selectedMetric = loadMetric();
let sliderIdx = 4; // defaults to k=10 (index 4 in [0,1,2,5,10,20,50,100])
let lastCtx = null;

function loadMetric() {
  try {
    const v = sessionStorage.getItem(STORAGE_KEY);
    if (v && METRICS[v]) return v;
  } catch {}
  return 'foscttm';
}

function saveMetric(m) {
  selectedMetric = METRICS[m] ? m : 'foscttm';
  try { sessionStorage.setItem(STORAGE_KEY, selectedMetric); } catch {}
}

const isFin = (v) => typeof v === 'number' && Number.isFinite(v);

function fmtVal(v, isGain) {
  if (!isFin(v)) return '—';
  const r = Object.is(Number(v.toFixed(1)), -0) ? 0 : Number(v.toFixed(1));
  if (isGain) return `${r > 0 ? '+' : ''}${r.toFixed(1)} pp`;
  return `${r.toFixed(1)}%`;
}

function summarize(vals) {
  if (!vals.length) return null;
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const std = vals.length >= 2
    ? Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / (vals.length - 1))
    : 0;
  return { mean, min, max, std };
}

function extractSeedPoints(methodObj, k, field, scale) {
  const entry = methodObj?.[String(k)] ?? methodObj?.[k];
  const seeds = Array.isArray(entry?.seeds) ? entry.seeds : [];
  const out = [];
  for (const s of seeds) {
    if (!s || s.status !== 'ok') continue;
    const raw = s[field];
    if (isFin(raw)) out.push({ seed: String(s.seed), val: raw * scale });
  }
  return out;
}

function classifyState(n, planned) {
  if (n <= 0) return 'missing';
  if (n === 1) return 'single';
  if (planned > 0 && n < planned) return 'partial';
  return 'complete';
}

function buildPanels(ctx, anchorCounts, metricMeta, expectedN) {
  const ad = ctx.anchors?.datasets || {};
  return ctx.datasets.map((ds) => {
    const branch = ad[ds.id]?.pairs?.[ctx.pair]?.[ctx.direction] || {};
    const gwObj = branch.geowarp || null;
    const orthObj = branch.orthogonal || null;
    const nTest = isFin(ds.cohort?.test) && ds.cohort.test > 0
      ? ds.cohort.test
      : (isFin(ds.test) && ds.test > 0 ? ds.test : null);

    const chance = metricMeta.id === 'foscttm' ? 50
      : (nTest != null && metricMeta.id === 'top1') ? (100 / nTest)
      : (nTest != null && metricMeta.id === 'recall5') ? Math.min(100, 500 / nTest)
      : (nTest != null && metricMeta.id === 'recall10') ? Math.min(100, 1000 / nTest)
      : null;

    const ceil = metricMeta.id === 'top1' && ds.text_classes && ctx.pair.includes('qwen') && isFin(ds.checks?.text_ceiling?.value)
      ? ds.checks.text_ceiling.value * 100
      : null;

    const gwPts = [];
    const orthPts = [];

    if (metricMeta.isGain) {
      const baseMap = new Map(extractSeedPoints(gwObj, 0, 'foscttm', 100).map((s) => [s.seed, s.val]));
      for (const k of anchorCounts) {
        const cur = extractSeedPoints(gwObj, k, 'foscttm', 100);
        const diffs = cur.filter((s) => baseMap.has(s.seed)).map((s) => ({ seed: s.seed, val: baseMap.get(s.seed) - s.val }));
        const stats = summarize(diffs.map((d) => d.val));
        gwPts.push({ k, n: diffs.length, seeds: diffs, ...stats, state: classifyState(diffs.length, expectedN) });
      }
    } else {
      for (const k of anchorCounts) {
        const gSeeds = extractSeedPoints(gwObj, k, metricMeta.field, metricMeta.scale);
        gwPts.push({ k, n: gSeeds.length, seeds: gSeeds, ...summarize(gSeeds.map((s) => s.val)), state: classifyState(gSeeds.length, expectedN) });
        if (k === 0) {
          orthPts.push({ k, n: 0, seeds: [], mean: null, min: null, max: null, std: null, state: 'na' });
        } else {
          const oSeeds = extractSeedPoints(orthObj, k, metricMeta.field, metricMeta.scale);
          orthPts.push({ k, n: oSeeds.length, seeds: oSeeds, ...summarize(oSeeds.map((s) => s.val)), state: classifyState(oSeeds.length, expectedN) });
        }
      }
    }

    const present = gwPts.filter((p) => p.n > 0);
    const minN = present.length ? Math.min(...present.map((p) => p.n)) : 0;
    const covLabel = !present.length ? 'missing' : (present.length === gwPts.length && minN >= expectedN ? `${expectedN}/${expectedN} seeds` : `partial`);
    const covState = !present.length ? 'missing' : (present.length === gwPts.length && minN >= expectedN ? 'complete' : 'partial');

    return { ds, chance, ceil, geowarp: gwPts, orthogonal: orthPts, covLabel, covState };
  });
}

function computeYScale(panels, isGain, id) {
  const vals = [];
  for (const p of panels) {
    for (const pt of p.geowarp) if (pt.n > 0) vals.push(pt.min, pt.max);
    if (!isGain) {
      for (const pt of p.orthogonal) if (pt.n > 0) vals.push(pt.min, pt.max);
      if (isFin(p.chance)) vals.push(p.chance);
      if (isFin(p.ceil)) vals.push(p.ceil);
    }
  }
  if (isGain) {
    const lo = vals.length ? Math.min(-5, Math.floor((Math.min(...vals) - 2) / 5) * 5) : -10;
    const hi = vals.length ? Math.max(10, Math.ceil((Math.max(...vals) + 2) / 5) * 5) : 15;
    const step = Math.max(5, Math.ceil((hi - lo) / 4 / 5) * 5);
    const ticks = [];
    for (let t = lo; t <= hi + 1e-6; t += step) ticks.push(t);
    return { min: lo, max: Math.max(hi, ticks[ticks.length - 1]), ticks };
  }
  const hiRaw = vals.length ? Math.max(...vals, id === 'foscttm' ? 55 : 15) : 60;
  const max = Math.min(100, Math.ceil((hiRaw * 1.08) / 10) * 10);
  const step = max <= 30 ? 10 : max <= 60 ? 15 : 25;
  const ticks = [];
  for (let t = 0; t <= max + 1e-6; t += step) ticks.push(t);
  if (ticks[ticks.length - 1] < max) ticks.push(max);
  return { min: 0, max, ticks };
}

function buildPath(pts, xAt, yAt, dx) {
  const segs = [];
  let cur = [];
  pts.forEach((pt, i) => {
    if (pt.n > 0 && isFin(pt.mean)) {
      cur.push(`${(xAt(i) + dx).toFixed(1)},${yAt(pt.mean).toFixed(1)}`);
    } else {
      if (cur.length >= 2) segs.push(`M${cur.join(' L')}`);
      cur = [];
    }
  });
  if (cur.length >= 2) segs.push(`M${cur.join(' L')}`);
  return segs;
}

function panelInnerSvg(panel, anchorCounts, yScale, metricMeta, expectedN, highlightIdx, offsetX = 0, offsetY = 0, showHeader = false) {
  const W = 370, H = 220, padL = 42, padR = 14, padT = showHeader ? 26 : 14, padB = 30;
  const plotW = W - padL - padR, plotH = H - padT - padB;
  const innerX = 12;
  const xAt = (i) => padL + innerX + (anchorCounts.length > 1 ? (i / (anchorCounts.length - 1)) * (plotW - 2 * innerX) : plotW / 2);
  const yAt = (v) => padT + ((yScale.max - v) / (yScale.max - yScale.min || 1)) * plotH;

  const parts = [`<g transform="translate(${offsetX},${offsetY})">`];
  if (showHeader) {
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff" stroke="#e4e4e4" rx="4"/>`);
    parts.push(`<text x="10" y="16" font-size="11.5" font-weight="700" fill="${C.ink}">${esc(panel.ds.name)} (N=${panel.ds.test}, ${esc(panel.covLabel)})</text>`);
  }

  for (const t of yScale.ticks) {
    const y = yAt(t).toFixed(1);
    const isZero = metricMeta.isGain && t === 0;
    parts.push(`<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="${isZero ? C.muted : C.grid}" stroke-width="${isZero ? 1.2 : 1}" ${isZero ? 'stroke-dasharray="3 2"' : ''}/>`);
    parts.push(`<text x="${padL - 6}" y="${(yAt(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${C.subtle}">${metricMeta.isGain ? (t > 0 ? `+${t}` : t) : `${t}%`}</text>`);
  }

  // Active slider vertical highlight line
  if (highlightIdx >= 0 && highlightIdx < anchorCounts.length) {
    const hx = xAt(highlightIdx).toFixed(1);
    parts.push(`<line x1="${hx}" y1="${padT}" x2="${hx}" y2="${padT + plotH}" stroke="${C.gw}" stroke-opacity="0.22" stroke-width="10"/>`);
    parts.push(`<line x1="${hx}" y1="${padT}" x2="${hx}" y2="${padT + plotH}" stroke="${C.gw}" stroke-opacity="0.7" stroke-width="1.2" stroke-dasharray="2 2"/>`);
  }

  if (!metricMeta.isGain && isFin(panel.chance) && panel.chance >= yScale.min && panel.chance <= yScale.max) {
    const yc = yAt(panel.chance).toFixed(1);
    parts.push(`<line x1="${padL}" y1="${yc}" x2="${W - padR}" y2="${yc}" stroke="${C.chance}" stroke-width="1.1" stroke-dasharray="3 3"/>`);
    parts.push(`<text x="${W - padR - 2}" y="${(yAt(panel.chance) - 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="${C.chance}">Chance ${panel.chance < 1 ? panel.chance.toFixed(2) : panel.chance.toFixed(0)}%</text>`);
  }
  if (!metricMeta.isGain && isFin(panel.ceil) && panel.ceil <= yScale.max) {
    const yl = yAt(panel.ceil).toFixed(1);
    parts.push(`<line x1="${padL}" y1="${yl}" x2="${W - padR}" y2="${yl}" stroke="${C.ceil}" stroke-width="1.1" stroke-dasharray="2 2"/>`);
    parts.push(`<text x="${W - padR - 2}" y="${(yAt(panel.ceil) - 3).toFixed(1)}" text-anchor="end" font-size="8.5" fill="${C.ceil}">Tie ceiling ${panel.ceil.toFixed(1)}%</text>`);
  }

  parts.push(`<line x1="${padL}" y1="${padT}" x2="${padL}" y2="${padT + plotH}" stroke="${C.axis}"/>`);
  parts.push(`<line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="${C.axis}"/>`);

  anchorCounts.forEach((k, i) => {
    const x = xAt(i).toFixed(1);
    const isH = i === highlightIdx;
    parts.push(`<line x1="${x}" y1="${padT + plotH}" x2="${x}" y2="${padT + plotH + 4}" stroke="${isH ? C.gw : C.axis}"/>`);
    parts.push(`<text x="${x}" y="${padT + plotH + 16}" text-anchor="middle" font-size="9.5" font-weight="${isH ? '700' : '400'}" fill="${isH ? C.gw : C.muted}">${k}</text>`);
  });

  const drawSeries = (pts, color, dx, isOrth) => {
    for (const d of buildPath(pts, xAt, yAt, dx)) {
      parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-width="${isOrth ? 1.7 : 2.1}" ${isOrth ? 'stroke-dasharray="5 3"' : ''}/>`);
    }
    pts.forEach((pt, i) => {
      if (pt.n <= 0 || !isFin(pt.mean)) return;
      const cx = xAt(i) + dx, cy = yAt(pt.mean);
      const isH = i === highlightIdx;
      if (pt.n >= 2) {
        const yLo = yAt(pt.min).toFixed(1), yHi = yAt(pt.max).toFixed(1);
        parts.push(`<line x1="${cx.toFixed(1)}" y1="${yLo}" x2="${cx.toFixed(1)}" y2="${yHi}" stroke="${color}" stroke-width="1.6" stroke-opacity="0.7"/>`);
        parts.push(`<line x1="${(cx - 2.6).toFixed(1)}" y1="${yLo}" x2="${(cx + 2.6).toFixed(1)}" y2="${yLo}" stroke="${color}" stroke-width="1.2" stroke-opacity="0.7"/>`);
        parts.push(`<line x1="${(cx - 2.6).toFixed(1)}" y1="${yHi}" x2="${(cx + 2.6).toFixed(1)}" y2="${yHi}" stroke="${color}" stroke-width="1.2" stroke-opacity="0.7"/>`);
      }
      const mName = isOrth ? 'Paired-only OrthogonalMap' : 'GeoWarP (unpaired + anchors)';
      const tip = `${panel.ds.name} · ${mName} · k=${pt.k}: mean ${fmtVal(pt.mean, metricMeta.isGain)} (min–max ${fmtVal(pt.min, metricMeta.isGain)}–${fmtVal(pt.max, metricMeta.isGain)}, n=${pt.n}/${expectedN})`;
      const r = isH ? 4.8 : 3.6;
      const marker = isOrth
        ? `<rect x="${(cx - r).toFixed(1)}" y="${(cy - r).toFixed(1)}" width="${(r * 2).toFixed(1)}" height="${(r * 2).toFixed(1)}" fill="${color}" stroke="${isH ? C.ink : '#fff'}" stroke-width="${isH ? 1.6 : 1.1}"/>`
        : `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${color}" stroke="${isH ? C.ink : '#fff'}" stroke-width="${isH ? 1.6 : 1.1}"/>`;
      parts.push(`<g class="ac-pt" tabindex="0" role="button" aria-label="${esc(tip)}" data-ds="${esc(panel.ds.name)}" data-method="${esc(mName)}" data-k="${pt.k}" data-mean="${esc(fmtVal(pt.mean, metricMeta.isGain))}" data-range="${esc(`${fmtVal(pt.min, metricMeta.isGain)} – ${fmtVal(pt.max, metricMeta.isGain)}`)}" data-sd="${pt.std.toFixed(2)}" data-n="${pt.n}/${expectedN}"><title>${esc(tip)}</title><circle class="ac-pt-ring" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="8" fill="none" stroke="${color}" stroke-width="1.2" opacity="0"/>${marker}<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="9" fill="transparent"/></g>`);
    });
  };

  if (!metricMeta.isGain) drawSeries(panel.orthogonal, C.orth, 3.5, true);
  drawSeries(panel.geowarp, C.gw, metricMeta.isGain ? 0 : -3.5, false);

  parts.push('</g>');
  return parts.join('');
}

function buildCompositeExportSvg(panels, anchorCounts, yScale, metricMeta, expectedN) {
  const pW = 370, pH = 220, gap = 14, topLeg = 26;
  const W = pW * 2 + gap, H = topLeg + pH * 2 + gap + 18;
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const leg = `<circle cx="10" cy="11" r="4" fill="${C.gw}"/><text x="19" y="15" font-size="10.5" fill="${C.ink}">GeoWarP (unpaired + anchors; Mean of 5 seeds, min–max whiskers)</text>` +
    (metricMeta.isGain ? '' : `<rect x="375" y="7" width="8" height="8" fill="${C.orth}"/><text x="388" y="15" font-size="10.5" fill="${C.orth}">Paired-only OrthogonalMap (k ≥ 1)</text>`);
  const body = panels.slice(0, 4).map((p, idx) =>
    panelInnerSvg(p, anchorCounts, yScale, metricMeta, expectedN, -1, (idx % 2) * (pW + gap), topLeg + Math.floor(idx / 2) * (pH + gap), true)
  ).join('');
  svg.innerHTML = `${leg}${body}<text x="${W / 2}" y="${H - 3}" text-anchor="middle" font-size="10" fill="${C.subtle}">Known training pairs k · Mean of 5 seeds (min–max whiskers) · Shared Y-axis</text>`;
  return svg;
}

export function renderAnchors(ctx) {
  const container = document.getElementById('anchor-chart');
  if (!container) return;
  lastCtx = ctx;

  const pairOpts = (ctx.pairKeys || []).map((k) =>
    `<option value="${esc(k)}"${k === ctx.pair ? ' selected' : ''}>${esc(pairLabel(k, ctx.index, ctx.tier1Encoders))}</option>`
  ).join('');
  const inlinePairBar = `<div class="fig-controls">
    <div style="display:flex;flex-wrap:wrap;gap:0.65rem;align-items:center">
      <label style="display:inline-flex;align-items:center;gap:0.35rem;font-weight:600;color:var(--muted)">Pair <select id="ac-pair-sel">${pairOpts}</select></label>
      <div class="seg-group" role="group" aria-label="Anchor direction">
        <button type="button" class="seg-btn" data-ac-dir="x_to_y" aria-pressed="${ctx.direction === 'x_to_y'}">X → Y</button>
        <button type="button" class="seg-btn" data-ac-dir="y_to_x" aria-pressed="${ctx.direction === 'y_to_x'}">Y → X</button>
      </div>
    </div>
    <span class="badge badge-paired">Mean of 5 seeds (min–max whiskers) · 1,500/1,500 fits</span>
  </div>`;

  const [xEnc] = String(ctx.pair || '').split('->');
  const isTier1Only = xEnc === 'clap' || xEnc === 'eat_large' || xEnc === 'dasheng_tokenizer'
    || Boolean(ctx.tier1Encoders?.encoders?.[xEnc]);
  if (isTier1Only) {
    container.innerHTML = `<div class="fig-card" id="fig-anchors">
      ${inlinePairBar}
      <div class="pp-callout warn" style="margin:0">
        <b>Not run — 5-seed sweep covers primary unimodal encoders only</b> (<code>EAT-base</code>, <code>SSLAM</code>, <code>V-JEPA 2.1</code>, <code>Qwen3-8B</code>).
        Single-seed Tier-1 results for <b>${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</b> are reported in Chapters 2 and 3.
        <button type="button" class="btn-sm" id="ac-switch-eat" style="margin-left:0.5rem">Switch to EAT-base → V-JEPA 2.1</button>
      </div>
    </div>`;
    container.querySelector('#ac-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
    container.querySelectorAll('[data-ac-dir]').forEach((b) => b.addEventListener('click', () => ctx.actions.setDirection(b.dataset.acDir)));
    container.querySelector('#ac-switch-eat')?.addEventListener('click', () => ctx.actions.setPair('eat->vjepa'));
    container.setAttribute('aria-busy', 'false');
    return;
  }

  if (!ctx.anchors?.datasets) {
    container.innerHTML = `<div class="fig-card"><div class="pp-empty">5-seed anchor sweep data (<code>../prh/anchor-sensitivity.json</code>) is not published yet.</div></div>`;
    container.setAttribute('aria-busy', 'false');
    return;
  }

  const anchorCounts = ctx.anchors.known_pairs || DEFAULT_ANCHORS;
  if (sliderIdx < 0 || sliderIdx >= anchorCounts.length) sliderIdx = 0;
  const activeK = anchorCounts[sliderIdx];
  const expectedN = ctx.anchors.seeds?.length || 5;
  const metricMeta = METRICS[selectedMetric] || METRICS.foscttm;
  const panels = buildPanels(ctx, anchorCounts, metricMeta, expectedN);
  const yScale = computeYScale(panels, metricMeta.isGain, metricMeta.id);

  const metricBtns = Object.values(METRICS).map((m) =>
    `<button type="button" class="seg-btn" data-ac-metric="${m.id}" aria-pressed="${m.id === metricMeta.id}">${esc(m.label)}</button>`
  ).join('');

  const sliderReadout = panels.map((p) => {
    const gPt = p.geowarp[sliderIdx];
    const oPt = p.orthogonal[sliderIdx];
    const gwTxt = gPt?.n ? fmtVal(gPt.mean, metricMeta.isGain) : '—';
    const orTxt = !metricMeta.isGain && oPt?.n ? fmtVal(oPt.mean, false) : null;
    return `<span><b>${esc(p.ds.name)}:</b> <span style="color:${C.gw}">${esc(gwTxt)}</span>${orTxt ? ` <span style="color:${C.orth}">(${esc(orTxt)})</span>` : ''}</span>`;
  }).join('');

  const panelsHtml = panels.map((p) => {
    const isAct = p.ds.id === ctx.dataset;
    return `<article class="ac-panel${isAct ? ' is-active' : ''}">
      <div class="ac-panel-head">
        <span class="ac-panel-title">${esc(p.ds.name)}</span>
        <span style="display:inline-flex;gap:0.35rem;align-items:center;font-size:11px;color:var(--muted)">
          N=${p.ds.test} <span class="badge badge-paired">${esc(p.covLabel)}</span>
        </span>
      </div>
      <svg viewBox="0 0 370 220" role="img" aria-label="${esc(`${p.ds.name} anchor sweep ${metricMeta.label}`)}">${panelInnerSvg(p, anchorCounts, yScale, metricMeta, expectedN, sliderIdx, 0, 0, false)}</svg>
    </article>`;
  }).join('');

  const tHeaders = ['Cohort', 'Method', 'k', 'Mean', 'Min–Max', 'SD', 'Seeds'];
  const tRows = [];
  for (const p of panels) {
    const list = metricMeta.isGain ? [['GeoWarP', p.geowarp]] : [['GeoWarP', p.geowarp], ['OrthogonalMap', p.orthogonal]];
    for (const [mName, pts] of list) {
      for (const pt of pts) {
        if (pt.state === 'na') continue;
        tRows.push([
          p.ds.name, mName, String(pt.k),
          fmtVal(pt.mean, metricMeta.isGain),
          pt.n >= 2 ? `${fmtVal(pt.min, metricMeta.isGain)} – ${fmtVal(pt.max, metricMeta.isGain)}` : '—',
          pt.n >= 2 ? pt.std.toFixed(2) : '—',
          `${pt.n}/${expectedN}`,
        ]);
      }
    }
  }

  container.innerHTML = `<div class="fig-card" id="fig-anchors">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 4.1 · 5-Seed Anchor Sweep (1,500/1,500 Fits)</span>
        <h3 class="fig-title">Known pairs vs. retrieval — ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))} (${esc(ctx.direction)})</h3>
        <p class="fig-subtitle"><b>5-seed mean + min–max whiskers</b> · ${esc(metricMeta.label)}</p>
      </div>
      ${exportToolbarHtml('fig-anchors')}
    </div>
    ${inlinePairBar}
    <div class="anchor-slider-box">
      <div class="anchor-slider-wrap">
        <label for="ac-k-slider" style="font-size:13px;font-weight:700;color:var(--ink);white-space:nowrap">Known pairs:</label>
        <input type="range" id="ac-k-slider" min="0" max="${anchorCounts.length - 1}" step="1" value="${sliderIdx}" aria-label="Known training pairs k">
        <span class="anchor-k-pill">k = ${activeK}</span>
      </div>
      <div class="anchor-k-readout">${sliderReadout}</div>
    </div>
    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="Anchor sweep metric">${metricBtns}</div>
      <div style="display:flex;flex-wrap:wrap;gap:0.75rem;font-size:12px">
        <span style="color:${C.gw};font-weight:600">●— GeoWarP (unpaired + anchors)</span>
        ${metricMeta.isGain ? '' : `<span style="color:${C.orth};font-weight:600">■-- Paired-only OrthogonalMap</span>`}
      </div>
    </div>
    <div class="ac-grid">${panelsHtml}</div>
    <div class="ac-live-readout" aria-live="polite">Slide known pairs <i>k</i> or hover any point to inspect exact 5-seed mean, min–max range, and SD.</div>
    ${(() => {
      const gc = ctx.environmentAudit?.anchor_gap_closed?.datasets;
      if (!gc) return '';
      const ghK5 = gc['greatest-hits']?.['eat->vjepa']?.geowarp?.['5']?.gap_closed;
      const muK5 = gc.music?.['eat->vjepa']?.geowarp?.['5']?.gap_closed;
      const muVt5 = gc.music?.['vjepa->qwen']?.geowarp?.['5']?.gap_closed;
      const egO10 = gc.ego4dsounds?.['eat->vjepa']?.orthogonal?.['10']?.gap_closed;
      const egO20 = gc.ego4dsounds?.['eat->vjepa']?.orthogonal?.['20']?.gap_closed;
      const egO50 = gc.ego4dsounds?.['eat->vjepa']?.orthogonal?.['50']?.gap_closed;
      const epO10 = gc['epic-kitchens']?.['eat->vjepa']?.orthogonal?.['10']?.gap_closed;
      const epO20 = gc['epic-kitchens']?.['eat->vjepa']?.orthogonal?.['20']?.gap_closed;
      const epO50 = gc['epic-kitchens']?.['eat->vjepa']?.orthogonal?.['50']?.gap_closed;
      const p = (v) => (isFin(v) ? `+${(100 * v).toFixed(0)}%` : '—');
      return `<div class="q-chip-strip" style="margin-top:0.65rem;margin-bottom:0">
        <span class="q-chip is-guard"><span class="q-k">Gap-Closed (F₀−F_k)/(F₀−F_paired)</span></span>
        <span class="q-chip"><b>AV k=5:</b> GH ${p(ghK5)} · MUSIC ${p(muK5)}</span>
        <span class="q-chip"><b>VT k=5:</b> MUSIC ${p(muVt5)}</span>
        <span class="q-chip"><b>Orth AV k=10/20/50:</b> Ego4D ${p(egO10)}/${p(egO20)}/${p(egO50)} · EPIC ${p(epO10)}/${p(epO20)}/${p(epO50)}</span>
      </div>`;
    })()}
    <details class="pp-details"><summary>Exact 5-seed table (${tRows.length} rows)</summary><div class="pp-scroll"><table class="pp-table">
      <thead><tr>${tHeaders.map((h, i) => `<th${i >= 2 ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
      <tbody>${tRows.map((r) => `<tr>${r.map((c, i) => `<td${i >= 2 ? ' class="n"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div></details>
    <div class="pp-tooltip" role="tooltip"></div>
  </div>`;

  container.querySelector('#ac-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
  container.querySelectorAll('[data-ac-dir]').forEach((b) => b.addEventListener('click', () => ctx.actions.setDirection(b.dataset.acDir)));
  container.querySelector('#ac-k-slider')?.addEventListener('input', (e) => {
    sliderIdx = Number(e.target.value);
    if (lastCtx) renderAnchors(lastCtx);
  });
  container.querySelectorAll('[data-ac-metric]').forEach((b) => b.addEventListener('click', () => {
    saveMetric(b.dataset.acMetric);
    if (lastCtx) renderAnchors(lastCtx);
  }));

  const tooltip = container.querySelector('.pp-tooltip');
  const readout = container.querySelector('.ac-live-readout');
  const showTip = (el, x, y) => {
    const d = el.dataset;
    if (readout) readout.textContent = `${d.ds} · ${d.method} · k=${d.k}: mean ${d.mean} · min–max ${d.range} · sd ${d.sd} (n=${d.n} seeds)`;
    if (!tooltip) return;
    tooltip.innerHTML = `<div><b>${esc(d.ds)}</b></div><div class="pp-tooltip-muted">${esc(d.method)} · k=${esc(d.k)}</div>
      <div class="pp-tooltip-row"><span>Mean</span><span>${esc(d.mean)}</span></div>
      <div class="pp-tooltip-row"><span>Min–Max</span><span>${esc(d.range)}</span></div>
      <div class="pp-tooltip-row"><span>SD / Seeds</span><span>${esc(d.sd)} · n=${esc(d.n)}</span></div>`;
    tooltip.classList.add('is-visible');
    const r = tooltip.getBoundingClientRect();
    let px = Number.isFinite(x) ? x + 12 : el.getBoundingClientRect().left;
    let py = Number.isFinite(y) ? y - r.height - 10 : el.getBoundingClientRect().top - r.height - 8;
    if (px + r.width + 10 > window.innerWidth) px = Math.max(10, px - r.width - 24);
    if (py < 10) py = Math.min(window.innerHeight - r.height - 10, (Number.isFinite(y) ? y : 40) + 16);
    tooltip.style.left = `${Math.round(px)}px`;
    tooltip.style.top = `${Math.round(py)}px`;
  };
  const hideTip = () => tooltip?.classList.remove('is-visible');
  container.querySelectorAll('.ac-pt').forEach((pt) => {
    pt.addEventListener('mouseenter', (e) => showTip(pt, e.clientX, e.clientY));
    pt.addEventListener('mousemove', (e) => showTip(pt, e.clientX, e.clientY));
    pt.addEventListener('mouseleave', hideTip);
    pt.addEventListener('focus', () => showTip(pt, NaN, NaN));
    pt.addEventListener('blur', hideTip);
  });

  wireExportToolbar(document.getElementById('fig-anchors'), {
    slug: () => `ch4-anchors-${metricMeta.id}-${ctx.pair.replace('->', '-to-')}-${ctx.direction}`,
    getSvg: () => buildCompositeExportSvg(panels, anchorCounts, yScale, metricMeta, expectedN),
    getMeta: () => ({
      title: `Q4 (Fig. 4.1): 5-Seed Anchor Sweep (${metricMeta.label}) — ${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)}`,
      subtitle: `Direction: ${ctx.direction} · k in {${anchorCounts.join(',')}}`,
      n_test: '40-83 (4 cohorts)',
      seeds: `${expectedN}-seed mean (min-max whiskers)`,
      chance: metricMeta.id === 'foscttm' ? '50%' : '1/N',
      comparator: 'Primary unimodal SSL/Video/Text only',
    }),
    getCsv: () => ({ headers: tHeaders, rows: tRows }),
  });

  container.setAttribute('aria-busy', 'false');
}
