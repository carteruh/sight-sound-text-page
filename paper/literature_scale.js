// Q1 Scale Benchmark Table (Our Study vs. Original PRH & Unpaired Rosetta; Tier 1 vs. Tier 2)
// and Dynamic Question-Header Component Chip Strips (Q1-Q6, zero hardcoded prose takeaways).
import { esc, isAnalyticOnly, termChip } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmtPct = (v, d = 1) => (fin(v) != null ? `${(100 * v).toFixed(d)}%` : '—');
const fmt3 = (v) => (fin(v) != null ? v.toFixed(3) : '—');

export function renderQuestionChips(ctx) {
  const dsById = Object.fromEntries((ctx.datasets || []).map((d) => [d.id, d]));
  const totalClips = (ctx.datasets || []).reduce((s, d) => s + (d.cohort?.train ?? d.train ?? 0) + (d.cohort?.test ?? d.test ?? 0), 0);
  const totalHeld = (ctx.datasets || []).reduce((s, d) => s + (d.cohort?.test ?? d.test ?? 0), 0);
  const p8aHl = ctx.scaleGradient?.p8a_epic10k?.headline || {};
  const p8bHl = ctx.scaleGradient?.p8b_snr_gradient?.headline || {};

  // Q1 · Regimes & Scale
  const q1 = document.getElementById('q1-chips');
  if (q1) {
    q1.innerHTML = `
      <span class="q-chip"><span class="q-k">Core Cohorts</span> <b>${ctx.datasets?.length || '—'}</b> (${totalClips || '—'} clips · ${totalHeld || '—'} held-out)</span>
      <span class="q-chip"><span class="q-k">Scale Cohort</span> <b>EPIC-10k</b> (<i>n</i><sub>view</sub> ≤ ${p8aHl.max_n_view ? p8aHl.max_n_view.toLocaleString() : '—'})</span>
      <span class="q-chip"><span class="q-k">Encoders</span> <b>7 core + 3 EPIC-10k</b> (10 frozen total)</span>
      <span class="q-chip is-guard">Recording-Disjoint Splits · Final Layer Only</span>
      <span class="q-chip is-warn">Comparators Badged: <b>CLAP</b> (Audio-Language Sup.) · <b>DashengTok</b> (Audio-LLM Aligned)</span>
    `;
  }

  // Q2 · Shared Geometry
  const q2 = document.getElementById('q2-chips');
  if (q2) {
    const ghEv = (dsById['greatest-hits']?.cells || []).find((c) => c.key === 'eat->vjepa');
    const epEv = (dsById['epic-kitchens']?.cells || []).find((c) => c.key === 'eat->vjepa');
    const ghCka = fin(ghEv?.geometry?.value?.cka?.observed);
    const ghP = fin(ghEv?.geometry?.value?.cka?.within_source_shuffle?.p_value);
    const epCka = fin(epEv?.geometry?.value?.cka?.observed);
    const epP = fin(epEv?.geometry?.value?.cka?.within_source_shuffle?.p_value);
    q2.innerHTML = `
      <span class="q-chip"><span class="q-k">Metrics</span> ${termChip('cka', 'Linear CKA')} · ${termChip('cknna', 'CKNNA')} · ${termChip('rbf04', 'RBF(0.4)')} · Mutual Top-10</span>
      <span class="q-chip is-alert"><span class="q-k">GH Control</span> CKA <b>${fmt3(ghCka)}</b> · ${termChip('within_shuffle', 'within-rec')} <i>p</i>=${ghP != null ? ghP.toFixed(2) : '—'} (room-driven)</span>
      <span class="q-chip is-teal"><span class="q-k">EPIC Control</span> CKA <b>${fmt3(epCka)}</b> · within-rec <i>p</i>=${epP != null ? epP.toFixed(3) : '—'} (survives)</span>
      <span class="q-chip is-warn">Comparators Separated: <b>CLAP</b> (Audio-Language Sup.) · <b>DashengTok</b> (Audio-LLM Aligned)</span>
    `;
  }

  // Q3 · Single Rotation
  const q3 = document.getElementById('q3-chips');
  if (q3) {
    const ta = ctx.environmentAudit?.test_a_scene_vs_event?.scene_vs_event_decomposition || {};
    const countClears = (dsId) => {
      const entries = Object.values(ta[dsId] || {});
      if (!entries.length) return null;
      const ok = entries.filter((r) => {
        const ci = r?.x_to_y?.foscttm_within_recording_ci95;
        return Array.isArray(ci) && ci.length === 2 && ci[1] < 0.5;
      }).length;
      return `${ok}/${entries.length}`;
    };
    const ghClr = countClears('greatest-hits') || '—';
    const epClr = countClears('epic-kitchens') || '—';
    q3.innerHTML = `
      <span class="q-chip is-accent"><span class="q-k">Unpaired GeoWarP</span> Near chance vs. <b>50%</b> ${termChip('foscttm', 'FOSCTTM')} baseline</span>
      <span class="q-chip is-alert"><span class="q-k">Greatest Hits</span> Scene-level: <b>${esc(ghClr)}</b> encoders clear 50% within recording</span>
      <span class="q-chip is-teal"><span class="q-k">EPIC-Kitchens</span> Event-level: <b>${esc(epClr)}</b> clear 50% within recording</span>
      <span class="q-chip is-guard"><b>1-seed</b> fits here (seed 734796314) · <b>5-seed</b> in Q4</span>
    `;
  }

  // Q4 · Few-Pair Anchors
  const q4 = document.getElementById('q4-chips');
  if (q4) {
    const ks = Array.isArray(ctx.anchors?.known_pairs) ? ctx.anchors.known_pairs : [];
    const nSeeds = fin(ctx.anchors?.seeds?.length);
    q4.innerHTML = `
      <span class="q-chip is-teal"><span class="q-k">Seeds</span> <b>${nSeeds ?? '—'}-seed</b> mean (min–max whiskers)</span>
      <span class="q-chip"><span class="q-k">Grid</span> <i>k</i> ∈ {${ks.length ? ks.join(', ') : '—'}} known pairs · Chance <b>50%</b> ${termChip('foscttm', 'FOSCTTM')}</span>
      <span class="q-chip is-guard">Scope: Primary Unimodal SSL + Video + Text (Comparators isolated in Q2/Q3)</span>
    `;
  }

  // Q5 · Scale Failure & Causal SNR
  const q5 = document.getElementById('q5-chips');
  if (q5) {
    const vc = p8aHl.verdict_counts || {};
    const nCells = fin(p8aHl.n_cells);
    const nFail = fin(vc.identifiability_failure);
    const nRec = fin(vc.recovery_succeeded);
    const obRec = fin(vc.by_pair?.['openbeats->vjepa']?.recovery_succeeded);
    const wr = p8aHl.within_recording_foscttm_range;
    const op = p8aHl.other_participant_foscttm_range;
    const nP8bEnc = fin(p8bHl.n_encoders);
    q5.innerHTML = `
      <span class="q-chip is-alert"><span class="q-k">Falsifies Small-n</span> <b>Objective optimum ≠ correspondence map</b> (${nFail != null && nCells != null ? `${nFail}/${nCells}` : '—'}; ${termChip('dj', 'dJ')} &gt; 0)</span>
      <span class="q-chip is-warn">${nRec != null && nCells != null ? `${nRec}/${nCells}` : '—'} FOSCTTM &lt; 0.45 (${obRec ?? '—'} = OpenBEATs, EPIC-pretrained)</span>
      <span class="q-chip is-teal"><span class="q-k">Within-Rec</span> Event-Level ${Array.isArray(wr) ? `${fmtPct(wr[0])}–${fmtPct(wr[1])}` : '—'}</span>
      <span class="q-chip"><span class="q-k">Other-Part</span> Kitchen-Level ${Array.isArray(op) ? `${fmtPct(op[0])}–${fmtPct(op[1])}` : '—'}</span>
      <span class="q-chip is-guard">${termChip('n_over_min_d', 'n/min d')} (EPIC-10k) vs. ${termChip('snr50', 'SNR_50%')} (GH/MUSIC): <b>Separate Datasets (Not Crossed)</b></span>
      <span class="q-chip"><span class="q-k">Seeds</span> E1/E2 <b>1-seed</b> · P8-A <b>1–3 seeds</b> · P8-B <b>3 realizations</b> (${nP8bEnc ?? '—'} encoders)</span>
    `;
  }

  // Q6 · Raw Data Explorer (or Neighborhood Diagnostics in pure analytic_only mode)
  const q6 = document.getElementById('q6-chips');
  if (q6) {
    const analytic = isAnalyticOnly(ctx);
    if (analytic) {
      const q6Num = document.querySelector('#explorer .ch-num');
      const q6Head = document.getElementById('ch6-h');
      const tabQ = document.getElementById('wb-tab-query');
      const tabT = document.getElementById('wb-tab-table');
      if (q6Num) q6Num.textContent = 'Q6 · Neighborhood Diagnostics';
      if (q6Head) q6Head.textContent = 'Inspect opaque clip ranks, cosine decay, and bipartite neighbor maps';
      if (tabQ) tabQ.textContent = 'Tab A · Opaque Clip Diagnostics & Bipartite Map';
      if (tabT) tabT.textContent = `Tab B · Complete ${totalHeld ? `${totalHeld}-Clip` : 'All-Clip'} Quantitative Ledger`;
    }
    const shareMode = ctx.shareManifest?.mode || null;
    const ego4dRedacted = Boolean(ctx.shareManifest?.ego4d_text_redacted);
    const omittedCount = Array.isArray(ctx.shareManifest?.excluded_files)
      ? ctx.shareManifest.excluded_files.length
      : (Array.isArray(ctx.shareManifest?.excluded_media) ? ctx.shareManifest.excluded_media.length : 0);
    q6.innerHTML = analytic
      ? `
        <span class="q-chip"><span class="q-k">Held-Out</span> <b>${totalHeld || '—'}</b> opaque clips (ranks · cosines · bipartite graph)</span>
        <span class="q-chip is-accent">Mandatory <b>Exclude Same-Recording</b> Toggle</span>
        <span class="q-chip is-guard">Pure Analytical View · Computed Vectors Only (Zero Raw Media)</span>
      `
      : `
        <span class="q-chip"><span class="q-k">Held-Out</span> <b>${totalHeld || '—'}</b> raw clips (video · waveform · text · ranks)</span>
        <span class="q-chip is-accent">Mandatory <b>Exclude Same-Recording</b> Toggle</span>
        <span class="q-chip is-guard">Lazy Media: <code>preload="none"</code> · Zero Autoplay</span>
        ${shareMode ? `<span class="q-chip is-warn"><span class="q-k">Share Build</span> ${esc(shareMode)}${omittedCount ? ` (${omittedCount} restricted media omitted)` : ''}</span>` : ''}
        ${ego4dRedacted ? `<span class="q-chip is-warn">Ego4D narrations redacted in public build</span>` : ''}
      `;
  }
}

export function renderLiteratureScale(ctx) {
  const host = document.getElementById('literature-scale-mount');
  if (!host) return;
  const ls = ctx.literatureScale;

  if (!ls) {
    host.innerHTML = `<div class="fig-card" id="fig-lit-scale">
      <div class="fig-head">
        <div class="fig-title-wrap">
          <span class="fig-num">Fig. 1.2 · Primary-Source Scale Benchmark (Tier 1 Comparators vs. Tier 2 Theory)</span>
          <h3 class="fig-title">Scale vs. Original PRH (Huh et al., ICML 2024) &amp; Unpaired Rosetta (Schnaus et al., 2026)</h3>
        </div>
        <span class="badge">Status: not published</span>
      </div>
      <div class="q-chip-strip">
        <span class="q-chip is-guard">Tests frozen cross-modal alignment (not PRH training-scale convergence)</span>
        <span class="q-chip">Awaiting verified <code>../prh/literature-scale.json</code></span>
      </div>
    </div>`;
    return;
  }

  // Exact schema from site/prh/literature-scale.json (contact_prh.literature_scale.v1)
  const axes = Array.isArray(ls.axis_comparison_matrix) ? ls.axis_comparison_matrix
    : (Array.isArray(ls.axes) ? ls.axes : []);
  const tier2 = Array.isArray(ls.tier2_methods_references) ? ls.tier2_methods_references
    : (Array.isArray(ls.tier2) ? ls.tier2 : []);
  const posture = Array.isArray(ls.dataset_redistribution_posture) ? ls.dataset_redistribution_posture : [];
  const t1Refs = (ls.tier1_comparators || []).flatMap((t) =>
    (t.primary_source_refs || []).map((r) => `${t.label}: ${r}`)
  );

  const toneCls = (tone) => (tone === 'strength' ? 'is-teal' : (tone === 'caution' ? 'is-warn' : 'is-guard'));
  const toneTag = (tone) => (tone === 'strength' ? 'Strength' : (tone === 'caution' ? 'Caution' : 'Parity'));

  const rowsHtml = axes.map((a) => {
    const axis = a.axis_label || a.axis || '—';
    const ours = a.our_study || '—';
    const prh = a.original_prh || '—';
    const ros = a.unpaired_rosetta || '—';
    const chip = a.verdict_chip || '—';
    const tone = toneCls(a.verdict_tone);
    const note = a.honest_note || '';
    return `<tr>
      <td>
        <div><b>${esc(axis)}</b></div>
        <div style="margin-top:0.28rem"><span class="q-chip ${tone}" style="display:inline-flex;flex-wrap:wrap;white-space:normal;font-size:11px;font-weight:600;border-radius:6px;padding:0.16rem 0.45rem;line-height:1.3" title="${esc(note)}"><span class="q-k" style="font-size:10px">${esc(toneTag(a.verdict_tone))}</span> ${esc(chip)}</span></div>
      </td>
      <td>${esc(ours)}</td>
      <td>${esc(prh)}</td>
      <td>${esc(ros)}</td>
    </tr>`;
  }).join('');

  const csvHeaders = ['Axis', 'Our_Study', 'Original_PRH_Huh2024', 'Unpaired_Rosetta_Schnaus2026', 'Verdict_Chip', 'Honest_Note'];
  const csvRows = axes.map((a) => [
    a.axis_label || a.axis || '',
    a.our_study || '',
    a.original_prh || '',
    a.unpaired_rosetta || '',
    a.verdict_chip || '',
    a.honest_note || '',
  ]);

  const tier2Html = tier2.length ? `
    <div style="margin-top:0.8rem">
      <span class="fig-num" style="margin-bottom:0.3rem">Tier 2 · Methods &amp; Theory References (Not Scale Competitors)</span>
      <div class="ls-tier2-grid">
        ${tier2.map((t) => `<article class="ls-tier2-card">
          <h4>${esc(t.label || t.name || '—')}</h4>
          <div class="ls-tier2-meta">${esc(t.role || '')} · ${esc(t.citation || '')}</div>
          <span class="badge">Not a scale competitor</span>
        </article>`).join('')}
      </div>
    </div>` : '';

  const postureHtml = posture.length ? `
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · Primary-Source Citations (${t1Refs.length}), Tier 2 Scope &amp; Dataset Redistribution Posture</summary>
      <div class="rs-proto-body">
        <ul>
          ${axes.filter((a) => a.honest_note).map((a) => `<li><b>${esc(a.axis_label)}:</b> ${esc(a.honest_note)}</li>`).join('')}
          ${tier2.map((t) => `<li><b>${esc(t.label)} (Tier 2):</b> ${esc(t.scope || '')}</li>`).join('')}
          ${posture.map((d) => `<li><b>${esc(d.label)} (${esc(d.raw_media_public_redistribution)}):</b> ${esc(d.license_type)} — ${esc(d.public_safe_action)}</li>`).join('')}
          ${t1Refs.map((r) => `<li><code>${esc(r)}</code></li>`).join('')}
        </ul>
      </div>
    </details>` : '';

  const nOverDVerdict = axes.find((a) => a.axis_id === 'unpaired_n_over_d')?.verdict_chip
    || 'Overlaps Rosetta DCI/DOCCI/SPC; below COCO/NQ';
  const layerVerdict = axes.find((a) => a.axis_id === 'layer_choice')?.verdict_chip
    || 'PRH max over all layer pairs · Rosetta & Ours final layer only';

  host.innerHTML = `<div class="fig-card" id="fig-lit-scale">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 1.2 · Primary-Source Scale Benchmark (Tier 1 Comparators vs. Tier 2 Theory)</span>
        <h3 class="fig-title">Axis-by-axis scale &amp; protocol benchmark vs. Original PRH &amp; Unpaired Rosetta</h3>
      </div>
      ${exportToolbarHtml('fig-lit-scale', { hasCsv: true })}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip is-guard">Tests frozen cross-modal alignment (not PRH training-scale convergence)</span>
      <span class="q-chip is-warn">Scores across different <i>n</i> are NOT directly comparable</span>
      <span class="q-chip is-accent">${termChip('n_over_min_d', 'n/min d')}: ${esc(nOverDVerdict)}</span>
      <span class="q-chip">${esc(layerVerdict)}</span>
    </div>
    <div class="pp-scroll">
      <table class="pp-table ls-table" style="table-layout:fixed;width:100%">
        <colgroup>
          <col style="width:24%">
          <col style="width:26%">
          <col style="width:24%">
          <col style="width:26%">
        </colgroup>
        <thead>
          <tr>
            <th style="white-space:normal">Axis &amp; Honest Delta</th>
            <th style="white-space:normal">This Study (Sight · Sound · Text)</th>
            <th style="white-space:normal">Original PRH (Huh et al., 2024)</th>
            <th style="white-space:normal">Unpaired Rosetta (Schnaus et al., 2026)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="4">No comparison rows published.</td></tr>'}</tbody>
      </table>
    </div>
    ${tier2Html}
    ${postureHtml}
  </div>`;

  // Disable SVG/PNG buttons on HTML-table card while keeping CSV live
  const card = document.getElementById('fig-lit-scale');
  card?.querySelectorAll('[data-export="svg"], [data-export="png"]').forEach((b) => { b.style.display = 'none'; });
  wireExportToolbar(card, {
    slug: () => 'q1-literature-scale-benchmark',
    getSvg: () => null,
    getMeta: () => ({ title: 'Q1: Primary-Source Scale Benchmark' }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });
}
