// Module 5: Full 236-Clip Interactive Media Query Explorer
// Search/filter any clip across all 4 cohorts, play .mp4 video + .wav audio with interactive Web Audio waveform,
// and compare within-modal (Audio/Video/Text) and cross-modal (Paired/Whitened/GeoWarP) top-10 neighbors side-by-side.
import { esc, encName, pairLabel, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml } from './app.js';

let searchQuery = '';
let sortMode = 'default';       // 'default' | 'exemplars' | 'source' | 'rank_best' | 'rank_worst'
let neighborView = 'within';    // 'within' | 'cross'
let currentClipIdx = 0;

// Web Audio waveform peak cache (URL -> Float32Array[96])
const waveformCache = new Map();
let audioCtx = null;

async function decodeWaveformPeaks(url, buckets = 96) {
  if (waveformCache.has(url)) return waveformCache.get(url);
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioCtx) audioCtx = new AudioCtor();
  const resp = await fetch(url);
  if (!resp.ok) return null;
  const buf = await resp.arrayBuffer();
  const decoded = await audioCtx.decodeAudioData(buf);
  const chan = decoded.getChannelData(0);
  const step = Math.max(1, Math.floor(chan.length / buckets));
  const peaks = new Float32Array(buckets);
  let maxP = 0.001;
  for (let i = 0; i < buckets; i += 1) {
    let m = 0;
    const start = i * step;
    const end = Math.min(chan.length, start + step);
    for (let j = start; j < end; j += 1) {
      const a = Math.abs(chan[j]);
      if (a > m) m = a;
    }
    peaks[i] = m;
    if (m > maxP) maxP = m;
  }
  for (let i = 0; i < buckets; i += 1) peaks[i] /= maxP;
  const result = { peaks, duration: decoded.duration };
  waveformCache.set(url, result);
  return result;
}

function drawWaveform(canvas, peaks, progress = 0) {
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  const W = Math.max(200, Math.round(rect.width || 320));
  const H = Math.max(60, Math.round(rect.height || 82));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const g = canvas.getContext('2d');
  g.scale(dpr, dpr);
  g.clearRect(0, 0, W, H);

  // Center baseline
  g.strokeStyle = '#dcd5c8';
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(0, H / 2);
  g.lineTo(W, H / 2);
  g.stroke();

  if (!peaks) {
    g.fillStyle = '#787166';
    g.font = '11px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    g.textAlign = 'center';
    g.fillText('Click waveform or press Play to render audio peaks', W / 2, H / 2 - 5);
    return;
  }

  const n = peaks.length;
  const barW = W / n;
  const playX = progress * W;
  for (let i = 0; i < n; i += 1) {
    const x = i * barW;
    const amp = Math.max(2, peaks[i] * (H * 0.44));
    g.fillStyle = x <= playX ? '#0f766e' : '#1f5c7a';
    g.globalAlpha = x <= playX ? 0.95 : 0.45;
    g.fillRect(x + 0.6, H / 2 - amp, Math.max(1.2, barW - 1.2), amp * 2);
  }
  g.globalAlpha = 1;
  if (progress > 0 && progress < 1) {
    g.strokeStyle = '#b45309';
    g.lineWidth = 1.6;
    g.beginPath();
    g.moveTo(playX, 2);
    g.lineTo(playX, H - 2);
    g.stroke();
  }
}

const clipTxt = (s, n = 48) => {
  const t = String(s || '');
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

export function renderMediaExplorer(ctx) {
  const mount = document.getElementById('media-explorer');
  if (!mount) return;

  const ds = ctx.activeDataset;
  if (ctx.stage2Loading && !ctx.neighborGraphs) {
    mount.innerHTML = `<div class="fig-card"><p class="rs-loading">Loading raw 236-clip media query workbench…</p></div>`;
    mount.setAttribute('aria-busy', 'true');
    return;
  }
  const ngDs = ctx.neighborGraphs?.datasets?.[ds?.id];

  if (!ngDs || !Array.isArray(ngDs.events) || !ngDs.events.length) {
    mount.innerHTML = `<div class="fig-card"><div class="pp-empty">Full 236-clip Media Query Explorer requires <code>../prh/neighbor-graphs.json</code> (unavailable for <b>${esc(ds?.name || ctx.dataset)}</b>).</div></div>`;
    mount.setAttribute('aria-busy', 'false');
    return;
  }

  const events = ngDs.events;
  const csPair = ngDs.cross_space?.[ctx.pair] || {};
  const dir = ctx.direction;
  const pairedList = csPair.paired_procrustes?.[dir] || [];
  const whitenedList = csPair.whitened_procrustes?.[dir] || [];
  const geowarpList = csPair.wasserstein_procrustes?.[dir] || [];

  // Filter & sort clips
  const term = searchQuery.trim().toLowerCase();
  let indices = events.map((e) => e.idx).filter((idx) => {
    if (!term) return true;
    const e = events[idx];
    return `${e.id} ${e.text} ${e.source_id}`.toLowerCase().includes(term);
  });

  if (sortMode === 'exemplars') {
    indices.sort((a, b) => Number(events[b].is_exemplar) - Number(events[a].is_exemplar) || a - b);
  } else if (sortMode === 'source') {
    indices.sort((a, b) => String(events[a].source_id).localeCompare(String(events[b].source_id)) || a - b);
  } else if (sortMode === 'rank_best') {
    indices.sort((a, b) => (pairedList[a]?.partner_rank ?? 999) - (pairedList[b]?.partner_rank ?? 999));
  } else if (sortMode === 'rank_worst') {
    indices.sort((a, b) => (pairedList[b]?.partner_rank ?? -1) - (pairedList[a]?.partner_rank ?? -1));
  }

  if (ctx.selectedClipId) {
    const found = events.find((e) => e.id === ctx.selectedClipId);
    if (found) currentClipIdx = found.idx;
  }
  if (!indices.includes(currentClipIdx)) currentClipIdx = indices[0] ?? 0;

  const qEv = events[currentClipIdx];
  const nbMode = ctx.excludeSameRec ? 'other_recording' : 'all';

  // Pick 3 modality encoders for within-modal side-by-side comparison
  const xHead = ctx.pair.split('->')[0];
  const activeAudio = ['eat', 'sslam', 'eat_large', 'dasheng_tokenizer', 'clap'].includes(xHead) && ngDs.within_space?.[xHead] ? xHead : 'eat';
  const withinCols = [
    { enc: activeAudio, label: `Audio · ${encName(activeAudio, ctx.index, ctx.tier1Encoders)}` },
    { enc: 'vjepa', label: `Video · ${encName('vjepa', ctx.index, ctx.tier1Encoders)}` },
    { enc: 'qwen', label: `Text · ${encName('qwen', ctx.index, ctx.tier1Encoders)}` },
  ].filter((c) => ngDs.within_space?.[c.enc]?.[nbMode]?.[currentClipIdx]);

  // Count how many columns contain each neighbor ID so shared neighbors stand out
  const colCounts = new Map();
  for (const col of withinCols) {
    const list = ngDs.within_space[col.enc][nbMode][currentClipIdx]?.neighbors || [];
    for (const n of list) colCounts.set(n.idx, (colCounts.get(n.idx) || 0) + 1);
  }

  const analytic = isAnalyticOnly(ctx);
  const renderNbCard = (item, rank, { isPartner = false, sharedCount = 0 } = {}) => {
    const ev = events[item.idx];
    if (!ev) return '';
    const sameRec = ev.idx !== currentClipIdx && ev.source_id && ev.source_id === qEv.source_id;
    const sameTxt = ev.idx !== currentClipIdx && ev.text && ev.text === qEv.text;
    const headTitle = analytic ? ev.id : clipTxt(ev.text || ev.id, 38);
    return `<article class="mq-nb-item${isPartner ? ' is-partner' : (sharedCount >= 2 ? ' is-shared' : '')}">
      <div class="mq-nb-top">
        <b>#${rank} · ${esc(headTitle)}</b>
        <span style="font-variant-numeric:tabular-nums;color:var(--ink-subtle)">${item.sim != null ? `cos ${item.sim.toFixed(3)}` : ''}</span>
      </div>
      <div class="mq-nb-badges">
        ${isPartner ? '<span class="badge badge-paired">★ Recorded Partner</span>' : ''}
        ${sharedCount >= 2 ? `<span class="badge badge-core">Shared in ${sharedCount} modalities</span>` : ''}
        ${sameRec ? '<span class="badge badge-warn">Same recording</span>' : ''}
        ${sameTxt ? '<span class="badge">Same label class</span>' : ''}
      </div>
      <div class="clip-meta" style="margin:0.15rem 0">${analytic ? `Rec <code>${esc(ev.source_id)}</code>` : `<code>${esc(ev.id)}</code> · <code>${esc(ev.source_id)}</code>`}</div>
      ${analytic ? '' : `
      ${ev.video && isMediaAvailable(ctx, ev.video) ? `<video controls playsinline preload="none" src="${esc(ev.video)}#t=0.1"></video>` : (ev.video ? mediaOmittedHtml(ctx, 'Video') : '')}
      ${ev.audio && isMediaAvailable(ctx, ev.audio) ? `<audio controls preload="none" src="${esc(ev.audio)}"></audio>` : (ev.audio ? mediaOmittedHtml(ctx, 'Audio') : '')}`}
      <button type="button" class="btn-sm mq-pivot-btn" data-mq-pivot="${ev.idx}">Set as Query ↗</button>
    </article>`;
  };

  let neighborsHtml = '';
  if (neighborView === 'within') {
    neighborsHtml = `<div class="mq-neighbors-grid cols-${Math.max(1, withinCols.length)}">
      ${withinCols.map((col) => {
        const list = ngDs.within_space[col.enc][nbMode][currentClipIdx]?.neighbors || [];
        return `<div class="mq-col">
          <div class="mq-col-head">
            <strong>${esc(col.label)}</strong>
            <span class="badge">${ctx.excludeSameRec ? 'Other recs' : 'All'} top-${list.length}</span>
          </div>
          <div class="mq-nb-list">${list.map((item, i) => renderNbCard(item, i + 1, { sharedCount: colCounts.get(item.idx) || 0 })).join('') || '<p class="pp-empty">No eligible neighbors.</p>'}</div>
        </div>`;
      }).join('')}
    </div>`;
  } else {
    const pEntry = pairedList[currentClipIdx];
    const wEntry = whitenedList[currentClipIdx];
    const gEntry = geowarpList[currentClipIdx];
    const filterFn = (list) => (ctx.excludeSameRec ? list.filter((it) => it.idx === currentClipIdx || events[it.idx]?.source_id !== qEv.source_id) : list);
    const crossCols = [
      { title: `Paired Orthogonal (${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)}, ${dir})`, entry: pEntry },
      { title: 'PC-Deflated Procrustes (0.1·I)', entry: wEntry },
      ...(gEntry ? [{ title: 'Unpaired GeoWarP (0 pairs)', entry: gEntry }] : []),
    ];
    neighborsHtml = `<div class="mq-neighbors-grid cols-${crossCols.length >= 3 ? 3 : 2}">
      ${crossCols.map((col) => {
        const list = filterFn(col.entry?.topk || []);
        const rankBadge = col.entry?.partner_rank != null ? `Partner rank #${col.entry.partner_rank}/${events.length}` : 'Not available';
        return `<div class="mq-col">
          <div class="mq-col-head">
            <strong>${esc(col.title)}</strong>
            <span class="badge badge-paired">${esc(rankBadge)}</span>
          </div>
          <div class="mq-nb-list">${list.map((item, i) => renderNbCard(item, i + 1, { isPartner: item.idx === currentClipIdx })).join('') || '<p class="pp-empty">No cross-modal predictions published for this clip.</p>'}</div>
        </div>`;
      }).join('')}
    </div>`;
  }

  const pRank = pairedList[currentClipIdx]?.partner_rank;
  const wRank = whitenedList[currentClipIdx]?.partner_rank;
  const gRank = geowarpList[currentClipIdx]?.partner_rank;

  const dsBtns = (ctx.datasets || []).map((d) =>
    `<button type="button" class="seg-btn" data-mq-ds="${esc(d.id)}" aria-pressed="${d.id === ds.id}">${esc(d.name)}</button>`
  ).join('');
  const pairOpts = (ctx.pairKeys || []).map((k) =>
    `<option value="${esc(k)}"${k === ctx.pair ? ' selected' : ''}>${esc(pairLabel(k, ctx.index, ctx.tier1Encoders))}</option>`
  ).join('');

  mount.innerHTML = `<div class="fig-card" id="fig-media-explorer">
    <div class="fig-controls" style="margin-bottom:0.75rem">
      <div class="seg-group" role="group" aria-label="Explorer cohort">${dsBtns}</div>
      <label style="display:inline-flex;align-items:center;gap:0.35rem;font-weight:600;color:var(--muted)">Pair <select id="mq-pair-sel">${pairOpts}</select></label>
    </div>
    <div class="mq-search-bar">
      <label class="mq-field">Search clips (${indices.length}/${events.length} matched)
        <input type="search" id="mq-search" value="${esc(searchQuery)}" placeholder="${analytic ? 'e.g. P01, gh-2015, ego4d…' : 'e.g. ceramic, pour, P02_03, violin…'}">
      </label>
      <label class="mq-field">Select held-out clip (${esc(ds.name)})
        <select id="mq-clip-select">${indices.map((idx) => {
          const e = events[idx];
          const lbl = analytic ? e.id : clipTxt(e.text || e.id, 46);
          return `<option value="${idx}"${idx === currentClipIdx ? ' selected' : ''}>#${idx + 1} · ${esc(lbl)} (${esc(e.source_id)})</option>`;
        }).join('') || '<option value="-1">No clips match search</option>'}</select>
      </label>
      <label class="mq-field">Sort order
        <select id="mq-sort">
          <option value="default"${sortMode === 'default' ? ' selected' : ''}>Dataset order</option>
          <option value="exemplars"${sortMode === 'exemplars' ? ' selected' : ''}>6 preregistered first</option>
          <option value="source"${sortMode === 'source' ? ' selected' : ''}>Recording ID</option>
          <option value="rank_best"${sortMode === 'rank_best' ? ' selected' : ''}>Best Paired Rank</option>
          <option value="rank_worst"${sortMode === 'rank_worst' ? ' selected' : ''}>Worst Paired Rank</option>
        </select>
      </label>
      <label class="nb-toggle-pill${ctx.excludeSameRec ? ' is-on' : ''}">
        <input type="checkbox" id="mq-exclude-rec" ${ctx.excludeSameRec ? 'checked' : ''}>
        Exclude same recording
      </label>
    </div>

    ${qEv ? (analytic ? (() => {
      const nTot = Math.max(1, events.length);
      const rankBars = [
        { lbl: 'Paired Orth.', r: pRank, col: '#00a37e' },
        { lbl: 'PC-Deflated', r: wRank, col: '#7a62f0' },
        { lbl: 'Unpaired GeoWarP', r: gRank, col: '#0070e0' },
      ];
      const rankSvg = `<svg viewBox="0 0 284 98" role="img" aria-label="Cross-method partner rank profile">
        <line x1="90" y1="6" x2="90" y2="82" stroke="#cccccc"/>
        <line x1="164" y1="6" x2="164" y2="82" stroke="#141414" stroke-opacity="0.55" stroke-dasharray="3 2"/>
        <text x="164" y="94" text-anchor="middle" font-size="8.4" fill="#5f5f5f">50% chance (#${Math.round(nTot / 2)})</text>
        ${rankBars.map((b, i) => {
          const y = 10 + i * 24;
          const frac = b.r != null ? Math.max(0.03, Math.min(1, b.r / nTot)) : 0;
          const w = (frac * 148).toFixed(1);
          return `<text x="86" y="${y + 11}" text-anchor="end" font-size="9.5" fill="#141414">${esc(b.lbl)}</text>
            ${b.r != null ? `<rect x="90" y="${y}" width="${w}" height="14" rx="2" fill="${b.col}"/><text x="${(90 + Number(w) + 4).toFixed(1)}" y="${y + 10.5}" font-size="9.1" font-weight="700" fill="${b.col}" paint-order="stroke" stroke="#ffffff" stroke-width="3" stroke-linejoin="round">#${b.r}/${nTot}</text>` : `<text x="94" y="${y + 10.5}" font-size="9" fill="#767676">—</text>`}`;
        }).join('')}
      </svg>`;

      const decayCols = ['#0070e0', '#00a37e', '#7a62f0'];
      const decayPaths = withinCols.map((col, ci) => {
        const list = (ngDs.within_space[col.enc][nbMode][currentClipIdx]?.neighbors || []).slice(0, 10);
        if (!list.length) return '';
        const pts = list.map((it, i) => {
          const x = 24 + (i / 9) * 236;
          const y = 80 - Math.max(0, Math.min(1, it.sim ?? 0)) * 64;
          return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
        }).join(' ');
        return `<path d="${pts}" fill="none" stroke="${decayCols[ci % 3]}" stroke-width="1.9"/>`;
      }).join('');
      const decaySvg = `<svg viewBox="0 0 284 98" role="img" aria-label="Within-space top-10 cosine decay">
        <line x1="24" y1="80" x2="262" y2="80" stroke="#cccccc"/><line x1="24" y1="16" x2="24" y2="80" stroke="#cccccc"/>
        <text x="20" y="20" text-anchor="end" font-size="8.5" fill="#767676">1.0</text>
        <text x="20" y="82" text-anchor="end" font-size="8.5" fill="#767676">0.0</text>
        ${decayPaths}
        <text x="142" y="94" text-anchor="middle" font-size="8.2" fill="#5f5f5f">Top-10 cosine (Audio blue · Video teal · Text violet)</text>
      </svg>`;

      const sameRecInTop10 = (ngDs.within_space?.[activeAudio]?.all?.[currentClipIdx]?.neighbors || [])
        .filter((it) => events[it.idx]?.source_id && events[it.idx].source_id === qEv.source_id).length;

      return `<div class="mq-query-stage">
        <div class="mq-stage-col">
          <h4>Cross-Method Partner Rank ↓</h4>
          ${rankSvg}
        </div>
        <div class="mq-stage-col">
          <h4>Within-Space Cosine Decay (Top-10)</h4>
          ${decaySvg}
        </div>
        <div class="mq-stage-col">
          <h4>Opaque Event &amp; Cluster Audit</h4>
          <div class="clip-meta">Event: <code>${esc(qEv.id)}</code></div>
          <div class="clip-meta">Recording: <code>${esc(qEv.source_id || '—')}</code>${qEv.is_exemplar ? ' <span class="badge badge-core">SHA-256 pre-set</span>' : ''}</div>
          <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.45rem">
            <span class="badge ${sameRecInTop10 > 0 ? 'badge-warn' : 'badge-paired'}">${sameRecInTop10}/10 audio top-10 same-rec</span>
            <span class="badge badge-paired">Paired: ${pRank != null ? `#${pRank}/${events.length}` : '—'}</span>
            ${gRank != null ? `<span class="badge badge-core">GeoWarP: #${gRank}/${events.length}</span>` : ''}
          </div>
          <div style="margin-top:0.55rem">
            <button type="button" class="btn-sm" id="mq-jump-nb">Inspect in Bipartite Graph ↓</button>
          </div>
        </div>
      </div>`;
    })() : `<div class="mq-query-stage">
      <div class="mq-stage-col">
        <h4>Query Video (.mp4)</h4>
        ${qEv.video && isMediaAvailable(ctx, qEv.video) ? `<video id="mq-q-video" controls playsinline preload="none" src="${esc(qEv.video)}#t=0.1"></video>` : mediaOmittedHtml(ctx, 'Video')}
      </div>
      <div class="mq-stage-col">
        <h4>Query Audio Waveform (.wav)</h4>
        ${qEv.audio && isMediaAvailable(ctx, qEv.audio) ? `<div class="mq-wave-wrap">
          <canvas class="mq-wave-canvas" id="mq-wave-canvas" title="Click waveform to load peaks or seek audio"></canvas>
          <div class="mq-wave-meta"><span id="mq-wave-time">0.00s</span><span id="mq-wave-dur">—</span></div>
        </div>
        <audio id="mq-q-audio" controls preload="none" src="${esc(qEv.audio)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')}
      </div>
      <div class="mq-stage-col">
        <h4>Annotation &amp; Retrieval Ranks</h4>
        <blockquote class="clip-quote">“${esc(qEv.text || 'No text annotation')}”</blockquote>
        <div class="clip-meta">Event: <code>${esc(qEv.id)}</code></div>
        <div class="clip-meta">Recording: <code>${esc(qEv.source_id || '—')}</code>${qEv.is_exemplar ? ' <span class="badge badge-core">Preregistered exemplar</span>' : ''}</div>
        <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-top:0.5rem">
          <span class="badge badge-paired">Paired Orth rank: ${pRank != null ? `#${pRank}/${events.length}` : '—'}</span>
          <span class="badge badge-accent" title="PC-Deflated Procrustes (Σ = 0.9·Cov + 0.1·I)">PC-Deflated rank: ${wRank != null ? `#${wRank}/${events.length}` : '—'}</span>
          ${gRank != null ? `<span class="badge badge-core">GeoWarP rank: #${gRank}/${events.length}</span>` : ''}
        </div>
        <div style="margin-top:0.65rem">
          <button type="button" class="btn-sm" id="mq-jump-nb">Inspect in Neighbor Graph ↑</button>
        </div>
      </div>
    </div>`) : ''}

    <div class="fig-controls">
      <div class="seg-group" role="group" aria-label="Neighbor mode">
        <button type="button" class="seg-btn" data-mq-view="within" aria-pressed="${neighborView === 'within'}">Within-Modal Top-10 (Audio · Video · Text, No Map)</button>
        <button type="button" class="seg-btn" data-mq-view="cross" aria-pressed="${neighborView === 'cross'}">Cross-Modal Retrieved Top-10 (Fitted Maps)</button>
      </div>
      <span style="font-size:12px;color:var(--ink-muted)">Click any neighbor’s <b>Set as Query ↗</b> button to walk the latent neighborhood.</span>
    </div>

    ${neighborsHtml}
  </div>`;

  // Wire cohort, pair, search, sort, clip select, mode, pivot
  mount.querySelectorAll('[data-mq-ds]').forEach((b) => b.addEventListener('click', () => ctx.actions.setDataset(b.dataset.mqDs)));
  mount.querySelector('#mq-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
  mount.querySelector('#mq-search')?.addEventListener('input', (e) => {
    searchQuery = e.target.value;
    const pos = e.target.selectionStart;
    renderMediaExplorer(ctx);
    const inp = document.getElementById('mq-search');
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  mount.querySelector('#mq-clip-select')?.addEventListener('change', (e) => {
    const v = Number(e.target.value);
    if (v >= 0) { currentClipIdx = v; renderMediaExplorer(ctx); }
  });
  mount.querySelector('#mq-sort')?.addEventListener('change', (e) => {
    sortMode = e.target.value;
    renderMediaExplorer(ctx);
  });
  mount.querySelector('#mq-exclude-rec')?.addEventListener('change', (e) => ctx.actions.setExcludeSameRec(e.target.checked));
  mount.querySelectorAll('[data-mq-view]').forEach((b) => b.addEventListener('click', () => {
    neighborView = b.dataset.mqView;
    renderMediaExplorer(ctx);
  }));
  mount.querySelectorAll('[data-mq-pivot]').forEach((b) => b.addEventListener('click', () => {
    currentClipIdx = Number(b.dataset.mqPivot);
    renderMediaExplorer(ctx);
  }));
  mount.querySelector('#mq-jump-nb')?.addEventListener('click', () => {
    if (qEv) ctx.actions.openClipInNeighborGraph(ds.id, qEv.id);
  });

  // Render interactive Web Audio waveform lazily (zero media fetch on page load; decodes on Play or canvas click, or immediately if already cached)
  const waveCanvas = document.getElementById('mq-wave-canvas');
  const audioEl = document.getElementById('mq-q-audio');
  const timeEl = document.getElementById('mq-wave-time');
  const durEl = document.getElementById('mq-wave-dur');
  if (!analytic && waveCanvas && qEv?.audio) {
    let cachedPeaks = waveformCache.get(qEv.audio)?.peaks || null;
    let loading = false;
    if (cachedPeaks) {
      if (durEl) durEl.textContent = `${waveformCache.get(qEv.audio).duration.toFixed(2)}s`;
      drawWaveform(waveCanvas, cachedPeaks, 0);
    } else {
      drawWaveform(waveCanvas, null, 0);
    }

    const ensurePeaks = () => {
      if (cachedPeaks || loading) return;
      loading = true;
      decodeWaveformPeaks(qEv.audio).then((res) => {
        if (!res || !document.body.contains(waveCanvas)) return;
        cachedPeaks = res.peaks;
        if (durEl) durEl.textContent = `${res.duration.toFixed(2)}s`;
        const prog = audioEl && audioEl.duration ? audioEl.currentTime / audioEl.duration : 0;
        drawWaveform(waveCanvas, cachedPeaks, prog);
      }).catch(() => {
        if (document.body.contains(waveCanvas)) drawWaveform(waveCanvas, new Float32Array(64).fill(0.15), 0);
      });
    };

    if (audioEl) {
      const updateHead = () => {
        const dur = audioEl.duration || 0;
        const prog = dur > 0 ? audioEl.currentTime / dur : 0;
        if (timeEl) timeEl.textContent = `${audioEl.currentTime.toFixed(2)}s`;
        if (cachedPeaks) drawWaveform(waveCanvas, cachedPeaks, prog);
      };
      audioEl.addEventListener('play', ensurePeaks);
      audioEl.addEventListener('timeupdate', updateHead);
      audioEl.addEventListener('seeked', updateHead);
      waveCanvas.addEventListener('click', (e) => {
        ensurePeaks();
        const rect = waveCanvas.getBoundingClientRect();
        const frac = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
        if (audioEl.duration && Number.isFinite(audioEl.duration)) {
          audioEl.currentTime = frac * audioEl.duration;
          updateHead();
        }
      });
    }
  }

  mount.setAttribute('aria-busy', 'false');
}
