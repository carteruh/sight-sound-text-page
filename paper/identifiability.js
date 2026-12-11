// Chapter 5: Why Unpaired Rotation Fails at Small n — Identifiability Collapse (E3 + E1 + Random-Refined Null),
// Exploratory Single-Seed Gaussian Stability & Objective Gap (E2, 70 cells), E0 Variance Decomposition, & Where Prior Work Stops.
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

const D_COLORS = {
  32: '#7a62f0',
  64: '#e07b12',
  128: '#0070e0',
  768: '#e2405a',
};

let e3Subset = 'core20';             // 'seal6' | 'core20' | 'all44'
let e2Metric = 'warm_delta_foscttm'; // 'warm_delta_foscttm' | 'j_gap' | 'frobenius_drift_normalized'
let e2XAxis = 'n_over_d';            // 'n_over_d' | 'n_over_reff'
let e2Sigma = '0';                   // '0' | '0.35'

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmt3 = (v) => (fin(v) != null ? v.toFixed(3) : '—');
const fmtPct = (v) => (fin(v) != null ? `${(100 * v).toFixed(1)}%` : '—');

const DS_SHORT = {
  music: 'MUSIC',
  'greatest-hits': 'GH',
  ego4dsounds: 'Ego4D',
  'epic-kitchens': 'EPIC',
};

function shortPair(pair) {
  return String(pair || '')
    .replace('dasheng_tokenizer', 'DashTok')
    .replace('eat_large', 'EAT-L')
    .replace('sslam', 'SSLAM')
    .replace('vjepa', 'VJEPA')
    .replace('qwen', 'Qwen3')
    .replace('clap', 'CLAP')
    .replace('eat', 'EAT')
    .replace('->', '→');
}

// ---------- Fig. 5.1: E3 Identifiability Collapse (+ Random-Refined Null) & E1 Exact Isometry ----------
function renderE3AndE1(ctx) {
  const host = document.getElementById('identifiability-e3-e1');
  if (!host) return;
  const idData = ctx.identifiability;
  if (!idData?.e3_identifiability || !idData?.e1_positive_control) {
    host.innerHTML = `<div class="fig-card"><p class="pp-empty">Identifiability diagnostics (<code>../prh/identifiability.json</code>) not available.</p></div>`;
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const e3Local = idData.e3_identifiability.local_44_cells;
  const e3Sum = e3Local.summary_all_44;
  const e3Core = e3Local.summary_core_20;
  const e3Seal = idData.e3_identifiability.seal_5seed_6cells;
  const e3SealSum = e3Seal.summary;
  const e1 = idData.e1_positive_control;
  const e1Sum = e1.summary;

  let dRows = [];
  if (e3Subset === 'seal6') {
    dRows = (e3Seal.cells || []).map((r) => ({
      label: `${DS_SHORT[r.dataset] || r.dataset} · ${shortPair(r.pair)}`,
      jp: fin(r.mean_j_paired),
      jg: fin(r.mean_j_geowarp),
      jrr: null,
      jr: null,
      wdF: fin(r.mean_warm_delta_foscttm),
      verdict: `${r.j_geowarp_beats_paired_seeds}/${r.seeds_run} seeds`,
    }));
  } else {
    const src = e3Subset === 'core20'
      ? (e3Local.rows || []).filter((r) => r.is_core)
      : (e3Local.rows || []);
    dRows = src
      .map((r) => ({
        label: `${DS_SHORT[r.dataset] || r.dataset} · ${shortPair(r.pair)}`,
        jp: fin(r.j_paired),
        jg: fin(r.j_geowarp),
        jrr: fin(r.j_random_refined),
        jr: fin(r.j_random),
        wdF: fin(r.warm_delta_foscttm),
        verdict: r.verdict,
      }))
      .sort((a, b) => ((b.jg ?? 0) - (b.jp ?? 0)) - ((a.jg ?? 0) - (a.jp ?? 0)));
  }

  const rowH = e3Subset === 'all44' ? 14 : (e3Subset === 'seal6' ? 30 : 18);
  const dW = 480, dL = 132, dR = 44, dT = 42, dB = 34;
  const dH = dT + Math.max(4, dRows.length) * rowH + dB;
  const dMax = 0.92;
  const dSx = (v) => dL + (Math.max(0, Math.min(dMax, v)) / dMax) * (dW - dL - dR);

  const dGrid = [0, 0.2, 0.4, 0.6, 0.8].map((t) =>
    `<line x1="${dSx(t).toFixed(1)}" y1="${dT - 4}" x2="${dSx(t).toFixed(1)}" y2="${dH - dB}" stroke="${C.grid}"/>
     <text x="${dSx(t).toFixed(1)}" y="${dH - 14}" text-anchor="middle" font-size="9.5" fill="${C.subtle}">${t.toFixed(1)}</text>`
  ).join('');

  const dMarks = dRows.map((r, i) => {
    const y = dT + i * rowH + rowH / 2;
    const xp = r.jp != null ? dSx(r.jp) : null;
    const xg = r.jg != null ? dSx(r.jg) : null;
    const xrr = r.jrr != null ? dSx(r.jrr) : null;
    const xr = r.jr != null ? dSx(r.jr) : null;
    const fSize = e3Subset === 'all44' ? 8.4 : 9.6;
    const rad = e3Subset === 'all44' ? 3.0 : 4.0;
    return `
      <text x="${dL - 7}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="${fSize}" fill="${C.ink}">${esc(r.label)}</text>
      <line x1="${dL}" y1="${y.toFixed(1)}" x2="${dW - dR}" y2="${y.toFixed(1)}" stroke="${C.grid}" stroke-width="0.8"/>
      ${xr != null ? `<line x1="${xr.toFixed(1)}" y1="${(y - 3.5).toFixed(1)}" x2="${xr.toFixed(1)}" y2="${(y + 3.5).toFixed(1)}" stroke="${C.slate}" stroke-width="1.3"><title>Unfitted random W: J=${r.jr.toFixed(3)}</title></line>` : ''}
      ${xp != null && xg != null ? `<line x1="${xp.toFixed(1)}" y1="${y.toFixed(1)}" x2="${xg.toFixed(1)}" y2="${y.toFixed(1)}" stroke="${C.crimson}" stroke-width="1.9" stroke-opacity="0.65"/>` : ''}
      ${xrr != null ? `<polygon points="${xrr},${y - rad} ${xrr + rad},${y} ${xrr},${y + rad} ${xrr - rad},${y}" fill="${C.orange}" stroke="#fff" stroke-width="0.8"><title>${esc(r.label)} · Random-refined null J(W_rand_ref) = ${r.jrr.toFixed(3)} (at chance FOSCTTM)</title></polygon>` : ''}
      ${xp != null ? `<circle cx="${xp.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="${C.teal}" stroke="#fff" stroke-width="0.9"><title>${esc(r.label)} · Supervised paired Procrustes ref J(W_paired) = ${r.jp.toFixed(3)}</title></circle>` : ''}
      ${xg != null ? `<circle cx="${xg.toFixed(1)}" cy="${y.toFixed(1)}" r="${rad}" fill="${C.blue}" stroke="#fff" stroke-width="0.9"><title>${esc(r.label)} · GeoWarP J(W_gw) = ${r.jg.toFixed(3)} (ΔJ = +${((r.jg - (r.jp ?? 0))).toFixed(3)})</title></circle>` : ''}
      ${xp != null && xg != null ? `<text x="${(Math.max(xp, xg) + 6).toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="${e3Subset === 'all44' ? 7.8 : 8.8}" font-weight="600" fill="${C.crimson}">+${(r.jg - r.jp).toFixed(2)}</text>` : ''}
    `;
  }).join('');

  const e3Svg = `<svg viewBox="0 0 ${dW} ${dH}" role="img" aria-label="Unpaired training objective J(W_paired) vs random-refined null vs J(W_geowarp)">
    <circle cx="${dL + 4}" cy="11" r="4" fill="${C.teal}"/><text x="${dL + 12}" y="15" font-size="9.2" fill="${C.ink}">Supervised paired ref J(W_paired)</text>
    <circle cx="${dL + 178}" cy="11" r="4" fill="${C.blue}"/><text x="${dL + 186}" y="15" font-size="9.2" fill="${C.ink}">GeoWarP J(Ŵ)</text>
    <polygon points="${dL + 4},22 ${dL + 8},26 ${dL + 4},30 ${dL},26" fill="${C.orange}"/><text x="${dL + 12}" y="29" font-size="9.2" fill="${C.orange}">Random-refined null J(W_rand_ref) (42/44 &gt; paired)</text>
    ${dGrid}${dMarks}
    <text x="${(dL + dW - dR) / 2}" y="${dH - 2}" text-anchor="middle" font-size="9.3" fill="${C.subtle}">Unpaired Training Objective J(W) ↑ (44/44 GeoWarP &amp; 42/44 random-refined beat W_paired)</text>
  </svg>`;

  // Right SVG: E1 Exact Noiseless Isometry (σ=0, True Q = 0%) vs Calibrated Noise
  const e1Datasets = ['greatest-hits', 'ego4dsounds', 'music', 'epic-kitchens'];
  const e1Pairs = e1Datasets.map((did) => {
    const s0 = (e1.rows || []).find((r) => r.dataset === did && r.arm === 'exact_isometry_sigma0');
    const cal = (e1.rows || []).find((r) => r.dataset === did && r.arm === 'noise_calibrated_sigma');
    return { did, name: DS_SHORT[did] || did, nView: s0?.n_view ?? cal?.n_view, s0, cal };
  }).filter((p) => p.s0 || p.cal);

  const eW = 430, eL = 86, eR = 64, eT = 36, eRowH = 58, eB = 34;
  const eH = eT + e1Pairs.length * eRowH + eB;
  const eMax = 0.80;
  const eSx = (v) => eL + (Math.max(0, Math.min(eMax, v)) / eMax) * (eW - eL - eR);

  const eGrid = [0, 0.25, 0.5, 0.75].map((t) =>
    `<line x1="${eSx(t).toFixed(1)}" y1="${eT - 4}" x2="${eSx(t).toFixed(1)}" y2="${eH - eB}" stroke="${t === 0.5 ? C.ink : C.grid}" ${t === 0.5 ? 'stroke-dasharray="3 2"' : ''}/>
     <text x="${eSx(t).toFixed(1)}" y="${eH - 14}" text-anchor="middle" font-size="9.5" fill="${t === 0.5 ? C.ink : C.subtle}">${Math.round(100 * t)}%</text>`
  ).join('');
  const okX = eSx(0.05).toFixed(1);

  const eMarks = e1Pairs.map((p, i) => {
    const y = eT + i * eRowH + 8;
    const f0 = fin(p.s0?.geowarp_foscttm);
    const fc = fin(p.cal?.geowarp_foscttm);
    const jGap0 = fin(p.s0?.j_gap);
    return `
      <text x="${eL - 8}" y="${y + 13}" text-anchor="end" font-size="11" font-weight="700" fill="${C.ink}">${esc(p.name)}</text>
      <text x="${eL - 8}" y="${y + 26}" text-anchor="end" font-size="9" fill="${C.subtle}">n_view=${p.nView}</text>
      ${f0 != null ? `<rect x="${eL}" y="${y}" width="${Math.max(2, eSx(f0) - eL).toFixed(1)}" height="14" rx="2" fill="${C.crimson}"><title>${esc(p.name)} Exact Isometry (σ=0, CKA=1.0, True Q=0.0%): GeoWarP FOSCTTM ${(100 * f0).toFixed(1)}%, J_gw−J_Q=+${jGap0?.toFixed(3)}</title></rect>
        <text x="${(eSx(f0) + 5).toFixed(1)}" y="${y + 11}" font-size="10" font-weight="700" fill="${C.crimson}">${(100 * f0).toFixed(1)}%</text>` : ''}
      ${fc != null ? `<rect x="${eL}" y="${y + 18}" width="${Math.max(2, eSx(fc) - eL).toFixed(1)}" height="14" rx="2" fill="${C.orange}" fill-opacity="0.85"><title>${esc(p.name)} Calibrated Noise (True Q ${(100 * (p.cal.true_q_foscttm || 0)).toFixed(1)}%): GeoWarP FOSCTTM ${(100 * fc).toFixed(1)}%</title></rect>
        <text x="${(eSx(fc) + 5).toFixed(1)}" y="${y + 29}" font-size="10" font-weight="600" fill="${C.orange}">${(100 * fc).toFixed(1)}%</text>` : ''}
    `;
  }).join('');

  const e1Svg = `<svg viewBox="0 0 ${eW} ${eH}" role="img" aria-label="E1 Exact Noiseless Isometry Control FOSCTTM across 4 cohorts">
    <rect x="${eL}" y="9" width="9" height="9" rx="1.5" fill="${C.crimson}"/><text x="${eL + 13}" y="17" font-size="9.3" fill="${C.ink}">Exact Isometry (σ=0, True Q=0%)</text>
    <rect x="${eL + 178}" y="9" width="9" height="9" rx="1.5" fill="${C.orange}"/><text x="${eL + 191}" y="17" font-size="9.3" fill="${C.ink}">Calibrated Noise</text>
    ${eGrid}
    <line x1="${okX}" y1="${eT - 4}" x2="${okX}" y2="${eH - eB}" stroke="${C.teal}" stroke-width="1.3" stroke-dasharray="2 2"/>
    <text x="${Number(okX) + 3}" y="${eT + 6}" font-size="8.5" font-weight="600" fill="${C.teal}">5% gate</text>
    ${eMarks}
    <text x="${(eL + eW - eR) / 2}" y="${eH - 2}" text-anchor="middle" font-size="9.2" fill="${C.subtle}">E1 Spectrum-Matched Gaussian Probes (EAT-base, 1 seed; 0/4 pass ≤5%)</text>
  </svg>`;

  const csvHeaders = ['Experiment', 'Cohort', 'Pair/Arm', 'n_view', 'J_GeoWarP', 'J_Ref', 'J_Rand_Refined', 'J_Gap', 'GeoWarP_FOSCTTM', 'Warm_dJ', 'Warm_dFOSCTTM', 'Verdict'];
  const csvRows = [
    ...(e3Local.rows || []).map((r) => ['E3_local', r.dataset, r.pair, r.n_view, fmt3(r.j_geowarp), fmt3(r.j_paired), fmt3(r.j_random_refined), fmt3(r.j_gap), fmtPct(r.foscttm_geowarp_mean), fmt3(r.warm_delta_j), fmt3(r.warm_delta_foscttm), r.verdict]),
    ...(e1.rows || []).map((r) => ['E1_control', r.dataset, r.arm, r.n_view, fmt3(r.j_geowarp), fmt3(r.j_true_q), '', fmt3(r.j_gap), fmtPct(r.geowarp_foscttm), fmt3(r.warm_delta_j), fmt3(r.warm_delta_foscttm), r.gate_verdict]),
  ];

  const rrCount = fin(e3Sum.j_random_refined_beats_paired_count);
  const rrCore = fin(e3Core?.j_random_refined_beats_paired_count);
  const idFail44 = fin(e3Sum.verdict_counts?.identifiability_failure);
  const mixed44 = fin(e3Sum.verdict_counts?.mixed_or_borderline);
  const idFail20 = fin(e3Core?.verdict_counts?.identifiability_failure);
  const meanJRand = fin(e3Sum.mean_j_random_refined);
  const meanFRand = fin(e3Sum.mean_foscttm_random_refined);

  host.innerHTML = `<div class="fig-card" id="fig-id-e3e1">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 5.1 · Objective Optimum vs. Correspondence Map (E3 + E1)</span>
        <h3 class="fig-title">GeoWarP—and refinement from random noise—beats the supervised paired reference on <i>J</i>(<i>W</i>)</h3>
      </div>
      ${exportToolbarHtml('fig-id-e3e1')}
    </div>

    <div class="q-chip-strip">
      <span class="q-chip is-alert"><b>${idFail44 ?? '—'}/${e3Sum.count}</b> Objective optimum ≠ correspondence map (${idFail20 ?? '—'}/20 core · 0 search failures)</span>
      <span class="q-chip is-accent"><b>${e3Sum.j_geowarp_beats_paired_count}/${e3Sum.count}</b> ${termChip('dj', 'dJ')} &gt; 0 · <b>${rrCount ?? '—'}/${e3Sum.count}</b> random-refined &gt; paired</span>
      <span class="q-chip is-warn">E1 Exact Isometry (σ=0): <b>${e1Sum.sigma0_regime_ok_count}/4</b> pass ≤5% (<b>1-seed</b>, EAT-base)</span>
      <span class="q-chip is-guard">SEAL <b>5-seed</b>: ${e3SealSum.j_geowarp_beats_paired_seeds_total}/${e3SealSum.total_seeds} unanimous · Chance <b>50%</b> ${termChip('foscttm', 'FOSCTTM')}</span>
    </div>

    <div class="headline-stats" style="margin-bottom:0.85rem">
      <div class="headline-card is-accent">
        <div class="headline-label">J(Ŵ) &gt; J(W_paired) · Random-Refined</div>
        <div class="headline-num">${e3Sum.j_geowarp_beats_paired_count}/${e3Sum.count} <span style="font-size:14px;color:var(--d-orange)">· ${rrCount ?? '—'}/${e3Sum.count} rand</span></div>
        <div class="headline-sub">GeoWarP <b>${e3Sum.mean_j_geowarp.toFixed(3)}</b> · Rand-ref <b>${fmt3(meanJRand)}</b> (${fmtPct(meanFRand)} chance)<br>Paired ref: <b>${e3Sum.mean_j_paired.toFixed(3)}</b> (${rrCore ?? '—'}/20 core rand &gt; paired)</div>
      </div>
      <div class="headline-card is-accent">
        <div class="headline-label">Objective Optimum ≠ Map (Pre-Reg)</div>
        <div class="headline-num">${idFail44 ?? '—'}/${e3Sum.count} <span style="font-size:14px;color:var(--muted)">(${idFail20 ?? '—'}/20 core)</span></div>
        <div class="headline-sub"><b>${mixed44 ?? '—'}/${e3Sum.count}</b> borderline · <b>0/${e3Sum.count}</b> search failures<br>SEAL 5-seed: <b>${e3SealSum.j_geowarp_beats_paired_seeds_total}/${e3SealSum.total_seeds}</b> unanimous (${e3SealSum.unanimous_identifiability_failure_cells}/${e3SealSum.cells_count} cells)</div>
      </div>
      <div class="headline-card" style="border-top:3px solid var(--d-crimson)">
        <div class="headline-label">E1 Exact Isometry (<span style="text-transform:none">σ</span>=0, True Q=0%)</div>
        <div class="headline-num">${e1Sum.sigma0_regime_ok_count}/4 <span style="font-size:14px;color:var(--muted)">pass ≤5%</span></div>
        <div class="headline-sub"><b>${e1Sum.sigma0_regime_breaks_count}/4</b> break solver · <b>${e1Sum.sigma0_borderline_count}/4</b> borderline<br><i>J</i>(<i>Ŵ</i>) &gt; <i>J</i>(<i>Q</i>) on <b>${e1Sum.sigma0_j_gw_beats_q_count}/4</b> (EAT-base, 1-seed)</div>
      </div>
      <div class="headline-card is-teal">
        <div class="headline-label">Warm-Start Held-Out Drift</div>
        <div class="headline-num">+${(100 * e3Sum.mean_warm_delta_foscttm).toFixed(1)} pp</div>
        <div class="headline-sub">Refining from <i>W</i><sub>paired</sub> worsens FOSCTTM while <i>J</i> rises (+${e3Sum.mean_warm_delta_j.toFixed(3)})<br>Calibrated E1 from <i>Q</i>: <b>+${(100 * e1Sum.calibrated_warm_delta_foscttm_range[0]).toFixed(1)}..+${(100 * e1Sum.calibrated_warm_delta_foscttm_range[1]).toFixed(1)} pp</b></div>
      </div>
    </div>

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="E3 cell subset">
        <button type="button" class="seg-btn" data-e3-sub="core20" aria-pressed="${e3Subset === 'core20'}">20 Core Unimodal Cells</button>
        <button type="button" class="seg-btn" data-e3-sub="seal6" aria-pressed="${e3Subset === 'seal6'}">6 SEAL 5-Seed Cells (30 fits)</button>
        <button type="button" class="seg-btn" data-e3-sub="all44" aria-pressed="${e3Subset === 'all44'}">All 44 Real Cells</button>
      </div>
      <span class="badge">Warm-start drift (w_dF &gt; 0) + random-refined null</span>
    </div>

    <div class="id-split">
      <div class="fig-stage">${e3Svg}</div>
      <div class="fig-stage">${e1Svg}</div>
    </div>
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · E3 Objective Comparison &amp; E1 Synthetic Isometry Control</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Left (E3):</b> Evaluates GeoWarP's unpaired objective <i>J</i>(<i>W</i>) at supervised <i>W</i><sub>paired</sub>, random-start refined <i>W</i><sub>rand_ref</sub>, and full GeoWarP <i>Ŵ</i>.</li>
          <li><b>Right (E1):</b> Exact synthetic <i>Y = XQ</i> (spectrum-matched Gaussian probes, EAT-base, 1 seed, single true <i>Q</i>); even at σ = 0 (CKA = 1.0, true <i>Q</i> = 0% FOSCTTM), 0/4 pass ≤5%.</li>
        </ul>
      </div>
    </details>
  </div>`;

  host.querySelectorAll('[data-e3-sub]').forEach((b) => b.addEventListener('click', () => {
    e3Subset = b.dataset.e3Sub;
    renderE3AndE1(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-id-e3e1'), {
    slug: () => `ch5-identifiability-e3-e1-${e3Subset}`,
    getSvg: () => {
      const svgs = [...document.querySelectorAll('#fig-id-e3e1 .fig-stage svg')];
      const wrap = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      const hMax = Math.max(dH, eH);
      wrap.setAttribute('viewBox', `0 0 ${dW + eW + 18} ${hMax}`);
      wrap.innerHTML = `<g>${svgs[0]?.innerHTML || ''}</g><g transform="translate(${dW + 18},0)">${svgs[1]?.innerHTML || ''}</g>`;
      return wrap;
    },
    getMeta: () => ({
      title: 'Q5 (Fig. 5.1): Objective Optimum != Correspondence Map (E3 + E1)',
      subtitle: '44/44 J(W_gw)>J(W_paired), 42/44 rand-ref>paired, 37/44 obj optimum!=map; 0/4 E1 pass <=5%',
      n_test: '40-83 (core 4 cohorts)',
      seeds: '1-seed (44 cells) / 5-seed SEAL (30 fits)',
      chance: '50% FOSCTTM',
      comparator: 'CLAP & DashengTok separated in all44',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });

  host.setAttribute('aria-busy', 'false');
}

// ---------- Fig. 5.2: Exploratory Single-Seed Gaussian Stability & Objective Gap (E2, 70 cells) ----------
function renderE2PhaseDiagram(ctx) {
  const host = document.getElementById('identifiability-e2');
  if (!host) return;
  const e2 = ctx.identifiability?.e2_phase_diagram;
  if (!e2?.cells?.length) {
    host.innerHTML = `<div class="fig-card"><p class="pp-empty">Exploratory E2 data (<code>e2_phase_diagram</code>) not available.</p></div>`;
    host.setAttribute('aria-busy', 'false');
    return;
  }

  const sigmaNum = Number(e2Sigma);
  const cells = e2.cells.filter((c) => Math.abs((c.sigma ?? 0) - sigmaNum) < 1e-6);
  const isDrift = e2Metric === 'warm_delta_foscttm';
  const isFrob = e2Metric === 'frobenius_drift_normalized';
  const isNOverD = e2XAxis === 'n_over_d';

  const getX = (c) => (isNOverD ? fin(c.n_over_d) : fin(c.n_over_reff));
  const getY = (c) => (isDrift ? fin(c.warm_delta_foscttm) : (isFrob ? fin(c.frobenius_drift_normalized) : fin(c.j_gap)));

  const markers = (e2.reference_markers || []).map((m) => ({
    ...m,
    xv: isNOverD ? fin(m.n_over_d) : fin(m.n_over_reff),
  })).filter((m) => m.xv != null && m.xv > 0);

  const seriesMap = new Map();
  for (const c of cells) {
    const k = `${c.spectrum_kind}|${c.d}`;
    if (!seriesMap.has(k)) {
      seriesMap.set(k, { key: k, kind: c.spectrum_kind, d: c.d, rEff: c.effective_rank, pts: [] });
    }
    seriesMap.get(k).pts.push(c);
  }
  const series = [...seriesMap.values()].map((s) => {
    s.pts.sort((a, b) => (getX(a) ?? 0) - (getX(b) ?? 0));
    return s;
  }).sort((a, b) => (a.kind === b.kind ? a.d - b.d : (a.kind === 'isotropic_prh_proof' ? -1 : 1)));

  const allX = [...cells.map(getX), ...markers.map((m) => m.xv)].filter((v) => v != null && v > 0);
  const allY = cells.map(getY).filter((v) => v != null);
  const logMin = Math.log10(Math.min(0.05, ...allX));
  const logMax = Math.log10(Math.max(45, ...allX) * 1.25);
  const yHi = Math.max(isDrift ? 0.45 : (isFrob ? 1.55 : 0.95), ...allY.map((v) => v * 1.08));

  const W = 780, H = 370, left = 64, right = 24, top = 44, bot = 54;
  const sx = (v) => left + ((Math.log10(Math.max(1e-3, v)) - logMin) / (logMax - logMin)) * (W - left - right);
  const sy = (v) => H - bot - (Math.max(0, Math.min(yHi, v)) / yHi) * (H - top - bot);

  const x1 = sx(1.0);
  const shadeZone = isNOverD
    ? `<rect x="${left}" y="${top}" width="${Math.max(0, Math.min(W - right, x1) - left).toFixed(1)}" height="${H - top - bot}" fill="#e2405a" fill-opacity="0.055"/>
       <line x1="${x1.toFixed(1)}" y1="${top}" x2="${x1.toFixed(1)}" y2="${H - bot}" stroke="${C.crimson}" stroke-width="1.3" stroke-dasharray="4 3"/>
       <text x="${(x1 + 5).toFixed(1)}" y="${top + 13}" font-size="9.3" font-weight="700" fill="${C.crimson}">n_view = d (rank-deficient below 1)</text>`
    : '';

  const xTicks = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 40, 100].filter((t) => Math.log10(t) >= logMin - 0.01 && Math.log10(t) <= logMax + 0.01);
  const xGrid = xTicks.map((t) =>
    `<line x1="${sx(t).toFixed(1)}" y1="${top}" x2="${sx(t).toFixed(1)}" y2="${H - bot}" stroke="${C.grid}"/>
     <text x="${sx(t).toFixed(1)}" y="${H - bot + 16}" text-anchor="middle" font-size="10" fill="${C.subtle}">${t < 1 ? t.toFixed(2) : t}</text>`
  ).join('');

  const yTicks = [0, yHi * 0.25, yHi * 0.5, yHi * 0.75, yHi];
  const yGrid = yTicks.map((t) =>
    `<line x1="${left}" y1="${sy(t).toFixed(1)}" x2="${W - right}" y2="${sy(t).toFixed(1)}" stroke="${C.grid}"/>
     <text x="${left - 8}" y="${(sy(t) + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="${C.subtle}">${isDrift ? `${(100 * t).toFixed(0)}pp` : t.toFixed(2)}</text>`
  ).join('');

  const curvesSvg = series.map((s) => {
    const col = D_COLORS[s.d] || C.blue;
    const isIso = s.kind === 'isotropic_prh_proof';
    const pathD = s.pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'}${sx(getX(p)).toFixed(1)},${sy(getY(p)).toFixed(1)}`).join(' ');
    const dots = s.pts.map((p) => {
      const cx = sx(getX(p)).toFixed(1), cy = sy(getY(p)).toFixed(1);
      const tip = `${isIso ? 'Isotropic' : 'Anisotropic EAT'} d=${s.d} (r_eff=${p.effective_rank.toFixed(1)}) · n_view=${p.n_view}: w_dF=+${(100 * p.warm_delta_foscttm).toFixed(2)}pp, J_gap=+${p.j_gap.toFixed(3)}, frob_Q=${fmt3(p.frobenius_drift_normalized)}, rand_frob=${fmt3(p.warm_random_frobenius_drift)}`;
      return isIso
        ? `<circle cx="${cx}" cy="${cy}" r="4.2" fill="${col}" stroke="#fff" stroke-width="1.1"><title>${esc(tip)}</title></circle>`
        : `<rect x="${(Number(cx) - 3.6).toFixed(1)}" y="${(Number(cy) - 3.6).toFixed(1)}" width="7.2" height="7.2" fill="#fff" stroke="${col}" stroke-width="2"><title>${esc(tip)}</title></rect>`;
    }).join('');
    return `<path d="${pathD}" fill="none" stroke="${col}" stroke-width="${isIso ? 2.2 : 1.9}" ${isIso ? '' : 'stroke-dasharray="5 3"'}/>${dots}`;
  }).join('');

  const refY = H - bot - 12;
  const refSvg = markers.map((m) => {
    const mx = sx(m.xv);
    const isRos = m.group === 'rosetta_small_n';
    const col = isRos ? C.crimson : C.teal;
    const dimNote = m.d_x && m.d_y && m.d_x !== m.d_y ? `min(d)=${m.d} (${m.d_x},${m.d_y})` : `d=${m.d}`;
    const tip = `${m.label}: n_view=${m.n_view}, ${dimNote} (n/min_d=${m.n_over_d.toFixed(3)}${m.n_over_reff ? `, n/r_eff=${m.n_over_reff.toFixed(1)}` : ''}), FOSCTTM=${(100 * m.foscttm).toFixed(1)}%`;
    return `<g>
      <line x1="${mx.toFixed(1)}" y1="${top}" x2="${mx.toFixed(1)}" y2="${H - bot}" stroke="${col}" stroke-opacity="0.22" stroke-width="1"/>
      ${isRos
        ? `<polygon points="${mx},${refY - 5} ${mx + 5},${refY} ${mx},${refY + 5} ${mx - 5},${refY}" fill="${col}" stroke="#fff" stroke-width="1"><title>${esc(tip)}</title></polygon>`
        : `<polygon points="${mx},${refY - 5.5} ${mx + 5},${refY + 4} ${mx - 5},${refY + 4}" fill="${col}" stroke="#fff" stroke-width="1"><title>${esc(tip)}</title></polygon>`}
    </g>`;
  }).join('');

  const isoDims = [32, 64, 128, 768];
  const legSvg = [
    ...isoDims.map((d, i) => `<circle cx="${left + i * 74}" cy="13" r="4" fill="${D_COLORS[d]}"/><text x="${left + i * 74 + 8}" y="17" font-size="9.5" fill="${C.ink}">Iso d=${d}</text>`),
    `<rect x="${left + 302}" y="9" width="7" height="7" fill="#fff" stroke="${C.ink}" stroke-width="1.8"/><text x="${left + 314}" y="17" font-size="9.5" fill="${C.ink}">Dashed = Real EAT (r_eff=12–18)</text>`,
    `<polygon points="${left + 516},9 ${left + 521},17 ${left + 511},17" fill="${C.teal}"/><text x="${left + 525}" y="17" font-size="9.2" fill="${C.teal}">Contact PRH (4)</text>`,
    `<polygon points="${left + 615},9 ${left + 620},13 ${left + 615},17 ${left + 610},13" fill="${C.crimson}"/><text x="${left + 624}" y="17" font-size="9.2" fill="${C.crimson}">Rosetta n≪d (3)</text>`,
  ].join('');

  const csvHeaders = ['Spectrum', 'd', 'r_eff', 'sigma', 'n_view', 'n_over_d', 'n_over_reff', 'Warm_dFOSCTTM', 'Frob_Drift_Q', 'Rand_Frob_Drift', 'J_Gap', 'GeoWarP_FOSCTTM'];
  const csvRows = e2.cells.map((c) => [
    c.spectrum_kind, c.d, c.effective_rank.toFixed(2), c.sigma, c.n_view,
    c.n_over_d.toFixed(4), c.n_over_reff.toFixed(2), c.warm_delta_foscttm.toFixed(5),
    fmt3(c.frobenius_drift_normalized), fmt3(c.warm_random_frobenius_drift),
    c.j_gap.toFixed(5), c.geowarp_foscttm.toFixed(5),
  ]);

  // Grab d=768 random-start control contrast directly from live JSON
  const d768IsoMax = e2.summary?.isotropic_stabilization_by_d?.['768'];
  const d768AnisoMax = e2.cells.find((c) => c.d === 768 && c.spectrum_kind === 'real_anisotropic_eat' && c.sigma === 0 && c.n_view === 1280);

  host.innerHTML = `<div class="fig-card" id="fig-id-e2">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 5.2 · Exploratory 1-Seed Gaussian Stability &amp; Objective Gap (E2, ${e2.summary.total_cells} Cells)</span>
        <h3 class="fig-title">Spectral isotropy vs. EAT anisotropy (with random-start &amp; Frobenius-drift controls)</h3>
      </div>
      ${exportToolbarHtml('fig-id-e2')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-warn"><b>Exploratory · 1-seed</b> synthetic Gaussian sweep</span>
      <span class="q-chip">Contact PRH ${termChip('n_over_min_d', 'n/min d')}: <b>0.09–0.21×</b> · Rosetta small-<i>n</i>: 61/768, 74/306, 84/512</span>
      <span class="q-chip">d=768 EAT Frob drift: <b>${d768AnisoMax ? d768AnisoMax.frobenius_drift_normalized.toFixed(3) : '—'}</b> (w_dF ${d768AnisoMax ? d768AnisoMax.warm_delta_foscttm.toFixed(4) : '—'})</span>
      <span class="q-chip">d=768 Iso Frob drift: <b>${d768IsoMax ? d768IsoMax.frobenius_drift_at_max_n.toFixed(3) : '—'}</b> vs rand-start <b>${d768IsoMax ? d768IsoMax.warm_random_frobenius_drift_at_max_n.toFixed(3) : '—'}</b></span>
    </div>

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="E2 y-axis metric">
        <button type="button" class="seg-btn" data-e2-metric="warm_delta_foscttm" aria-pressed="${isDrift}">Warm-Start Drift (w_dF)</button>
        <button type="button" class="seg-btn" data-e2-metric="frobenius_drift_normalized" aria-pressed="${isFrob}">Operator Frobenius Drift</button>
        <button type="button" class="seg-btn" data-e2-metric="j_gap" aria-pressed="${!isDrift && !isFrob}">Overfit Gap (J_gw − J_Q)</button>
      </div>
      <div class="seg-group" role="group" aria-label="E2 x-axis">
        <button type="button" class="seg-btn" data-e2-x="n_over_d" aria-pressed="${isNOverD}">X: n_view / min(d)</button>
        <button type="button" class="seg-btn" data-e2-x="n_over_reff" aria-pressed="${!isNOverD}">X: n_view / r_eff</button>
      </div>
      <div class="seg-group" role="group" aria-label="Noise level">
        <button type="button" class="seg-btn" data-e2-sig="0" aria-pressed="${e2Sigma === '0'}">σ = 0.00</button>
        <button type="button" class="seg-btn" data-e2-sig="0.35" aria-pressed="${e2Sigma === '0.35'}">σ = 0.35 (paired=0.0)</button>
      </div>
    </div>

    <div class="fig-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Exploratory single-seed Gaussian stability and objective gap across 70 cells">
        ${legSvg}
        ${shadeZone}
        ${xGrid}${yGrid}
        <line x1="${left}" y1="${H - bot}" x2="${W - right}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
        <line x1="${left}" y1="${top}" x2="${left}" y2="${H - bot}" stroke="${C.ink}" stroke-width="1.2"/>
        ${refSvg}
        ${curvesSvg}
        <text x="${(left + W - right) / 2}" y="${H - 12}" text-anchor="middle" font-size="11" fill="${C.ink}">${isNOverD ? 'Sample-to-Dimension Ratio n_view / min(d_x, d_y) (log scale)' : 'Sample-to-Effective-Rank Ratio n_view / r_eff (log scale)'}</text>
        <text x="16" y="${(top + H - bot) / 2}" text-anchor="middle" font-size="11" fill="${C.ink}" transform="rotate(-90 16 ${(top + H - bot) / 2})">${isDrift ? 'Warm-Start FOSCTTM Drift (0 = locally fixed)' : (isFrob ? 'Normalized Operator Frobenius Drift ‖W−Q‖_F / √d' : 'Overfit Objective Gap J(W_gw) − J(Q_true)')}</text>
      </svg>
    </div>

    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · Random-Start Local-Stability &amp; O(d) Symmetry Controls</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Anisotropic tail drift:</b> On <code>d=768</code> EAT clouds at <code>n_view=1280</code>, retrieval drift is 0.0000 while operator Frobenius drift stays ${d768AnisoMax ? d768AnisoMax.frobenius_drift_normalized.toFixed(3) : '—'} (tail PCs drift freely while top PCs anchor retrieval).</li>
          <li><b>O(d)-invariant control:</b> On isotropic clouds, Frobenius drift from true <i>Q</i> matches the random-start control—confirming local fixed-point stability rather than unique global identifiability.</li>
          ${e2.protocol_note ? `<li>${esc(e2.protocol_note)}</li>` : ''}
          ${e2.symmetry_note ? `<li>${esc(e2.symmetry_note)}</li>` : ''}
        </ul>
      </div>
    </details>
  </div>`;

  host.querySelectorAll('[data-e2-metric]').forEach((b) => b.addEventListener('click', () => {
    e2Metric = b.dataset.e2Metric;
    renderE2PhaseDiagram(ctx);
  }));
  host.querySelectorAll('[data-e2-x]').forEach((b) => b.addEventListener('click', () => {
    e2XAxis = b.dataset.e2X;
    renderE2PhaseDiagram(ctx);
  }));
  host.querySelectorAll('[data-e2-sig]').forEach((b) => b.addEventListener('click', () => {
    e2Sigma = b.dataset.e2Sig;
    renderE2PhaseDiagram(ctx);
  }));

  wireExportToolbar(document.getElementById('fig-id-e2'), {
    slug: () => `ch5-exploratory-e2-${e2Metric}-${e2XAxis}-sig${e2Sigma}`,
    getSvg: () => document.querySelector('#fig-id-e2 svg'),
    getMeta: () => ({
      title: `Q5 (Fig. 5.2): Exploratory 1-Seed Gaussian Stability (σ=${e2Sigma})`,
      subtitle: `${isDrift ? 'Warm-start drift w_dF' : isFrob ? 'Operator Frobenius drift' : 'Overfit gap J_gw - J_Q'} vs ${isNOverD ? 'n_view/min(d)' : 'n_view/r_eff'} (70 cells)`,
      n_test: 'Synthetic Gaussian (d=32..768)',
      seeds: '1-seed exploratory',
      chance: '0.00 = locally fixed',
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });

  host.setAttribute('aria-busy', 'false');
}

// ---------- E0 Variance Decomposition & 3-Card "Where Prior Work Stops" ----------
function renderE0AndEdge(ctx) {
  const host = document.getElementById('identifiability-edge');
  if (!host) return;
  const idData = ctx.identifiability;
  if (!idData) { host.innerHTML = ''; return; }

  const e0 = idData.e0_seed_noise;
  const edge = idData.literature_edge;

  const trueSd = fin(e0?.between_true_sd);
  const trueRatio = fin(e0?.within_to_between_true_ratio);
  const p5 = fin(e0?.five_seed_mean_cka_vs_foscttm_xy?.p_pearson);

  const e0Html = e0 ? `<div class="q-chip-strip" style="margin-top:0">
    <span class="q-chip is-guard"><span class="q-k">E0 Seed Noise (5-seed)</span> Within-cell SD <b>${e0.mean_within_cell_seed_sd_xy.toFixed(3)}</b> = <b>${trueRatio != null ? `${trueRatio.toFixed(2)}×` : '—'}</b> true between-cell SD (${trueSd != null ? trueSd.toFixed(3) : '—'})</span>
    <span class="q-chip"><span class="q-k">5-Seed Mean CKA↔FOSCTTM</span> <i>R</i><sup>2</sup>=<b>${e0.five_seed_mean_cka_vs_foscttm_xy.r2.toFixed(3)}</b> · ρ=<b>${e0.five_seed_mean_cka_vs_foscttm_xy.spearman_rho >= 0 ? '+' : ''}${e0.five_seed_mean_cka_vs_foscttm_xy.spearman_rho.toFixed(3)}</b> (<i>p</i>=${p5 != null ? p5.toFixed(3) : '—'})</span>
    <span class="q-chip is-warn">Rosetta k-means <code>C=30</code> &gt; unique classes (MUSIC 11/30 · GH 25/30)</span>
  </div>` : '';

  const worksHtml = edge?.works?.length ? `<details class="rs-details" style="margin-top:0.65rem">
    <summary>Where Prior Work Stops · Primary-Source Boundaries (Unpaired Rosetta, prh-proof, Plato's Key)</summary>
    <div class="rs-details-body">
      <div class="edge-grid">
        ${edge.works.map((w) => `<article class="edge-card">
          <div class="edge-cite"><a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.cite)}</a></div>
          <h4>${esc(w.title)}</h4>
          <p>${esc(w.where_it_stops)}</p>
        </article>`).join('')}
      </div>
    </div>
  </details>` : '';

  host.innerHTML = `${e0Html}${worksHtml}`;
}

export function renderIdentifiability(ctx) {
  renderE3AndE1(ctx);
  renderE2PhaseDiagram(ctx);
  renderE0AndEdge(ctx);
}
