// Chapter 5 Extensions: Phase 8A (50x Real-Data Scaling on EPIC-10k, Fig. 5.4)
// and Phase 8B (Causal Raw-WAV SNR Gradient & 2x2 Room-ID Sufficiency Demo, Fig. 5.5).
import { esc, termChip } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

const C = {
  ink: '#141414',
  muted: '#5f5f5f',
  subtle: '#767676',
  rule: '#e4e4e4',
  grid: '#eef0f3',
  blue: '#0070e0',
  teal: '#00a37e',
  crimson: '#e2405a',
  orange: '#e07b12',
  violet: '#7a62f0',
  slate: '#6b7280',
};

const P8A_PAIRS = [
  { key: 'dasheng->vjepa', label: 'Dasheng-1.2B → V-JEPA (SSL, 5.16×)', short: 'Dasheng→VJ', col: C.blue },
  { key: 'clap->vjepa', label: 'CLAP → V-JEPA (Sup, 7.74×)', short: 'CLAP→VJ', col: C.crimson },
  { key: 'dasheng_tokenizer->vjepa', label: 'DashengTok → V-JEPA (LLM, 5.16×)', short: 'DashTok→VJ', col: C.violet },
  { key: 'openbeats->vjepa', label: 'OpenBEATs → V-JEPA (EPIC ref, 5.16×)', short: 'OpenBEATs→VJ', col: C.teal },
  { key: 'dinov3->qwen', label: 'DINOv3 → Qwen (4096d, 0.97×)', short: 'DINOv3→Qwen', col: C.orange },
];

const P8B_ENCS = [
  { key: 'eat_large', label: 'EAT-Large 1024d (SSL)', short: 'EAT-Large', col: C.crimson, tag: 'SSL' },
  { key: 'eat', label: 'EAT-base 768d (SSL)', short: 'EAT-base', col: C.blue, tag: 'SSL' },
  { key: 'sslam', label: 'SSLAM 768d (SSL)', short: 'SSLAM', col: C.orange, tag: 'SSL' },
  { key: 'dasheng_tokenizer', label: 'DashengTok 1280d (Qwen-LLM)', short: 'DashTok', col: C.violet, tag: 'LLM' },
  { key: 'clap', label: 'CLAP 512d (Sup Ref)', short: 'CLAP', col: C.teal, tag: 'Sup' },
];

const SNR_ORDER = ['inf', '+20', '+10', '+5', '0', '-5'];
const SNR_LABEL = { inf: '+∞', '+20': '+20', '+10': '+10', '+5': '+5', '0': '0', '-5': '-5' };
const NOISE_META = {
  epic_ambient: { label: 'EPIC Kitchen Ambient', short: 'EPIC Kitchen Ambient' },
  epic_phase_randomized: { label: 'EPIC Phase-Randomized', short: 'EPIC Phase-Randomized (spectrum-matched, 0-event)' },
  pink: { label: '1/f Pink Noise', short: '1/f Pink Noise' },
  pink_1f: { label: '1/f Pink Noise', short: '1/f Pink Noise' },
};

let p8aView = 'dj';                  // 'dj' | 'foscttm' | 'kornblith'
let p8aSplit = 'item_disjoint';      // 'item_disjoint' | 'recording_disjoint'
let p8aKernel = 'rbf04';             // 'linear' | 'rbf04' | 'rbf08'

let p8bDataset = 'greatest-hits';    // 'greatest-hits' | 'music'
let p8bNoise = 'epic_ambient';       // 'epic_ambient' | 'epic_phase_randomized' | 'pink'
let p8bRegime = 'both_noisy';        // 'both_noisy' | 'train_clean_test_noisy'
let p8bMetric = 'foscttm';           // 'foscttm' | 'foscttm_split' | 'self_cka' | 'class_top1' | 'rbf04'
let p8bArm2Snr = '+5';               // '+5' | '0'
let p8bArm2Metric = 'rbf04';         // 'linear' | 'rbf04'
let p8bArm2View = 'did';             // 'did' | 'vs_clean'

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmt2 = (v) => (fin(v) != null ? v.toFixed(2) : 'not published');
const fmt3 = (v) => (fin(v) != null ? v.toFixed(3) : 'not published');
const fmtPct = (v) => (fin(v) != null ? `${(100 * v).toFixed(1)}%` : 'not published');
const fmtSigned = (v, d = 3) => (fin(v) != null ? `${v >= 0 ? '+' : ''}${v.toFixed(d)}` : 'not published');
const fmtRange = (vals, fn) => {
  const clean = vals.filter((v) => fin(v) != null);
  if (!clean.length) return 'not published';
  return `${fn(Math.min(...clean))}–${fn(Math.max(...clean))}`;
};
const fmtSignedRange = (vals, d = 2) => {
  const clean = vals.filter((v) => fin(v) != null);
  if (!clean.length) return 'not published';
  return `${fmtSigned(Math.min(...clean), d)}..${fmtSigned(Math.max(...clean), d)}`;
};

function computeVerdictCounts(p8a) {
  const vc = p8a?.headline?.verdict_counts;
  if (vc && typeof vc === 'object') {
    return {
      identifiability_failure: fin(vc.identifiability_failure),
      recovery_succeeded: fin(vc.recovery_succeeded),
      search_failure: fin(vc.search_failure) ?? 0,
      openbeats_below45: fin(vc.by_pair?.['openbeats->vjepa']?.recovery_succeeded),
    };
  }
  const cells = p8a?.sweep_cells || [];
  if (!cells.length) return { identifiability_failure: null, recovery_succeeded: null, search_failure: null, openbeats_below45: null };
  let fail = 0, rec = 0, srch = 0, obRec = 0;
  for (const c of cells) {
    if (c.verdict === 'identifiability_failure') fail += 1;
    else if (c.verdict === 'recovery_succeeded') {
      rec += 1;
      if (c.pair === 'openbeats->vjepa') obRec += 1;
    } else if (c.verdict === 'search_failure') srch += 1;
  }
  return { identifiability_failure: fail, recovery_succeeded: rec, search_failure: srch, openbeats_below45: obRec };
}

function getDashengTokScaleShift(p8a) {
  const mono = p8a?.headline?.verdict_counts?.dasheng_tokenizer_monotonicity
    || p8a?.headline?.dasheng_tokenizer_monotonicity;
  const loF = fin(mono?.n_160_f_gw ?? mono?.n160_foscttm);
  const hiF = fin(mono?.n_3962_f_gw ?? mono?.n3962_foscttm);
  if (loF != null && hiF != null) {
    return { loN: 160, loF, hiN: 3962, hiF };
  }
  const rows = (p8a?.sweep_summary || []).filter((r) => r.pair === 'dasheng_tokenizer->vjepa' && r.view_mode === 'item_disjoint');
  const r160 = rows.find((r) => Math.round(r.requested_n_view || r.n_view_mean) === 160);
  const rMax = rows.slice().sort((a, b) => (b.n_view_mean || 0) - (a.n_view_mean || 0))[0];
  if (fin(r160?.f_gw_mean) != null && fin(rMax?.f_gw_mean) != null) {
    return { loN: Math.round(r160.n_view_mean), loF: r160.f_gw_mean, hiN: Math.round(rMax.n_view_mean), hiF: rMax.f_gw_mean };
  }
  return null;
}

// ---------- Fig. 5.4: Scaling 50x Past n/min_d on Real EPIC-10k (P8-A) ----------
function renderP8aEpic10k(ctx) {
  const host = document.getElementById('scale-p8a-mount');
  if (!host) return;
  const p8a = ctx.scaleGradient?.p8a_epic10k;
  if (!p8a) {
    host.innerHTML = '';
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const hl = p8a.headline || {};
  const eps = p8a.endpoint || [];
  const kRows = p8a.kornblith_scale || [];
  const vc = computeVerdictCounts(p8a);
  const dtShift = getDashengTokScaleShift(p8a);

  const nCells = fin(hl.n_cells) ?? (p8a.sweep_cells?.length || null);
  const nJGt = fin(hl.j_gw_gt_j_paired_count);
  const nWarmPos = fin(hl.warm_drift_positive_count);
  const djRange = Array.isArray(hl.dj_at_3962_range) && hl.dj_at_3962_range.length === 2 ? hl.dj_at_3962_range : [];
  const djStr = djRange.length === 2 ? fmtSignedRange(djRange, 2) : 'not published';

  // Event-level (within_recording) & kitchen/participant-level (other_participant) paired metrics from endpoint
  const wrVals = eps.map((e) => fin(e.scene_vs_event?.within_recording?.foscttm)).filter((v) => v != null);
  const wrR1Vals = eps.map((e) => fin(e.scene_vs_event?.within_recording?.within_r1)).filter((v) => v != null);
  const wrChance = eps.map((e) => fin(e.scene_vs_event?.within_recording?.within_r1_chance)).find((v) => v != null);
  const opVals = eps.map((e) => fin(e.scene_vs_event?.other_participant?.foscttm)).filter((v) => v != null);
  const nonPreEps = eps.filter((e) => e.pair !== 'openbeats->vjepa');
  const gwNonPreVals = nonPreEps.map((e) => fin(e.foscttm?.geowarp_mean)).filter((v) => v != null);
  const openbEp = eps.find((e) => e.pair === 'openbeats->vjepa');

  // Dynamic Kornblith RBF(0.4) stats at n=40 and n=2075 (zero hard-coded fallbacks)
  const k40 = kRows.filter((r) => r.n_test === 40).map((r) => r.rbf?.['0.4']).filter(Boolean);
  const kMaxN = kRows.length ? Math.max(...kRows.map((r) => r.n_test)) : null;
  const kMax = kMaxN != null ? kRows.filter((r) => r.n_test === kMaxN).map((r) => r.rbf?.['0.4']).filter(Boolean) : [];
  const kSeRatios = kMax.map((k) => (fin(k.part_se) != null && fin(k.rec_se) > 0 ? k.part_se / k.rec_se : null)).filter((v) => v != null);

  const isKorn = p8aView === 'kornblith';
  const isF = p8aView === 'foscttm';

  const W = 780, H = 356, left = 64, right = 24, top = 46, bot = 50;
  let svgInner = '';
  let csvHeaders = [];
  let csvRows = [];

  // Compact 2-row top legend (5 pairs, generous spacing)
  const legSvg = P8A_PAIRS.map((p, i) => {
    const colIdx = i % 3;
    const rowIdx = Math.floor(i / 3);
    const x = left + colIdx * 238;
    const y = 13 + rowIdx * 16;
    return `<circle cx="${x}" cy="${y}" r="4.2" fill="${p.col}"/><text x="${x + 9}" y="${y + 3.5}" font-size="9.3" fill="${C.ink}">${esc(p.label)}</text>`;
  }).join('');

  if (isKorn) {
    const getKObj = (r) => (p8aKernel === 'linear' ? r.linear : (p8aKernel === 'rbf04' ? r.rbf?.['0.4'] : r.rbf?.['0.8']));
    const ns = [...new Set(kRows.map((r) => r.n_test))].sort((a, b) => a - b);
    const nLo = ns.length ? ns[0] : 40;
    const nHi = ns.length ? ns[ns.length - 1] : 2075;
    const logLo = Math.log10(Math.max(30, nLo) * 0.9);
    const logHi = Math.log10(Math.max(2200, nHi) * 1.1);
    const sx = (v) => left + ((Math.log10(v) - logLo) / (logHi - logLo)) * (W - left - right);
    const sy = (v) => H - bot - Math.max(0, Math.min(1.02, v)) / 1.02 * (H - top - bot);

    const xGrid = [40, 80, 160, 320, 640, 1280, 2075].map((t) =>
      `<line x1="${sx(t).toFixed(1)}" y1="${top}" x2="${sx(t).toFixed(1)}" y2="${H - bot}" stroke="${C.grid}"/>
       <text x="${sx(t).toFixed(1)}" y="${H - bot + 16}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">${t}</text>`
    ).join('');
    const yGrid = [0, 0.25, 0.5, 0.75, 1.0].map((t) =>
      `<line x1="${left}" y1="${sy(t).toFixed(1)}" x2="${W - right}" y2="${sy(t).toFixed(1)}" stroke="${C.grid}"/>
       <text x="${left - 8}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${C.subtle}">${t.toFixed(2)}</text>`
    ).join('');

    const curves = P8A_PAIRS.map((p) => {
      const pts = kRows.filter((r) => r.pair === p.key).sort((a, b) => a.n_test - b.n_test);
      if (!pts.length) return '';
      const biasD = pts.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.n_test).toFixed(1)},${sy(getKObj(r)?.biased ?? 0).toFixed(1)}`).join(' ');
      const unbD = pts.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.n_test).toFixed(1)},${sy(getKObj(r)?.unbiased ?? 0).toFixed(1)}`).join(' ');
      const marks = pts.map((r) => {
        const ko = getKObj(r);
        if (!ko) return '';
        const x = sx(r.n_test), yb = sy(ko.biased), yu = sy(ko.unbiased);
        const ci = ko.part_ci95 || ko.rec_ci95;
        const ciSvg = ci ? `<line x1="${x.toFixed(1)}" y1="${sy(ci[0]).toFixed(1)}" x2="${x.toFixed(1)}" y2="${sy(ci[1]).toFixed(1)}" stroke="${p.col}" stroke-width="1.8" stroke-opacity="0.45"/>` : '';
        const diffVal = fin(ko.bias_gap) ?? (fin(ko.biased) != null && fin(ko.unbiased) != null ? ko.biased - ko.unbiased : null);
        return `${ciSvg}
          <circle cx="${x.toFixed(1)}" cy="${yb.toFixed(1)}" r="3.1" fill="#fff" stroke="${p.col}" stroke-width="1.5"><title>${esc(`${p.short} n=${r.n_test} Biased: ${fmt3(ko.biased)} (biased − unbiased difference: ${fmtSigned(diffVal, 3)})`)}</title></circle>
          <circle cx="${x.toFixed(1)}" cy="${yu.toFixed(1)}" r="3.8" fill="${p.col}" stroke="#fff" stroke-width="1"><title>${esc(`${p.short} n=${r.n_test} Song Unbiased: ${fmt3(ko.unbiased)} (part SE ${fmt3(ko.part_se)} vs rec SE ${fmt3(ko.rec_se)})`)}</title></circle>`;
      }).join('');
      return `<path d="${biasD}" fill="none" stroke="${p.col}" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity="0.72"/>
        <path d="${unbD}" fill="none" stroke="${p.col}" stroke-width="2.2"/>${marks}`;
    }).join('');

    svgInner = `${legSvg}${xGrid}${yGrid}
      <line x1="${left}" y1="${H - bot}" x2="${W - right}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
      <line x1="${left}" y1="${top}" x2="${left}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
      ${curves}
      <text x="${W - right - 4}" y="${top + 13}" text-anchor="end" font-size="9.2" fill="${C.muted}">Dashed hollow = Biased CKA · Solid = Song Unbiased (vertical gap = biased − unbiased difference)</text>
      <text x="${(left + W - right) / 2}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${C.ink}">Held-Out Sample Size n_test on EPIC-10k (log scale, n = 40 → ${kMaxN ?? '—'})</text>
      <text x="16" y="${(top + H - bot) / 2}" text-anchor="middle" font-size="11" fill="${C.ink}" transform="rotate(-90 16 ${(top + H - bot) / 2})">${p8aKernel === 'linear' ? 'Linear CKA' : (p8aKernel === 'rbf04' ? 'RBF(0.4) CKA' : 'RBF(0.8) CKA')}</text>`;

    csvHeaders = ['Pair', 'n_test', 'Kernel', 'Biased', 'Unbiased', 'Biased_Minus_Unbiased_Diff', 'Rec_SE', 'Part_SE'];
    csvRows = kRows.map((r) => {
      const ko = getKObj(r);
      return [r.pair, r.n_test, p8aKernel, fmt3(ko?.biased), fmt3(ko?.unbiased), fmt3(ko?.bias_gap), fmt3(ko?.rec_se), fmt3(ko?.part_se)];
    });
  } else {
    const sRows = (p8a.sweep_summary || []).filter((r) => r.view_mode === p8aSplit);
    const logLo = Math.log10(65);
    const logHi = Math.log10(4600);
    const sx = (v) => left + ((Math.log10(Math.max(10, v)) - logLo) / (logHi - logLo)) * (W - left - right);
    const yMax = isF ? 0.62 : 0.64;
    const sy = (v) => H - bot - (Math.max(0, Math.min(yMax, v)) / yMax) * (H - top - bot);

    const xGrid = [80, 160, 320, 640, 1280, 2500, 3962].map((t) =>
      `<line x1="${sx(t).toFixed(1)}" y1="${top}" x2="${sx(t).toFixed(1)}" y2="${H - bot}" stroke="${C.grid}"/>
       <text x="${sx(t).toFixed(1)}" y="${H - bot + 16}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">${t.toLocaleString()}</text>`
    ).join('');
    const yTicks = isF ? [0, 0.15, 0.30, 0.45, 0.50, 0.60] : [0, 0.15, 0.30, 0.45, 0.60];
    const yGrid = yTicks.map((t) =>
      `<line x1="${left}" y1="${sy(t).toFixed(1)}" x2="${W - right}" y2="${sy(t).toFixed(1)}" stroke="${isF && t === 0.5 ? C.ink : C.grid}" ${isF && t === 0.5 ? 'stroke-dasharray="3 2"' : ''}/>
       <text x="${left - 8}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.5" fill="${isF && t === 0.5 ? C.ink : C.subtle}">${isF ? `${Math.round(100 * t)}%` : `+${t.toFixed(2)}`}</text>`
    ).join('');

    const refLines = `
      <line x1="${sx(768).toFixed(1)}" y1="${top}" x2="${sx(768).toFixed(1)}" y2="${H - bot}" stroke="${C.slate}" stroke-opacity="0.45" stroke-dasharray="3 3"/>
      <text x="${(sx(768) + 4).toFixed(1)}" y="${top + 12}" font-size="8.8" fill="${C.muted}">n=768 (1×768)</text>
      <line x1="${sx(3840).toFixed(1)}" y1="${top}" x2="${sx(3840).toFixed(1)}" y2="${H - bot}" stroke="${C.crimson}" stroke-opacity="0.55" stroke-dasharray="3 3"/>
      <text x="${(sx(3840) - 4).toFixed(1)}" y="${top + 12}" text-anchor="end" font-size="8.8" font-weight="700" fill="${C.crimson}">n=3,840 (5×768)</text>
    `;

    // Place the dJ plateau note in clean bottom-left whitespace well below all 5 curves (never overlapping lines!)
    const djBandLo = djRange.length === 2 ? djRange[0] : 0.13;
    const djBandHi = djRange.length === 2 ? djRange[1] : 0.21;
    const floorBand = !isF
      ? `<rect x="${left}" y="${sy(djBandHi).toFixed(1)}" width="${W - left - right}" height="${Math.max(1, sy(djBandLo) - sy(djBandHi)).toFixed(1)}" fill="${C.crimson}" fill-opacity="0.08"/>
         <rect x="${left + 8}" y="${(sy(0.105)).toFixed(1)}" width="510" height="20" rx="3" fill="#ffffff" fill-opacity="0.92" stroke="${C.crimson}" stroke-opacity="0.28"/>
         <text x="${left + 15}" y="${(sy(0.105) + 13.5).toFixed(1)}" text-anchor="start" font-size="8.9" font-weight="700" fill="${C.crimson}">No flip within n/min_d ≤ 7.7 (AV) / 0.97 (VT); dJ plateaus for 2/5 pairs (${esc(djStr)} at n=3,962)</text>`
      : '';

    const curves = P8A_PAIRS.map((p) => {
      const pts = sRows.filter((r) => r.pair === p.key).sort((a, b) => a.n_view_mean - b.n_view_mean);
      if (!pts.length) return '';
      const mainD = pts.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.n_view_mean).toFixed(1)},${sy(isF ? r.f_gw_mean : r.dj_mean).toFixed(1)}`).join(' ');
      const pairedD = isF
        ? `<path d="${pts.map((r, i) => `${i === 0 ? 'M' : 'L'}${sx(r.n_view_mean).toFixed(1)},${sy(r.f_p2n_mean).toFixed(1)}`).join(' ')}" fill="none" stroke="${p.col}" stroke-width="1.5" stroke-dasharray="4 3" stroke-opacity="0.72"/>`
        : '';
      const marks = pts.map((r) => {
        const x = sx(r.n_view_mean);
        const yv = isF ? r.f_gw_mean : r.dj_mean;
        const lo = isF ? r.f_gw_min : r.dj_min;
        const hi = isF ? r.f_gw_max : r.dj_max;
        const whisk = r.n_seeds > 1 && lo != null && hi != null
          ? `<line x1="${x.toFixed(1)}" y1="${sy(lo).toFixed(1)}" x2="${x.toFixed(1)}" y2="${sy(hi).toFixed(1)}" stroke="${p.col}" stroke-width="1.8" stroke-opacity="0.65"/>`
          : '';
        const epMatch = Math.round(r.n_view_mean) >= 3900 ? eps.find((e) => e.pair === p.key) : null;
        const gwCi = epMatch?.foscttm?.geowarp_part_ci95;
        const ciTxt = Array.isArray(gwCi) ? ` [part CI ${fmtPct(gwCi[0])}–${fmtPct(gwCi[1])}]` : '';
        const tip = `${p.short} (${p8aSplit}, n_view=${Math.round(r.n_view_mean)}, n/min_d=${r.n_over_min_d.toFixed(2)}, ${r.n_seeds} seeds): dJ=${fmtSigned(r.dj_mean, 3)}, F_gw=${fmtPct(r.f_gw_mean)}${ciTxt}, F_paired=${fmtPct(r.f_p2n_mean)}, w_dF=${fmtSigned(100 * r.w_df_mean, 1)}pp`;
        return `${whisk}<circle cx="${x.toFixed(1)}" cy="${sy(yv).toFixed(1)}" r="${r.n_seeds > 1 ? 4.3 : 3.6}" fill="${p.col}" stroke="#fff" stroke-width="1.1"><title>${esc(tip)}</title></circle>`;
      }).join('');
      return `${pairedD}<path d="${mainD}" fill="none" stroke="${p.col}" stroke-width="2.2"/>${marks}`;
    }).join('');

    svgInner = `${legSvg}${floorBand}${xGrid}${yGrid}${refLines}
      <line x1="${left}" y1="${H - bot}" x2="${W - right}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
      <line x1="${left}" y1="${top}" x2="${left}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
      ${curves}
      ${isF ? `<text x="${W - right - 4}" y="${sy(0.03).toFixed(1)}" text-anchor="end" font-size="9.1" fill="${C.muted}">Solid = Unpaired GeoWarP (near chance 44%–50% non-EPIC-pretrained) · Dashed = Supervised Paired Procrustes</text>` : ''}
      <text x="${(left + W - right) / 2}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${C.ink}">Unpaired View Size n_view on Real EPIC-10k (log scale, 80 → 3,962; ${p8aSplit.replace('_', '-')})</text>
      <text x="16" y="${(top + H - bot) / 2}" text-anchor="middle" font-size="10.5" fill="${C.ink}" transform="rotate(-90 16 ${(top + H - bot) / 2})">${isF ? 'Held-Out FOSCTTM ↓ (50% = chance)' : 'Objective Excess dJ = J(W_gw) − J(W_paired)'}</text>`;

    csvHeaders = ['Pair', 'View_Mode', 'n_view', 'n_seeds', 'n_over_min_d', 'dJ_Mean', 'F_GeoWarP', 'F_Paired_2n', 'Warm_dF'];
    csvRows = sRows.map((r) => [r.pair, r.view_mode, Math.round(r.n_view_mean), r.n_seeds, r.n_over_min_d.toFixed(3), fmt3(r.dj_mean), fmtPct(r.f_gw_mean), fmtPct(r.f_p2n_mean), fmt3(r.w_df_mean)]);
  }

  const dtNote = dtShift
    ? `<code>DashengTok</code> worsens from <b>${dtShift.loF.toFixed(2)}</b> (<i>n</i>=${dtShift.loN}) to <b>${dtShift.hiF.toFixed(2)}</b> (<i>n</i>=${dtShift.hiN.toLocaleString()}) as <i>n</i> grows`
    : 'monotonicity across <i>n</i>: not published';

  const gwCiList = nonPreEps
    .map((e) => {
      const ci = e.foscttm?.geowarp_part_ci95;
      return Array.isArray(ci) ? `${P8A_PAIRS.find((p) => p.key === e.pair)?.short || e.pair}: ${fmtPct(e.foscttm?.geowarp_mean)} [${fmtPct(ci[0])}–${fmtPct(ci[1])}]` : null;
    })
    .filter(Boolean);

  const obLabel = vc.openbeats_below45 != null ? `${vc.openbeats_below45} = OpenBEATs, EPIC-pretrained` : 'OpenBEATs = EPIC-pretrained';

  host.innerHTML = `<div class="fig-card" id="fig-p8a-epic10k">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 5.4 · Scaling 50× on Real EPIC-10k (P8-A, ${nCells ?? '—'} Nested Cells + ${kRows.length} Kornblith Cells)</span>
        <h3 class="fig-title">Objective optimum ≠ correspondence map even at <i>n</i><sub>view</sub> = 3,962</h3>
      </div>
      ${exportToolbarHtml('fig-p8a-epic10k')}
    </div>

    <div class="q-chip-strip">
      <span class="q-chip is-alert"><b>${vc.identifiability_failure ?? 'not published'}/${nCells ?? '—'}</b> Objective optimum ≠ correspondence map (${termChip('dj', 'dJ')} &gt; 0)</span>
      <span class="q-chip is-warn"><b>${vc.recovery_succeeded ?? 'not published'}/${nCells ?? '—'}</b> ${termChip('foscttm', 'FOSCTTM')} &lt; 0.45 (${esc(obLabel)})</span>
      <span class="q-chip is-teal"><b>Within-Rec = Event-Level</b> (${fmtRange(wrVals, fmtPct)})</span>
      <span class="q-chip"><b>Other-Part = Kitchen-Level</b> (${fmtRange(opVals, fmtPct)})</span>
      <span class="q-chip is-guard">${termChip('n_over_min_d', 'n/min d')}: <b>5.16–7.74×</b> AV / <b>0.97×</b> VT · <b>1–3 seeds</b> · Chance <b>50%</b></span>
      <span class="q-chip">Comparators: <b>CLAP</b> (Audio-Language Sup.) · <b>DashengTok</b> (Audio-LLM Aligned)</span>
    </div>

    <div class="headline-stats" style="margin-bottom:0.85rem">
      <div class="headline-card is-accent">
        <div class="headline-label">Objective Optimum ≠ Map (P8-A)</div>
        <div class="headline-num">${vc.identifiability_failure != null && nCells != null ? `${vc.identifiability_failure} / ${nCells}` : 'not published'}</div>
        <div class="headline-sub">${vc.recovery_succeeded ?? 'not published'}/${nCells ?? '—'} FOSCTTM &lt; 0.45 (${esc(obLabel)})<br>${nJGt ?? 'not published'}/${nCells ?? '—'} <i>J</i>(<i>Ŵ</i>) &gt; <i>J</i><sub>paired</sub> (dJ = ${esc(djStr)} at 3,962)</div>
      </div>
      <div class="headline-card is-teal">
        <div class="headline-label">Event-Level Paired (Within-Rec)</div>
        <div class="headline-num">${fmtRange(wrVals, fmtPct)}</div>
        <div class="headline-sub">Unconfounded event alignment (<i>N</i> = 2,075)<br>Within-rec R@1 <b>${fmtRange(wrR1Vals, fmtPct)}</b> vs <b>${fmtPct(wrChance)}</b> chance</div>
      </div>
      <div class="headline-card" style="border-top:3px solid var(--d-crimson)">
        <div class="headline-label">Unpaired Near Chance · Kitchen-Level</div>
        <div class="headline-num">${fmtRange(gwNonPreVals, fmtPct)}</div>
        <div class="headline-sub">Near 50% chance (OpenBEATs ref: ${fmtPct(openbEp?.foscttm?.geowarp_mean)})<br>Kitchen-level paired (other-part, 25 shared): <b>${fmtRange(opVals, fmtPct)}</b></div>
      </div>
      <div class="headline-card">
        <div class="headline-label">Kornblith Biased ${termChip('rbf04', 'RBF(0.4)')} at <span style="text-transform:none">n</span>=40</div>
        <div class="headline-num">${fmtRange(k40.map((k) => k.biased), fmt2)}</div>
        <div class="headline-sub">Song unbiased ${fmtRange(k40.map((k) => k.unbiased), fmt2)} (biased − unbiased diff ${fmtSignedRange(kMax.map((k) => k.bias_gap), 2)})<br>Participant SE <b>${fmtRange(kSeRatios, (v) => `${v.toFixed(1)}×`)}</b> recording SE</div>
      </div>
    </div>

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="P8-A chart view">
        <button type="button" class="seg-btn" data-p8a-view="dj" aria-pressed="${p8aView === 'dj'}">Objective Excess (J_gw − J_paired)</button>
        <button type="button" class="seg-btn" data-p8a-view="foscttm" aria-pressed="${p8aView === 'foscttm'}">Unpaired vs. Paired FOSCTTM</button>
        <button type="button" class="seg-btn" data-p8a-view="kornblith" aria-pressed="${p8aView === 'kornblith'}">Kornblith Biased vs. Unbiased CKA</button>
      </div>
      ${!isKorn ? `<div class="seg-group" role="group" aria-label="Unpaired split mode">
        <button type="button" class="seg-btn" data-p8a-split="item_disjoint" aria-pressed="${p8aSplit === 'item_disjoint'}">Item-Disjoint Views</button>
        <button type="button" class="seg-btn" data-p8a-split="recording_disjoint" aria-pressed="${p8aSplit === 'recording_disjoint'}">Recording-Disjoint Views</button>
      </div>` : `<div class="seg-group" role="group" aria-label="Kornblith kernel">
        <button type="button" class="seg-btn" data-p8a-kern="linear" aria-pressed="${p8aKernel === 'linear'}">Linear CKA</button>
        <button type="button" class="seg-btn" data-p8a-kern="rbf04" aria-pressed="${p8aKernel === 'rbf04'}">RBF (0.4)</button>
        <button type="button" class="seg-btn" data-p8a-kern="rbf08" aria-pressed="${p8aKernel === 'rbf08'}">RBF (0.8)</button>
      </div>`}
    </div>

    <div class="fig-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="EPIC-10k 50x scaling curve and Kornblith convergence">${svgInner}</svg>
    </div>
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · Scale Falsification, Monotonicity &amp; Participant CIs</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Falsifies small-<i>n</i> thesis:</b> ${nWarmPos ?? 'not published'}/${nCells ?? '—'} positive warm-start drift (+5..+10 pp); random-start refinement also beats <i>W</i><sub>paired</sub> on <i>J</i> at <i>n</i><sub>view</sub> = 3,962; ${dtNote}.</li>
          <li><b>Ratio distinction:</b> Audio–video reaches <i>n</i>/min <i>d</i> = 5.16–7.74; 4096d <code>DINOv3 → Qwen</code> sits at <i>n</i>/min <i>d</i> = 0.97; full-batch <i>b</i> = 10,000 ≥ <i>n</i>.</li>
          <li><b>Participant CIs &amp; split note:</b> Paired <code>within_recording</code> (19%–23% R@1 vs 4.8% chance) is event-level; <code>other_participant</code> is kitchen-level (all 25 test participants overlap train).${gwCiList.length ? ` Unpaired participant 95% CIs: ${esc(gwCiList.join('; '))}.` : ''}</li>
        </ul>
      </div>
    </details>
  </div>`;

  host.querySelectorAll('[data-p8a-view]').forEach((b) => b.addEventListener('click', () => {
    p8aView = b.dataset.p8aView;
    renderP8aEpic10k(ctx);
  }));
  host.querySelectorAll('[data-p8a-split]').forEach((b) => b.addEventListener('click', () => {
    p8aSplit = b.dataset.p8aSplit;
    renderP8aEpic10k(ctx);
  }));
  host.querySelectorAll('[data-p8a-kern]').forEach((b) => b.addEventListener('click', () => {
    p8aKernel = b.dataset.p8aKern;
    renderP8aEpic10k(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-p8a-epic10k'), {
    slug: () => `ch5-fig54-epic10k-${p8aView}-${isKorn ? p8aKernel : p8aSplit}`,
    getSvg: () => document.querySelector('#fig-p8a-epic10k svg'),
    getMeta: () => ({
      title: `Q5 (Fig. 5.4): Scaling 50x on Real EPIC-10k (${p8aView})`,
      subtitle: `${vc.identifiability_failure ?? '?'}/${nCells ?? '?'} obj optimum != map; ${vc.recovery_succeeded ?? '?'}/${nCells ?? '?'} FOSCTTM<0.45 (${obLabel})`,
      n_test: '2,075 (25 participants)',
      seeds: '1-3 seeds',
      chance: '50% FOSCTTM',
      comparator: 'OpenBEATs (EPIC ref), CLAP (Sup), DashengTok (LLM)',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

// ---------- Fig. 5.5: Causal Raw-WAV SNR Gradient (Arm 1) & 2x2 Room-ID Sufficiency Demo (Arm 2) ----------
function findArm1Curves(p8b, ds, noiseKey) {
  const aliases = noiseKey === 'pink' ? ['pink', 'pink_1f'] : [noiseKey];
  return (p8b.arm1 || []).filter((c) => c.dataset === ds && aliases.includes(c.noise_type));
}

function getArm2Contrast(rec, snr, kind, metric) {
  const cObj = rec?.contrasts_vjepa?.[snr] || {};
  const isRbf = metric === 'rbf04';
  if (kind === 'rc_minus_ci') {
    return fin(cObj[isRbf ? 'delta_cka_rbf_0.4_rc_minus_ci' : 'delta_cka_linear_rc_minus_ci']);
  }
  if (kind === 'rc_minus_clean') {
    const nested = cObj.recording_consistent_minus_clean || cObj.rec_consistent_minus_clean;
    if (nested && typeof nested === 'object') {
      return fin(nested[isRbf ? 'cka_rbf_0.4' : 'cka_linear'] ?? nested[isRbf ? 'delta_cka_rbf_0.4' : 'delta_cka_linear']);
    }
    return fin(cObj[isRbf ? 'delta_cka_rbf_0.4_rc_minus_clean' : 'delta_cka_linear_rc_minus_clean']);
  }
  if (kind === 'ci_minus_clean') {
    const nested = cObj.clip_independent_minus_clean || cObj.clip_indep_minus_clean;
    if (nested && typeof nested === 'object') {
      return fin(nested[isRbf ? 'cka_rbf_0.4' : 'cka_linear'] ?? nested[isRbf ? 'delta_cka_rbf_0.4' : 'delta_cka_linear']);
    }
    return fin(cObj[isRbf ? 'delta_cka_rbf_0.4_ci_minus_clean' : 'delta_cka_linear_ci_minus_clean']);
  }
  return null;
}

function renderP8bSnrGradient(ctx) {
  const host = document.getElementById('scale-p8b-mount');
  if (!host) return;
  const p8b = ctx.scaleGradient?.p8b_snr_gradient;
  if (!p8b?.arm1?.length) {
    host.innerHTML = '';
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const hasPhaseRand = findArm1Curves(p8b, p8bDataset, 'epic_phase_randomized').length > 0;
  if (p8bNoise === 'epic_phase_randomized' && !hasPhaseRand) {
    p8bNoise = 'epic_ambient';
  }

  // Left Panel (Arm 1): Causal SNR Gradient (+∞ -> -5 dB) across all 5 audio encoders
  const arm1Curves = findArm1Curves(p8b, p8bDataset, p8bNoise);
  const extractArm1Val = (pt) => {
    if (p8bMetric === 'self_cka') return { m: fin(pt.mediator?.self_cka_mean), sd: fin(pt.mediator?.self_cka_sd) || 0 };
    if (p8bMetric === 'rbf04') return { m: fin(pt.vjepa?.geometry?.['cka_rbf_0.4_mean']), sd: fin(pt.vjepa?.geometry?.['cka_rbf_0.4_sd']) || 0 };
    const reg = pt.vjepa?.[p8bRegime];
    if (p8bMetric === 'class_top1') return { m: fin(reg?.class_top1_mean), sd: 0 };
    if (p8bMetric === 'foscttm_split') {
      return {
        m: fin(reg?.other_foscttm_mean),
        ci: Array.isArray(reg?.other_foscttm_ci95) ? reg.other_foscttm_ci95 : null,
        sd: fin(reg?.other_foscttm_sd) || 0,
        within: fin(reg?.within_foscttm_mean),
        withinCi: Array.isArray(reg?.within_foscttm_ci95) ? reg.within_foscttm_ci95 : null,
      };
    }
    return { m: fin(reg?.foscttm_xy_mean), sd: fin(reg?.foscttm_xy_sd) || 0, ci: Array.isArray(reg?.foscttm_xy_ci95) ? reg.foscttm_xy_ci95 : null };
  };

  const isF = p8bMetric === 'foscttm' || p8bMetric === 'foscttm_split';
  const isSplit = p8bMetric === 'foscttm_split';
  const lW = 470, lH = 318, lL = 52, lR = 18, lT = 44, lB = 50;
  const lSx = (idx) => lL + (idx / (SNR_ORDER.length - 1)) * (lW - lL - lR);
  const allLVals = arm1Curves.flatMap((c) => c.points.flatMap((pt) => {
    const v = extractArm1Val(pt);
    return isSplit ? [v.m, v.within] : [v.m];
  })).filter((v) => v != null);
  const yLo = isF ? 0.14 : (p8bMetric === 'rbf04' ? Math.min(0, ...allLVals) : 0);
  const rawMax = allLVals.length ? Math.max(...allLVals) : 0.7;
  const yMaxSafe = isF ? Math.max(0.56, rawMax * 1.05) : (p8bMetric === 'self_cka' ? 1.03 : Math.max(0.75, rawMax * 1.08));
  const lSy = (v) => lH - lB - ((Math.max(yLo, Math.min(yMaxSafe, v)) - yLo) / (yMaxSafe - yLo || 1)) * (lH - lT - lB);

  const lLeg = P8B_ENCS.map((e, i) => {
    const x = lL + (i % 3) * 142, y = 12 + Math.floor(i / 3) * 15;
    return `<circle cx="${x}" cy="${y}" r="3.8" fill="${e.col}"/><text x="${x + 8}" y="${y + 3.5}" font-size="9" fill="${C.ink}">${esc(e.short)} (${e.tag})</text>`;
  }).join('');

  const lYGrid = [0, 0.25, 0.5, 0.75, 1].map((frac) => yLo + frac * (yMaxSafe - yLo)).map((t) =>
    `<line x1="${lL}" y1="${lSy(t).toFixed(1)}" x2="${lW - lR}" y2="${lSy(t).toFixed(1)}" stroke="${C.grid}"/>
     <text x="${lL - 6}" y="${(lSy(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="9.3" fill="${C.subtle}">${isF || p8bMetric === 'class_top1' ? `${(100 * t).toFixed(0)}%` : t.toFixed(2)}</text>`
  ).join('');

  const lCurves = P8B_ENCS.map((e) => {
    const c = arm1Curves.find((x) => x.encoder === e.key);
    if (!c) return '';
    const pts = SNR_ORDER.map((lbl, idx) => {
      const pt = c.points.find((p) => p.snr_label === lbl);
      const val = pt ? extractArm1Val(pt) : { m: null, sd: 0 };
      return { lbl, idx, ...val };
    }).filter((p) => p.m != null);
    if (!pts.length) return '';
    const dPath = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${lSx(p.idx).toFixed(1)},${lSy(p.m).toFixed(1)}`).join(' ');
    const withinPts = isSplit ? pts.filter((p) => p.within != null) : [];
    const withinPath = withinPts.length
      ? `<path d="${withinPts.map((p, i) => `${i === 0 ? 'M' : 'L'}${lSx(p.idx).toFixed(1)},${lSy(p.within).toFixed(1)}`).join(' ')}" fill="none" stroke="${e.col}" stroke-width="1.4" stroke-dasharray="4 3" stroke-opacity="0.72"/>`
      : '';
    const dots = pts.map((p) => {
      const x = lSx(p.idx), y = lSy(p.m);
      const wSvg = isSplit && p.ci
        ? `<line x1="${x.toFixed(1)}" y1="${lSy(p.ci[0]).toFixed(1)}" x2="${x.toFixed(1)}" y2="${lSy(p.ci[1]).toFixed(1)}" stroke="${e.col}" stroke-width="1.5" stroke-opacity="0.45"/>`
        : (p.sd > 0.002 ? `<line x1="${x.toFixed(1)}" y1="${lSy(p.m - p.sd).toFixed(1)}" x2="${x.toFixed(1)}" y2="${lSy(p.m + p.sd).toFixed(1)}" stroke="${e.col}" stroke-width="1.6" stroke-opacity="0.55"/>` : '');
      const tipExtra = isSplit
        ? ` | Other-Rec ${fmtPct(p.m)}${p.ci ? ` [${fmtPct(p.ci[0])}–${fmtPct(p.ci[1])}]` : ''} vs Within-Rec ${fmtPct(p.within)}${p.withinCi ? ` [${fmtPct(p.withinCi[0])}–${fmtPct(p.withinCi[1])}]` : ''}`
        : `: ${isF || p8bMetric === 'class_top1' ? fmtPct(p.m) : fmt3(p.m)}`;
      const wDot = isSplit && p.within != null
        ? `<circle cx="${x.toFixed(1)}" cy="${lSy(p.within).toFixed(1)}" r="2.7" fill="#fff" stroke="${e.col}" stroke-width="1.3"><title>${esc(`${e.label} @ ${SNR_LABEL[p.lbl]} dB Within-Rec: ${fmtPct(p.within)}`)}</title></circle>`
        : '';
      return `${wSvg}${wDot}<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="${e.col}" stroke="#fff" stroke-width="1"><title>${esc(`${e.label} @ ${SNR_LABEL[p.lbl]} dB${tipExtra}`)}</title></circle>`;
    }).join('');
    return `${withinPath}<path d="${dPath}" fill="none" stroke="${e.col}" stroke-width="2.1"/>${dots}`;
  }).join('');

  const leftSvg = `<svg viewBox="0 0 ${lW} ${lH}" role="img" aria-label="Arm 1 causal raw-WAV SNR gradient">
    ${lLeg}${lYGrid}
    ${isF && 0.5 <= yMaxSafe ? `<line x1="${lL}" y1="${lSy(0.5).toFixed(1)}" x2="${lW - lR}" y2="${lSy(0.5).toFixed(1)}" stroke="${C.ink}" stroke-dasharray="3 2"/>` : ''}
    <line x1="${lL}" y1="${lH - lB}" x2="${lW - lR}" y2="${lH - lB}" stroke="${C.ink}" stroke-width="1.1"/>
    <line x1="${lL}" y1="${lT}" x2="${lL}" y2="${lH - lB}" stroke="${C.ink}" stroke-width="1.1"/>
    ${SNR_ORDER.map((lbl, idx) => `<text x="${lSx(idx).toFixed(1)}" y="${lH - lB + 16}" text-anchor="middle" font-size="9.5" fill="${C.muted}">${SNR_LABEL[lbl]}</text>`).join('')}
    ${lCurves}
    ${isSplit ? `<text x="${lW - lR}" y="${lH - lB - 5}" text-anchor="end" font-size="8.4" fill="${C.muted}">Solid = Other-Rec (cross-scene) · Dashed = Within-Rec (same-scene)</text>` : ''}
    <text x="${(lL + lW - lR) / 2}" y="${lH - 8}" text-anchor="middle" font-size="9.5" fill="${C.ink}">Causal Raw-WAV SNR (dB) — ${esc(NOISE_META[p8bNoise]?.label || p8bNoise)} (${p8bDataset === 'greatest-hits' ? 'GH' : 'MUSIC'})</text>
  </svg>`;

  // Right Panel (Arm 2): Causal Sufficiency Demonstration of the Room-ID CKA Trap
  const rW = 436, rL = 86, rR = 72, rT = 42, rRowH = 48, rB = 34;
  const rH = rT + P8B_ENCS.length * rRowH + rB;
  const isRbfDid = p8bArm2Metric === 'rbf04';
  const didKey = isRbfDid ? 'did_gh_minus_music__delta_cka_rbf_0.4_rc_minus_ci' : 'did_gh_minus_music__delta_cka_linear_rc_minus_ci';

  const arm2Rows = P8B_ENCS.map((e) => {
    const ghRec = (p8b.arm2 || []).find((x) => x.dataset === 'greatest-hits' && x.encoder === e.key);
    const muRec = (p8b.arm2 || []).find((x) => x.dataset === 'music' && x.encoder === e.key);
    const ghVal = getArm2Contrast(ghRec, p8bArm2Snr, 'rc_minus_ci', p8bArm2Metric);
    const muVal = getArm2Contrast(muRec, p8bArm2Snr, 'rc_minus_ci', p8bArm2Metric);
    const didVal = fin(p8b.arm2_did?.[e.key]?.[p8bArm2Snr]?.[didKey]) ?? (ghVal != null && muVal != null ? ghVal - muVal : null);
    const rcClean = getArm2Contrast(ghRec, p8bArm2Snr, 'rc_minus_clean', p8bArm2Metric);
    const ciClean = getArm2Contrast(ghRec, p8bArm2Snr, 'ci_minus_clean', p8bArm2Metric);
    const winF = fin(ghRec?.contrasts_vjepa?.[p8bArm2Snr]?.delta_within_rec_foscttm_both_noisy);
    const distinctOff = ghRec?.modes?.recording_consistent?.bed_audit?.distinct_offset_per_clip ?? ghRec?.bed_audit?.distinct_offset_per_clip ?? null;
    const maxColl = fin(ghRec?.modes?.recording_consistent?.bed_audit?.max_within_rec_offset_collisions);
    return { ...e, ghVal, muVal, didVal, rcClean, ciClean, winF, distinctOff, maxColl };
  });

  const hasCleanContrasts = arm2Rows.some((r) => r.rcClean != null || r.ciClean != null);
  const allDistinctOffsets = arm2Rows.every((r) => r.distinctOff === true);
  const zeroCollisions = arm2Rows.every((r) => r.maxColl === 0);
  let rightSvg = '';

  if (p8bArm2View === 'vs_clean') {
    if (!hasCleanContrasts) {
      rightSvg = `<svg viewBox="0 0 ${rW} ${rH}" role="img" aria-label="Arm 2 clean contrasts status">
        <rect x="16" y="${rH / 2 - 32}" width="${rW - 32}" height="64" rx="6" fill="#f5f6f8" stroke="${C.rule}"/>
        <text x="${rW / 2}" y="${rH / 2 - 6}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${C.ink}">Separate vs.-Clean Contrasts: not published yet</text>
        <text x="${rW / 2}" y="${rH / 2 + 12}" text-anchor="middle" font-size="9.2" fill="${C.muted}">Awaiting Phase 8.5 Arm 2 distinct-offset rerun (rec_consistent − clean &amp; clip_indep − clean)</text>
      </svg>`;
    } else {
      const vals = arm2Rows.flatMap((r) => [r.rcClean, r.ciClean]).filter((v) => v != null);
      const loV = Math.min(-0.12, ...vals.map((v) => v * 1.12));
      const hiV = Math.max(0.04, ...vals.map((v) => v * 1.12));
      const cSx = (v) => rL + ((Math.max(loV, Math.min(hiV, v)) - loV) / (hiV - loV || 1)) * (rW - rL - rR);
      const x0 = cSx(0);
      const cTicks = [loV, loV * 0.66, loV * 0.33, 0, ...(hiV > 0.08 ? [hiV] : [])];
      const cGrid = cTicks.map((t) =>
        `<line x1="${cSx(t).toFixed(1)}" y1="${rT - 4}" x2="${cSx(t).toFixed(1)}" y2="${rH - rB}" stroke="${Math.abs(t) < 1e-6 ? C.ink : C.grid}" stroke-width="${Math.abs(t) < 1e-6 ? 1.1 : 1}"/>
         <text x="${cSx(t).toFixed(1)}" y="${rH - 13}" text-anchor="middle" font-size="9.1" fill="${C.subtle}">${t >= 0 ? '+' : ''}${t.toFixed(2)}</text>`
      ).join('');
      const cMarks = arm2Rows.map((r, i) => {
        const y = rT + i * rRowH + 8;
        const bar = (val, yOff, h, fill, title) => {
          if (val == null) return '';
          const xA = Math.min(x0, cSx(val));
          const w = Math.max(2, Math.abs(cSx(val) - x0));
          return `<rect x="${xA.toFixed(1)}" y="${y + yOff}" width="${w.toFixed(1)}" height="${h}" rx="2" fill="${fill}"><title>${esc(title)}</title></rect>`;
        };
        return `
          <text x="${rL - 7}" y="${y + 13}" text-anchor="end" font-size="10.2" font-weight="700" fill="${C.ink}">${esc(r.short)}</text>
          <text x="${rL - 7}" y="${y + 25}" text-anchor="end" font-size="8.6" fill="${C.subtle}">${esc(r.tag)}</text>
          ${bar(r.rcClean, 0, 13, C.crimson, `${r.label} GH (rec_consistent − clean) at ${p8bArm2Snr} dB: ${fmtSigned(r.rcClean, 3)}`)}
          ${bar(r.ciClean, 16, 11, C.blue, `${r.label} GH (clip_independent − clean) at ${p8bArm2Snr} dB: ${fmtSigned(r.ciClean, 3)}`)}
          <text x="${rW - 5}" y="${y + 12}" text-anchor="end" font-size="9.1" font-weight="700" fill="${C.crimson}">rc ${fmtSigned(r.rcClean, 2)}</text>
          <text x="${rW - 5}" y="${y + 24}" text-anchor="end" font-size="8.8" fill="${C.blue}">ci ${fmtSigned(r.ciClean, 2)}</text>
        `;
      }).join('');
      rightSvg = `<svg viewBox="0 0 ${rW} ${rH}" role="img" aria-label="Arm 2 recording-consistent vs clip-independent against clean">
        <rect x="8" y="9" width="9" height="9" rx="1.5" fill="${C.crimson}"/><text x="21" y="17" font-size="9.0" fill="${C.ink}">Rec-consistent − clean (shielding)</text>
        <rect x="206" y="9" width="9" height="9" rx="1.5" fill="${C.blue}"/><text x="219" y="17" font-size="9.0" fill="${C.ink}">Clip-indep − clean (erasure)</text>
        ${cGrid}${cMarks}
        <text x="${(rL + rW - rR) / 2}" y="${rH - 1}" text-anchor="middle" font-size="9.1" fill="${C.subtle}">GH Δ${isRbfDid ? 'RBF(0.4)' : 'Linear'} CKA vs. Clean at ${p8bArm2Snr} dB (${allDistinctOffsets ? 'distinct offsets, 0 collisions' : 'Arm 2'})</text>
      </svg>`;
    }
  } else {
    const rMax = Math.max(isRbfDid ? 0.80 : 0.44, ...arm2Rows.map((r) => Math.max(Math.abs(r.ghVal ?? 0), Math.abs(r.muVal ?? 0)) * 1.12));
    const rSx = (v) => rL + (Math.max(0, Math.min(rMax, v)) / rMax) * (rW - rL - rR);
    const nDidPos = arm2Rows.filter((r) => r.didVal != null && r.didVal > 0).length;

    const rGrid = [0, rMax * 0.25, rMax * 0.5, rMax * 0.75, rMax].map((t) =>
      `<line x1="${rSx(t).toFixed(1)}" y1="${rT - 4}" x2="${rSx(t).toFixed(1)}" y2="${rH - rB}" stroke="${C.grid}"/>
       <text x="${rSx(t).toFixed(1)}" y="${rH - 13}" text-anchor="middle" font-size="9.3" fill="${C.subtle}">+${t.toFixed(2)}</text>`
    ).join('');

    const rMarks = arm2Rows.map((r, i) => {
      const y = rT + i * rRowH + 8;
      const wGh = r.ghVal != null ? Math.max(2, rSx(Math.max(0, r.ghVal)) - rL) : 0;
      const wMu = r.muVal != null ? Math.max(2, rSx(Math.max(0, r.muVal)) - rL) : 0;
      const cleanTip = r.rcClean != null || r.ciClean != null ? ` | rc−clean ${fmtSigned(r.rcClean, 3)}, ci−clean ${fmtSigned(r.ciClean, 3)}` : '';
      return `
        <text x="${rL - 7}" y="${y + 13}" text-anchor="end" font-size="10.2" font-weight="700" fill="${C.ink}">${esc(r.short)}</text>
        <text x="${rL - 7}" y="${y + 25}" text-anchor="end" font-size="8.6" fill="${C.subtle}">${esc(r.tag)}</text>
        <rect x="${rL}" y="${y}" width="${wGh.toFixed(1)}" height="13" rx="2" fill="${C.crimson}"><title>${esc(`${r.label} GH ΔCKA (rec-consistent − clip-indep) at ${p8bArm2Snr} dB: ${fmtSigned(r.ghVal, 3)}${cleanTip}`)}</title></rect>
        <rect x="${rL}" y="${y + 16}" width="${wMu.toFixed(1)}" height="11" rx="2" fill="${C.slate}" fill-opacity="0.55"><title>${esc(`${r.label} MUSIC negative-control ΔCKA at ${p8bArm2Snr} dB: ${fmtSigned(r.muVal, 3)}`)}</title></rect>
        <text x="${rW - 6}" y="${y + 12}" text-anchor="end" font-size="9.6" font-weight="700" fill="${C.crimson}">DiD ${fmtSigned(r.didVal, 3)}</text>
        <text x="${rW - 6}" y="${y + 24}" text-anchor="end" font-size="8.3" fill="${C.muted}">winF ${r.winF != null ? `${r.winF >= 0 ? '+' : ''}${(100 * r.winF).toFixed(1)}pp` : '—'}</text>
      `;
    }).join('');

    rightSvg = `<svg viewBox="0 0 ${rW} ${rH}" role="img" aria-label="Arm 2 2x2 shared-bed DiD sufficiency demonstration">
      <rect x="10" y="9" width="9" height="9" rx="1.5" fill="${C.crimson}"/><text x="23" y="17" font-size="9.2" fill="${C.ink}">GH ΔCKA (rec-consistent − clip-indep)</text>
      <rect x="218" y="9" width="9" height="9" rx="1.5" fill="${C.slate}" fill-opacity="0.55"/><text x="231" y="17" font-size="9.2" fill="${C.muted}">MUSIC neg. ctrl</text>
      <text x="${rW - 6}" y="17" text-anchor="end" font-size="9.2" font-weight="700" fill="${C.crimson}">${nDidPos}/${arm2Rows.length} DiD &gt; 0</text>
      ${rGrid}
      <line x1="${rL}" y1="${rT - 4}" x2="${rL}" y2="${rH - rB}" stroke="${C.ink}" stroke-width="1.1"/>
      ${rMarks}
      <text x="${(rL + rW - rR) / 2}" y="${rH - 1}" text-anchor="middle" font-size="9.2" fill="${C.subtle}">Arm 2 Shared-Bed Δ${isRbfDid ? 'RBF(0.4)' : 'Linear'} CKA at ${p8bArm2Snr} dB (GH − MUSIC DiD)</text>
    </svg>`;
  }

  // Live 3-step GH SNR_50% spectral-vs-temporal decomposition (epic_ambient -> epic_phase_randomized [23-rec 95% CI] -> pink)
  const ghEpicCurves = findArm1Curves(p8b, 'greatest-hits', 'epic_ambient');
  const ghPhaseCurves = findArm1Curves(p8b, 'greatest-hits', 'epic_phase_randomized');
  const ghPinkCurves = findArm1Curves(p8b, 'greatest-hits', 'pink');
  const fmtSnrPt = (obj) => {
    if (!obj) return '—';
    const v = fin(obj.snr_50_db);
    if (v != null) return `${v >= 0 ? '+' : ''}${v.toFixed(1)}`;
    if (obj.status === 'below_min_finite_snr') return '<−5';
    if (obj.status === 'above_max_finite_snr') return '>+20';
    return '—';
  };
  const hier = P8B_ENCS.map((encMeta) => {
    const h = (p8b.headline?.gh_epic_snr50_hierarchy || []).find((x) => x.encoder === encMeta.key);
    const eCur = ghEpicCurves.find((c) => c.encoder === encMeta.key)?.snr_50?.vjepa?.both_noisy;
    const pCur = ghPhaseCurves.find((c) => c.encoder === encMeta.key)?.snr_50?.vjepa?.both_noisy;
    const kCur = ghPinkCurves.find((c) => c.encoder === encMeta.key)?.snr_50?.vjepa?.both_noisy;
    const epicStr = eCur ? fmtSnrPt(eCur) : (h?.both_noisy_snr50_db != null ? `+${h.both_noisy_snr50_db.toFixed(1)}` : (h?.both_noisy_status === 'below_min_finite_snr' ? '<−5' : '—'));
    const boot = pCur?.snr50_cluster_boot_ci95?.overall;
    const ciArr = Array.isArray(boot?.ci95_db) ? boot.ci95_db : (Array.isArray(boot?.ci95_censored_db) ? boot.ci95_censored_db : null);
    const prCi = ciArr && fin(ciArr[0]) != null && fin(ciArr[1]) != null
      ? ` [${ciArr[0] >= 0 ? '+' : ''}${ciArr[0].toFixed(1)}, ${ciArr[1] >= 0 ? '+' : ''}${ciArr[1].toFixed(1)}]`
      : '';
    const threeStep = pCur
      ? `${epicStr} → ${fmtSnrPt(pCur)}${prCi} → ${fmtSnrPt(kCur)} dB`
      : `${epicStr} dB`;
    return `<span class="badge" style="border-color:${encMeta.col};color:${encMeta.col}" title="${esc(`${encMeta.label}: EPIC ambient → Phase-randomized [23-rec 95% CI] → 1/f pink`)}"><b>${esc(encMeta.short)}</b> ${esc(threeStep)}</span>`;
  }).join(' ');

  // Peak frac_above_1 & live-probed frontend clipping audit from JSON (never assert unverified zero clipping)
  const fracAboveVals = (p8b.arm1 || []).flatMap((c) => (c.points || []).map((p) => fin(p.frac_above_1))).filter((v) => v != null);
  const maxFracAbove1 = fracAboveVals.length ? Math.max(...fracAboveVals) : null;
  const fAudit = p8b.frontend_clipping_audit || p8b.headline?.frontend_clipping_audit || null;
  let fAuditDesc = 'not published';
  if (fAudit) {
    const nEncAud = fAudit.encoders ? Object.keys(fAudit.encoders).length : 5;
    const clipsUnit = fAudit.any_frontend_clips_unit_interval === false ? `0/${nEncAud} clip [−1,1]` : 'clipping detected';
    const int16 = fAudit.any_frontend_converts_int16 === false ? `0/${nEncAud} int16` : 'int16 detected';
    fAuditDesc = fAudit.summary || `${clipsUnit}, ${int16}`;
  }
  const clipAuditText = maxFracAbove1 != null
    ? `float32 unclipped mix (max frac(|x| &gt; 1.0) = ${(100 * maxFracAbove1).toFixed(2)}%; frontend audit: ${esc(fAuditDesc)})`
    : `float32 unclipped mix (<code>frac_above_1</code>: not published; frontend audit: ${esc(fAuditDesc)})`;

  const csvHeaders = ['Arm', 'Dataset', 'Encoder', 'Noise/SNR', 'Metric', 'Value'];
  const csvRows = [
    ...arm1Curves.flatMap((c) => c.points.map((pt) => {
      const v = extractArm1Val(pt);
      return ['Arm1', c.dataset, c.encoder, `${c.noise_type}@${pt.snr_label}`, `${p8bRegime}:${p8bMetric}`, fmt3(v.m)];
    })),
    ...arm2Rows.map((r) => ['Arm2', 'GH-MUSIC', r.key, `${p8bArm2Snr}dB`, `${p8bArm2View}:${p8bArm2Metric}`, p8bArm2View === 'vs_clean' ? `${fmt3(r.rcClean)}/${fmt3(r.ciClean)}` : fmt3(r.didVal)]),
  ];

  const parityTxt = fin(p8b.headline?.parity_passed) != null && fin(p8b.headline?.parity_total) != null
    ? `${p8b.headline.parity_passed}/${p8b.headline.parity_total} +∞ dB parity gates passed`
    : 'parity gates: not published';

  host.innerHTML = `<div class="fig-card" id="fig-p8b-snr">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 5.5 · Causal Raw-WAV SNR Gradient &amp; Causal Sufficiency Demonstration of the Room-ID CKA Trap (P8-B, 5/5 Encoders)</span>
        <h3 class="fig-title">Kitchen clutter degrades SSL in 10–20 dB bracket (~50/50 spectral vs. temporal); shared beds preserve room-ID CKA (5/5)</h3>
      </div>
      ${exportToolbarHtml('fig-p8b-snr')}
    </div>

    <div class="q-chip-strip">
      <span class="q-chip is-guard"><b>Separate Datasets (Not Crossed):</b> <i>n</i> (EPIC-10k) vs. ${termChip('snr50', 'SNR_50%')} (GH/MUSIC)</span>
      <span class="q-chip is-alert">Arm 2: <b>Causal Sufficiency Demonstration</b> (5/5 DiD &gt; 0 · ${allDistinctOffsets ? 'distinct offsets, 0 collisions' : 'shared bed'})</span>
      <span class="q-chip"><b>3 CRN realizations</b> · ${esc(parityTxt)} · Chance <b>50%</b></span>
      <span class="q-chip is-warn">Comparators: <b>CLAP</b> (Audio-Language Sup.) · <b>DashengTok</b> (Audio-LLM Aligned)</span>
    </div>

    <div class="pp-callout warn" style="margin-top:0;display:flex;flex-wrap:wrap;align-items:center;gap:0.4rem 0.6rem;padding:0.55rem 0.75rem">
      <b style="font-size:12px">GH 3-Step <code>SNR_50%</code> (EPIC Ambient → Phase-Rand [23-rec 95% CI] → 1/f Pink):</b>
      <div style="display:flex;flex-wrap:wrap;gap:0.3rem 0.4rem">${hier || 'not published'}</div>
    </div>

    <div class="fig-controls">
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center">
        <div class="seg-group" role="group" aria-label="Arm 1 dataset">
          <button type="button" class="seg-btn" data-p8b-ds="greatest-hits" aria-pressed="${p8bDataset === 'greatest-hits'}">Greatest Hits</button>
          <button type="button" class="seg-btn" data-p8b-ds="music" aria-pressed="${p8bDataset === 'music'}">MUSIC</button>
        </div>
        <div class="seg-group" role="group" aria-label="Arm 1 noise bed">
          <button type="button" class="seg-btn" data-p8b-noise="epic_ambient" aria-pressed="${p8bNoise === 'epic_ambient'}">EPIC Kitchen Ambient</button>
          <button type="button" class="seg-btn" data-p8b-noise="epic_phase_randomized" aria-pressed="${p8bNoise === 'epic_phase_randomized'}" ${hasPhaseRand ? '' : 'disabled title="Spectrum-matched zero-event surrogate (GH only)"'}>EPIC Phase-Randomized</button>
          <button type="button" class="seg-btn" data-p8b-noise="pink" aria-pressed="${p8bNoise === 'pink'}">1/f Pink Noise</button>
        </div>
        <div class="seg-group" role="group" aria-label="Arm 1 fit regime">
          <button type="button" class="seg-btn" data-p8b-reg="both_noisy" aria-pressed="${p8bRegime === 'both_noisy'}">Both-Noisy</button>
          <button type="button" class="seg-btn" data-p8b-reg="train_clean_test_noisy" aria-pressed="${p8bRegime === 'train_clean_test_noisy'}">Train-Clean→Test-Noisy</button>
        </div>
        <div class="seg-group" role="group" aria-label="Arm 1 metric">
          <button type="button" class="seg-btn" data-p8b-met="foscttm" aria-pressed="${p8bMetric === 'foscttm'}">Overall FOSCTTM ↓</button>
          <button type="button" class="seg-btn" data-p8b-met="foscttm_split" aria-pressed="${p8bMetric === 'foscttm_split'}">Other-Rec vs. Within-Rec ↓</button>
          <button type="button" class="seg-btn" data-p8b-met="self_cka" aria-pressed="${p8bMetric === 'self_cka'}">Self-CKA ↑</button>
          <button type="button" class="seg-btn" data-p8b-met="class_top1" aria-pressed="${p8bMetric === 'class_top1'}">Class Top-1 ↑</button>
          <button type="button" class="seg-btn" data-p8b-met="rbf04" aria-pressed="${p8bMetric === 'rbf04'}">RBF(0.4) CKA</button>
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.45rem;align-items:center">
        <span style="font-size:11.5px;font-weight:700;color:var(--muted)">Arm 2:</span>
        <div class="seg-group" role="group" aria-label="Arm 2 view">
          <button type="button" class="seg-btn" data-p8b-a2view="did" aria-pressed="${p8bArm2View === 'did'}">GH − MUSIC DiD</button>
          <button type="button" class="seg-btn" data-p8b-a2view="vs_clean" aria-pressed="${p8bArm2View === 'vs_clean'}">vs. Clean (Shield vs. Erase)</button>
        </div>
        <div class="seg-group" role="group" aria-label="Arm 2 SNR">
          <button type="button" class="seg-btn" data-p8b-a2snr="+5" aria-pressed="${p8bArm2Snr === '+5'}">+5 dB</button>
          <button type="button" class="seg-btn" data-p8b-a2snr="0" aria-pressed="${p8bArm2Snr === '0'}">0 dB</button>
        </div>
        <div class="seg-group" role="group" aria-label="Arm 2 metric">
          <button type="button" class="seg-btn" data-p8b-a2met="linear" aria-pressed="${p8bArm2Metric === 'linear'}">Linear CKA</button>
          <button type="button" class="seg-btn" data-p8b-a2met="rbf04" aria-pressed="${p8bArm2Metric === 'rbf04'}">RBF(0.4) CKA</button>
        </div>
      </div>
    </div>

    <div class="id-split">
      <div class="fig-stage">${leftSvg}</div>
      <div class="fig-stage">${rightSvg}</div>
    </div>

    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · Raw-WAV Mixing Audit, 50/50 Spectral–Temporal Split &amp; Arm 2 Shielding Mechanism</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Raw-WAV mixing:</b> ${p8b.headline?.n_ambient_beds ?? '—'} outside-cohort EPIC beds (${clipAuditText}); video, text, and splits stay bit-identical.</li>
          <li><b>Spectral vs. temporal split:</b> Unimodal SSL encoders cluster in 10–20 dB under overlapping 23-recording CIs; spectrum-matched <code>epic_phase_randomized</code> sits halfway between <code>1/f pink</code> and real <code>epic_ambient</code>.</li>
          <li><b>Arm 2 mechanism:</b> Toggle <b>vs. Clean (Shield vs. Erase)</b>: <code>recording_consistent − clean</code> is negative on every encoder while <code>clip_independent − clean</code> drops much steeper on GH than MUSIC—proving room-ID shielding relative to clip-independent erasure rather than a boost above clean.</li>
          <li><b>Scope:</b> Sample size <i>n</i> (EPIC-10k) and raw-WAV SNR (GH/MUSIC) are manipulated on separate datasets—no crossed <i>n × SNR</i> claim.</li>
        </ul>
      </div>
    </details>
  </div>`;

  host.querySelectorAll('[data-p8b-ds]').forEach((b) => b.addEventListener('click', () => { p8bDataset = b.dataset.p8bDs; renderP8bSnrGradient(ctx); }));
  host.querySelectorAll('[data-p8b-noise]').forEach((b) => b.addEventListener('click', () => { if (!b.disabled) { p8bNoise = b.dataset.p8bNoise; renderP8bSnrGradient(ctx); } }));
  host.querySelectorAll('[data-p8b-reg]').forEach((b) => b.addEventListener('click', () => { p8bRegime = b.dataset.p8bReg; renderP8bSnrGradient(ctx); }));
  host.querySelectorAll('[data-p8b-met]').forEach((b) => b.addEventListener('click', () => { p8bMetric = b.dataset.p8bMet; renderP8bSnrGradient(ctx); }));
  host.querySelectorAll('[data-p8b-a2view]').forEach((b) => b.addEventListener('click', () => { p8bArm2View = b.dataset.p8bA2view; renderP8bSnrGradient(ctx); }));
  host.querySelectorAll('[data-p8b-a2snr]').forEach((b) => b.addEventListener('click', () => { p8bArm2Snr = b.dataset.p8bA2snr; renderP8bSnrGradient(ctx); }));
  host.querySelectorAll('[data-p8b-a2met]').forEach((b) => b.addEventListener('click', () => { p8bArm2Metric = b.dataset.p8bA2met; renderP8bSnrGradient(ctx); }));

  wireExportToolbar(document.getElementById('fig-p8b-snr'), {
    slug: () => `ch5-fig55-snr-gradient-${p8bDataset}-${p8bNoise}-${p8bMetric}`,
    getSvg: () => {
      const svgs = [...document.querySelectorAll('#fig-p8b-snr .fig-stage svg')];
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      wrap.setAttribute('viewBox', `0 0 ${lW + rW + 18} ${Math.max(lH, rH)}`);
      wrap.innerHTML = `<g>${svgs[0]?.innerHTML || ''}</g><g transform="translate(${lW + 18},0)">${svgs[1]?.innerHTML || ''}</g>`;
      return wrap;
    },
    getMeta: () => ({
      title: `Q5 (Fig. 5.5): Causal Raw-WAV SNR Gradient & Room-ID Sufficiency Demo (${p8bDataset})`,
      subtitle: `${p8bNoise} · ${p8bRegime} · Separate datasets from P8-A`,
      n_test: p8bDataset === 'greatest-hits' ? '63 (23 recs)' : '50 (50 recs)',
      seeds: '3 CRN realizations',
      chance: '50% FOSCTTM',
      comparator: 'CLAP (Sup), DashengTok (LLM)',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });
  host.setAttribute('aria-busy', 'false');
}

export function renderScaleGradient(ctx) {
  renderP8aEpic10k(ctx);
  renderP8bSnrGradient(ctx);
}
