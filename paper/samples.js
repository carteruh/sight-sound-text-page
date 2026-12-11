// Hero Left Abstract, Hero Right Interactive Rosetta Centerpiece, and Chapter 1 Four Real-World Regimes Strip.
// Preload discipline: ONLY the Hero centerpiece <video> and the 4 Chapter-1 regime <video> cards use preload="metadata";
// ALL <audio> elements and ALL 236-clip explorer/table/graph/3D media remain strictly preload="none".
import { esc, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml, termChip } from './app.js';

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmtPct = (v, d = 1) => (v != null ? `${(100 * v).toFixed(d)}%` : '—');
const fmt3 = (v) => (v != null ? v.toFixed(3) : '—');

const REGIME_META = {
  music: {
    tag: 'Dense Semantic · Studio',
    short: 'MUSIC',
    desc: 'Solo musical instruments (11 instrument classes, 1 clip per recording).',
  },
  'greatest-hits': {
    tag: 'Controlled Contact',
    short: 'Greatest Hits',
    desc: 'Drumstick hitting/scratching materials (multiple clips per video recording).',
  },
  ego4dsounds: {
    tag: 'In-the-Wild Action',
    short: 'Ego4D',
    desc: 'Egocentric daily actions with free-form narrations (1 clip per recording).',
  },
  'epic-kitchens': {
    tag: 'In-the-Wild Kitchens',
    short: 'EPIC-Kitchens',
    desc: 'Unscripted cooking narrations across multi-clip kitchen sessions.',
  },
  'epic-contact': {
    tag: 'HOI Physical Contact',
    short: 'EPIC-Contact',
    desc: 'Hand-object interaction physical contact intervals inside EPIC-Kitchens.',
  },
};

let heroDatasetId = 'music';
let heroAlignMode = 'geowarp'; // 'pre' | 'geowarp' | 'paired' (analytic_only Hero manifold)

const clipText = (text, max = 92) => {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (!s) return 'No annotation recorded.';
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  const sp = cut.lastIndexOf(' ');
  return `${cut.slice(0, sp > max * 0.55 ? sp : cut.length).trimEnd()}…`;
};

function getExemplarInfo(ctx, ds) {
  const rtDs = ctx.rawEventsTable?.datasets?.[ds.id];
  const teaserId = rtDs?.teaser_event_ids?.[0] || ds.examples?.queries?.[0]?.id || null;
  const rtRow = rtDs?.rows?.find((r) => r.id === teaserId) || rtDs?.rows?.find((r) => r.is_teaser_exemplar) || rtDs?.rows?.[0] || null;
  const fbEv = teaserId ? ds.examples?.events?.[teaserId] : null;
  const fbQ = teaserId ? (ds.examples?.queries || []).find((q) => q.id === teaserId) : null;

  const id = rtRow?.id || teaserId || '';
  const text = rtRow?.text || fbEv?.text || 'No annotation';
  const sourceId = rtRow?.source_id || fbEv?.source || '—';
  const videoHref = rtRow?.video || (fbEv?.video ? `../${String(fbEv.video).replace(/^\/+/, '')}` : null);
  const audioHref = rtRow?.audio || (fbEv?.audio ? `../${String(fbEv.audio).replace(/^\/+/, '')}` : null);
  const nTest = rtDs?.n_test ?? ds.cohort?.test ?? ds.test ?? '?';

  const activePair = 'eat->vjepa';
  const dir = 'x_to_y';
  const p = rtRow?.pairs?.[activePair] || null;
  const gwRank = p?.geowarp?.[dir]?.available ? p.geowarp[dir].partner_rank : fbQ?.pairs?.[activePair]?.fit?.[dir]?.rank;
  const poRank = p?.paired_orthogonal?.[dir]?.available ? p.paired_orthogonal[dir].partner_rank : null;
  const sharedAll = p?.shared_top10_all ?? null;

  return { id, text, sourceId, videoHref, audioHref, nTest, gwRank, poRank, sharedAll };
}

function renderHeroAbstract(ctx) {
  const host = document.getElementById('pp-abstract-panel');
  if (!host) return;
  const dsById = Object.fromEntries((ctx.datasets || []).map((d) => [d.id, d]));
  const cellVal = (dsId, pk) => (dsById[dsId]?.cells || []).find((c) => c.key === pk) || null;
  const ghEv = cellVal('greatest-hits', 'eat->vjepa');
  const epEv = cellVal('epic-kitchens', 'eat->vjepa');
  const muEv = cellVal('music', 'eat->vjepa');

  const ghCka = fin(ghEv?.geometry?.value?.cka?.observed);
  const ghShufP = fin(ghEv?.geometry?.value?.cka?.within_source_shuffle?.p_value);
  const epCka = fin(epEv?.geometry?.value?.cka?.observed);
  const epShufP = fin(epEv?.geometry?.value?.cka?.within_source_shuffle?.p_value);
  const muPaF = fin(muEv?.map?.value?.paired_procrustes?.x_to_y?.foscttm);
  const muGwF = fin(muEv?.map?.value?.wasserstein_procrustes?.x_to_y?.foscttm);

  let fitsDone = 0;
  for (const d of Object.values(ctx.anchors?.datasets || {})) {
    for (const p of Object.values(d.pairs || {})) {
      const b = p.x_to_y || {};
      for (const c of Object.values(b.geowarp || {})) fitsDone += (c?.seeds || []).filter((s) => s.status === 'ok').length;
      for (const [k, c] of Object.entries(b.orthogonal || {})) {
        if (Number(k) !== 0) fitsDone += (c?.seeds || []).filter((s) => s.status === 'ok').length;
      }
    }
  }
  const p8aHl = ctx.scaleGradient?.p8a_epic10k?.headline || {};
  const maxNView = p8aHl.max_n_view ? p8aHl.max_n_view.toLocaleString() : '—';

  host.innerHTML = `<div class="hero-ribbon">
    <div class="hero-ribbon-item">
      <span class="hero-ribbon-k">Modalities</span>
      <span class="hero-ribbon-v">Sight · Sound · Text (frozen, 0 joint training)</span>
    </div>
    <div class="hero-ribbon-item">
      <span class="hero-ribbon-k">Encoders (7 Core + 3 EPIC-10k = 10)</span>
      <span class="hero-ribbon-v">3 Audio SSL · V-JEPA 2.1 · Qwen3-8B · 2 Comparators + 3 scale</span>
    </div>
    <div class="hero-ribbon-item">
      <span class="hero-ribbon-k">Regimes &amp; Scale</span>
      <span class="hero-ribbon-v">4 core (998 clips / 236 test) · EPIC-10k (<i>n</i><sub>view</sub> ≤ ${esc(maxNView)})</span>
    </div>
    <div class="hero-ribbon-item">
      <span class="hero-ribbon-k">Controls</span>
      <span class="hero-ribbon-v">${termChip('within_shuffle', 'Within-Rec Shuffle')} · ${termChip('snr50', 'Raw-WAV SNR')} · ${fitsDone ? `${fitsDone.toLocaleString()} 5-seed fits` : '5-seed anchors'}</span>
    </div>
    <div class="hero-ribbon-item is-wide">
      <span class="hero-ribbon-k">Key Verdicts</span>
      <span class="hero-ribbon-v">GH ${termChip('cka', 'CKA')} ${fmt3(ghCka)} (within-rec <i>p</i>=${ghShufP != null ? ghShufP.toFixed(2) : '—'}) · EPIC ${fmt3(epCka)} (<i>p</i>=${epShufP != null ? epShufP.toFixed(3) : '—'}) · MUSIC paired ${fmtPct(muPaF)} vs. ${termChip('geowarp', 'GeoWarP')} ${fmtPct(muGwF)} (50% chance)</span>
    </div>
  </div>`;
}

function buildHeroManifoldSvg(ctx, ds) {
  const projDs = ctx.projections?.datasets?.[ds.id];
  const pairObj = projDs?.pairs?.['eat->vjepa'] || Object.values(projDs?.pairs || {})[0] || null;
  const W = 400, H = 204, padL = 24, padR = 24, padT = 18, padB = 22;

  if (!pairObj || !Array.isArray(pairObj.y_target_xyz) || !pairObj.y_target_xyz.length) {
    return `<svg class="hero-manifold-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Loading computed PCA manifold">
      <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
      <text x="${W / 2}" y="${H / 2 - 4}" text-anchor="middle" font-size="11.5" fill="#5f5f5f">${ctx.stage2Loading ? 'Hydrating computed PCA coordinates (projections.json)…' : 'Projected coordinates unavailable'}</text>
    </svg>`;
  }

  const yPts = pairObj.y_target_xyz;
  const modeKey = heroAlignMode === 'paired'
    ? 'x_paired_xyz'
    : (heroAlignMode === 'pre' && Array.isArray(pairObj.x_pre_rotation_xyz) ? 'x_pre_rotation_xyz' : 'x_geowarp_xyz');
  const xPts = pairObj[modeKey] || pairObj.x_geowarp_xyz || pairObj.x_paired_xyz || [];
  const resKey = heroAlignMode === 'paired' ? 'paired' : (heroAlignMode === 'pre' ? 'pre_rotation' : 'geowarp');
  const resArr = pairObj.residuals?.[resKey] || [];
  const meanRes = resArr.length ? resArr.reduce((s, v) => s + v, 0) / resArr.length : null;

  const allX = [...yPts.map((p) => p[0]), ...xPts.map((p) => p[0])].filter(Number.isFinite);
  const allY = [...yPts.map((p) => p[1]), ...xPts.map((p) => p[1])].filter(Number.isFinite);
  const xMin = Math.min(...allX), xMax = Math.max(...allX);
  const yMin = Math.min(...allY), yMax = Math.max(...allY);
  const xSpan = (xMax - xMin) > 1e-6 ? (xMax - xMin) : 1;
  const ySpan = (yMax - yMin) > 1e-6 ? (yMax - yMin) : 1;
  const sx = (v) => padL + ((v - xMin) / xSpan) * (W - padL - padR);
  const sy = (v) => H - padB - ((v - yMin) / ySpan) * (H - padT - padB);

  const n = Math.min(yPts.length, xPts.length);
  const lines = [];
  const dotsY = [];
  const dotsX = [];
  const xCol = heroAlignMode === 'paired' ? '#00a37e' : (heroAlignMode === 'pre' ? '#6b7280' : '#0070e0');
  for (let i = 0; i < n; i += 1) {
    const x1 = sx(xPts[i][0]).toFixed(1), y1 = sy(xPts[i][1]).toFixed(1);
    const x2 = sx(yPts[i][0]).toFixed(1), y2 = sy(yPts[i][1]).toFixed(1);
    lines.push(`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#94a3b8" stroke-opacity="0.28" stroke-width="0.9"/>`);
    dotsY.push(`<rect x="${(Number(x2) - 2.6).toFixed(1)}" y="${(Number(y2) - 2.6).toFixed(1)}" width="5.2" height="5.2" rx="1" fill="#00a37e" fill-opacity="0.88" stroke="#ffffff" stroke-width="0.6"/>`);
    dotsX.push(`<circle cx="${x1}" cy="${y1}" r="3.1" fill="${xCol}" fill-opacity="0.92" stroke="#ffffff" stroke-width="0.6"/>`);
  }
  const evr = pairObj.pca_explained_variance_ratio || [];
  const varTxt = evr.length >= 2 ? `PC1–2 (${(100 * (evr[0] + evr[1])).toFixed(1)}% var)` : 'Target PCA (PC1–2)';

  return `<svg class="hero-manifold-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="2D target-PCA aligned embedding manifold for ${esc(ds.name)} (${esc(heroAlignMode)})">
    <rect x="0" y="0" width="${W}" height="${H}" fill="#ffffff"/>
    <line x1="${padL}" y1="${H - padB}" x2="${W - padR}" y2="${H - padB}" stroke="#e4e4e4" stroke-width="1"/>
    <line x1="${padL}" y1="${padT}" x2="${padL}" y2="${H - padB}" stroke="#e4e4e4" stroke-width="1"/>
    ${lines.join('')}
    ${dotsY.join('')}
    ${dotsX.join('')}
    <circle cx="${padL + 4}" cy="10" r="3.2" fill="${xCol}"/><text x="${padL + 11}" y="13" font-size="9" fill="#141414">Audio (mapped)</text>
    <rect x="${padL + 90}" y="7" width="6" height="6" rx="1" fill="#00a37e"/><text x="${padL + 100}" y="13" font-size="9" fill="#141414">Video (target)</text>
    <text x="${W - padR}" y="13" text-anchor="end" font-size="8.8" fill="#5f5f5f">${esc(varTxt)}${meanRes != null ? ` · L2 ${meanRes.toFixed(2)}` : ''}</text>
    <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="8.8" fill="#767676">Lines link mapped Wx_i to true target y_i (N=${n} held-out clips; pure computed vectors)</text>
  </svg>`;
}

function renderHeroCenterpiece(ctx) {
  const host = document.getElementById('hero-rosetta-card');
  if (!host) return;
  const datasets = ctx.datasets || [];
  if (!datasets.length) return;
  if (!datasets.some((d) => d.id === heroDatasetId)) heroDatasetId = datasets[0].id;
  const ds = datasets.find((d) => d.id === heroDatasetId) || datasets[0];

  const tabsHtml = datasets.map((d) => {
    const m = REGIME_META[d.id] || { short: d.name };
    return `<button type="button" class="rosetta-tab" role="tab" data-hero-ds="${esc(d.id)}" aria-selected="${d.id === ds.id}">${esc(m.short)}</button>`;
  }).join('');

  if (isAnalyticOnly(ctx)) {
    const cell = (ds.cells || []).find((c) => c.key === 'eat->vjepa') || (ds.cells || [])[0] || null;
    const ckaObs = fin(cell?.geometry?.value?.cka?.observed);
    const shufP = fin(cell?.geometry?.value?.cka?.within_source_shuffle?.p_value);
    const gwF = fin(cell?.map?.value?.wasserstein_procrustes?.x_to_y?.foscttm);
    const paF = fin(cell?.map?.value?.paired_procrustes?.x_to_y?.foscttm);
    const activeBadge = heroAlignMode === 'paired'
      ? `<span class="badge badge-paired">Paired FOSCTTM ${fmtPct(paF)} ↓ (50% chance)</span>`
      : (heroAlignMode === 'pre'
        ? `<span class="badge">Unaligned Axes (~50% chance)</span>`
        : `<span class="badge badge-warn">Unpaired GeoWarP ${fmtPct(gwF)} (near 50% chance)</span>`);

    host.innerHTML = `<div class="rosetta-card">
      <div class="rosetta-tabs" role="tablist" aria-label="Choose regime manifold">${tabsHtml}</div>
      <div class="hero-manifold-stage">
        <div class="hero-manifold-ctrl">
          <div class="seg-group" role="group" aria-label="Hero alignment map">
            <button type="button" class="seg-btn" data-hero-align="pre" aria-pressed="${heroAlignMode === 'pre'}">Unaligned</button>
            <button type="button" class="seg-btn" data-hero-align="geowarp" aria-pressed="${heroAlignMode === 'geowarp'}">Unpaired GeoWarP</button>
            <button type="button" class="seg-btn" data-hero-align="paired" aria-pressed="${heroAlignMode === 'paired'}">Paired Procrustes</button>
          </div>
          ${activeBadge}
        </div>
        <div id="hero-manifold-svg-slot">${buildHeroManifoldSvg(ctx, ds)}</div>
      </div>
      <div class="rosetta-body">
        <div class="rosetta-meta">
          <span><b>${esc(ds.name)}</b> · ${esc(REGIME_META[ds.id]?.tag || '')}</span>
          <span><code>EAT-base → V-JEPA 2.1</code> · 1-seed (734796314)</span>
        </div>
        <div class="rosetta-ranks" id="hero-rosetta-ranks">
          <div class="rosetta-rank-cell">
            <span>Raw A↔V CKA</span>
            <strong>${fmt3(ckaObs)}${shufP != null ? ` <small style="font-weight:500;color:var(--muted)">(p=${shufP < 0.01 ? shufP.toFixed(3) : shufP.toFixed(2)})</small>` : ''}</strong>
          </div>
          <div class="rosetta-rank-cell">
            <span>Unpaired GeoWarP ↓</span>
            <strong>${fmtPct(gwF)}</strong>
          </div>
          <div class="rosetta-rank-cell">
            <span>Paired Procrustes ↓</span>
            <strong>${fmtPct(paF)}</strong>
          </div>
        </div>
        <div class="rosetta-meta">
          <span>Pure computed embedding coordinates (zero raw media)</span>
          <button type="button" class="btn-sm" id="hero-inspect-proj" data-ds="${esc(ds.id)}">Full 3D Manifold →</button>
        </div>
      </div>
    </div>`;

    host.querySelectorAll('[data-hero-ds]').forEach((btn) => {
      btn.addEventListener('click', () => {
        heroDatasetId = btn.dataset.heroDs;
        renderHeroCenterpiece(ctx);
      });
    });
    host.querySelectorAll('[data-hero-align]').forEach((btn) => {
      btn.addEventListener('click', () => {
        heroAlignMode = btn.dataset.heroAlign;
        renderHeroCenterpiece(ctx);
      });
    });
    host.querySelector('#hero-inspect-proj')?.addEventListener('click', (e) => {
      ctx.actions.openClipInProjection(e.currentTarget.dataset.ds, '');
    });
    return;
  }

  const ex = getExemplarInfo(ctx, ds);
  host.innerHTML = `<div class="rosetta-card">
    <div class="rosetta-tabs" role="tablist" aria-label="Choose regime exemplar">${tabsHtml}</div>
    <div class="rosetta-video-wrap">
      ${ex.videoHref && isMediaAvailable(ctx, ex.videoHref)
        ? `<video controls playsinline preload="metadata" src="${esc(ex.videoHref)}#t=0.1" aria-label="Held-out video for ${esc(ds.name)}: ${esc(ex.text)}"></video>`
        : mediaOmittedHtml(ctx, 'Video preview')}
    </div>
    <div class="rosetta-body">
      <div class="rosetta-meta">
        <span><b>${esc(ds.name)}</b> · ${esc(REGIME_META[ds.id]?.tag || '')}</span>
        <span><code>${esc(ex.sourceId)}</code> · SHA-256 pre-set</span>
      </div>
      <p class="rosetta-caption">“${esc(clipText(ex.text, 88))}”</p>
      ${ex.audioHref && isMediaAvailable(ctx, ex.audioHref) ? `<audio class="rosetta-audio" controls preload="none" src="${esc(ex.audioHref)}" aria-label="Held-out audio for ${esc(ex.id)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')}
      <div class="rosetta-ranks" id="hero-rosetta-ranks">
        <div class="rosetta-rank-cell">
          <span>Unpaired GeoWarP</span>
          <strong data-hero-stat="gw">${ex.gwRank != null ? `#${ex.gwRank}/${ex.nTest}` : (ctx.stage2Loading ? '…' : '—')}</strong>
        </div>
        <div class="rosetta-rank-cell">
          <span>Paired Procrustes</span>
          <strong data-hero-stat="po">${ex.poRank != null ? `#${ex.poRank}/${ex.nTest}` : (ctx.stage2Loading ? '…' : '—')}</strong>
        </div>
        <div class="rosetta-rank-cell">
          <span>Shared Top-10</span>
          <strong data-hero-stat="sh">${ex.sharedAll != null ? `${ex.sharedAll}/10` : (ctx.stage2Loading ? '…' : '—')}</strong>
        </div>
      </div>
      <div class="rosetta-meta">
        <span>True-partner rank on <code>EAT-base → V-JEPA 2.1</code></span>
        <button type="button" class="btn-sm" id="hero-inspect-clip" data-ds="${esc(ds.id)}" data-id="${esc(ex.id)}">Inspect in Explorer →</button>
      </div>
    </div>
  </div>`;

  host.querySelectorAll('[data-hero-ds]').forEach((btn) => {
    btn.addEventListener('click', () => {
      heroDatasetId = btn.dataset.heroDs;
      renderHeroCenterpiece(ctx);
    });
  });
  host.querySelector('#hero-inspect-clip')?.addEventListener('click', (e) => {
    ctx.actions.openClipInExplorer(e.currentTarget.dataset.ds, e.currentTarget.dataset.id);
  });
}

// Non-destructive update after Stage 2 loads so playing hero media is NEVER interrupted
export function updateHeroRanks(ctx) {
  const ds = (ctx.datasets || []).find((d) => d.id === heroDatasetId);
  if (!ds) return;
  if (isAnalyticOnly(ctx)) {
    const slot = document.getElementById('hero-manifold-svg-slot');
    if (slot) slot.innerHTML = buildHeroManifoldSvg(ctx, ds);
    return;
  }
  const box = document.getElementById('hero-rosetta-ranks');
  if (!box) return;
  const ex = getExemplarInfo(ctx, ds);
  const gw = box.querySelector('[data-hero-stat="gw"]');
  const po = box.querySelector('[data-hero-stat="po"]');
  const sh = box.querySelector('[data-hero-stat="sh"]');
  if (gw) gw.textContent = ex.gwRank != null ? `#${ex.gwRank}/${ex.nTest}` : '—';
  if (po) po.textContent = ex.poRank != null ? `#${ex.poRank}/${ex.nTest}` : '—';
  if (sh) sh.textContent = ex.sharedAll != null ? `${ex.sharedAll}/10` : '—';
}

function renderRegimesStrip(ctx) {
  const host = document.getElementById('paper-samples');
  if (!host) return;
  const datasets = ctx.datasets || [];
  const wavStats = ctx.environmentAudit?.test_c_wav_and_qwen?.acoustic_summary || {};

  if (isAnalyticOnly(ctx)) {
    const cardsHtml = datasets.map((ds) => {
      const meta = REGIME_META[ds.id] || { tag: 'Cohort', short: ds.name, desc: '' };
      const nTrain = ds.cohort?.train ?? ds.train ?? '?';
      const nTest = ds.cohort?.test ?? ds.test ?? '?';
      const nRec = ds.cohort?.test_sources ?? '?';
      const multi = typeof nRec === 'number' && typeof nTest === 'number' && nRec < nTest;
      const clipsPerRec = typeof nTest === 'number' && typeof nRec === 'number' && nRec > 0 ? (nTest / nRec).toFixed(1) : '—';
      const ceilVal = ds.checks?.text_ceiling?.value;
      const labelChip = ds.text_classes ? `${ds.text_classes} classes${fin(ceilVal) != null ? ` (cap ${(100 * ceilVal).toFixed(0)}%)` : ''}` : 'Free narrations';
      const actFrac = fin(wavStats[ds.id]?.active_frame_frac_mean ?? wavStats[ds.id]?.mean_active_frame_frac);
      const actChip = actFrac != null ? `${(100 * actFrac).toFixed(1)}% active` : null;

      const cell = (ds.cells || []).find((c) => c.key === 'eat->vjepa') || (ds.cells || [])[0] || null;
      const ckaObs = fin(cell?.geometry?.value?.cka?.observed);
      const ckaNull = fin(cell?.geometry?.value?.cka?.within_source_shuffle?.null_mean);
      const ckaP = fin(cell?.geometry?.value?.cka?.within_source_shuffle?.p_value);
      const paF = fin(cell?.map?.value?.paired_procrustes?.x_to_y?.foscttm);
      const gwF = fin(cell?.map?.value?.wasserstein_procrustes?.x_to_y?.foscttm);

      const ckaPct = ckaObs != null ? Math.max(2, Math.min(100, (ckaObs / 0.45) * 100)) : 0;
      const nullPct = ckaNull != null ? Math.max(0, Math.min(100, (ckaNull / 0.45) * 100)) : null;
      const paPct = paF != null ? Math.max(2, Math.min(100, (paF / 0.65) * 100)) : 0;
      const gwPct = gwF != null ? Math.max(2, Math.min(100, (gwF / 0.65) * 100)) : null;
      const chPct = (0.5 / 0.65) * 100;

      return `<article class="regime-card${ds.id === ctx.dataset ? ' is-active' : ''}">
        <div class="regime-body">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.35rem">
            <span class="regime-tag">${esc(meta.tag)}</span>
            <span class="badge ${multi ? 'badge-warn' : 'badge-paired'}">${multi ? 'Multi-clip/rec' : '1 clip/rec'}</span>
          </div>
          <div class="regime-title">${esc(ds.name)}</div>
          <div class="regime-schema-bars">
            <div class="regime-bar-row">
              <div class="regime-bar-head"><span>A↔V CKA${ckaP != null ? ` (win p=${ckaP < 0.01 ? ckaP.toFixed(3) : ckaP.toFixed(2)})` : ''}</span><b>${fmt3(ckaObs)}</b></div>
              <div class="regime-bar-track">
                <div class="regime-bar-fill" style="width:${ckaPct.toFixed(1)}%;background:var(--d-blue)"></div>
                ${nullPct != null ? `<span class="regime-bar-mark" style="left:${nullPct.toFixed(1)}%" title="Within-recording shuffle null: ${fmt3(ckaNull)}"></span>` : ''}
              </div>
            </div>
            <div class="regime-bar-row">
              <div class="regime-bar-head"><span>Paired vs. GeoWarP FOSCTTM ↓</span><b>${fmtPct(paF)} / ${fmtPct(gwF)}</b></div>
              <div class="regime-bar-track">
                <div class="regime-bar-fill" style="width:${paPct.toFixed(1)}%;background:var(--d-teal)"></div>
                ${gwPct != null ? `<span class="regime-bar-mark" style="left:${gwPct.toFixed(1)}%;background:var(--d-crimson)" title="Unpaired GeoWarP: ${fmtPct(gwF)}"></span>` : ''}
                <span class="regime-bar-mark" style="left:${chPct.toFixed(1)}%" title="50% random chance"></span>
              </div>
            </div>
          </div>
          <div class="regime-stats">
            <span class="badge">Sight·Sound·Text</span>
            <span class="badge">${esc(labelChip)}</span>
            <span class="badge">${esc(clipsPerRec)} clips/rec</span>
            ${actChip ? `<span class="badge">${esc(actChip)}</span>` : ''}
            <span><b>${nTrain}</b>/${nTest} (${nRec} recs)</span>
          </div>
        </div>
      </article>`;
    }).join('');

    host.innerHTML = `<div class="regime-grid">${cardsHtml}</div>
      <details class="rs-proto">
        <summary>Protocol &amp; Caveats · Analytical Regime Schema (Zero Raw Media)</summary>
        <div class="rs-proto-body">
          <ul>
            <li><b>Pure analytical view:</b> Regime cards summarize recording-disjoint split counts, label granularity, acoustic duty cycle, observed vs. within-recording null CKA, and paired vs. unpaired GeoWarP FOSCTTM (black bar = 50% chance; crimson bar = GeoWarP).</li>
            <li><b>No noise axis:</b> Cohorts differ structurally in label granularity and clips/recording—ambient noise is tested causally in Q5, not assumed as an axis ordering.</li>
          </ul>
        </div>
      </details>`;
    return;
  }

  const cardsHtml = datasets.map((ds) => {
    const meta = REGIME_META[ds.id] || { tag: 'Cohort', short: ds.name, desc: '' };
    const ex = getExemplarInfo(ctx, ds);
    const nTrain = ds.cohort?.train ?? ds.train ?? '?';
    const nTest = ds.cohort?.test ?? ds.test ?? '?';
    const nRec = ds.cohort?.test_sources ?? '?';
    const clipsPerRec = typeof nTest === 'number' && typeof nRec === 'number' && nRec > 0 ? (nTest / nRec).toFixed(1) : '—';
    const ceilVal = ds.checks?.text_ceiling?.value;
    const labelChip = ds.text_classes ? `${ds.text_classes} classes${fin(ceilVal) != null ? ` (cap ${(100 * ceilVal).toFixed(0)}%)` : ''}` : 'Free narrations';
    const actFrac = fin(wavStats[ds.id]?.active_frame_frac_mean ?? wavStats[ds.id]?.mean_active_frame_frac);
    const actChip = actFrac != null ? `${(100 * actFrac).toFixed(1)}% active` : null;

    return `<article class="regime-card${ds.id === ctx.dataset ? ' is-active' : ''}">
      <div class="regime-media">
        ${ex.videoHref && isMediaAvailable(ctx, ex.videoHref)
          ? `<video controls playsinline preload="metadata" src="${esc(ex.videoHref)}#t=0.1" aria-label="Regime exemplar for ${esc(ds.name)}"></video>`
          : mediaOmittedHtml(ctx, 'Video')}
      </div>
      <div class="regime-body">
        <span class="regime-tag">${esc(meta.tag)}</span>
        <div class="regime-title">${esc(ds.name)}</div>
        <p class="regime-quote" title="${esc(ex.text)}">“${esc(clipText(ex.text, 64))}”</p>
        ${ex.audioHref && isMediaAvailable(ctx, ex.audioHref) ? `<audio class="regime-audio" controls preload="none" src="${esc(ex.audioHref)}" aria-label="Audio exemplar for ${esc(ds.name)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')}
        <div class="regime-stats">
          <span class="badge">Sight·Sound·Text</span>
          <span class="badge">${esc(labelChip)}</span>
          <span class="badge">${esc(clipsPerRec)} clips/rec</span>
          ${actChip ? `<span class="badge">${esc(actChip)}</span>` : ''}
          <span><b>${nTrain}</b>/${nTest} (${nRec} recs)</span>
        </div>
      </div>
    </article>`;
  }).join('');

  host.innerHTML = `<div class="regime-grid">${cardsHtml}</div>
    <details class="rs-proto">
      <summary>Protocol &amp; Caveats · Zero Cherry-Picking &amp; Preload Policy</summary>
      <div class="rs-proto-body">
        <ul>
          <li><b>Zero cherry-picking:</b> First SHA-256 hash-selected held-out clip per regime (fixed before scoring).</li>
          <li><b>Preload discipline:</b> Only Hero + regime preview videos use <code>preload="metadata"</code>; all audio and all 236 explorer clips use <code>preload="none"</code>.</li>
          <li><b>No noise axis:</b> Cohorts differ in label granularity and clips/recording—ambient noise is tested causally in Q5, not assumed as an axis ordering.</li>
        </ul>
      </div>
    </details>`;
}

function renderCohortSummary(ctx) {
  const host = document.getElementById('pp-cohort-panel');
  if (!host) return;
  const rows = (ctx.datasets || []).map((ds) => {
    const c = ds.cohort || {};
    const nTest = c.test ?? ds.test;
    const nRec = c.test_sources ?? '?';
    const multi = typeof nRec === 'number' && typeof nTest === 'number' && nRec < nTest;
    const ceil = ds.checks?.text_ceiling?.value;
    return `<tr>
      <td><b>${esc(ds.name)}</b></td>
      <td class="n">${c.train ?? ds.train} / ${nTest}</td>
      <td class="n">${c.train_sources ?? '?'} / ${nRec}</td>
      <td>${ds.text_classes ? `Class labels (${ds.text_classes})` : 'Free-form narrations'}</td>
      <td>${multi ? '<span class="badge badge-warn">Multi-clip / rec</span>' : '<span class="badge badge-paired">1 clip / rec</span>'}</td>
      <td class="n">${ds.text_classes && fin(ceil) != null ? `${(100 * ceil).toFixed(1)}%` : '100%'}</td>
    </tr>`;
  }).join('');

  host.innerHTML = `<details class="rs-details ch-subblock">
    <summary>Cohort structure, recording-disjoint splits &amp; exact label-tie ceilings (998 clips total)</summary>
    <div class="rs-details-body">
      <div class="pp-scroll">
        <table class="pp-table">
          <thead>
            <tr>
              <th>Cohort</th>
              <th class="n">Train / Held-Out</th>
              <th class="n">Train / Test Recs</th>
              <th>Text Annotation</th>
              <th>Recording Structure</th>
              <th class="n">Exact R@1 Ceiling</th>
            </tr>
          </thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <p class="note">Every train/test split is strictly <b>recording-disjoint</b> (zero source videos shared between fit and evaluation). Because repeated class labels produce identical canonical Qwen3-8B text vectors on MUSIC and Greatest Hits, exact-partner R@1 into Text is mathematically bounded by <i>distinct_texts / N</i>.</p>
    </div>
  </details>`;
}

export function renderHeaderAndCohorts(ctx) {
  renderHeroAbstract(ctx);
  renderHeroCenterpiece(ctx);
  renderRegimesStrip(ctx);
  renderCohortSummary(ctx);
}
