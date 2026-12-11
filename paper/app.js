// Rosetta-Style Paper Platform Shell (v6 / Phase 9): 2-stage progressive boot, zero legacy archive,
// Q1-Q6 component-only headers, literature-scale & share-manifest hooks, glossary + cite dialogs, global media mutex.
import { renderHeaderAndCohorts, updateHeroRanks } from './samples.js';
import { renderLiteratureScale, renderQuestionChips } from './literature_scale.js';
import { renderFigures } from './figures.js';
import { renderAnchors } from './anchors.js';
import { renderIdentifiability } from './identifiability.js';
import { renderScaleGradient } from './scale_gradient.js';
import { renderSimilarityMatrices } from './matrices.js';
import { renderExplorer as renderNeighborGraph } from './events.js';
import { renderProjection } from './projection.js';
import { renderMediaExplorer } from './explorer.js';
import { renderRawEventsTable } from './raw_table.js';
import { renderArchiveAndMethods } from './archive.js';

const SRC = {
  study: './figures/inputs/study-index.json',
  index: '../prh/index.json',
  anchors: '../prh/anchor-sensitivity.json',
  relation: '../prh/geometry-retrieval.json',
  platosKey: '../prh/platos-key-diagnostics.json',
  tier1Encoders: '../prh/tier1-encoders.json',
  identifiability: '../prh/identifiability.json',
  environmentAudit: '../prh/environment-audit.json',
  scaleGradient: '../prh/scale-gradient.json',
  literatureScale: '../prh/literature-scale.json',
  shareManifest: '../prh/share-manifest.json',
  // Stage 2 (streamed in background after instant Stage 1 paint)
  projections: '../prh/projections.json',
  similarityMatrices: '../prh/similarity-matrices.json',
  neighborGraphs: '../prh/neighbor-graphs.json',
  rawEventsTable: '../prh/raw-events-table.json',
};

export const BASE_NAMES = {
  eat: 'EAT-base',
  sslam: 'SSLAM',
  vjepa: 'V-JEPA 2.1',
  dinov3: 'DINOv3',
  qwen: 'Qwen3-8B',
  clap: 'CLAP',
  eat_large: 'EAT-Large',
  dasheng_tokenizer: 'DashengTokenizer',
};

export const DATASET_ORDER = ['music', 'greatest-hits', 'ego4dsounds', 'epic-kitchens', 'epic-contact'];
const DIRS = ['x_to_y', 'y_to_x'];

const GLOSSARY = {
  cka: {
    title: 'Unbiased Linear CKA',
    body: 'Centered Kernel Alignment compares the pairwise similarity matrices of two encoders on the same held-out events. It requires no shared coordinates or equal dimensions, is invariant to orthogonal rotations when d_x ≤ d_y, and equals 0 for unrelated geometries (finite-sample unbiased CKA can be slightly negative).',
  },
  cknna: {
    title: 'CKNNA (k = 10)',
    body: 'Centered Kernel Nearest-Neighbor Alignment (Huh et al., PRH) restricts kernel alignment to events that are mutual k-nearest neighbors in both spaces, measuring local similarity agreement rather than global geometry.',
  },
  foscttm: {
    title: 'FOSCTTM (Fraction of Samples Closer Than the True Match)',
    body: 'For each held-out query, FOSCTTM measures the fraction of wrong target candidates ranked ahead of its true recorded partner (ties split evenly via midrank). 0% is perfect retrieval; 50% is random chance. Lower is better.',
  },
  geowarp: {
    title: 'Unpaired GeoWarP (Wasserstein Procrustes + Geometric Init)',
    body: 'Learns one global orthogonal map W between disjoint unpaired halves of the training set (zero known pairs) via Gromov-Wasserstein cluster matching followed by iterative Hungarian/Procrustes refinement (Schnaus et al., 2026).',
  },
  procrustes: {
    title: 'Orthogonal Procrustes',
    body: 'Finds the closed-form orthogonal matrix W minimizing squared distance between known paired embeddings via SVD. Preserves all pairwise inner products within X whenever d_x ≤ d_y.',
  },
  pc_deflated: {
    title: 'PC-Deflated Procrustes (Σ = 0.9·Cov + 0.1·I)',
    body: 'Applies shrunk-covariance pre-whitening (0.9·Cov + 0.1·I) before Orthogonal Procrustes. In the high-dimensional n ≪ d regime, unit-scale 0.1·I gently deflates dominant principal components without amplifying nullspace noise.',
  },
  within_shuffle: {
    title: 'Within-Recording Shuffle Control',
    body: 'Permutes event pairings strictly inside multi-event recordings (keeping room acoustics, background environment, and microphone fixed). If observed CKA collapses to the within-recording null (as on Greatest Hits), apparent agreement tracks recording identity rather than fine-grained event alignment.',
  },
  subspace_proj: {
    title: 'Subspace Projection (d_x > d_y)',
    body: 'When mapping a higher-dimensional audio encoder (e.g., EAT-Large 1024d or DashengTokenizer 1280d) into V-JEPA 2.1 (768d), a semi-orthogonal map W (WᵀW = I) projects X onto a 768d subspace. Post-map CKA shifts reflect dimensionality reduction, never alignment gain.',
  },
  n_over_min_d: {
    title: 'Sample-to-Dimension Ratio (n_view / min d)',
    body: 'Ratio of unpaired view size n_view to the smaller embedding dimension min(d_x, d_y). Below 1.0 the problem is rank-deficient; our largest EPIC-10k run reaches 5.16–7.74× on audio–video (0.97× on 4096d DINOv3→Qwen)—overlapping Rosetta’s DCI/DOCCI/SPC range where 768-d VL pairs already recover, while remaining below Rosetta’s COCO/NQ 10–325× regime.',
  },
  snr50: {
    title: 'SNR_50% (Half-Gain Degradation Threshold)',
    body: 'Signal-to-noise ratio (in dB) at which raw-WAV ambient noise erases 50% of clean paired FOSCTTM gain above 50% chance. Higher SNR_50% means greater fragility to background clutter.',
  },
  dj: {
    title: 'Objective Excess dJ = J(W_gw) − J(W_paired)',
    body: 'Difference between the unpaired GeoWarP objective value at its learned map W_gw and at the supervised paired reference W_paired. When dJ > 0 alongside near-chance retrieval, the unpaired objective prefers a spurious map over the true correspondence.',
  },
  rbf04: {
    title: 'RBF(0.4) Centered Kernel Alignment',
    body: 'Non-linear Gaussian-kernel CKA with bandwidth σ = 0.4 × median pairwise distance (Kornblith et al., ICML 2019). Biased RBF(0.4) CKA is heavily inflated at small n (0.90–0.95 at n=40) compared to Song’s unbiased HSIC estimator.',
  },
};

const $ = (id) => document.getElementById(id);
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

export function termChip(termKey, label) {
  const entry = GLOSSARY[termKey];
  const aria = entry ? `Define ${entry.title}` : `Define ${label}`;
  return `<button type="button" class="rs-term" data-term="${esc(termKey)}" aria-label="${esc(aria)}">${esc(label)}</button>`;
}

export function isAnalyticOnly(ctx) {
  return Boolean(ctx?.shareManifest?.analytic_only);
}

export function isMediaAvailable(ctx, href) {
  if (!href) return false;
  const sm = ctx?.shareManifest;
  if (!sm) return true;
  if (sm.analytic_only === true || sm.media_included === false || sm.media_omitted === true || sm.include_media === false) return false;
  const clean = String(href).replace(/^\.\.\//, '').replace(/^\/+/, '').split('#')[0];
  const excluded = [
    ...(Array.isArray(sm.excluded_files) ? sm.excluded_files : []),
    ...(Array.isArray(sm.excluded_media) ? sm.excluded_media : []),
    ...(Array.isArray(sm.omitted_media) ? sm.omitted_media : []),
  ];
  if (!excluded.length) return true;
  return !excluded.some((ex) => {
    const raw = typeof ex === 'string' ? ex : (ex?.path || ex?.filename || '');
    const e = String(raw).replace(/^\.\.\//, '').replace(/^\/+/, '');
    return Boolean(e) && (e === clean || clean.endsWith(`/${e}`) || clean.startsWith(e));
  });
}

export function mediaOmittedHtml(ctx, kind = 'Media') {
  if (typeof ctx === 'string') {
    return `<div class="media-omitted">${esc(ctx)} unavailable</div>`;
  }
  if (ctx?.shareManifest) {
    return `<div class="media-omitted">${esc(kind)}: Not included in share build</div>`;
  }
  return `<div class="media-omitted">${esc(kind)} unavailable</div>`;
}

export function encName(id, index, tier1) {
  return tier1?.encoders?.[id]?.display_name
    || index?.encoders?.[id]?.display_name
    || BASE_NAMES[id]
    || id;
}

export function encMeta(id, index, tier1) {
  return tier1?.encoders?.[id] || index?.encoders?.[id] || null;
}

export function pairLabel(key, index, tier1) {
  const [x, y] = String(key || '').split('->');
  return `${encName(x, index, tier1)} → ${encName(y, index, tier1)}`;
}

export function fmtWhen(iso) {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? 'unknown time'
    : d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

const fetchJson = (url, opt = { cache: 'no-store' }) =>
  fetch(url, opt).then((r) => {
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return r.json();
  });

const fetchOptional = (url) => fetchJson(url, { cache: 'no-store' }).catch(() => null);

const state = {
  index: null,
  indexHref: SRC.index,
  anchors: null,
  relation: null,
  platosKey: null,
  tier1Encoders: null,
  identifiability: null,
  environmentAudit: null,
  scaleGradient: null,
  literatureScale: null,
  shareManifest: null,
  // Stage 2 raw payloads
  neighborGraphs: null,
  projections: null,
  similarityMatrices: null,
  rawEventsTable: null,
  stage2Loading: true,
  stage2Errors: {},
  // Interactive selection state
  pair: '',
  direction: 'x_to_y',
  dataset: '',
  excludeSameRec: false,
  selectedClipId: '',
  wbTab: 'query', // 'query' | 'table'
};

function orderedDatasets(index) {
  const raw = Array.isArray(index?.datasets) ? index.datasets : [];
  return [...raw].sort((a, b) => {
    const ia = DATASET_ORDER.indexOf(a.id);
    const ib = DATASET_ORDER.indexOf(b.id);
    if (ia === -1 && ib === -1) return String(a.id).localeCompare(String(b.id));
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
}

function allPairKeys() {
  const fromIndex = (state.index?.datasets || []).flatMap((d) => (d.cells || []).map((c) => c.key));
  const fromClap = Object.values(state.platosKey?.datasets || {})
    .flatMap((d) => Object.keys(d.clap_comparator?.pairs || {}));
  const fromTier1 = [];
  for (const enc of Object.values(state.tier1Encoders?.encoders || {})) {
    for (const dsObj of Object.values(enc.datasets || {})) {
      for (const pk of Object.keys(dsObj.pairs || {})) fromTier1.push(pk);
    }
  }
  return [...new Set([...fromIndex, ...fromClap, ...fromTier1])];
}

function applyWorkbenchTab(tab) {
  const next = tab === 'table' ? 'table' : 'query';
  state.wbTab = next;
  const qBtn = $('wb-tab-query');
  const tBtn = $('wb-tab-table');
  const qPanel = $('wb-panel-query');
  const tPanel = $('wb-panel-table');
  if (qBtn) qBtn.setAttribute('aria-selected', String(next === 'query'));
  if (tBtn) tBtn.setAttribute('aria-selected', String(next === 'table'));
  if (qPanel) qPanel.hidden = next !== 'query';
  if (tPanel) tPanel.hidden = next !== 'table';
}

function actions() {
  return {
    setPair: (pair) => updateState({ pair }),
    setDirection: (direction) => updateState({ direction }),
    setDataset: (dataset) => updateState({ dataset, selectedClipId: '' }),
    setPairAndDataset: (pair, dataset) => updateState({ pair, dataset, selectedClipId: '' }),
    setExcludeSameRec: (excludeSameRec) => updateState({ excludeSameRec: Boolean(excludeSameRec) }),
    setWorkbenchTab: (tab) => {
      applyWorkbenchTab(tab);
      writeUrl();
    },
    openClipInExplorer: (datasetId, clipId) => {
      applyWorkbenchTab('query');
      const patch = { selectedClipId: clipId || '' };
      if (datasetId && datasetId !== state.dataset) patch.dataset = datasetId;
      updateState(patch, { forceExplorer: true });
      $('media-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    openClipInNeighborGraph: (datasetId, clipId) => {
      applyWorkbenchTab('query');
      const patch = { selectedClipId: clipId || '' };
      if (datasetId && datasetId !== state.dataset) patch.dataset = datasetId;
      updateState(patch, { forceNeighbors: true });
      $('event-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    openClipInProjection: (datasetId, clipId) => {
      const patch = { selectedClipId: clipId || '' };
      if (datasetId && datasetId !== state.dataset) patch.dataset = datasetId;
      updateState(patch, { forceProjection: true });
      $('projection-explorer')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    openCiteModal: () => {
      const dlg = $('pp-cite-dialog');
      if (!dlg) return;
      if (typeof dlg.showModal === 'function') dlg.showModal();
      else dlg.setAttribute('open', '');
    },
  };
}

function snapshot() {
  const datasets = orderedDatasets(state.index);
  return {
    ...state,
    datasets,
    pairKeys: allPairKeys(),
    activeDataset: datasets.find((d) => d.id === state.dataset) || datasets[0] || null,
    actions: actions(),
  };
}

// ---------- URL State Sync ----------
function readUrl() {
  const q = new URLSearchParams(location.search);
  const keys = allPairKeys();
  const dsIds = orderedDatasets(state.index).map((d) => d.id);
  const p = q.get('pair');
  const d = q.get('direction');
  const s = q.get('dataset');
  const tab = q.get('tab');
  state.pair = keys.includes(p) ? p : (keys[0] || '');
  state.direction = DIRS.includes(d) ? d : 'x_to_y';
  state.dataset = dsIds.includes(s) ? s : (dsIds.includes('greatest-hits') ? 'greatest-hits' : (dsIds[0] || ''));
  state.excludeSameRec = q.get('excludeRec') === '1';
  state.selectedClipId = q.get('clip') || '';
  state.wbTab = tab === 'table' ? 'table' : 'query';
}

function writeUrl() {
  const q = new URLSearchParams(location.search);
  if (state.pair) q.set('pair', state.pair);
  q.set('direction', state.direction);
  if (state.dataset) q.set('dataset', state.dataset);
  if (state.excludeSameRec) q.set('excludeRec', '1'); else q.delete('excludeRec');
  if (state.selectedClipId) q.set('clip', state.selectedClipId); else q.delete('clip');
  if (state.wbTab === 'table') q.set('tab', 'table'); else q.delete('tab');
  history.replaceState(null, '', `${location.pathname}?${q}${location.hash}`);
}

// ---------- Render Orchestration ----------
function updateState(patch, opts = {}) {
  const prev = { ...state };
  Object.assign(state, patch);
  const changed = (k) => state[k] !== prev[k];
  const anyChange = changed('pair') || changed('direction') || changed('dataset')
    || changed('excludeSameRec') || changed('selectedClipId')
    || opts.forceExplorer || opts.forceNeighbors || opts.forceProjection;
  if (!anyChange) return;

  writeUrl();
  const ctx = snapshot();

  if (changed('dataset') || changed('pair') || changed('direction')) {
    updateHeroRanks(ctx);
    renderFigures(ctx);
    renderAnchors(ctx);
    if (!state.stage2Loading) {
      renderSimilarityMatrices(ctx);
      renderRawEventsTable(ctx);
    }
  }
  if (!state.stage2Loading) {
    if (changed('pair') || changed('direction') || changed('dataset') || changed('selectedClipId') || opts.forceProjection) {
      renderProjection(ctx);
    }
    if (changed('pair') || changed('direction') || changed('dataset') || changed('excludeSameRec') || changed('selectedClipId') || opts.forceNeighbors) {
      renderNeighborGraph(ctx);
    }
    if (changed('pair') || changed('direction') || changed('dataset') || changed('excludeSameRec') || changed('selectedClipId') || opts.forceExplorer) {
      renderMediaExplorer(ctx);
    }
  }
}

// ---------- Global Media Playback Mutex, Glossary, Cite Modal & Workbench Tabs ----------
function installGlobalHandlers() {
  document.addEventListener('play', (e) => {
    const t = e.target;
    if (!t || (t.tagName !== 'AUDIO' && t.tagName !== 'VIDEO')) return;
    document.querySelectorAll('audio, video').forEach((m) => {
      if (m !== t && !m.paused) {
        try { m.pause(); } catch {}
      }
    });
  }, true);

  // Graceful fallback if media is unavailable or omitted in an exported share build
  document.addEventListener('error', (e) => {
    const t = e.target;
    if (!t || (t.tagName !== 'AUDIO' && t.tagName !== 'VIDEO')) return;
    if (t.dataset.shareFallbackApplied) return;
    t.dataset.shareFallbackApplied = '1';
    const kind = t.tagName === 'VIDEO' ? 'Video' : 'Audio';
    const note = document.createElement('div');
    note.className = 'media-omitted';
    note.textContent = state.shareManifest ? `${kind}: Not included in share build` : `${kind} unavailable`;
    t.replaceWith(note);
  }, true);

  // Inline Term Glossary Dialog
  const dlg = $('pp-term-dialog');
  const titleEl = $('pp-term-title');
  const bodyEl = $('pp-term-body');
  document.addEventListener('click', (e) => {
    const btn = e.target.closest?.('[data-term]');
    if (!btn || !dlg) return;
    const entry = GLOSSARY[btn.dataset.term];
    if (!entry) return;
    titleEl.textContent = entry.title;
    bodyEl.textContent = entry.body;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
  });
  $('pp-term-close')?.addEventListener('click', () => {
    if (typeof dlg?.close === 'function') dlg.close();
    else dlg?.removeAttribute('open');
  });
  dlg?.addEventListener('click', (e) => {
    if (e.target === dlg && typeof dlg.close === 'function') dlg.close();
  });

  // Quick Citation Modal
  const citeDlg = $('pp-cite-dialog');
  const openCite = () => {
    if (!citeDlg) return;
    if (typeof citeDlg.showModal === 'function') citeDlg.showModal();
    else citeDlg.setAttribute('open', '');
  };
  $('pp-open-cite')?.addEventListener('click', openCite);
  $('hero-open-cite')?.addEventListener('click', openCite);
  $('pp-cite-close')?.addEventListener('click', () => {
    if (typeof citeDlg?.close === 'function') citeDlg.close();
    else citeDlg?.removeAttribute('open');
  });
  citeDlg?.addEventListener('click', (e) => {
    if (e.target === citeDlg && typeof citeDlg.close === 'function') citeDlg.close();
  });

  // Chapter 6 Workbench Tabs
  document.querySelectorAll('[data-wb-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyWorkbenchTab(btn.dataset.wbTab);
      writeUrl();
    });
  });
}

// ---------- 2-Stage Progressive Boot ----------
async function loadPrimaryIndex() {
  try {
    const idx = await fetchJson(SRC.index, { cache: 'no-store' });
    state.indexHref = SRC.index;
    return idx;
  } catch (err) {
    const fallback = await fetchOptional(SRC.study);
    if (fallback) {
      state.indexHref = SRC.study;
      return fallback;
    }
    throw err;
  }
}

async function boot() {
  installGlobalHandlers();

  // Stage 1: Lightweight summary JSONs -> instant first paint of Hero + Q1-Q5 + Methods/BibTeX
  try {
    const [index, anchors, relation, platosKey, tier1Encoders, identifiability, environmentAudit, scaleGradient] = await Promise.all([
      loadPrimaryIndex(),
      fetchOptional(SRC.anchors),
      fetchOptional(SRC.relation),
      fetchOptional(SRC.platosKey),
      fetchOptional(SRC.tier1Encoders),
      fetchOptional(SRC.identifiability),
      fetchOptional(SRC.environmentAudit),
      fetchOptional(SRC.scaleGradient),
    ]);
    state.index = index;
    state.anchors = anchors;
    state.relation = relation;
    state.platosKey = platosKey;
    state.tier1Encoders = tier1Encoders;
    state.identifiability = identifiability;
    state.environmentAudit = environmentAudit;
    state.scaleGradient = scaleGradient;

    // Fetch optional Phase 9 companions ONLY when advertised in index.json or <meta name="share-manifest"> (zero 404s in local dev!)
    const metaShareHref = document.querySelector('meta[name="share-manifest"]')?.getAttribute('content') || null;
    const litHref = index?.companions?.literature_scale?.path
      || (index?.companions?.literature_scale ? SRC.literatureScale : null)
      || (index?.literature_scale ? SRC.literatureScale : null);
    const shareHref = metaShareHref
      || index?.companions?.share_manifest?.path
      || (index?.companions?.share_manifest ? SRC.shareManifest : null)
      || (index?.share_manifest ? SRC.shareManifest : null);
    const resolveRel = (p) => (p.startsWith('..') || p.startsWith('.') || p.startsWith('/') ? p : `../prh/${p}`);
    const [litScale, shareMan] = await Promise.all([
      litHref ? fetchOptional(resolveRel(litHref)) : Promise.resolve(null),
      shareHref ? fetchOptional(resolveRel(shareHref)) : Promise.resolve(null),
    ]);
    state.literatureScale = litScale;
    state.shareManifest = shareMan || (window.__SHARE_MANIFEST__ || null);
  } catch (e) {
    for (const id of ['pp-abstract-panel', 'paper-samples', 'geometry-chart', 'retrieval-chart', 'anchor-chart']) {
      const el = $(id);
      if (el) el.innerHTML = `<p class="pp-err" role="alert">Measurements could not be loaded (${esc(e.message)}). Serve from repo root with <code>python -m experiments.contact_prh.serve --directory site --port 8877</code>.</p>`;
    }
    return;
  }

  readUrl();
  applyWorkbenchTab(state.wbTab);
  writeUrl();

  const ctx1 = snapshot();
  renderQuestionChips(ctx1);
  renderHeaderAndCohorts(ctx1);
  renderLiteratureScale(ctx1);
  renderFigures(ctx1);
  renderAnchors(ctx1);
  renderIdentifiability(ctx1);
  renderScaleGradient(ctx1);
  renderArchiveAndMethods(ctx1);
  // Render explicit Stage-1 "Loading raw data…" placeholders on Stage-2 containers
  renderSimilarityMatrices(ctx1);
  renderProjection(ctx1);
  renderMediaExplorer(ctx1);
  renderNeighborGraph(ctx1);
  renderRawEventsTable(ctx1);

  $('pp-updated').textContent = `Index updated ${fmtWhen(state.index.updated_utc)} · Contract v4`;

  // Stage 2: Background stream of large raw-data JSONs (Promise.allSettled — never wipes Stage 1!)
  const s2Results = await Promise.allSettled([
    fetchJson(SRC.projections, { cache: 'no-store' }),
    fetchJson(SRC.similarityMatrices, { cache: 'no-store' }),
    fetchJson(SRC.neighborGraphs, { cache: 'no-store' }),
    fetchJson(SRC.rawEventsTable, { cache: 'no-store' }),
  ]);

  const keys = ['projections', 'similarityMatrices', 'neighborGraphs', 'rawEventsTable'];
  s2Results.forEach((res, i) => {
    const k = keys[i];
    if (res.status === 'fulfilled' && res.value) {
      state[k] = res.value;
    } else {
      state.stage2Errors[k] = res.status === 'rejected' ? (res.reason?.message || 'unavailable') : 'empty';
    }
  });
  state.stage2Loading = false;

  // Hydrate ONLY Stage-2 containers & Hero live rank numbers (without touching Hero/Regime videos!)
  const ctx2 = snapshot();
  updateHeroRanks(ctx2);
  renderSimilarityMatrices(ctx2);
  renderProjection(ctx2);
  renderMediaExplorer(ctx2);
  renderNeighborGraph(ctx2);
  renderRawEventsTable(ctx2);
}

boot();
