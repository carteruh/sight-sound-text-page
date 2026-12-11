// Chapter 2 (Cross-Dataset Geometry & 5-Audio-Encoder Comparison),
// Chapter 3 (Inline Controls, 25px Headline Readouts, Retrieval Comparison, Rotation Diagnostics),
// and Chapter 5 (20-Cell Geometry vs. Unpaired Retrieval Scatter with Click-to-Inspect).
import { esc, encName, pairLabel, termChip } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

// Rosetta High-Contrast Data Palette
const C = {
  ink: '#141414',
  muted: '#5f5f5f',
  subtle: '#767676',
  rule: '#e4e4e4',
  grid: '#eef0f3',
  bg: '#ffffff',
  primary: '#0070e0',   // Rosetta Signature Blue
  paired: '#00a37e',    // High-contrast Teal
  warn: '#e07b12',      // Warm Orange
  accent: '#7a62f0',    // Crisp Violet
  linear: '#059669',    // Emerald
  chance: '#6b7280',    // Neutral Slate
  alert: '#e2405a',     // Vivid Crimson
};

const DS_COLORS = ['#0070e0', '#e07b12', '#00a37e', '#7a62f0'];

let geoRegime = 'raw';        // 'raw' | 'matched23'
let geoMetric = 'cka';        // 'cka' | 'cknna' | 'mutual_knn' | 'other_recordings'
let retMetric = 'foscttm';    // 'foscttm' | 'recall@1' | 'recall@5' | 'recall@10' | 'class_top1' | 'stacked_top1'
let scatterFocusKey = '';     // '<ds>|<pair>' clicked in Ch 5
let kbPair = 'eat->vjepa';    // 'eat->vjepa' | 'sslam->vjepa' | 'eat->qwen'
let kbCurveMetric = 'foscttm_xy'; // 'foscttm_xy' | 'unbiased_cka_residual'

const GEO_METRICS = [
  { id: 'cka', label: 'Unbiased CKA', pct: false, matchedOk: true, note: 'Global pairwise similarity agreement across held-out events (higher = closer alignment; finite-sample unbiased CKA can be slightly negative).' },
  { id: 'cknna', label: 'CKNNA (k=10)', pct: false, matchedOk: false, note: 'Local kernel alignment among mutual top-10 nearest neighbors (Huh et al., PRH). Measured on full held-out cohorts.' },
  { id: 'mutual_knn', label: 'Mutual Top-10', pct: true, matchedOk: true, note: 'Share of each event’s 10 nearest neighbors chosen by both encoders independently (no map fitted).' },
  { id: 'other_recordings', label: 'Other-Rec Top-10', pct: true, matchedOk: false, note: 'Mutual top-10 overlap strictly excluding events from the query’s own recording (exposes recording-identity leakage).' },
];

const RET_METRICS = [
  { id: 'foscttm', label: 'FOSCTTM (↓)', pct: true, lowerBetter: true, note: 'Fraction of wrong candidates ranked ahead of the recorded partner (0% = perfect, 50% = chance; lower is better).' },
  { id: 'recall@1', label: 'Exact R@1 (↑)', pct: true, lowerBetter: false, note: 'Exact recorded-partner top-1 accuracy (higher is better). Repeated class labels cap exact R@1 at distinct_texts / N.' },
  { id: 'recall@5', label: 'Exact R@5 (↑)', pct: true, lowerBetter: false, note: 'Exact recorded-partner top-5 accuracy (higher is better).' },
  { id: 'recall@10', label: 'Exact R@10 (↑)', pct: true, lowerBetter: false, note: 'Exact recorded-partner top-10 accuracy (higher is better).' },
  { id: 'class_top1', label: 'Class / Text Top-1 (↑)', pct: true, lowerBetter: false, note: 'Share of queries whose top-1 pick shares the query’s annotation text/class. Reduces to exact R@1 for unique narrations.' },
  { id: 'stacked_top1', label: 'Top-1 Breakdown', pct: true, lowerBetter: false, note: 'Decomposes top-1 picks on class-labeled cohorts into Exact Partner, Same Class (Other Event), and Other Class.' },
];

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const meanVal = (v) => fin(v && typeof v === 'object' ? v.mean : v);
const fmt = (v, pct) => (v == null ? '—' : pct ? `${(v * 100).toFixed(1)}%` : v.toFixed(3));
const ticks = (lo, hi, n = 4) => Array.from({ length: n + 1 }, (_, i) => lo + ((hi - lo) * i) / n);
const cellFor = (ds, pair) => (ds?.cells || []).find((c) => c.key === pair) || null;

function dsSubtitle(ds) {
  const nTest = ds.cohort?.test ?? ds.test ?? '?';
  const nRec = ds.cohort?.test_sources ?? '?';
  const kind = ds.text_classes ? `${ds.text_classes} cls` : 'narr.';
  return `n=${nTest} · ${nRec} rec · ${kind}`;
}

function detailsTableHtml(summary, headers, rows) {
  return `<details class="pp-details"><summary>${esc(summary)}</summary><div class="pp-scroll"><table class="pp-table">
    <thead><tr>${headers.map((h, i) => `<th${i > 0 ? ' class="n"' : ''}>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td${i > 0 ? ' class="n"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody>
  </table></div></details>`;
}

// ---------- Data Extractors (Index v3 + Platos-Key Diagnostics + Tier-1 Encoders v4) ----------
function getTier1Meta(ctx, pair) {
  const [xEnc] = String(pair || '').split('->');
  return ctx.tier1Encoders?.encoders?.[xEnc] || null;
}

function getTier1Pair(ctx, ds, pair) {
  if (!ds) return null;
  const meta = getTier1Meta(ctx, pair);
  return meta?.datasets?.[ds.id]?.pairs?.[pair] || null;
}

function unwrapBlock(b) {
  if (!b || typeof b !== 'object') return null;
  if (b.state && b.state !== 'measured') return null;
  return b.value !== undefined ? b.value : b;
}

function getGeoRow(ctx, ds, pair, spec, regime) {
  const pkDs = ctx.platosKey?.datasets?.[ds.id];
  const isClap = String(pair).startsWith('clap->');
  const t1Pair = getTier1Pair(ctx, ds, pair);
  const t1Measured = t1Pair && t1Pair.state === 'measured';
  const base = {
    id: ds.id, name: ds.name || ds.id, sub: dsSubtitle(ds),
    obs: null, ciLo: null, ciHi: null, glob: null, within: null, chance: null,
    singleRec: (ds.cohort?.test_sources ?? 0) === (ds.cohort?.test ?? ds.test),
    pending: Boolean(t1Pair && t1Pair.state === 'pending' && !isClap),
    note: '',
  };

  if (regime === 'matched23') {
    const c = cellFor(ds, pair);
    const mv = (c?.matched_recordings?.state === 'measured' ? c.matched_recordings.value : null)
      || (t1Measured ? unwrapBlock(t1Pair.matched_recordings) : null);
    const mInfo = ctx.index?.matched_recordings;
    const metricKey = spec.id === 'mutual_knn' ? 'mutual_knn' : 'cka';
    const blk = mv?.[metricKey];
    if (!blk) return base;
    const qKeys = (mInfo?.quantiles || [0.025, 0.975]).map(String);
    return {
      ...base,
      obs: fin(blk.mean),
      ciLo: fin(blk.quantiles?.[qKeys[0]]),
      ciHi: fin(blk.quantiles?.[qKeys[1]]),
      chance: metricKey === 'mutual_knn' ? fin(mInfo?.chance) : 0,
      note: '23 recs × 1 event · 200 draws (95% draw range)',
    };
  }

  if (spec.id === 'other_recordings') {
    const allPair = pkDs?.other_recordings_all_pairs?.[pair];
    if (allPair) {
      return {
        ...base,
        obs: fin(allPair.other_recordings_overlap),
        ciLo: fin(allPair.ci95?.[0]),
        ciHi: fin(allPair.ci95?.[1]),
        chance: fin(allPair.expected_random_other_recording),
        glob: fin(allPair.all_recordings_overlap),
      };
    }
    const c = cellFor(ds, pair);
    const ov = (c?.other_recordings?.state === 'measured' ? c.other_recordings.value : null)
      || (t1Measured ? unwrapBlock(t1Pair.other_recordings) : null);
    if (ov) {
      const obsDirect = fin(ov.other_recordings_overlap ?? ov.observed?.recording_mean?.[0]);
      if (obsDirect !== null) {
        return {
          ...base,
          obs: obsDirect,
          ciLo: fin(ov.ci95?.[0] ?? ov.observed?.confidence_interval?.[0]?.[0]),
          ciHi: fin(ov.ci95?.[1] ?? ov.observed?.confidence_interval?.[1]?.[0]),
          chance: fin(ov.expected_random_other_recording ?? ov.random_neighbor_overlap_expected?.recording_mean?.[0]),
          glob: fin(ov.all_recordings_overlap),
        };
      }
    }
    const clapGeo = isClap ? pkDs?.clap_comparator?.pairs?.[pair]?.geometry : null;
    if (clapGeo) return { ...base, obs: fin(clapGeo.other_recordings_overlap) };
    return base;
  }

  const c = cellFor(ds, pair);
  if ((!c || (spec.id === 'cknna' ? c.cknna?.state !== 'measured' : c.geometry?.state !== 'measured')) && t1Measured) {
    if (spec.id === 'cknna') {
      const v = unwrapBlock(t1Pair.cknna);
      if (v) {
        return {
          ...base,
          obs: fin(v.observed),
          glob: meanVal(v.global_shuffle),
          within: meanVal(v.within_source_shuffle),
          chance: fin(v.chance),
        };
      }
    } else if (spec.id === 'cka' || spec.id === 'mutual_knn') {
      const g = unwrapBlock(t1Pair.geometry);
      const blk = g?.[spec.id];
      if (blk) {
        const ci = g?.bootstrap_ci?.[spec.id]?.ci95 || g?.bootstrap_ci?.[spec.id];
        return {
          ...base,
          obs: fin(blk.observed),
          ciLo: fin(ci?.[0]),
          ciHi: fin(ci?.[1]),
          glob: meanVal(blk.global_shuffle),
          within: meanVal(blk.within_source_shuffle),
          chance: spec.id === 'mutual_knn' ? fin(blk.chance) : 0,
        };
      }
    }
  }

  if (isClap && (!c || c.geometry?.state !== 'measured')) {
    const cg = pkDs?.clap_comparator?.pairs?.[pair]?.geometry;
    if (!cg) return base;
    if (spec.id === 'cka' || spec.id === 'mutual_knn') {
      const blk = cg[spec.id];
      const ci = cg.bootstrap_ci?.[spec.id];
      return {
        ...base,
        obs: fin(blk?.observed),
        ciLo: fin(ci?.[0]),
        ciHi: fin(ci?.[1]),
        glob: meanVal(blk?.global_shuffle),
        within: meanVal(blk?.within_source_shuffle),
        chance: spec.id === 'mutual_knn' ? fin(blk?.chance) : 0,
      };
    }
    return base;
  }

  if (!c) return base;
  if (spec.id === 'cknna') {
    if (c.cknna?.state !== 'measured') return base;
    const v = c.cknna.value;
    return {
      ...base,
      obs: fin(v?.observed),
      glob: meanVal(v?.global_shuffle),
      within: meanVal(v?.within_source_shuffle),
      chance: fin(v?.chance),
    };
  }
  if (c.geometry?.state !== 'measured') return base;
  const v = c.geometry.value?.[spec.id];
  const bci = pkDs?.bootstrap_ci?.[pair]?.[spec.id]?.ci95;
  return {
    ...base,
    obs: fin(v?.observed),
    ciLo: fin(bci?.[0]),
    ciHi: fin(bci?.[1]),
    glob: meanVal(v?.global_shuffle),
    within: meanVal(v?.within_source_shuffle),
    chance: spec.id === 'mutual_knn' ? fin(v?.chance) : 0,
  };
}

// ---------- Chapter 2: Cross-Dataset Geometry + 5-Audio-Encoder Comparison ----------
function renderTriModalTriangle(ctx, spec) {
  const ds = ctx.activeDataset;
  if (!ds) return '';
  const xHead = String(ctx.pair).split('->')[0];
  const audioEnc = ['eat', 'sslam', 'eat_large', 'dasheng_tokenizer', 'clap'].includes(xHead) ? xHead : 'eat';
  const metricSpec = spec.id === 'cknna' || spec.id === 'mutual_knn' ? spec : GEO_METRICS[0];
  const av = getGeoRow(ctx, ds, `${audioEnc}->vjepa`, metricSpec, geoRegime).obs;
  const at = getGeoRow(ctx, ds, `${audioEnc}->qwen`, metricSpec, geoRegime).obs;
  const vt = getGeoRow(ctx, ds, 'vjepa->qwen', metricSpec, geoRegime).obs;

  const nodes = [
    { x: 140, y: 40, label: 'Video', sub: 'V-JEPA 2.1', col: C.paired },
    { x: 52, y: 176, label: 'Audio', sub: encName(audioEnc, ctx.index, ctx.tier1Encoders), col: C.primary },
    { x: 228, y: 176, label: 'Text', sub: 'Qwen3-8B', col: C.accent },
  ];
  const edges = [
    { a: 0, b: 1, val: av, lx: 80, ly: 102 },
    { a: 1, b: 2, val: at, lx: 140, ly: 196 },
    { a: 0, b: 2, val: vt, lx: 200, ly: 102 },
  ];

  const edgeSvg = edges.map((e) => {
    const na = nodes[e.a], nb = nodes[e.b];
    const w = e.val != null ? Math.max(1.6, Math.min(6.5, 1.6 + Math.max(0, e.val) * 11)) : 1.5;
    const dash = e.val == null ? ' stroke-dasharray="4 3"' : '';
    return `<line x1="${na.x}" y1="${na.y}" x2="${nb.x}" y2="${nb.y}" stroke="${e.val != null ? C.primary : C.rule}" stroke-width="${w.toFixed(1)}"${dash}/>
      <rect x="${e.lx - 30}" y="${e.ly - 11}" width="60" height="20" rx="4" fill="#fff" stroke="${C.rule}"/>
      <text x="${e.lx}" y="${e.ly + 3}" text-anchor="middle" font-size="11" font-weight="700" fill="${C.ink}">${esc(fmt(e.val, metricSpec.pct))}</text>`;
  }).join('');

  const nodeSvg = nodes.map((n) =>
    `<circle cx="${n.x}" cy="${n.y}" r="29" fill="${n.col}" stroke="#fff" stroke-width="2"/>
     <text x="${n.x}" y="${n.y - 2}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#fff">${esc(n.label)}</text>
     <text x="${n.x}" y="${n.y + 10}" text-anchor="middle" font-size="7.4" fill="#eef6ff">${esc(n.sub.length > 15 ? `${n.sub.slice(0, 14)}…` : n.sub)}</text>`
  ).join('');

  return `<aside class="tri-panel">
    <h4>Tri-Modal Triangle · ${esc(ds.name)}</h4>
    <p style="margin:0 0 0.45rem;font-size:12px;color:var(--muted)">${esc(metricSpec.label)} (${geoRegime === 'matched23' ? 'Matched 23 recs' : 'Raw held-out'}) using <b>${esc(encName(audioEnc, ctx.index, ctx.tier1Encoders))}</b>.</p>
    <svg viewBox="0 0 280 222" role="img" aria-label="Tri-modal agreement triangle for ${esc(ds.name)}">${edgeSvg}${nodeSvg}</svg>
  </aside>`;
}

function renderGeometry(ctx) {
  const host = document.getElementById('geometry-chart');
  if (!host) return;
  if (geoRegime === 'matched23' && !GEO_METRICS.find((m) => m.id === geoMetric)?.matchedOk) {
    geoMetric = 'cka';
  }
  const spec = GEO_METRICS.find((m) => m.id === geoMetric) || GEO_METRICS[0];
  const rows = ctx.datasets.map((ds) => getGeoRow(ctx, ds, ctx.pair, spec, geoRegime));

  const vals = rows.flatMap((r) => [r.obs, r.ciLo, r.ciHi, r.glob, r.within, r.chance]).filter((v) => v !== null);
  let lo = Math.min(0, ...vals);
  let hi = Math.max(0, ...vals);
  if (!vals.length || lo === hi) { lo = 0; hi = 1; }
  const pad = (hi - lo) * 0.14;
  lo = lo < 0 ? lo - pad : 0;
  hi = spec.pct ? Math.min(1, hi + pad) : hi + pad;

  const W = 680, left = 158, right = 132, top = 34, rowH = 52;
  const H = top + Math.max(1, rows.length) * rowH + 38;
  const sx = (v) => left + ((v - lo) / (hi - lo)) * (W - left - right);
  const x0 = sx(0);

  const gridSvg = ticks(lo, hi, 4).map((t) => {
    const x = sx(t).toFixed(1);
    return `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${H - 32}" stroke="${C.grid}" stroke-width="1"/>
      <text x="${x}" y="${H - 14}" text-anchor="middle" fill="${C.subtle}" font-size="10.5">${esc(fmt(t, spec.pct))}</text>`;
  }).join('');

  const marksSvg = rows.map((r, i) => {
    const y = top + i * rowH + rowH / 2;
    const isSel = r.id === ctx.dataset;
    const parts = [];
    if (isSel) {
      parts.push(`<rect x="4" y="${y - rowH / 2 + 4}" width="${W - 8}" height="${rowH - 8}" rx="4" fill="#f0f7ff"/>`);
    }
    parts.push(`<text x="${left - 12}" y="${y - 2}" text-anchor="end" fill="${C.ink}" font-size="12" font-weight="${isSel ? '700' : '600'}">${esc(r.name)}</text>`);
    parts.push(`<text x="${left - 12}" y="${y + 12}" text-anchor="end" fill="${C.subtle}" font-size="10">${esc(r.sub)}</text>`);
    parts.push(`<line x1="${left}" y1="${y}" x2="${W - right}" y2="${y}" stroke="${C.grid}" stroke-width="1.5"/>`);

    if (r.chance !== null) {
      const cx = sx(r.chance).toFixed(1);
      parts.push(`<line x1="${cx}" y1="${y - 12}" x2="${cx}" y2="${y + 12}" stroke="${C.chance}" stroke-width="1.5" stroke-dasharray="3 2"><title>Chance: ${esc(fmt(r.chance, spec.pct))}</title></line>`);
    }
    if (r.glob !== null) {
      const gx = sx(r.glob);
      const lbl = spec.id === 'other_recordings' ? 'All-recording overlap' : 'Global shuffle';
      parts.push(`<polygon points="${gx},${y - 5} ${gx + 5},${y} ${gx},${y + 5} ${gx - 5},${y}" fill="#fff" stroke="${C.chance}" stroke-width="1.6"><title>${lbl}: ${esc(fmt(r.glob, spec.pct))}</title></polygon>`);
    }
    if (r.within !== null) {
      const wx = sx(r.within);
      parts.push(`<rect x="${(wx - 4.5).toFixed(1)}" y="${(y - 4.5).toFixed(1)}" width="9" height="9" fill="#fff" stroke="${C.warn}" stroke-width="1.8"><title>Within-recording shuffle: ${esc(fmt(r.within, spec.pct))}</title></rect>`);
    }
    if (r.ciLo !== null && r.ciHi !== null) {
      const lx = sx(r.ciLo).toFixed(1), hx = sx(r.ciHi).toFixed(1);
      const ciLabel = geoRegime === 'matched23' ? '95% draw quantile span' : '95% recording-jackknife CI';
      parts.push(`<line x1="${lx}" y1="${y}" x2="${hx}" y2="${y}" stroke="${C.primary}" stroke-width="5" stroke-opacity="0.24" stroke-linecap="round"><title>${ciLabel}: [${esc(fmt(r.ciLo, spec.pct))}, ${esc(fmt(r.ciHi, spec.pct))}]</title></line>`);
    }
    if (r.obs !== null) {
      const ox = sx(r.obs).toFixed(1);
      parts.push(`<line x1="${x0.toFixed(1)}" y1="${y}" x2="${ox}" y2="${y}" stroke="${C.primary}" stroke-width="2.2"/>`);
      parts.push(`<circle cx="${ox}" cy="${y}" r="5.5" fill="${C.primary}" stroke="#fff" stroke-width="1.4"><title>${esc(r.name)} observed: ${esc(fmt(r.obs, spec.pct))}</title></circle>`);
      const ciStr = (r.ciLo !== null && r.ciHi !== null) ? ` [${fmt(r.ciLo, spec.pct)}–${fmt(r.ciHi, spec.pct)}]` : '';
      parts.push(`<text x="${W - right + 8}" y="${y - 1}" fill="${C.ink}" font-size="11.5" font-weight="700">${esc(fmt(r.obs, spec.pct))}</text>`);
      if (ciStr) parts.push(`<text x="${W - right + 8}" y="${y + 12}" fill="${C.subtle}" font-size="9.5">${esc(ciStr.trim())}</text>`);
    } else {
      parts.push(`<text x="${left + 8}" y="${y + 4}" fill="${C.subtle}" font-size="11" font-style="italic">not measured for this pair/regime</text>`);
    }
    return parts.join('');
  }).join('');

  const legendItems = spec.id === 'other_recordings'
    ? [
        `<circle cx="${left + 4}" cy="13" r="4.5" fill="${C.primary}"/><text x="${left + 13}" y="17" font-size="10" fill="${C.ink}">Other-recording overlap (+95% bootstrap CI)</text>`,
        `<polygon points="${left + 236},9 ${left + 241},13 ${left + 236},17 ${left + 231},13" fill="#fff" stroke="${C.chance}" stroke-width="1.5"/><text x="${left + 246}" y="17" font-size="10" fill="${C.muted}">All-recording overlap</text>`,
        `<line x1="${left + 365}" y1="8" x2="${left + 365}" y2="18" stroke="${C.chance}" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${left + 372}" y="17" font-size="10" fill="${C.muted}">Random</text>`,
      ]
    : geoRegime === 'matched23'
      ? [
          `<circle cx="${left + 4}" cy="13" r="4.5" fill="${C.primary}"/><text x="${left + 13}" y="17" font-size="10" fill="${C.ink}">200-draw mean (+95% draw range, not CI)</text>`,
          `<line x1="${left + 252}" y1="8" x2="${left + 252}" y2="18" stroke="${C.chance}" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${left + 259}" y="17" font-size="10" fill="${C.muted}">Matched-23 chance</text>`,
        ]
      : [
          `<circle cx="${left + 4}" cy="13" r="4.5" fill="${C.primary}"/><text x="${left + 13}" y="17" font-size="10" fill="${C.ink}">Observed (+95% jackknife CI)</text>`,
          `<polygon points="${left + 186},9 ${left + 191},13 ${left + 186},17 ${left + 181},13" fill="#fff" stroke="${C.chance}" stroke-width="1.5"/><text x="${left + 196}" y="17" font-size="10" fill="${C.muted}">Global shuffle</text>`,
          `<rect x="${left + 282}" y="9" width="8" height="8" fill="#fff" stroke="${C.warn}" stroke-width="1.6"/><text x="${left + 295}" y="17" font-size="10" fill="${C.warn}">Within-rec shuffle</text>`,
          `<line x1="${left + 402}" y1="8" x2="${left + 402}" y2="18" stroke="${C.chance}" stroke-width="1.5" stroke-dasharray="3 2"/><text x="${left + 409}" y="17" font-size="10" fill="${C.muted}">Chance</text>`,
        ];

  const tHeaders = ['Cohort', 'Observed', geoRegime === 'matched23' ? '95% Draw Span' : '95% CI', spec.id === 'other_recordings' ? 'All-Rec Overlap' : 'Global Shuffle', 'Within-Rec Shuffle', 'Chance'];
  const tRows = rows.map((r) => [
    r.name,
    fmt(r.obs, spec.pct),
    r.ciLo != null && r.ciHi != null ? `${fmt(r.ciLo, spec.pct)} – ${fmt(r.ciHi, spec.pct)}` : '—',
    fmt(r.glob, spec.pct),
    r.within != null ? fmt(r.within, spec.pct) : (r.singleRec ? 'unavailable (1 clip/rec)' : '—'),
    fmt(r.chance, spec.pct),
  ]);

  // Compact inline modality-pair pills + full pair selector right inside Chapter 2!
  const [xHead, yHead] = String(ctx.pair || 'eat->vjepa').split('->');
  const activeAudio = ['eat', 'sslam', 'eat_large', 'dasheng_tokenizer', 'clap'].includes(xHead) ? xHead : 'eat';
  const modGroup = yHead === 'vjepa' ? 'av' : (xHead === 'vjepa' ? 'vt' : 'at');
  const metricBtns = GEO_METRICS.map((m) => {
    const dis = geoRegime === 'matched23' && !m.matchedOk;
    return `<button type="button" class="seg-btn" data-geo-metric="${m.id}" aria-pressed="${m.id === spec.id}"${dis ? ' disabled title="Only CKA and Mutual Top-10 are computed on Matched-23"' : ''}>${esc(m.label)}</button>`;
  }).join('');

  const pairOpts = (ctx.pairKeys || []).map((k) =>
    `<option value="${esc(k)}"${k === ctx.pair ? ' selected' : ''}>${esc(pairLabel(k, ctx.index, ctx.tier1Encoders))}</option>`
  ).join('');

  host.innerHTML = `
    <div class="fig-card" id="fig-geo-main">
      <div class="fig-head">
        <div class="fig-title-wrap">
          <span class="fig-num">Fig. 2.1 · Within-Space Geometry</span>
          <h3 class="fig-title">${esc(spec.label)} across four regimes — ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</h3>
        </div>
        ${exportToolbarHtml('fig-geo-main')}
      </div>
      <div class="q-chip-strip">
        <span class="q-chip is-guard">95% recording-jackknife CIs · Final layer only</span>
        <span class="q-chip">Regime: <b>${geoRegime === 'matched23' ? 'Matched 23 Recs (200 draws)' : 'Raw Held-Out (N=40–83)'}</b></span>
        <span class="q-chip">Hollow markers = ${termChip('within_shuffle', 'within-rec shuffle null')}</span>
      </div>
      <div class="fig-controls">
        <div class="seg-group" role="group" aria-label="Modality pair">
          <button type="button" class="seg-btn" data-geo-mod="av" aria-pressed="${modGroup === 'av'}">Audio–Video</button>
          <button type="button" class="seg-btn" data-geo-mod="at" aria-pressed="${modGroup === 'at'}">Audio–Text</button>
          <button type="button" class="seg-btn" data-geo-mod="vt" aria-pressed="${modGroup === 'vt'}">Video–Text</button>
        </div>
        <select id="geo-pair-sel" aria-label="Choose encoder pair">${pairOpts}</select>
        <div class="seg-group" role="group" aria-label="Geometry metric">${metricBtns}</div>
        <div class="seg-group" role="group" aria-label="Cohort regime">
          <button type="button" class="seg-btn" data-geo-regime="raw" aria-pressed="${geoRegime === 'raw'}">Raw Held-Out</button>
          <button type="button" class="seg-btn" data-geo-regime="matched23" aria-pressed="${geoRegime === 'matched23'}">Matched 23 Recs</button>
        </div>
      </div>

      <div class="geo-split">
        <div class="fig-stage">
          <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(spec.label)} for ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}">
            ${legendItems.join('')}
            ${gridSvg}
            <line x1="${x0.toFixed(1)}" y1="${top - 8}" x2="${x0.toFixed(1)}" y2="${H - 32}" stroke="${C.ink}" stroke-width="1.2"/>
            ${marksSvg}
          </svg>
        </div>
        ${renderTriModalTriangle(ctx, spec)}
      </div>
      <details class="rs-proto">
        <summary>Protocol &amp; Caveats · ${esc(spec.label)}, Within-Recording Null &amp; Jackknife CIs</summary>
        <div class="rs-proto-body">
          <ul>
            <li><b>Metric:</b> ${esc(spec.note)}</li>
            <li><b>Recording-identity control:</b> Within-recording shuffle is defined only on multi-clip cohorts (Greatest Hits, EPIC-Kitchens); single-clip cohorts (MUSIC, Ego4D) are structurally <i>unavailable</i>.</li>
            <li><b>Uncertainty:</b> 95% delete-1 recording jackknife (CKA), delete-<i>d</i> subsample jackknife (mutual top-10), recording bootstrap (other-rec), and 200-draw 95% range (Matched-23).</li>
          </ul>
        </div>
      </details>
      ${detailsTableHtml(`Exact values: ${spec.label} (${geoRegime === 'matched23' ? 'Matched 23' : 'Raw'})`, tHeaders, tRows)}
    </div>
    <div id="geo-encoder-race-slot" class="ch-subblock"></div>
  `;

  host.querySelectorAll('[data-geo-mod]').forEach((b) => b.addEventListener('click', () => {
    const m = b.dataset.geoMod;
    const nextPair = m === 'vt' ? 'vjepa->qwen' : (m === 'av' ? `${activeAudio}->vjepa` : `${activeAudio}->qwen`);
    ctx.actions.setPair(nextPair);
  }));
  host.querySelector('#geo-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
  host.querySelectorAll('[data-geo-regime]').forEach((b) => b.addEventListener('click', () => {
    geoRegime = b.dataset.geoRegime;
    renderGeometry(ctx);
  }));
  host.querySelectorAll('[data-geo-metric]').forEach((b) => b.addEventListener('click', () => {
    geoMetric = b.dataset.geoMetric;
    renderGeometry(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-geo-main'), {
    slug: () => `ch2-geometry-${geoRegime}-${geoMetric}-${ctx.pair.replace('->', '-to-')}`,
    getSvg: () => document.querySelector('#fig-geo-main .fig-stage svg'),
    getMeta: () => ({
      title: `Q2 (Fig. 2.1): ${spec.label} — ${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)}`,
      subtitle: `${geoRegime === 'matched23' ? 'Matched-23 subcohort (200 draws)' : 'Full held-out cohorts'}`,
      n_test: geoRegime === 'matched23' ? '23 recs/cohort' : '40-83',
      seeds: 'Zero-fit geometry (95% jackknife CI)',
      chance: spec.id === 'cka' ? '0.00 null' : 'Within-rec shuffle null',
    }),
    getCsv: () => ({ headers: tHeaders, rows: tRows }),
  });

  renderAudioEncoderRace(ctx, spec);
  host.setAttribute('aria-busy', 'false');
}

function renderAudioEncoderRace(ctx, spec) {
  const slot = document.getElementById('geo-encoder-race-slot');
  if (!slot) return;
  const target = String(ctx.pair || '').split('->')[1];
  const tgt = (target === 'vjepa' || target === 'qwen') ? target : 'vjepa';

  const candidates = [
    { id: 'eat', short: 'EAT-base', name: 'EAT-base 768d [Unimodal SSL]', color: C.primary, shape: 'circle', tag: 'unimodal_ssl', proj: false },
    { id: 'sslam', short: 'SSLAM', name: 'SSLAM 768d [Unimodal SSL]', color: C.warn, shape: 'square', tag: 'unimodal_ssl', proj: false },
    { id: 'eat_large', short: 'EAT-Large', name: 'EAT-Large 1024d [Unimodal SSL]', color: C.paired, shape: 'diamond', tag: 'unimodal_ssl', proj: tgt === 'vjepa' },
    { id: 'dasheng_tokenizer', short: 'DashengTok', name: 'DashengTok 1280d [Audio-LLM Qwen2.5-7B]', color: C.accent, shape: 'hex', tag: 'audio_llm_aligned_comparator', proj: tgt === 'vjepa' },
    { id: 'clap', short: 'CLAP', name: 'CLAP 512d [Supervised Ref]', color: C.alert, shape: 'triangle', tag: 'supervised_audio_language', proj: false },
  ];
  const activeEncs = candidates.filter((e) => ctx.datasets.some((ds) => getGeoRow(ctx, ds, `${e.id}->${tgt}`, spec, geoRegime).obs !== null));
  if (activeEncs.length < 2) { slot.innerHTML = ''; return; }

  const rows = ctx.datasets.map((ds) => {
    const vals = activeEncs.map((e) => ({ ...e, v: getGeoRow(ctx, ds, `${e.id}->${tgt}`, spec, geoRegime).obs }));
    const ranked = vals.filter((x) => x.v !== null).sort((a, b) => b.v - a.v);
    return { ds, vals, ranked, top: ranked[0] || null };
  });
  const allVals = rows.flatMap((r) => r.ranked.map((x) => x.v));
  if (!allVals.length) { slot.innerHTML = ''; return; }
  let lo = Math.min(0, ...allVals), hi = Math.max(0, ...allVals);
  if (lo === hi) hi = lo + 1;
  const pad = (hi - lo) * 0.12;
  lo = lo < 0 ? lo - pad : 0;
  hi = spec.pct ? Math.min(1, hi + pad) : hi + pad;

  const legendRows = activeEncs.length > 3 ? 2 : 1;
  const W = 760, left = 158, right = 136, top = legendRows > 1 ? 52 : 34, rowH = 44;
  const H = top + rows.length * rowH + 34;
  const sx = (v) => left + ((v - lo) / (hi - lo)) * (W - left - right);

  const sym = (shape, x, y, col, r, stroke = '#fff', sw = 1.2) => {
    if (shape === 'square') return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (shape === 'triangle') return `<polygon points="${x},${y - r - 1} ${x + r + 1},${y + r} ${x - r - 1},${y + r}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (shape === 'diamond') return `<polygon points="${x},${y - r - 1} ${x + r + 1},${y} ${x},${y + r + 1} ${x - r - 1},${y}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`;
    if (shape === 'hex') return `<polygon points="${x - r},${y} ${x - r * 0.5},${y - r} ${x + r * 0.5},${y - r} ${x + r},${y} ${x + r * 0.5},${y + r} ${x - r * 0.5},${y + r}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`;
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="${col}" stroke="${stroke}" stroke-width="${sw}"/>`;
  };

  const legendSvg = activeEncs.map((e, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = left + col * 200;
    const y = 13 + row * 17;
    return `${sym(e.shape, x, y, e.color, 5)}<text x="${x + 10}" y="${y + 4}" font-size="9.5" font-weight="${e.tag === 'unimodal_ssl' ? '500' : '700'}" fill="${e.color}">${esc(e.short)} (${e.tag === 'unimodal_ssl' ? 'SSL' : e.tag === 'audio_llm_aligned_comparator' ? 'Qwen-LLM' : 'Sup'})</text>`;
  }).join('');

  const gridSvg = ticks(lo, hi, 4).map((t) =>
    `<line x1="${sx(t).toFixed(1)}" y1="${top - 6}" x2="${sx(t).toFixed(1)}" y2="${H - 30}" stroke="${C.grid}"/>
     <text x="${sx(t).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="${C.subtle}" font-size="10.5">${esc(fmt(t, spec.pct))}</text>`
  ).join('');

  const marksSvg = rows.map((r, i) => {
    const y = top + i * rowH + rowH / 2;
    const xs = r.ranked.map((x) => sx(x.v));
    const parts = [`<text x="${left - 12}" y="${y + 4}" text-anchor="end" fill="${C.ink}" font-size="12" font-weight="${r.ds.id === ctx.dataset ? '700' : '500'}">${esc(r.ds.name)}</text>`];
    if (xs.length > 1) {
      parts.push(`<line x1="${Math.min(...xs).toFixed(1)}" y1="${y}" x2="${Math.max(...xs).toFixed(1)}" y2="${y}" stroke="${C.rule}" stroke-width="3"/>`);
    }
    r.ranked.slice().reverse().forEach((x) => {
      const isTop = x === r.top;
      parts.push(`<g>${sym(x.shape, sx(x.v), y, x.color, 5.8, isTop ? C.ink : '#fff', isTop ? 2 : 1.2)}<title>${esc(`${r.ds.name} · ${x.name}: ${fmt(x.v, spec.pct)}`)}</title></g>`);
    });
    parts.push(`<text x="${W - right + 10}" y="${y + 4}" fill="${C.ink}" font-size="10.5" font-weight="600">${r.top ? esc(`Top: ${r.top.short}`) : '—'}</text>`);
    return parts.join('');
  }).join('');

  const tHeaders = ['Cohort', ...activeEncs.map((e) => e.short), 'Highest'];
  const tRows = rows.map((r) => [r.ds.name, ...r.vals.map((x) => fmt(x.v, spec.pct)), r.top ? r.top.short : '—']);

  slot.innerHTML = `<div class="fig-card" id="fig-geo-race">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 2.2 · Five-Audio-Encoder Comparison</span>
        <h3 class="fig-title">Unimodal SSL vs. badged comparators against ${esc(encName(tgt, ctx.index, ctx.tier1Encoders))} (${esc(spec.label)})</h3>
      </div>
      ${exportToolbarHtml('fig-geo-race')}
    </div>
    <div class="enc-registry">
      <span class="enc-pill"><span class="badge badge-core">Unimodal SSL</span> EAT-base 768d · SSLAM 768d · EAT-Large 1024d ${termChip('subspace_proj', '(d_x > 768 proj.)')}</span>
      <span class="enc-pill"><span class="badge badge-leakage">Audio-LLM Aligned</span> DashengTok 1280d (Qwen2.5-7B SFT)</span>
      <span class="enc-pill"><span class="badge badge-supervised">Audio-Language Sup.</span> CLAP 512d (LAION-630K)</span>
    </div>
    <div class="fig-stage" style="margin-top:0.5rem">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Five audio encoder comparison against ${esc(encName(tgt, ctx.index, ctx.tier1Encoders))}">
        ${legendSvg}${gridSvg}
        <line x1="${sx(0).toFixed(1)}" y1="${top - 6}" x2="${sx(0).toFixed(1)}" y2="${H - 30}" stroke="${C.ink}" stroke-width="1.1"/>
        ${marksSvg}
      </svg>
    </div>
    ${detailsTableHtml(`Exact values: 5 audio encoders vs. ${encName(tgt, ctx.index, ctx.tier1Encoders)}`, tHeaders, tRows)}
  </div>`;

  wireExportToolbar(document.getElementById('fig-geo-race'), {
    slug: () => `ch2-audio-encoders-${geoRegime}-${spec.id}-vs-${tgt}`,
    getSvg: () => document.querySelector('#fig-geo-race svg'),
    getMeta: () => ({
      title: `Q2 (Fig. 2.2): Five Audio Encoders vs. ${encName(tgt, ctx.index, ctx.tier1Encoders)} (${spec.label})`,
      subtitle: `${geoRegime === 'matched23' ? 'Matched-23' : 'Full held-out'} · Identical held-out events per row`,
      n_test: geoRegime === 'matched23' ? '23 recs/cohort' : '40-83',
      seeds: 'Zero-fit geometry',
      comparator: 'CLAP (Audio-Language Sup.), DashengTok (Audio-LLM Aligned)',
    }),
    getCsv: () => ({ headers: tHeaders, rows: tRows }),
  });
}

// ---------- Chapter 3: Inline Controls + 25px Headline Stats + Retrieval Comparison + Rotation Diagnostics ----------
function getRetrievalMethods(ctx, ds, pair, dir) {
  const cell = cellFor(ds, pair);
  const t1Pair = getTier1Pair(ctx, ds, pair);
  const t1Map = t1Pair?.state === 'measured' ? unwrapBlock(t1Pair.map) : null;
  const mv = (cell?.map?.state === 'measured' ? cell.map.value : null) || t1Map;
  const pkDs = ctx.platosKey?.datasets?.[ds.id];
  const isClap = String(pair).startsWith('clap->');
  const mb = isClap ? pkDs?.clap_comparator?.pairs?.[pair] : pkDs?.map_baselines?.[pair];

  const gw = mv?.wasserstein_procrustes?.[dir] || t1Map?.wasserstein_procrustes?.[dir] || null;
  const pm = mv?.paired_procrustes_matched?.[dir] || t1Map?.paired_procrustes_matched?.[dir] || null;
  const pa = mv?.paired_procrustes?.[dir] || t1Map?.paired_procrustes?.[dir] || mb?.paired_orthogonal?.[dir] || mb?.paired_procrustes?.[dir] || null;
  const wh = mb?.whitened_procrustes?.[dir] || t1Map?.whitened_procrustes?.[dir] || null;
  const rl = mb?.ridge_linear?.[dir] || t1Map?.ridge_linear?.[dir] || null;
  const id = mb?.identity?.status === 'measured' ? mb.identity[dir] : null;
  const chance = gw?.chance || pa?.chance || wh?.chance || null;
  const ceil = mv?.exact_retrieval_ceiling || (ds.text_classes && pair.includes('qwen') && ds.checks?.text_ceiling?.value ? { 'recall@1': ds.checks.text_ceiling.value } : null);

  return {
    gw, pm, pa, wh, rl, id, chance, ceil,
    matchedPairsCount: mv?.fit_manifest?.paired_procrustes_matched?.pairs ?? null,
    allPairsCount: mv?.fit_manifest?.paired_procrustes?.pairs ?? ds.train,
  };
}

function renderCh3ControlsAndHeadlines(ctx) {
  const ctrlHost = document.getElementById('ch3-controls');
  const headHost = document.getElementById('ch3-headlines');
  const ds = ctx.activeDataset;
  if (!ds) return;

  if (ctrlHost) {
    const [xEnc, yEnc] = String(ctx.pair || '->').split('->');
    const dsBtns = (ctx.datasets || []).map((d) =>
      `<button type="button" class="seg-btn" data-ch3-ds="${esc(d.id)}" aria-pressed="${d.id === ds.id}">${esc(d.name)}</button>`
    ).join('');
    const pairOpts = (ctx.pairKeys || []).map((k) =>
      `<option value="${esc(k)}"${k === ctx.pair ? ' selected' : ''}>${esc(pairLabel(k, ctx.index, ctx.tier1Encoders))}</option>`
    ).join('');
    ctrlHost.innerHTML = `
      <div class="seg-group" role="group" aria-label="Active dataset">${dsBtns}</div>
      <label>Pair <select id="ch3-pair-sel">${pairOpts}</select></label>
      <div class="seg-group" role="group" aria-label="Retrieval direction">
        <button type="button" class="seg-btn" data-ch3-dir="x_to_y" aria-pressed="${ctx.direction === 'x_to_y'}">${esc(encName(xEnc, ctx.index, ctx.tier1Encoders))} → ${esc(encName(yEnc, ctx.index, ctx.tier1Encoders))}</button>
        <button type="button" class="seg-btn" data-ch3-dir="y_to_x" aria-pressed="${ctx.direction === 'y_to_x'}">${esc(encName(yEnc, ctx.index, ctx.tier1Encoders))} → ${esc(encName(xEnc, ctx.index, ctx.tier1Encoders))}</button>
      </div>
    `;
    ctrlHost.querySelectorAll('[data-ch3-ds]').forEach((b) => b.addEventListener('click', () => ctx.actions.setDataset(b.dataset.ch3Ds)));
    ctrlHost.querySelector('#ch3-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
    ctrlHost.querySelectorAll('[data-ch3-dir]').forEach((b) => b.addEventListener('click', () => ctx.actions.setDirection(b.dataset.ch3Dir)));
  }

  if (headHost) {
    const m = getRetrievalMethods(ctx, ds, ctx.pair, ctx.direction);
    const nTest = fin(ds.cohort?.test ?? ds.test);
    const gwF = fin(m.gw?.foscttm);
    const paF = fin(m.pa?.foscttm);
    const gwR1 = fin(m.gw?.['recall@1']), paR1 = fin(m.pa?.['recall@1']);
    const gwR10 = fin(m.gw?.['recall@10']), paR10 = fin(m.pa?.['recall@10']);
    const gwCls = fin(m.gw?.class_top1), paCls = fin(m.pa?.class_top1);
    const ceilR1 = fin(m.ceil?.['recall@1']);
    const chanceR1 = nTest ? 1 / nTest : null;
    const chanceR10 = nTest ? Math.min(1, 10 / nTest) : null;

    headHost.innerHTML = `
      <div class="headline-stats">
        <div class="headline-card is-accent">
          <div class="headline-label">Unpaired GeoWarP FOSCTTM ↓</div>
          <div class="headline-num">${fmt(gwF, true)}</div>
          <div class="headline-sub">0 known pairs · Chance: <b>50.0%</b><br><span class="badge badge-single">Single fit (seed 734796314)</span></div>
        </div>
        <div class="headline-card is-teal">
          <div class="headline-label">Paired Procrustes FOSCTTM ↓</div>
          <div class="headline-num">${fmt(paF, true)}</div>
          <div class="headline-sub">Supervised reference (${m.allPairsCount} pairs)<br>${gwF != null && paF != null ? `Gap vs. unpaired: <b>${((gwF - paF) * 100).toFixed(1)} pp</b>` : 'Chance: 50.0%'}</div>
        </div>
        <div class="headline-card">
          <div class="headline-label">Paired R@1 / R@10 ↑</div>
          <div class="headline-num">${fmt(paR1, true)} <span style="font-size:15px;color:var(--muted)">/ ${fmt(paR10, true)}</span></div>
          <div class="headline-sub">Unpaired GeoWarP: ${fmt(gwR1, true)} / ${fmt(gwR10, true)} · Chance: ${fmt(chanceR1, true)} / ${fmt(chanceR10, true)}${ceilR1 != null && ceilR1 < 0.999 ? `<br>Label-tie ceiling: <b>${fmt(ceilR1, true)}</b>` : ''}</div>
        </div>
        <div class="headline-card">
          <div class="headline-label">Paired Class / Text Top-1 ↑</div>
          <div class="headline-num">${fmt(paCls, true)}</div>
          <div class="headline-sub">Unpaired GeoWarP: <b>${fmt(gwCls, true)}</b><br>${ds.text_classes ? `${ds.text_classes} discrete classes` : 'Unique narrations (equals R@1)'}</div>
        </div>
      </div>
    `;
  }
}

function renderRotationInvarianceCallout(ctx) {
  const host = document.getElementById('rotation-invariance-mount');
  if (!host) return;
  const ds = ctx.activeDataset;
  const cell = cellFor(ds, ctx.pair);
  const t1Meta = getTier1Meta(ctx, ctx.pair);
  const t1Pair = getTier1Pair(ctx, ds, ctx.pair);
  const mv = (cell?.map?.state === 'measured' ? cell.map.value : null)
    || (t1Pair?.state === 'measured' ? unwrapBlock(t1Pair.map) : null);
  const mb = ctx.platosKey?.datasets?.[ds?.id]?.map_baselines?.[ctx.pair];

  const preCka = fin(mv?.preprocessed_pre_map_geometry?.cka);
  const postCka = fin(mv?.post_map_geometry?.cka);
  const preKnn = fin(mv?.preprocessed_pre_map_geometry?.mutual_knn);
  const postKnn = fin(mv?.post_map_geometry?.mutual_knn);
  const [xEnc, yEnc] = String(ctx.pair || '').split('->');
  const dx = t1Pair?.d_x ?? mb?.d_x ?? ctx.index?.encoders?.[xEnc]?.dim ?? t1Meta?.dim ?? '?';
  const dy = t1Pair?.d_y ?? mb?.d_y ?? ctx.index?.encoders?.[yEnc]?.dim ?? '?';
  const keeps = t1Pair?.keeps_x_kernel ?? mb?.keeps_x_kernel ?? (typeof dx === 'number' && typeof dy === 'number' ? dx <= dy : true);

  host.innerHTML = `<div class="pp-callout ${keeps ? 'paired' : 'warn'}" style="margin-top:0">
    <div class="rot-invariance">
      <div>
        <strong>Why rotation gain is measured strictly on cross-space retrieval (never within-space CKA/CKNNA):</strong>
        For <b>${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</b> on <b>${esc(ds?.name || '')}</b> (<i>d</i><sub>x</sub> = ${dx}, <i>d</i><sub>y</sub> = ${dy}),
        ${keeps
          ? 'a semi-orthogonal rotation <i>W</i> (<i>d</i><sub>x</sub> ≤ <i>d</i><sub>y</sub>) preserves every pairwise inner product in <i>X</i>, so within-space CKA, CKNNA, and mutual top-10 are mathematically <b>identical before and after rotation</b>.'
          : 'because <i>d</i><sub>x</sub> &gt; <i>d</i><sub>y</sub>, an orthogonal map <i>W</i><sup>⊤</sup><i>W</i> = <i>I</i> projects <i>X</i> onto a <i>d</i><sub>y</sub>-dimensional subspace—any post-map CKA change is a <b>subspace dimensionality-projection artifact</b>, not alignment gain.'}
      </div>
      <dl class="rot-invariance-nums">
        <dt>Pre → Post CKA</dt><dd>${preCka != null && postCka != null ? `${preCka.toFixed(4)} → ${postCka.toFixed(4)}` : (keeps ? 'Invariant (Δ = 0)' : `Subspace (${dx}→${dy}d)`)}</dd>
        <dt>Pre → Post Top-10</dt><dd>${preKnn != null && postKnn != null ? `${(100 * preKnn).toFixed(1)}% → ${(100 * postKnn).toFixed(1)}%` : (keeps ? 'Invariant (Δ = 0)' : 'Projection')}</dd>
        <dt>Kernel-Preserving</dt><dd>${keeps ? 'Yes (d_x ≤ d_y)' : 'No (d_x > d_y)'}</dd>
      </dl>
    </div>
  </div>`;
}

function renderStackedTop1(ctx, host, metricBtns) {
  const dir = ctx.direction;
  const classDs = ctx.datasets.filter((d) => d.text_classes);
  const rows = classDs.map((ds) => {
    const m = getRetrievalMethods(ctx, ds, ctx.pair, dir);
    const items = [
      { label: 'Unpaired GeoWarP (0 pairs)', rec: m.gw },
      { label: `Paired Orth. (${m.matchedPairsCount ?? 'matched'} pairs)`, rec: m.pm },
      { label: `Paired Orth. (all ${m.allPairsCount} pairs)`, rec: m.pa },
      { label: 'PC-Deflated Procrustes (0.1·I)', rec: m.wh },
      { label: 'Chance', rec: m.chance },
    ].filter((x) => x.rec && fin(x.rec['recall@1']) !== null && fin(x.rec.class_top1) !== null);
    return { ds, items };
  });

  const flat = rows.flatMap((g) => [{ isGroup: true, name: g.ds.name, sub: `${g.ds.text_classes} classes · N=${g.ds.test}` }, ...g.items]);
  const W = 760, left = 215, right = 185, top = 36, rowH = 26;
  const H = top + Math.max(1, flat.length) * rowH + 34;
  const plotW = W - left - right;

  const legend = `
    <rect x="${left}" y="9" width="10" height="10" fill="${C.paired}"/><text x="${left + 15}" y="18" font-size="10.5" fill="${C.ink}">Exact partner (R@1)</text>
    <rect x="${left + 135}" y="9" width="10" height="10" fill="#7cdbc4"/><text x="${left + 150}" y="18" font-size="10.5" fill="${C.ink}">Same class, other event</text>
    <rect x="${left + 292}" y="9" width="10" height="10" fill="#e5e7eb"/><text x="${left + 307}" y="18" font-size="10.5" fill="${C.muted}">Other class</text>
  `;

  const bodySvg = flat.map((r, i) => {
    const y = top + i * rowH;
    if (r.isGroup) {
      return `<rect x="4" y="${y + 2}" width="${W - 8}" height="${rowH - 4}" fill="#f5f6f8"/>
        <text x="12" y="${y + 17}" font-size="11.5" font-weight="700" fill="${C.ink}">${esc(r.name)} <tspan font-weight="400" fill="${C.muted}">(${esc(r.sub)})</tspan></text>`;
    }
    const e = Math.max(0, Math.min(1, r.rec['recall@1']));
    const c = Math.max(e, Math.min(1, r.rec.class_top1));
    const sameOther = Math.max(0, c - e);
    const other = Math.max(0, 1 - c);
    const w1 = e * plotW, w2 = sameOther * plotW, w3 = other * plotW;
    const missClass = e < 1 ? (sameOther / (1 - e)) : null;
    return `<text x="${left - 10}" y="${y + 16}" text-anchor="end" font-size="11" fill="${C.ink}">${esc(r.label)}</text>
      <rect x="${left}" y="${y + 5}" width="${w1.toFixed(1)}" height="14" fill="${C.paired}"><title>Exact partner: ${(100 * e).toFixed(1)}%</title></rect>
      <rect x="${(left + w1).toFixed(1)}" y="${y + 5}" width="${w2.toFixed(1)}" height="14" fill="#7cdbc4"><title>Same class (other event): ${(100 * sameOther).toFixed(1)}%</title></rect>
      <rect x="${(left + w1 + w2).toFixed(1)}" y="${y + 5}" width="${w3.toFixed(1)}" height="14" fill="#e5e7eb"><title>Other class: ${(100 * other).toFixed(1)}%</title></rect>
      <text x="${W - right + 8}" y="${y + 16}" font-size="10.5" fill="${C.ink}">${(100 * e).toFixed(1)}% · ${(100 * sameOther).toFixed(1)}% · miss-cls ${missClass != null ? `${(100 * missClass).toFixed(1)}%` : '—'}</text>`;
  }).join('');

  host.innerHTML = `<div class="fig-card" id="fig-ret-main">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 3.1 · Cross-Space Retrieval</span>
        <h3 class="fig-title">Top-1 outcome decomposition on class-labeled cohorts — ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</h3>
        <p class="fig-subtitle">Separates exact partner retrieval from same-class non-partner picks. <span class="badge badge-single">Single fit (seed 734796314)</span></p>
      </div>
      ${exportToolbarHtml('fig-ret-main', { hasCsv: false })}
    </div>
    <div class="fig-controls"><div class="seg-group" role="group" aria-label="Retrieval metric">${metricBtns}</div></div>
    <div class="fig-stage"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Top-1 stacked breakdown">${legend}${bodySvg}</svg></div>
  </div>`;

  host.querySelectorAll('[data-ret-metric]').forEach((b) => b.addEventListener('click', () => {
    retMetric = b.dataset.retMetric;
    renderRetrieval(ctx);
  }));
  wireExportToolbar(document.getElementById('fig-ret-main'), {
    slug: () => `ch3-top1-breakdown-${ctx.pair.replace('->', '-to-')}-${ctx.direction}`,
    getSvg: () => document.querySelector('#fig-ret-main svg'),
    getMeta: () => ({ title: `Ch. 3: Top-1 Class Breakdown — ${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)}`, subtitle: `Direction: ${ctx.direction}` }),
  });
}

function renderRetrieval(ctx) {
  const host = document.getElementById('retrieval-chart');
  if (!host) return;
  const spec = RET_METRICS.find((m) => m.id === retMetric) || RET_METRICS[0];
  const metricBtns = RET_METRICS.map((m) =>
    `<button type="button" class="seg-btn" data-ret-metric="${m.id}" aria-pressed="${m.id === spec.id}">${esc(m.label)}</button>`
  ).join('');

  if (spec.id === 'stacked_top1') {
    renderStackedTop1(ctx, host, metricBtns);
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const dir = ctx.direction;
  const seriesSpecs = [
    { key: 'gw', label: 'Unpaired GeoWarP (0 pairs)', color: C.primary },
    { key: 'pm', label: 'Paired Orth. (size-matched)', color: C.warn },
    { key: 'pa', label: 'Paired Orth. (all pairs)', color: C.paired },
    { key: 'wh', label: 'PC-Deflated Procrustes (0.1·I)', color: C.accent },
    { key: 'rl', label: 'Ridge Linear (α=1.0)', color: C.linear },
    { key: 'id', label: 'Unaligned Axes (Chance Check)', color: C.chance },
  ];

  const dsData = ctx.datasets.map((ds) => {
    const m = getRetrievalMethods(ctx, ds, ctx.pair, dir);
    const vals = {};
    for (const s of seriesSpecs) vals[s.key] = fin(m[s.key]?.[spec.id]);
    const nTestVal = fin(ds.cohort?.test ?? ds.test);
    const chance = fin(m.chance?.[spec.id]) ?? (spec.id === 'foscttm' ? 0.5 : (spec.id === 'recall@1' && nTestVal ? 1 / nTestVal : null));
    const ceil = spec.id === 'recall@1' ? fin(m.ceil?.['recall@1']) : (spec.id === 'recall@10' ? fin(m.ceil?.['recall@10']) : null);
    return { ds, vals, chance, ceil };
  });

  const presentSeries = seriesSpecs.filter((s) => dsData.some((d) => d.vals[s.key] !== null));
  const allVals = dsData.flatMap((d) => [...presentSeries.map((s) => d.vals[s.key]), d.chance, d.ceil]).filter((v) => v !== null);
  const hi = Math.min(1, Math.max(spec.id === 'foscttm' ? 0.65 : 0.25, ...(allVals.length ? allVals : [0.5])) * 1.12);

  const barH = 11, barGap = 3.5;
  const groupH = Math.max(48, presentSeries.length * (barH + barGap) + 18);
  const W = 760, left = 160, right = 88, top = 46;
  const H = top + Math.max(1, dsData.length) * groupH + 34;
  const sx = (v) => left + (Math.max(0, Math.min(hi, v)) / hi) * (W - left - right);

  const legendSvg = presentSeries.map((s, idx) => {
    const col = idx % 3, row = Math.floor(idx / 3);
    const x = left + col * 196, y = 10 + row * 15;
    return `<rect x="${x}" y="${y - 7}" width="9" height="9" rx="1.5" fill="${s.color}"/><text x="${x + 13}" y="${y + 1}" font-size="10" fill="${C.ink}">${esc(s.label)}</text>`;
  }).join('');

  const gridSvg = ticks(0, hi, 4).map((t) =>
    `<line x1="${sx(t).toFixed(1)}" y1="${top - 6}" x2="${sx(t).toFixed(1)}" y2="${H - 30}" stroke="${C.grid}"/>
     <text x="${sx(t).toFixed(1)}" y="${H - 12}" text-anchor="middle" fill="${C.subtle}" font-size="10.5">${esc(fmt(t, true))}</text>`
  ).join('');

  const marksSvg = dsData.map((d, gi) => {
    const y0 = top + gi * groupH + 8;
    const isSel = d.ds.id === ctx.dataset;
    const parts = [];
    if (isSel) parts.push(`<rect x="4" y="${y0 - 6}" width="${W - 8}" height="${groupH - 4}" rx="4" fill="#f0f7ff"/>`);
    parts.push(`<text x="${left - 12}" y="${y0 + (presentSeries.length * (barH + barGap)) / 2}" text-anchor="end" fill="${C.ink}" font-size="12" font-weight="${isSel ? '700' : '600'}">${esc(d.ds.name)}</text>`);
    parts.push(`<text x="${left - 12}" y="${y0 + (presentSeries.length * (barH + barGap)) / 2 + 13}" text-anchor="end" fill="${C.subtle}" font-size="9.5">${esc(dsSubtitle(d.ds))}</text>`);

    presentSeries.forEach((s, bi) => {
      const y = y0 + bi * (barH + barGap);
      const v = d.vals[s.key];
      if (v != null) {
        const w = Math.max(1.5, sx(v) - left);
        parts.push(`<rect x="${left}" y="${y}" width="${w.toFixed(1)}" height="${barH}" rx="2" fill="${s.color}"><title>${esc(`${d.ds.name} · ${s.label}: ${fmt(v, true)}`)}</title></rect>`);
        parts.push(`<text x="${(left + w + 5).toFixed(1)}" y="${y + 9.5}" fill="${s.color}" font-size="10" font-weight="600">${esc(fmt(v, true))}</text>`);
      } else {
        parts.push(`<text x="${left + 5}" y="${y + 9.5}" fill="${C.subtle}" font-size="9.5">—</text>`);
      }
    });

    const barSpanH = presentSeries.length * (barH + barGap);
    if (d.chance != null && d.chance <= hi) {
      const cx = sx(d.chance).toFixed(1);
      parts.push(`<line x1="${cx}" y1="${y0 - 3}" x2="${cx}" y2="${y0 + barSpanH + 1}" stroke="${C.ink}" stroke-width="1.5" stroke-dasharray="3 2"><title>Chance: ${esc(fmt(d.chance, true))}</title></line>`);
    }
    if (d.ceil != null && d.ceil < 0.999 && d.ceil <= hi) {
      const lx = sx(d.ceil).toFixed(1);
      parts.push(`<line x1="${lx}" y1="${y0 - 3}" x2="${lx}" y2="${y0 + barSpanH + 1}" stroke="${C.alert}" stroke-width="1.5" stroke-dasharray="2 2"><title>Exact label-tie ceiling: ${esc(fmt(d.ceil, true))}</title></line>`);
    }
    return parts.join('');
  }).join('');

  const tHeaders = ['Cohort', ...presentSeries.map((s) => s.label), 'Chance', 'Tie Ceiling'];
  const tRows = dsData.map((d) => [d.ds.name, ...presentSeries.map((s) => fmt(d.vals[s.key], true)), fmt(d.chance, true), d.ceil != null && d.ceil < 0.999 ? fmt(d.ceil, true) : '100%']);

  host.innerHTML = `<div class="fig-card" id="fig-ret-main">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 3.1 · Cross-Space Retrieval</span>
        <h3 class="fig-title">Method comparison: ${esc(spec.label)} — ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</h3>
      </div>
      ${exportToolbarHtml('fig-ret-main')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-guard"><b>1-seed</b> (seed 734796314)</span>
      <span class="q-chip">Dashed black = <b>Chance (${spec.id === 'foscttm' ? '50%' : '1/N'})</b></span>
      <span class="q-chip is-alert">Dotted crimson = Tie ceiling</span>
      <span class="q-chip">${termChip('pc_deflated', 'PC-Deflated (0.1·I)')} · Unaligned Axes chance check</span>
    </div>
    <div class="fig-controls"><div class="seg-group" role="group" aria-label="Retrieval metric">${metricBtns}</div></div>
    <div class="fig-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Cross-space retrieval comparison for ${esc(spec.label)}">
        ${legendSvg}${gridSvg}
        <line x1="${left}" y1="${top - 6}" x2="${left}" y2="${H - 30}" stroke="${C.ink}" stroke-width="1.2"/>
        ${marksSvg}
      </svg>
    </div>
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · ${esc(spec.label)} &amp; Baseline Definitions</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Metric:</b> ${esc(spec.note)}</li>
          <li><b>PC-Deflated Procrustes (0.1·I):</b> Pre-whitens with Σ = 0.9·Cov + 0.1·I before Orthogonal Procrustes.</li>
          <li><b>Unaligned Axes:</b> Evaluates unrotated coordinates when <i>d</i><sub>x</sub> = <i>d</i><sub>y</sub> (confirms ~50% chance before rotation).</li>
        </ul>
      </div>
    </details>
    ${detailsTableHtml(`Exact values: ${spec.label} (${ctx.direction})`, tHeaders, tRows)}
  </div>`;

  host.querySelectorAll('[data-ret-metric]').forEach((b) => b.addEventListener('click', () => {
    retMetric = b.dataset.retMetric;
    renderRetrieval(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-ret-main'), {
    slug: () => `ch3-retrieval-${spec.id.replace('@', '')}-${ctx.pair.replace('->', '-to-')}-${ctx.direction}`,
    getSvg: () => document.querySelector('#fig-ret-main svg'),
    getMeta: () => ({
      title: `Q3 (Fig. 3.1): ${spec.label} — ${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)}`,
      subtitle: `Direction: ${ctx.direction}`,
      n_test: '40-83',
      seeds: '1-seed (734796314)',
      chance: spec.id === 'foscttm' ? '50%' : '1/N',
      comparator: ctx.pair.startsWith('clap') ? 'CLAP (Audio-Language Sup.)' : (ctx.pair.startsWith('dasheng_tokenizer') ? 'DashengTok (Audio-LLM Aligned)' : 'Unimodal SSL'),
    }),
    getCsv: () => ({ headers: tHeaders, rows: tRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

// ---------- Rotation Diagnostics (Tri-Modal Chaining & Low-Rank PCA Procrustes) ----------
function renderPlatosKey(ctx) {
  const host = document.getElementById('platos-key-mount');
  if (!host) return;
  const ds = ctx.activeDataset;
  const pkDs = ctx.platosKey?.datasets?.[ds?.id];
  if (!pkDs) {
    host.innerHTML = `<p class="pp-empty">Rotation Diagnostics not published for this cohort.</p>`;
    return;
  }

  const chains = Object.entries(pkDs.trimodal_chaining || {});
  const chainVals = chains.flatMap(([, d]) => [fin(d.direct_x_to_y?.foscttm), fin(d.chained_x_to_y?.foscttm)]).filter((v) => v !== null);
  const cMax = Math.min(1.0, Math.max(0.65, ...(chainVals.length ? chainVals.map((v) => v + 0.06) : [0.65])));
  const cTicks = [0, 0.25, 0.5, ...(cMax > 0.68 ? [0.75] : []), ...(cMax > 0.92 ? [1.0] : [])].filter((t) => t <= cMax + 1e-6);

  const cW = 460, cL = 95, cR = 78, cT = 32, cRowH = 54, cH = cT + Math.max(1, chains.length) * cRowH + 28;
  const cSx = (v) => cL + (Math.max(0, Math.min(cMax, v)) / cMax) * (cW - cL - cR);
  const chainSvg = chains.length ? `
    <svg viewBox="0 0 ${cW} ${cH}" role="img" aria-label="Rotation Diagnostics: tri-modal rotation chaining FOSCTTM">
      <rect x="${cL}" y="8" width="9" height="9" fill="${C.paired}"/><text x="${cL + 13}" y="16" font-size="10" fill="${C.ink}">Direct Audio→Text</text>
      <rect x="${cL + 125}" y="8" width="9" height="9" fill="${C.accent}"/><text x="${cL + 138}" y="16" font-size="10" fill="${C.ink}">Chained A→V→T</text>
      ${cTicks.map((t) => `<line x1="${cSx(t).toFixed(1)}" y1="${cT - 4}" x2="${cSx(t).toFixed(1)}" y2="${cH - 24}" stroke="${t === 0.5 ? C.ink : C.grid}" ${t === 0.5 ? 'stroke-dasharray="3 2"' : ''}/><text x="${cSx(t).toFixed(1)}" y="${cH - 8}" text-anchor="middle" font-size="10" fill="${C.subtle}">${Math.round(100 * t)}%</text>`).join('')}
      ${chains.map(([enc, d], i) => {
        const y = cT + i * cRowH + 8;
        const dirF = fin(d.direct_x_to_y?.foscttm);
        const chF = fin(d.chained_x_to_y?.foscttm);
        return `<text x="${cL - 8}" y="${y + 16}" text-anchor="end" font-size="11.5" font-weight="600" fill="${C.ink}">${esc(encName(enc, ctx.index, ctx.tier1Encoders))}</text>
          ${dirF != null ? `<rect x="${cL}" y="${y}" width="${Math.max(2, cSx(dirF) - cL).toFixed(1)}" height="12" fill="${C.paired}"/><text x="${(cSx(dirF) + 5).toFixed(1)}" y="${y + 10}" font-size="10" fill="${C.paired}">${fmt(dirF, true)}</text>` : ''}
          ${chF != null ? `<rect x="${cL}" y="${y + 15}" width="${Math.max(2, cSx(chF) - cL).toFixed(1)}" height="12" fill="${C.accent}"/><text x="${(cSx(chF) + 5).toFixed(1)}" y="${y + 25}" font-size="10" fill="${C.accent}">${fmt(chF, true)} (${d.foscttm_gap_pp >= 0 ? '+' : ''}${Number(d.foscttm_gap_pp || 0).toFixed(1)}pp)</text>` : ''}`;
      }).join('')}
    </svg>` : '<p class="pp-empty">No tri-modal chaining rows for this cohort.</p>';

  const lrRaw = pkDs.low_rank_pca_procrustes?.[ctx.pair] || [];
  const dir = ctx.direction;
  const lrPts = lrRaw.map((p) => {
    const rawK = String(p.k);
    const numK = Number(p.k);
    const eff = fin(p.effective_k);
    const capped = Number.isFinite(numK) && eff != null && eff < numK;
    const axisLabel = capped ? `${rawK} (r=${eff})` : (rawK === 'full' && eff != null ? `full (${eff})` : rawK);
    return { label: rawK, axisLabel, eff, capped, foscttm: fin(p[dir]?.foscttm), r1: fin(p[dir]?.['recall@1']) };
  }).filter((p) => p.foscttm !== null);

  const lMax = Math.min(1.0, Math.max(0.65, ...(lrPts.length ? lrPts.map((p) => p.foscttm + 0.06) : [0.65])));
  const lTicks = [0, 0.2, 0.4, 0.5, ...(lMax > 0.62 ? [Math.round(lMax * 20) / 20] : [])].filter((t, i, arr) => t <= lMax + 1e-6 && arr.indexOf(t) === i).sort((a, b) => a - b);

  const lW = 460, lL = 48, lR = 22, lT = 24, lB = 42, lH = 232;
  const lPlotW = lW - lL - lR, lPlotH = lH - lT - lB;
  const lX = (i) => lL + (lrPts.length > 1 ? (i / (lrPts.length - 1)) * lPlotW : lPlotW / 2);
  const lY = (v) => lT + (1 - Math.max(0, Math.min(lMax, v)) / lMax) * lPlotH;

  const lrSvg = lrPts.length ? `
    <svg viewBox="0 0 ${lW} ${lH}" role="img" aria-label="Rotation Diagnostics: low-rank PCA Procrustes FOSCTTM curve">
      ${lTicks.map((t) => `<line x1="${lL}" y1="${lY(t).toFixed(1)}" x2="${lW - lR}" y2="${lY(t).toFixed(1)}" stroke="${t === 0.5 ? C.ink : C.grid}" ${t === 0.5 ? 'stroke-dasharray="3 2"' : ''}/><text x="${lL - 6}" y="${(lY(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="${C.subtle}">${Math.round(100 * t)}%</text>`).join('')}
      <path d="M${lrPts.map((p, i) => `${lX(i).toFixed(1)},${lY(p.foscttm).toFixed(1)}`).join(' L')}" fill="none" stroke="${C.primary}" stroke-width="2.2"/>
      ${lrPts.map((p, i) => `<circle cx="${lX(i).toFixed(1)}" cy="${lY(p.foscttm).toFixed(1)}" r="4" fill="${C.primary}" stroke="#fff" stroke-width="1.2"><title>Rank k=${esc(p.label)} (effective r=${p.eff ?? '?'}): FOSCTTM ${fmt(p.foscttm, true)}, R@1 ${fmt(p.r1, true)}</title></circle>
        <text x="${lX(i).toFixed(1)}" y="${lH - (i % 2 === 1 && p.axisLabel.length > 5 ? 14 : 23)}" text-anchor="middle" font-size="${p.axisLabel.length > 5 ? '8.5' : '9.5'}" fill="${p.capped ? C.warn : C.muted}">${esc(p.axisLabel)}</text>`).join('')}
      <text x="${(lL + lW - lR) / 2}" y="${lH - 2}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">PCA Subspace Rank k (r = effective rank capped by n_train; FOSCTTM ↓)</text>
    </svg>` : `<p class="pp-empty">Low-rank PCA sweep unavailable for ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}.</p>`;

  const chainRows = chains.map(([enc, d]) => [
    encName(enc, ctx.index, ctx.tier1Encoders), fmt(fin(d.direct_x_to_y?.foscttm), true), fmt(fin(d.chained_x_to_y?.foscttm), true),
    d.foscttm_gap_pp != null ? `${d.foscttm_gap_pp >= 0 ? '+' : ''}${d.foscttm_gap_pp.toFixed(2)} pp` : '—',
    d.matrix_cosine_agreement != null ? d.matrix_cosine_agreement.toFixed(3) : '—',
  ]);
  const lrRows = lrPts.map((p) => [p.label, String(p.eff ?? ''), fmt(p.foscttm, true), fmt(p.r1, true)]);

  host.innerHTML = `<div class="two-col-figs">
    <div class="fig-card" id="fig-pk-chain">
      <div class="fig-head">
        <div class="fig-title-wrap">
          <span class="fig-num">Rotation Diagnostics · Chaining</span>
          <h3 class="fig-title">Tri-modal rotation chaining (<i>W</i><sub>AV</sub><i>W</i><sub>VT</sub> vs. <i>W</i><sub>AT</sub>)</h3>
          <p class="fig-subtitle">${esc(ds.name)} · Tests whether composing Audio→Video and Video→Text rotations matches direct Audio→Text retrieval (FOSCTTM ↓).</p>
        </div>
        ${exportToolbarHtml('fig-pk-chain')}
      </div>
      <div class="fig-stage">${chainSvg}</div>
      ${detailsTableHtml('Chaining table', ['Audio Encoder', 'Direct A→T', 'Chained A→V→T', 'Gap (pp)', 'Matrix Cos'], chainRows)}
    </div>
    <div class="fig-card" id="fig-pk-lowrank">
      <div class="fig-head">
        <div class="fig-title-wrap">
          <span class="fig-num">Rotation Diagnostics · Low-Rank PCA</span>
          <h3 class="fig-title">Low-rank PCA Procrustes sweep</h3>
          <p class="fig-subtitle">${esc(ds.name)} · ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))} (${esc(dir)}). Shows effective rank <i>r</i> whenever <i>n</i><sub>train</sub> caps <i>k</i>.</p>
        </div>
        ${exportToolbarHtml('fig-pk-lowrank')}
      </div>
      <div class="fig-stage">${lrSvg}</div>
      ${detailsTableHtml('Low-rank sweep values', ['Rank k', 'Effective r', 'FOSCTTM ↓', 'Exact R@1'], lrRows)}
    </div>
  </div>`;

  wireExportToolbar(document.getElementById('fig-pk-chain'), {
    slug: () => `ch3-rotation-chaining-${ds.id}`,
    getSvg: () => document.querySelector('#fig-pk-chain svg'),
    getMeta: () => ({ title: `Rotation Diagnostics — Tri-Modal Chaining (${ds.name})`, subtitle: 'Direct W_AT vs Chained W_AV W_VT (FOSCTTM ↓)' }),
    getCsv: () => ({ headers: ['Encoder', 'Direct FOSCTTM', 'Chained FOSCTTM', 'Gap (pp)', 'Matrix Cosine'], rows: chainRows }),
  });
  wireExportToolbar(document.getElementById('fig-pk-lowrank'), {
    slug: () => `ch3-rotation-lowrank-pca-${ds.id}-${ctx.pair.replace('->', '-to-')}`,
    getSvg: () => document.querySelector('#fig-pk-lowrank svg'),
    getMeta: () => ({ title: `Rotation Diagnostics — Low-Rank PCA Procrustes (${ds.name})`, subtitle: `${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)} (${dir})` }),
    getCsv: () => ({ headers: ['Rank k', 'Effective r', 'FOSCTTM', 'Exact R@1'], rows: lrRows }),
  });
}

// ---------- Chapter 5: Geometry vs. Unpaired Retrieval Scatter (Click-to-Highlight) ----------
function renderScatter(ctx) {
  const host = document.getElementById('scatter-chart');
  if (!host || !ctx.relation?.points?.length) return;

  const pts = ctx.relation.points.map((p) => ({
    ds: p.dataset || 'unknown',
    label: p.dataset_name || p.dataset || 'Unknown',
    pair: p.pair || `${p.x}->${p.y}`,
    key: `${p.x}->${p.y}`,
    cellId: `${p.dataset}|${p.x}->${p.y}`,
    x: fin(p.cka) ?? fin(p.x),
    y: fin(p.foscttm) ?? fin(p.y),
  })).filter((p) => p.x !== null && p.y !== null);

  const groups = [...new Map(pts.map((p) => [p.ds, p.label])).entries()];
  const colorOf = (ds) => DS_COLORS[Math.max(0, groups.findIndex(([id]) => id === ds)) % DS_COLORS.length];
  const fit = ctx.relation.fit || {};
  const band = ctx.relation.band || {};
  const bx = Array.isArray(band.x) ? band.x : [];
  const blo = Array.isArray(band.low) ? band.low : [];
  const bhi = Array.isArray(band.high) ? band.high : [];

  if (!scatterFocusKey) scatterFocusKey = `${ctx.dataset}|${ctx.pair}`;
  const focused = pts.find((p) => p.cellId === scatterFocusKey) || pts[0] || null;

  const xs = [...pts.map((p) => p.x), ...bx].filter(Number.isFinite);
  const ys = [...pts.map((p) => p.y), ...blo, ...bhi, 0.5].filter(Number.isFinite);
  let xLo = Math.min(...xs), xHi = Math.max(...xs);
  let yLo = Math.min(...ys), yHi = Math.max(...ys);
  const xPad = (xHi - xLo || 1) * 0.08, yPad = (yHi - yLo || 1) * 0.08;
  xLo -= xPad; xHi += xPad; yLo -= yPad; yHi += yPad;

  const W = 740, H = 340, left = 64, right = 24, top = 34, bot = 50;
  const sx = (v) => left + ((v - xLo) / (xHi - xLo)) * (W - left - right);
  const sy = (v) => H - bot - ((v - yLo) / (yHi - yLo)) * (H - top - bot);

  let bandPoly = '';
  if (bx.length >= 2 && blo.length === bx.length && bhi.length === bx.length) {
    const upper = bx.map((x, i) => `${sx(x).toFixed(1)},${sy(bhi[i]).toFixed(1)}`);
    const lower = bx.slice().reverse().map((x, i) => `${sx(x).toFixed(1)},${sy(blo[bx.length - 1 - i]).toFixed(1)}`);
    bandPoly = `<polygon clip-path="url(#sc-clip)" points="${upper.concat(lower).join(' ')}" fill="${C.primary}" fill-opacity="0.13"/>`;
  }

  const slope = fin(fit.slope), intercept = fin(fit.intercept);
  const regLine = slope != null && intercept != null
    ? `<line clip-path="url(#sc-clip)" x1="${sx(xLo).toFixed(1)}" y1="${sy(slope * xLo + intercept).toFixed(1)}" x2="${sx(xHi).toFixed(1)}" y2="${sy(slope * xHi + intercept).toFixed(1)}" stroke="${C.ink}" stroke-width="1.6" stroke-dasharray="5 3"/>`
    : '';

  const legendSvg = groups.map(([id, name], i) =>
    `<circle cx="${left + i * 148}" cy="13" r="4.5" fill="${colorOf(id)}"/><text x="${left + i * 148 + 9}" y="17" font-size="10.5" fill="${C.ink}">${esc(name)}</text>`
  ).join('');

  const xGrid = ticks(xLo, xHi, 4).map((t) =>
    `<line x1="${sx(t).toFixed(1)}" y1="${top}" x2="${sx(t).toFixed(1)}" y2="${H - bot}" stroke="${C.grid}"/>
     <text x="${sx(t).toFixed(1)}" y="${H - bot + 16}" text-anchor="middle" fill="${C.subtle}" font-size="10.5">${t.toFixed(2)}</text>`
  ).join('');
  const yGrid = ticks(yLo, yHi, 4).map((t) =>
    `<line x1="${left}" y1="${sy(t).toFixed(1)}" x2="${W - right}" y2="${sy(t).toFixed(1)}" stroke="${C.grid}"/>
     <text x="${left - 8}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" fill="${C.subtle}" font-size="10.5">${t.toFixed(2)}</text>`
  ).join('');

  const chanceLine = `<line x1="${left}" y1="${sy(0.5).toFixed(1)}" x2="${W - right}" y2="${sy(0.5).toFixed(1)}" stroke="${C.chance}" stroke-width="1.2" stroke-dasharray="3 3"/>
    <text x="${W - right - 4}" y="${(sy(0.5) - 4).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${C.chance}">Chance (0.50)</text>`;

  const dotsSvg = pts.map((p) => {
    const sel = focused && p.cellId === focused.cellId;
    return `<g class="sc-dot" role="button" tabindex="0" data-sc-cell="${esc(p.cellId)}" style="cursor:pointer">
      <title>${esc(`${p.label} · ${p.pair}: CKA ${p.x.toFixed(3)}, FOSCTTM ${(100 * p.y).toFixed(1)}%`)}</title>
      ${sel ? `<circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="10" fill="none" stroke="${C.ink}" stroke-width="1.8"/>` : ''}
      <circle cx="${sx(p.x).toFixed(1)}" cy="${sy(p.y).toFixed(1)}" r="${sel ? 6.5 : 5}" fill="${colorOf(p.ds)}" fill-opacity="0.92" stroke="#fff" stroke-width="1.4"/>
    </g>`;
  }).join('');

  const stats = `Pearson r = ${fmt(fin(fit.pearson), false)} · R² = ${fmt(fin(fit.r2), false)} · Spearman ρ = ${fmt(fin(fit.spearman), false)}`;
  const tRows = pts.map((p) => [p.label, p.pair, p.x.toFixed(4), `${(100 * p.y).toFixed(1)}%`]);

  host.innerHTML = `<div class="fig-card" id="fig-scatter">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 5.3 · Predictability Diagnostic (Native 20 Cells)</span>
        <h3 class="fig-title">Pre-map geometry (CKA) vs. unpaired retrieval (FOSCTTM)</h3>
      </div>
      ${exportToolbarHtml('fig-scatter')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-accent"><b>${esc(stats)}</b></span>
      <span class="q-chip is-guard"><b>1-seed</b> · 5 unimodal pairs (CLAP &amp; DashengTok excluded) · Chance <b>50%</b></span>
      <span class="q-chip">95% bootstrap band · Click any point to inspect</span>
    </div>
    <div class="fig-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Scatter plot of pre-map CKA vs unpaired FOSCTTM with 95% bootstrap band">
        <defs><clipPath id="sc-clip"><rect x="${left}" y="${top}" width="${W - left - right}" height="${H - top - bot}"/></clipPath></defs>
        ${legendSvg}${xGrid}${yGrid}${chanceLine}${bandPoly}${regLine}
        <line x1="${left}" y1="${H - bot}" x2="${W - right}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
        <line x1="${left}" y1="${top}" x2="${left}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
        ${dotsSvg}
        <text x="${(left + W - right) / 2}" y="${H - 12}" text-anchor="middle" fill="${C.ink}" font-size="11.5">Pre-map Unbiased CKA (no map fitted)</text>
        <text x="16" y="${(top + H - bot) / 2}" text-anchor="middle" fill="${C.ink}" font-size="11.5" transform="rotate(-90 16 ${(top + H - bot) / 2})">Unpaired GeoWarP FOSCTTM (↓ better)</text>
      </svg>
    </div>
    ${focused ? `<div class="ac-live-readout" style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:0.5rem">
      <span>Selected cell: <b>${esc(focused.label)}</b> · <b>${esc(pairLabel(focused.key, ctx.index, ctx.tier1Encoders))}</b> — Pre-map CKA <b>${focused.x.toFixed(3)}</b> · Unpaired GeoWarP FOSCTTM <b>${(100 * focused.y).toFixed(1)}%</b></span>
      <button type="button" class="btn-sm" id="sc-jump-ch3" data-ds="${esc(focused.ds)}" data-pair="${esc(focused.key)}">Inspect in Q3 Rotation ↑</button>
    </div>` : ''}
    ${detailsTableHtml(`Table: ${pts.length} native scatter cells (forward X → Y)`, ['Cohort', 'Pair', 'CKA', 'Unpaired FOSCTTM'], tRows)}
  </div>`;

  host.querySelectorAll('[data-sc-cell]').forEach((g) => {
    const pick = () => {
      scatterFocusKey = g.dataset.scCell;
      renderScatter(ctx);
    };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  host.querySelector('#sc-jump-ch3')?.addEventListener('click', (e) => {
    const b = e.currentTarget;
    ctx.actions.setPairAndDataset(b.dataset.pair, b.dataset.ds);
    document.getElementById('rotation')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  wireExportToolbar(document.getElementById('fig-scatter'), {
    slug: () => 'ch5-geometry-vs-retrieval',
    getSvg: () => document.querySelector('#fig-scatter svg'),
    getMeta: () => ({
      title: 'Q5 (Fig. 5.3): Pre-Map CKA vs. Unpaired GeoWarP FOSCTTM',
      subtitle: `${stats} · 95% bootstrap band`,
      n_test: '40-83 (20 cells)',
      seeds: '1-seed (5-seed E0 in strip)',
      chance: '50% FOSCTTM',
      comparator: 'CLAP & DashengTok excluded',
    }),
    getCsv: () => ({ headers: ['Cohort', 'Pair', 'CKA', 'FOSCTTM'], rows: tRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

// ---------- Chapter 2 (Fig. 2.3): Kornblith PC-Band Eigen-Decomposition & Top-k PC Removal ----------
function renderKornblithAndPcRemoval(ctx) {
  const host = document.getElementById('kornblith-audit-mount');
  if (!host) return;
  const ea = ctx.environmentAudit;
  const tb = ea?.test_b_kornblith_and_clusters;
  const tc = ea?.test_c_wav_and_qwen;
  if (!tb?.cka_eigen_decomposition || !tb?.top_k_pc_removal) {
    host.innerHTML = '';
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const dsOrder = ['music', 'greatest-hits', 'ego4dsounds', 'epic-kitchens'];
  const dsLabel = { music: 'MUSIC', 'greatest-hits': 'Greatest Hits', ego4dsounds: 'Ego4D', 'epic-kitchens': 'EPIC-Kitchens' };
  const bands = ['1-4', '5-16', '17-32', '33+'];
  const bandCol = { '1-4': C.primary, '5-16': C.paired, '17-32': C.warn, '33+': C.chance };

  // Left SVG: Kornblith PC-band contributions across all 4 cohorts with null comparison
  const lW = 460, lL = 104, lR = 76, lT = 34, lRowH = 52, lB = 30;
  const lH = lT + dsOrder.length * lRowH + lB;
  const eigRows = dsOrder.map((did) => {
    const rec = tb.cka_eigen_decomposition[did]?.[kbPair];
    return { did, name: dsLabel[did], rec };
  }).filter((r) => r.rec);
  const maxTot = Math.max(0.45, ...eigRows.map((r) => fin(r.rec.linear_cka_observed) || 0) ) * 1.12;
  const lSx = (v) => lL + (Math.max(0, Math.min(maxTot, v)) / maxTot) * (lW - lL - lR);

  const lGrid = ticks(0, maxTot, 4).map((t) =>
    `<line x1="${lSx(t).toFixed(1)}" y1="${lT - 4}" x2="${lSx(t).toFixed(1)}" y2="${lH - lB}" stroke="${C.grid}"/>
     <text x="${lSx(t).toFixed(1)}" y="${lH - 12}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">${t.toFixed(2)}</text>`
  ).join('');

  const lMarks = eigRows.map((r, i) => {
    const y = lT + i * lRowH + 10;
    let curX = lL;
    const segs = bands.map((b) => {
      const bo = r.rec.bands?.[b];
      const val = fin(bo?.observed) || 0;
      const w = Math.max(0, lSx(val) - lL);
      const pTxt = bo?.within_recording
        ? `within-rec p=${bo.within_recording.p_value.toFixed(3)}`
        : `global p=${(bo?.global_p_value ?? 1).toFixed(3)}`;
      const rect = `<rect x="${curX.toFixed(1)}" y="${y}" width="${w.toFixed(1)}" height="16" fill="${bandCol[b]}"><title>${esc(`${r.name} PCs ${b}: ${val.toFixed(3)} (${(100 * (bo?.share_of_total || 0)).toFixed(0)}% of CKA, ${pTxt})`)}</title></rect>`;
      curX += w;
      return rect;
    }).join('');
    const fmtP = (v) => (v == null ? '—' : (v < 0.01 ? v.toFixed(3) : v.toFixed(2)));
    const b14 = r.rec.bands?.['1-4'];
    const b516 = r.rec.bands?.['5-16'];
    const tag14 = b14?.within_recording
      ? `PC1-4 win p=${fmtP(b14.within_recording.p_value)}`
      : `PC1-4 p=${fmtP(b14?.global_p_value)}`;
    const tag516 = b516?.within_recording
      ? `PC5-16 win p=${fmtP(b516.within_recording.p_value)}`
      : `PC5-16 p=${fmtP(b516?.global_p_value)}`;
    return `
      <text x="${lL - 8}" y="${y + 12}" text-anchor="end" font-size="11" font-weight="700" fill="${C.ink}">${esc(r.name)}</text>
      ${segs}
      <text x="${(curX + 5).toFixed(1)}" y="${y + 12}" font-size="10" font-weight="700" fill="${C.ink}">${(r.rec.linear_cka_observed || 0).toFixed(3)}</text>
      <text x="${lL}" y="${y + 30}" font-size="8.8" fill="${C.muted}">${esc(`${tag14} · ${tag516}`)}</text>
    `;
  }).join('');

  const leftSvg = `<svg viewBox="0 0 ${lW} ${lH}" role="img" aria-label="Kornblith PC-band linear CKA decomposition">
    ${bands.map((b, i) => `<rect x="${lL + i * 74}" y="9" width="9" height="9" rx="1.5" fill="${bandCol[b]}"/><text x="${lL + i * 74 + 13}" y="17" font-size="9.5" fill="${C.ink}">PCs ${b}</text>`).join('')}
    ${lGrid}${lMarks}
    <text x="${(lL + lW - lR) / 2}" y="${lH - 1}" text-anchor="middle" font-size="9.2" fill="${C.subtle}">Test-Set Linear CKA = Σ λᵢ μⱼ ⟨uᵢ, vⱼ⟩² / (‖λ‖‖μ‖) (Kornblith 2019)</text>
  </svg>`;

  // Right SVG: Top-k training PC removal curve across all 4 cohorts
  const ks = [0, 1, 2, 4, 8, 16];
  const isF = kbCurveMetric === 'foscttm_xy';
  const rW = 440, rL = 48, rR = 18, rT = 34, rB = 42, rH = 272;
  const rVals = dsOrder.flatMap((did) => (tb.top_k_pc_removal[did]?.[kbPair] || []).map((p) => fin(p[kbCurveMetric]))).filter((v) => v != null);
  let yLo = isF ? 0.12 : Math.min(0, ...rVals);
  let yHi = isF ? Math.max(0.56, ...rVals) : Math.max(0.42, ...rVals);
  const ySpan = (yHi - yLo) > 1e-6 ? (yHi - yLo) : 0.2;
  const yPad = ySpan * 0.08;
  yLo = isF ? Math.max(0, yLo - yPad) : yLo - yPad;
  yHi += yPad;
  const rSx = (idx) => rL + (idx / (ks.length - 1)) * (rW - rL - rR);
  const rSy = (v) => rH - rB - ((v - yLo) / (yHi - yLo || 1)) * (rH - rT - rB);

  const rGrid = ticks(yLo, yHi, 4).map((t) =>
    `<line x1="${rL}" y1="${rSy(t).toFixed(1)}" x2="${rW - rR}" y2="${rSy(t).toFixed(1)}" stroke="${C.grid}"/>
     <text x="${rL - 6}" y="${(rSy(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${C.subtle}">${isF ? `${(100 * t).toFixed(0)}%` : t.toFixed(2)}</text>`
  ).join('');

  const rCurves = dsOrder.map((did, di) => {
    const arr = tb.top_k_pc_removal[did]?.[kbPair] || [];
    const col = DS_COLORS[di % DS_COLORS.length];
    const pts = ks.map((k, idx) => {
      const hit = arr.find((p) => p.k_removed === k);
      const val = hit ? fin(hit[kbCurveMetric]) : null;
      return { k, idx, val };
    }).filter((p) => p.val != null);
    if (!pts.length) return '';
    const dPath = pts.map((p, j) => `${j === 0 ? 'M' : 'L'}${rSx(p.idx).toFixed(1)},${rSy(p.val).toFixed(1)}`).join(' ');
    const dots = pts.map((p) => `<circle cx="${rSx(p.idx).toFixed(1)}" cy="${rSy(p.val).toFixed(1)}" r="3.8" fill="${col}" stroke="#fff" stroke-width="1"><title>${esc(`${dsLabel[did]} k=${p.k}: ${isF ? fmt(p.val, true) : p.val.toFixed(3)}`)}</title></circle>`).join('');
    return `<path d="${dPath}" fill="none" stroke="${col}" stroke-width="2.1"/>${dots}`;
  }).join('');

  const rightSvg = `<svg viewBox="0 0 ${rW} ${rH}" role="img" aria-label="Top-k training PC removal curve">
    ${dsOrder.map((did, di) => `<circle cx="${rL + di * 95}" cy="13" r="4" fill="${DS_COLORS[di % DS_COLORS.length]}"/><text x="${rL + di * 95 + 8}" y="17" font-size="9.3" fill="${C.ink}">${esc(dsLabel[did])}</text>`).join('')}
    ${rGrid}
    ${isF && 0.5 >= yLo && 0.5 <= yHi ? `<line x1="${rL}" y1="${rSy(0.5).toFixed(1)}" x2="${rW - rR}" y2="${rSy(0.5).toFixed(1)}" stroke="${C.chance}" stroke-dasharray="3 2"/>` : ''}
    <line x1="${rL}" y1="${rH - rB}" x2="${rW - rR}" y2="${rH - rB}" stroke="${C.ink}" stroke-width="1.1"/>
    <line x1="${rL}" y1="${rT}" x2="${rL}" y2="${rH - rB}" stroke="${C.ink}" stroke-width="1.1"/>
    ${ks.map((k, idx) => `<text x="${rSx(idx).toFixed(1)}" y="${rH - rB + 15}" text-anchor="middle" font-size="9.5" fill="${C.muted}">${k}</text>`).join('')}
    ${rCurves}
    <text x="${(rL + rW - rR) / 2}" y="${rH - 4}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">Top-k Training PCs Removed Before Fitting Procrustes</text>
  </svg>`;

  const ghV2x2 = tb.single_modality_structure?.['greatest-hits']?.vjepa?.same_rec_diff_class_vs_diff_rec_same_class;
  const ghE2x2 = tb.single_modality_structure?.['greatest-hits']?.eat?.same_rec_diff_class_vs_diff_rec_same_class;
  const wavOk = tc?.wav_sha256_verification;

  const csvHeaders = ['Cohort', 'Pair', 'Linear_CKA', 'PC_1_4', 'PC_1_4_Win_p', 'PC_5_16', 'PC_5_16_Win_p', 'k0_FOSCTTM', 'k4_FOSCTTM', 'k0_CKA', 'k4_CKA'];
  const csvRows = eigRows.map((r) => {
    const tk = tb.top_k_pc_removal[r.did]?.[kbPair] || [];
    const p0 = tk.find((x) => x.k_removed === 0), p4 = tk.find((x) => x.k_removed === 4);
    const b14 = r.rec.bands?.['1-4'], b516 = r.rec.bands?.['5-16'];
    return [
      r.name, kbPair, (r.rec.linear_cka_observed || 0).toFixed(4),
      (b14?.observed || 0).toFixed(4), b14?.within_recording ? b14.within_recording.p_value.toFixed(4) : `glob:${(b14?.global_p_value ?? 1).toFixed(4)}`,
      (b516?.observed || 0).toFixed(4), b516?.within_recording ? b516.within_recording.p_value.toFixed(4) : `glob:${(b516?.global_p_value ?? 1).toFixed(4)}`,
      fmt(fin(p0?.foscttm_xy), true), fmt(fin(p4?.foscttm_xy), true),
      fin(p0?.unbiased_cka_residual)?.toFixed(4) ?? '—', fin(p4?.unbiased_cka_residual)?.toFixed(4) ?? '—',
    ];
  });

  host.innerHTML = `<div class="fig-card" id="fig-kornblith">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 2.3 · Spectral Anatomy of CKA (Kornblith et al., ICML 2019)</span>
        <h3 class="fig-title">PC-band eigen-decomposition &amp; top-<i>k</i> training PC removal</h3>
      </div>
      ${exportToolbarHtml('fig-kornblith')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-alert"><b>GH PC1–4:</b> room-ID (within-rec <i>p</i>=0.555)</span>
      <span class="q-chip is-teal"><b>MUSIC −4 PCs:</b> CKA 0.116 → 0.184</span>
      <span class="q-chip"><b>GH 2×2 Room Clustering:</b> V-JEPA <i>d</i>=+${ghV2x2 ? ghV2x2.cohens_d.toFixed(2) : '—'} · EAT <i>d</i>=+${ghE2x2 ? ghE2x2.cohens_d.toFixed(2) : '—'}</span>
      <span class="q-chip is-guard"><b>${wavOk ? `${wavOk.total_matched}/${wavOk.total_checked}` : '—'}</b> WAV SHA-256 verified · 0/4 RMS rank corr.</span>
    </div>
    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="Kornblith pair">
        <button type="button" class="seg-btn" data-kb-pair="eat->vjepa" aria-pressed="${kbPair === 'eat->vjepa'}">EAT-base → V-JEPA</button>
        <button type="button" class="seg-btn" data-kb-pair="sslam->vjepa" aria-pressed="${kbPair === 'sslam->vjepa'}">SSLAM → V-JEPA</button>
        <button type="button" class="seg-btn" data-kb-pair="eat->qwen" aria-pressed="${kbPair === 'eat->qwen'}">EAT-base → Qwen3</button>
      </div>
      <div class="seg-group" role="group" aria-label="Top-k removal metric">
        <button type="button" class="seg-btn" data-kb-met="foscttm_xy" aria-pressed="${isF}">Right Curve: Paired FOSCTTM ↓</button>
        <button type="button" class="seg-btn" data-kb-met="unbiased_cka_residual" aria-pressed="${!isF}">Right Curve: Residual CKA ↑</button>
      </div>
    </div>
    <div class="id-split">
      <div class="fig-stage">${leftSvg}</div>
      <div class="fig-stage">${rightSvg}</div>
    </div>
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · 2×2 Same-Rec vs. Same-Class Clustering &amp; WAV Acoustic Audit</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Left:</b> Exact zero-fit test-set eigen-decomposition of linear CKA into PC bands (Kornblith et al., ICML 2019).</li>
          <li><b>2×2 Clustering (GH, <i>n</i>=200):</b> V-JEPA 2.1 same-rec/diff-class cosine ${ghV2x2 ? ghV2x2.mean_a.toFixed(3) : '—'} vs. diff-rec/same-class ${ghV2x2 ? ghV2x2.mean_b.toFixed(3) : '—'} (<i>d</i>=+${ghV2x2 ? ghV2x2.cohens_d.toFixed(2) : '—'}).</li>
          <li><b>Acoustic control:</b> ${wavOk ? `${wavOk.total_matched}/${wavOk.total_checked}` : '—'} local <code>.wav</code> files match encoder manifests bit-for-bit; frame-RMS dynamic range shows 0/4 significant correlations with paired rank.</li>
        </ul>
      </div>
    </details>
  </div>`;

  host.querySelectorAll('[data-kb-pair]').forEach((b) => b.addEventListener('click', () => {
    kbPair = b.dataset.kbPair;
    renderKornblithAndPcRemoval(ctx);
  }));
  host.querySelectorAll('[data-kb-met]').forEach((b) => b.addEventListener('click', () => {
    kbCurveMetric = b.dataset.kbMet;
    renderKornblithAndPcRemoval(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-kornblith'), {
    slug: () => `ch2-kornblith-pc-bands-${kbPair.replace('->', '-to-')}`,
    getSvg: () => {
      const svgs = [...document.querySelectorAll('#fig-kornblith .fig-stage svg')];
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      wrap.setAttribute('viewBox', `0 0 ${lW + rW + 18} ${Math.max(lH, rH)}`);
      wrap.innerHTML = `<g>${svgs[0]?.innerHTML || ''}</g><g transform="translate(${lW + 18},0)">${svgs[1]?.innerHTML || ''}</g>`;
      return wrap;
    },
    getMeta: () => ({
      title: `Q2 (Fig. 2.3): Kornblith PC-Band Decomposition & Top-k PC Removal (${kbPair})`,
      subtitle: 'Exact zero-fit CKA eigen-decomposition + held-out residual removal',
      n_test: '40-83',
      seeds: 'Zero-fit / 1-seed paired',
      chance: '50% FOSCTTM',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

// ---------- Chapter 3 (Fig. 3.3): Scene vs. Event Paired-Retrieval Decomposition (GH vs. EPIC, All 5 Audio Encoders) ----------
function renderSceneVsEvent(ctx) {
  const host = document.getElementById('scene-event-mount');
  if (!host) return;
  const ta = ctx.environmentAudit?.test_a_scene_vs_event;
  if (!ta?.scene_vs_event_decomposition) {
    host.innerHTML = '';
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const encs = [
    { key: 'eat->vjepa', label: 'EAT-base (SSL)' },
    { key: 'sslam->vjepa', label: 'SSLAM (SSL)' },
    { key: 'eat_large->vjepa', label: 'EAT-Large (SSL)' },
    { key: 'dasheng_tokenizer->vjepa', label: 'DashengTok (LLM)' },
    { key: 'clap->vjepa', label: 'CLAP (Sup)' },
  ];

  const dir = ctx.direction === 'y_to_x' ? 'y_to_x' : 'x_to_y';
  function buildCohortPanelSvg(dsId, title, badgeText, badgeCol) {
    const dsObj = ta.scene_vs_event_decomposition[dsId] || {};
    const W = 440, L = 122, R = 22, T = 40, rowH = 42, B = 32;
    const H = T + encs.length * rowH + B;
    const sx = (v) => L + (Math.max(0, Math.min(0.68, v)) / 0.68) * (W - L - R);

    const grid = [0, 0.2, 0.4, 0.5, 0.6].map((t) =>
      `<line x1="${sx(t).toFixed(1)}" y1="${T - 6}" x2="${sx(t).toFixed(1)}" y2="${H - B}" stroke="${t === 0.5 ? C.ink : C.grid}" ${t === 0.5 ? 'stroke-width="1.4" stroke-dasharray="3 2"' : ''}/>
       <text x="${sx(t).toFixed(1)}" y="${H - 13}" text-anchor="middle" font-size="9.5" fill="${t === 0.5 ? C.ink : C.subtle}">${Math.round(100 * t)}%</text>`
    ).join('');

    const marks = encs.map((e, i) => {
      const rec = dsObj[e.key]?.[dir];
      if (!rec) return '';
      const y = T + i * rowH + rowH / 2;
      const oV = fin(rec.foscttm_other_recording);
      const oCi = rec.foscttm_other_recording_ci95 || [];
      const wV = fin(rec.foscttm_within_recording);
      const wCi = rec.foscttm_within_recording_ci95 || [];
      const opV = fin(rec.foscttm_other_participant);
      const clears = wCi.length === 2 && wCi[1] < 0.5;
      const wCol = clears ? C.primary : C.alert;

      return `
        <text x="${L - 8}" y="${y + 3}" text-anchor="end" font-size="10.5" font-weight="600" fill="${C.ink}">${esc(e.label)}</text>
        <line x1="${L}" y1="${y}" x2="${W - R}" y2="${y}" stroke="${C.grid}" stroke-width="0.9"/>
        ${oV != null && wV != null ? `<line x1="${sx(oV).toFixed(1)}" y1="${y}" x2="${sx(wV).toFixed(1)}" y2="${y}" stroke="${C.rule}" stroke-width="2.2"/>` : ''}
        ${oCi.length === 2 ? `<line x1="${sx(oCi[0]).toFixed(1)}" y1="${y - 6}" x2="${sx(oCi[1]).toFixed(1)}" y2="${y - 6}" stroke="${C.paired}" stroke-width="3.5" stroke-opacity="0.32" stroke-linecap="round"/>` : ''}
        ${oV != null ? `<circle cx="${sx(oV).toFixed(1)}" cy="${y - 6}" r="4.3" fill="${C.paired}" stroke="#fff" stroke-width="1"><title>${esc(`${title} ${e.label} other-recording FOSCTTM: ${(100 * oV).toFixed(1)}% [${(100 * (oCi[0] ?? 0)).toFixed(1)}–${(100 * (oCi[1] ?? 0)).toFixed(1)}%]`)}</title></circle>` : ''}
        ${opV != null ? `<polygon points="${sx(opV)},${y - 10} ${sx(opV) + 4},${y - 6} ${sx(opV)},${y - 2} ${sx(opV) - 4},${y - 6}" fill="${C.accent}" stroke="#fff" stroke-width="0.8"><title>EPIC other-participant FOSCTTM (excluding same kitchen): ${(100 * opV).toFixed(1)}%</title></polygon>` : ''}
        ${wCi.length === 2 ? `<line x1="${sx(wCi[0]).toFixed(1)}" y1="${y + 6}" x2="${sx(wCi[1]).toFixed(1)}" y2="${y + 6}" stroke="${wCol}" stroke-width="3.5" stroke-opacity="0.32" stroke-linecap="round"/>` : ''}
        ${wV != null ? `<rect x="${(sx(wV) - 4).toFixed(1)}" y="${(y + 2).toFixed(1)}" width="8" height="8" fill="${wCol}" stroke="#fff" stroke-width="1"><title>${esc(`${title} ${e.label} within-recording FOSCTTM: ${(100 * wV).toFixed(1)}% [${(100 * (wCi[0] ?? 0)).toFixed(1)}–${(100 * (wCi[1] ?? 0)).toFixed(1)}%]`)}</title></rect>` : ''}
      `;
    }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)} scene vs event paired FOSCTTM">
      <text x="10" y="15" font-size="11.2" font-weight="700" fill="${C.ink}">${esc(title)}</text>
      <text x="${W - 10}" y="15" text-anchor="end" font-size="10" font-weight="700" fill="${badgeCol}">${esc(badgeText)}</text>
      <circle cx="${L + 4}" cy="29" r="3.6" fill="${C.paired}"/><text x="${L + 11}" y="32" font-size="8.8" fill="${C.muted}">Other-rec</text>
      <rect x="${L + 66}" y="25.5" width="7" height="7" fill="${badgeCol}"/><text x="${L + 77}" y="32" font-size="8.8" fill="${badgeCol}">Within-rec (95% CI)</text>
      ${dsId === 'epic-kitchens' ? `<polygon points="${L + 186},25 ${L + 190},29 ${L + 186},33 ${L + 182},29" fill="${C.accent}"/><text x="${L + 194}" y="32" font-size="8.8" fill="${C.accent}">Other-participant</text>` : ''}
      ${grid}${marks}
      <text x="${(L + W - R) / 2}" y="${H - 1}" text-anchor="middle" font-size="9.2" fill="${C.subtle}">Paired Procrustes FOSCTTM ↓ (Dashed black = 50% chance)</text>
    </svg>`;
  }

  const ghSvg = buildCohortPanelSvg('greatest-hits', 'Greatest Hits (63 clips, 23 recs)', '0/5 clear within rec', C.alert);
  const epSvg = buildCohortPanelSvg('epic-kitchens', 'EPIC-Kitchens (83 clips, 37 recs)', '5/5 clear within rec', C.primary);

  const m23 = ta.matched_23_paired || {};
  const m23Items = [
    { id: 'music', name: 'MUSIC' },
    { id: 'greatest-hits', name: 'Greatest Hits' },
    { id: 'epic-kitchens', name: 'EPIC-Kitchens' },
    { id: 'ego4dsounds', name: 'Ego4D' },
  ].map((d) => {
    const val = m23[d.id]?.['eat->vjepa']?.[dir === 'y_to_x' ? 'y_to_x_mean' : 'x_to_y_mean'];
    return `<span class="badge">${esc(d.name)}: <b>${fmt(fin(val), true)}</b></span>`;
  }).join(' ');

  const csvHeaders = ['Cohort', 'Pair', 'Direction', 'Other_Rec_FOSCTTM', 'Other_Rec_CI95', 'Within_Rec_FOSCTTM', 'Within_Rec_CI95', 'Within_R1', 'Within_R1_Chance', 'Other_Participant_FOSCTTM'];
  const csvRows = ['greatest-hits', 'epic-kitchens'].flatMap((dsId) =>
    encs.map((e) => {
      const r = ta.scene_vs_event_decomposition[dsId]?.[e.key]?.[dir];
      if (!r) return null;
      return [
        dsId, e.key, dir,
        fmt(fin(r.foscttm_other_recording), true),
        r.foscttm_other_recording_ci95 ? `[${fmt(r.foscttm_other_recording_ci95[0], true)}, ${fmt(r.foscttm_other_recording_ci95[1], true)}]` : '—',
        fmt(fin(r.foscttm_within_recording), true),
        r.foscttm_within_recording_ci95 ? `[${fmt(r.foscttm_within_recording_ci95[0], true)}, ${fmt(r.foscttm_within_recording_ci95[1], true)}]` : '—',
        fmt(fin(r.within_recording_r1), true), fmt(fin(r.within_recording_r1_chance), true),
        fmt(fin(r.foscttm_other_participant), true),
      ];
    }).filter(Boolean)
  );

  host.innerHTML = `<div class="fig-card" id="fig-scene-event">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 3.3 · Scene vs. Event Paired-Retrieval Decomposition</span>
        <h3 class="fig-title">Greatest Hits (scene-level) vs. EPIC-Kitchens (event-level) paired Procrustes (${esc(dir)})</h3>
      </div>
      ${exportToolbarHtml('fig-scene-event')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-alert"><b>Greatest Hits: 0/5</b> encoders clear 50% chance within recording (scene-level)</span>
      <span class="q-chip is-teal"><b>EPIC-Kitchens: 5/5</b> clear 50% within recording (event-level · 0/65 overlaps)</span>
      <span class="q-chip is-guard">1,000 recording-cluster bootstraps · Chance <b>50%</b> · <b>1-seed</b> paired</span>
      <span class="q-chip is-warn">Comparators: <b>CLAP</b> (Audio-Language Sup.) · <b>DashengTok</b> (Audio-LLM Aligned)</span>
    </div>
    <div class="two-col-figs" style="margin-top:0">
      <div class="fig-stage">${ghSvg}</div>
      <div class="fig-stage">${epSvg}</div>
    </div>
    <div class="q-chip-strip" style="margin-top:0.65rem;margin-bottom:0">
      <span class="q-chip is-teal"><span class="q-k">Matched-23 Paired (200 draws, EAT→V-JEPA)</span></span>
      ${m23Items}
    </div>
  </div>`;

  wireExportToolbar(document.getElementById('fig-scene-event'), {
    slug: () => `ch3-scene-vs-event-${dir}`,
    getSvg: () => {
      const svgs = [...document.querySelectorAll('#fig-scene-event .fig-stage svg')];
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      wrap.setAttribute('viewBox', `0 0 900 284`);
      wrap.innerHTML = `<g>${svgs[0]?.innerHTML || ''}</g><g transform="translate(458,0)">${svgs[1]?.innerHTML || ''}</g>`;
      return wrap;
    },
    getMeta: () => ({
      title: `Q3 (Fig. 3.3): Scene vs. Event Paired-Retrieval Decomposition (${dir})`,
      subtitle: 'Greatest Hits 0/5 clear within-rec vs. EPIC-Kitchens 5/5 clear within-rec (0/65 overlaps)',
      n_test: 'GH 63 (23 recs) / EPIC 83 (37 recs)',
      seeds: '1-seed paired (1,000 cluster boot)',
      chance: '50% FOSCTTM',
      comparator: 'CLAP (Sup), DashengTok (LLM)',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

export function renderFigures(ctx) {
  renderGeometry(ctx);
  renderKornblithAndPcRemoval(ctx);
  renderCh3ControlsAndHeadlines(ctx);
  renderRotationInvarianceCallout(ctx);
  renderRetrieval(ctx);
  renderSceneVsEvent(ctx);
  renderPlatosKey(ctx);
  renderScatter(ctx);
}
