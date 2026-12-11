// Module 3: Interactive Node-Edge Neighbor Agreement Graph
// Covers all 236 held-out events via neighbor-graphs.json (falls back cleanly to index.json#examples)
// with a mandatory "Exclude Same-Recording Neighbors" toggle and live leakage-delta readout.
import { esc, encName, pairLabel, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml } from './app.js';
import { exportToolbarHtml, wireExportToolbar } from './export.js';

const C = {
  ink: '#141414',
  muted: '#5f5f5f',
  subtle: '#767676',
  rule: '#e4e4e4',
  primary: '#0070e0',
  paired: '#00a37e',
  warn: '#e07b12',
  accent: '#7a62f0',
  nodeMuted: '#6b7280',
};

const ROW = 42, TOP = 68, LX = 335, RX = 465, SHORT = 34;

let clipFilter = 'all';         // 'all' | 'exemplars'
let mapMethod = 'auto';         // 'auto' | 'wasserstein_procrustes' | 'paired_procrustes' | 'whitened_procrustes'
let localQueryIdx = 0;
let selectedNode = null;

const clip = (s, n) => {
  const str = String(s ?? '');
  return str.length > n ? `${str.slice(0, n - 1)}…` : str;
};

function normalizeDatasetData(ctx) {
  const ds = ctx.activeDataset;
  if (!ds) return null;
  const [xEnc, yEnc] = String(ctx.pair || '->').split('->');
  const dir = ctx.direction;
  const ngDs = ctx.neighborGraphs?.datasets?.[ds.id];

  if (ngDs && Array.isArray(ngDs.events) && ngDs.events.length) {
    const wx = ngDs.within_space?.[xEnc];
    const wy = ngDs.within_space?.[yEnc];
    if (wx && wy) {
      const modeKey = ctx.excludeSameRec ? 'other_recording' : 'all';
      const cs = ngDs.cross_space?.[ctx.pair] || {};
      const leakage = ngDs.pair_leakage_summary?.[ctx.pair] || null;
      return {
        source: 'neighbor-graphs',
        ds, xEnc, yEnc, dir,
        hasMultiRec: Boolean(ngDs.has_multi_event_recordings),
        events: ngDs.events,
        leakage,
        getNeighbors: (qIdx, mode = modeKey) => ({
          x: wx[mode]?.[qIdx]?.neighbors || [],
          y: wy[mode]?.[qIdx]?.neighbors || [],
          xTies: wx[mode]?.[qIdx]?.tie_count_at_k || 0,
          yTies: wy[mode]?.[qIdx]?.tie_count_at_k || 0,
        }),
        getCrossSpace: (qIdx, meth) => {
          const tryOrder = meth === 'auto'
            ? ['wasserstein_procrustes', 'paired_procrustes', 'whitened_procrustes']
            : [meth];
          for (const m of tryOrder) {
            const entry = cs[m]?.[dir]?.[qIdx];
            if (entry) return { method: m, entry };
          }
          return null;
        },
      };
    }
  }

  // Fallback to index.json#examples (6 preregistered queries)
  const ex = ds.examples;
  if (ex?.state === 'measured' && Array.isArray(ex.queries) && ex.queries.length) {
    const idList = Object.keys(ex.events || {});
    const idxOf = new Map(idList.map((id, i) => [id, i]));
    const events = idList.map((id, idx) => {
      const e = ex.events[id] || {};
      return {
        idx, id, source_id: e.source || '', text: e.text || '',
        audio: e.audio ? `../${String(e.audio).replace(/^\/+/, '')}` : null,
        video: e.video ? `../${String(e.video).replace(/^\/+/, '')}` : null,
        has_audio: Boolean(e.audio), has_video: Boolean(e.video),
        is_exemplar: ex.queries.some((q) => q.id === id),
      };
    });
    const qMap = new Map(ex.queries.map((q) => [idxOf.get(q.id), q.pairs?.[ctx.pair]]));
    return {
      source: 'index-fallback',
      ds, xEnc, yEnc, dir,
      hasMultiRec: (ds.cohort?.test_sources ?? 0) < (ds.cohort?.test ?? ds.test ?? 0),
      events,
      exemplarOnly: true,
      leakage: null,
      getNeighbors: (qIdx) => {
        const p = qMap.get(qIdx);
        const qSrc = events[qIdx]?.source_id;
        const wrap = (arr) => (arr || []).map((id) => {
          const i = idxOf.get(id);
          return i != null ? { idx: i, sim: null, same_source: Boolean(qSrc && events[i]?.source_id === qSrc) } : null;
        }).filter(Boolean);
        let x = wrap(p?.x_neighbors), y = wrap(p?.y_neighbors);
        if (ctx.excludeSameRec) {
          x = x.filter((n) => !n.same_source);
          y = y.filter((n) => !n.same_source);
        }
        return { x, y, xTies: 0, yTies: 0 };
      },
      getCrossSpace: (qIdx) => {
        const f = qMap.get(qIdx)?.fit?.[dir];
        if (!f) return null;
        return {
          method: 'wasserstein_procrustes',
          entry: {
            partner_rank: f.rank,
            tied_with_partner: f.tied_with_partner || 0,
            topk: (f.predicted?.ids || []).map((id) => ({ idx: idxOf.get(id), sim: f.predicted?.score })).filter((x) => x.idx != null),
          },
        };
      },
    };
  }
  return null;
}

function methodNice(m) {
  if (m === 'wasserstein_procrustes') return 'Unpaired GeoWarP';
  if (m === 'paired_procrustes') return 'Paired Orthogonal';
  if (m === 'whitened_procrustes') return 'PC-Deflated Procrustes (0.1·I)';
  return m || 'Fitted map';
}

export function renderExplorer(ctx) {
  const mount = document.getElementById('event-explorer');
  if (!mount) return;

  if (ctx.stage2Loading && !ctx.neighborGraphs) {
    mount.innerHTML = `<div class="fig-card"><p class="rs-loading">Loading bipartite neighbor agreement graph…</p></div>`;
    mount.setAttribute('aria-busy', 'true');
    return;
  }

  const model = normalizeDatasetData(ctx);
  if (!model) {
    mount.innerHTML = `<div class="fig-card"><div class="pp-empty">No neighbor graph data published for <b>${esc(ctx.activeDataset?.name || ctx.dataset)}</b> and <b>${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</b>.</div></div>`;
    mount.setAttribute('aria-busy', 'false');
    return;
  }

  const eligibleIndices = model.exemplarOnly || clipFilter === 'exemplars'
    ? model.events.filter((e) => e.is_exemplar).map((e) => e.idx)
    : model.events.map((e) => e.idx);
  const queryPool = eligibleIndices.length ? eligibleIndices : model.events.map((e) => e.idx);

  // Sync with externally requested clip ID if present
  if (ctx.selectedClipId) {
    const found = model.events.find((e) => e.id === ctx.selectedClipId);
    if (found && queryPool.includes(found.idx)) localQueryIdx = found.idx;
  }
  if (!queryPool.includes(localQueryIdx)) localQueryIdx = queryPool[0];

  const qEv = model.events[localQueryIdx];
  const nbCur = model.getNeighbors(localQueryIdx, ctx.excludeSameRec ? 'other_recording' : 'all');
  const nbAll = model.getNeighbors(localQueryIdx, 'all');
  const nbOther = model.getNeighbors(localQueryIdx, 'other_recording');

  const sharedOf = (nb) => {
    const ySet = new Set(nb.y.map((n) => n.idx));
    return nb.x.filter((n) => ySet.has(n.idx)).map((n) => n.idx);
  };
  const sharedCur = sharedOf(nbCur);
  const sharedAll = sharedOf(nbAll);
  const sharedOther = sharedOf(nbOther);
  const sameRecSharedInAll = sharedAll.filter((idx) => model.events[idx]?.source_id === qEv.source_id).length;

  const csHit = model.getCrossSpace(localQueryIdx, mapMethod);
  const srcSide = model.dir === 'x_to_y' ? 'L' : 'R';
  const tgtSide = srcSide === 'L' ? 'R' : 'L';

  // Build bipartite node lists
  const cols = { L: [], R: [] };
  nbCur.x.forEach((n, i) => cols.L.push({ idx: n.idx, rank: i + 1, sim: n.sim, sameSource: n.same_source, side: 'L', roles: ['neighbor'], y: TOP + i * ROW + ROW / 2 }));
  nbCur.y.forEach((n, i) => cols.R.push({ idx: n.idx, rank: i + 1, sim: n.sim, sameSource: n.same_source, side: 'R', roles: ['neighbor'], y: TOP + i * ROW + ROW / 2 }));

  const nRows = Math.max(10, nbCur.x.length, nbCur.y.length);
  const sepY = TOP + nRows * ROW + 20;
  const extraY0 = sepY + 34;

  const topPicks = (csHit?.entry?.topk || []).slice(0, 3);
  const partnerIsTop = topPicks.length && topPicks[0].idx === localQueryIdx;
  const extraNodes = [{ idx: localQueryIdx, roles: partnerIsTop ? ['partner', 'pick'] : ['partner'], sim: partnerIsTop ? topPicks[0].sim : null, extra: true }];
  if (topPicks.length && !partnerIsTop) {
    extraNodes.push({ idx: topPicks[0].idx, roles: ['pick'], sim: topPicks[0].sim, extra: true });
  }
  extraNodes.forEach((n, i) => { n.side = tgtSide; n.y = extraY0 + i * ROW; cols[tgtSide].push(n); });
  const queryNode = { idx: localQueryIdx, roles: ['query'], side: srcSide, y: extraY0, extra: true, query: true };
  cols[srcSide].push(queryNode);

  // Build shared-ID edges
  const edges = [];
  cols.L.forEach((l) => cols.R.forEach((r) => {
    if (l.idx === r.idx) {
      const kind = (l.extra || r.extra) ? ((l.query || r.query) ? 'partner' : 'pick') : 'shared';
      edges.push({ l, r, kind });
    }
  }));

  if (!selectedNode || selectedNode.qIdx !== localQueryIdx || !model.events[selectedNode.idx]) {
    const def = extraNodes.find((n) => n.roles.includes('pick')) || cols[tgtSide][0] || extraNodes[0];
    selectedNode = { idx: def.idx, side: def.side, query: false, qIdx: localQueryIdx };
  }

  const svgH = extraY0 + Math.max(1, extraNodes.length) * ROW + 16;
  const sharedSet = new Set(sharedCur);

  const edgeSvg = edges.map((e) => {
    const col = e.kind === 'partner' ? C.paired : (e.kind === 'pick' ? C.warn : C.primary);
    const dash = e.kind === 'partner' ? ' stroke-dasharray="3 4"' : (e.kind === 'pick' ? ' stroke-dasharray="5 3"' : '');
    return `<path d="M${LX} ${e.l.y} C${LX + 56} ${e.l.y} ${RX - 56} ${e.r.y} ${RX} ${e.r.y}" fill="none" stroke="${col}" stroke-width="${e.kind === 'shared' ? 2.2 : 2}" stroke-opacity="0.78"${dash}/>`;
  }).join('');

  const nodeSvg = [...cols.L, ...cols.R].map((n) => {
    const ev = model.events[n.idx];
    const cx = n.side === 'L' ? LX : RX;
    const anchor = n.side === 'L' ? 'end' : 'start';
    const tx = n.side === 'L' ? LX - 20 : RX + 20;
    const isOn = selectedNode && selectedNode.idx === n.idx && selectedNode.side === n.side && Boolean(selectedNode.query) === Boolean(n.query);
    const isShared = !n.extra && sharedSet.has(n.idx);
    const sameRec = !n.query && n.idx !== localQueryIdx && ev.source_id && ev.source_id === qEv.source_id;

    let shape = `<circle cx="${cx}" cy="${n.y}" r="9.5" fill="${isShared ? C.primary : C.nodeMuted}" stroke="#fff" stroke-width="1.5"/>`;
    let glyph = String(n.rank ?? '');
    if (n.roles.includes('query')) {
      shape = `<rect x="${cx - 9}" y="${n.y - 9}" width="18" height="18" rx="3" fill="${C.accent}" stroke="#fff" stroke-width="1.5"/>`;
      glyph = 'Q';
    } else if (n.roles.includes('partner')) {
      shape = `<rect x="${cx - 9}" y="${n.y - 9}" width="18" height="18" rx="3" fill="${C.paired}" stroke="#fff" stroke-width="1.5"/>`;
      glyph = 'P';
    } else if (n.roles.includes('pick')) {
      shape = `<polygon points="${cx},${n.y - 11} ${cx + 11},${n.y} ${cx},${n.y + 11} ${cx - 11},${n.y}" fill="${C.warn}" stroke="#fff" stroke-width="1.5"/>`;
      glyph = 'M';
    }

    const subBits = [
      ev.source_id || ev.id,
      n.sim != null ? `cos ${n.sim.toFixed(2)}` : '',
      sameRec ? 'SAME REC' : '',
    ].filter(Boolean).join(' · ');

    const analytic = isAnalyticOnly(ctx);
    const nodeLabel = analytic ? ev.id : (ev.text || ev.id);
    return `<g class="nb-node${isOn ? ' is-sel' : ''}" role="button" tabindex="0" data-nb-idx="${n.idx}" data-nb-side="${n.side}" data-nb-query="${n.query ? 1 : 0}" aria-label="${esc(`${nodeLabel} (${subBits})`)}">
      <title>${esc(`${nodeLabel} · ${subBits}`)}</title>
      <rect class="nb-hit" x="${n.side === 'L' ? 4 : RX - 16}" y="${n.y - ROW / 2 + 2}" width="${n.side === 'L' ? LX + 12 : 800 - RX - 4}" height="${ROW - 4}" rx="3"/>
      ${isOn ? `<circle cx="${cx}" cy="${n.y}" r="14.5" fill="none" stroke="${C.ink}" stroke-width="2.2"/>` : ''}
      ${shape}
      <text x="${cx}" y="${n.y + 3.5}" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">${glyph}</text>
      <text x="${tx}" y="${n.y - 2}" text-anchor="${anchor}" font-size="12" font-weight="${isOn ? '700' : '500'}" fill="${C.ink}">${esc(clip(nodeLabel, SHORT))}</text>
      <text x="${tx}" y="${n.y + 12}" text-anchor="${anchor}" font-size="10" fill="${sameRec ? C.warn : C.subtle}" font-weight="${sameRec ? '700' : '400'}">${esc(clip(subBits, 44))}</text>
    </g>`;
  }).join('');

  const hasCohortLeak = model.leakage
    && typeof model.leakage.all_mutual_knn === 'number' && Number.isFinite(model.leakage.all_mutual_knn)
    && typeof model.leakage.other_recording_mutual_knn === 'number' && Number.isFinite(model.leakage.other_recording_mutual_knn)
    && typeof model.leakage.leakage_delta === 'number' && Number.isFinite(model.leakage.leakage_delta);
  const cohortLeakText = hasCohortLeak
    ? (() => {
        const dPp = 100 * model.leakage.leakage_delta;
        const deltaStr = dPp >= 0 ? `−${dPp.toFixed(1)} pp` : `+${Math.abs(dPp).toFixed(1)} pp`;
        const shareStr = typeof model.leakage.same_source_share_in_shared_edges === 'number' && Number.isFinite(model.leakage.same_source_share_in_shared_edges)
          ? `; ${(100 * model.leakage.same_source_share_in_shared_edges).toFixed(0)}% of shared edges are same-recording`
          : '';
        return `Cohort-wide mutual top-10 changes from <b>${(100 * model.leakage.all_mutual_knn).toFixed(1)}%</b> → <b>${(100 * model.leakage.other_recording_mutual_knn).toFixed(1)}%</b> (Δ = ${deltaStr}${shareStr}).`;
      })()
    : '';

  const leakageBanner = model.hasMultiRec
    ? `<div class="q-chip-strip" style="margin-top:0">
        <span class="q-chip ${ctx.excludeSameRec ? 'is-teal' : 'is-warn'}"><span class="q-k">Leakage Check (${esc(model.ds.name)})</span> All <b>${sharedAll.length}/10</b> (${sameRecSharedInAll} same-rec) vs. Other-Rec <b>${sharedOther.length}/10</b></span>
        ${cohortLeakText ? `<span class="q-chip">${cohortLeakText}</span>` : ''}
      </div>`
    : `<div class="q-chip-strip" style="margin-top:0">
        <span class="q-chip is-teal"><span class="q-k">Recording Structure (${esc(model.ds.name)})</span> 1 clip/rec · All = Other-Rec (${sharedCur.length}/10 shared)</span>
      </div>`;

  const selEv = model.events[selectedNode.idx] || qEv;
  const rankInX = nbCur.x.findIndex((n) => n.idx === selEv.idx);
  const rankInY = nbCur.y.findIndex((n) => n.idx === selEv.idx);
  const selNotes = [];
  if (selEv.idx === localQueryIdx) selNotes.push('This is the query / recorded partner itself.');
  if (rankInX >= 0 && rankInY >= 0) selNotes.push(`In BOTH independent top-10 lists: #${rankInX + 1} in ${encName(model.xEnc, ctx.index)} and #${rankInY + 1} in ${encName(model.yEnc, ctx.index)}.`);
  else if (rankInX >= 0) selNotes.push(`Rank #${rankInX + 1} in ${encName(model.xEnc, ctx.index)} only (not in ${encName(model.yEnc, ctx.index)} top-10).`);
  else if (rankInY >= 0) selNotes.push(`Rank #${rankInY + 1} in ${encName(model.yEnc, ctx.index)} only (not in ${encName(model.xEnc, ctx.index)} top-10).`);
  if (selEv.idx !== localQueryIdx && selEv.source_id && selEv.source_id === qEv.source_id) selNotes.push('Same recording as the query (recording-identity match).');
  if (selEv.idx !== localQueryIdx && selEv.text && selEv.text === qEv.text) selNotes.push('Identical annotation text / class label as the query.');
  if (csHit) selNotes.push(`${methodNice(csHit.method)} partner rank for this query: #${csHit.entry.partner_rank} of ${model.events.length}.`);

  const analytic = isAnalyticOnly(ctx);
  const clipMedia = (ev) => (analytic
    ? `<div class="clip-meta" style="margin-bottom:0.25rem">Opaque Event <code>${esc(ev.id)}</code> · Rec <code>${esc(ev.source_id || '—')}</code></div>`
    : `
    <blockquote class="clip-quote">“${esc(ev.text || 'No annotation')}”</blockquote>
    <div class="clip-meta">Event <code>${esc(ev.id)}</code> · Rec <code>${esc(ev.source_id || '—')}</code></div>
    ${ev.video && isMediaAvailable(ctx, ev.video) ? `<video controls playsinline preload="none" src="${esc(ev.video)}#t=0.1"></video>` : mediaOmittedHtml(ctx, 'Video')}
    ${ev.audio && isMediaAvailable(ctx, ev.audio) ? `<audio controls preload="none" src="${esc(ev.audio)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')}
  `);

  const csvHeaders = ['Side', 'Rank', 'Event ID', 'Recording', 'Text', 'Cosine', 'Shared', 'Same Recording'];
  const csvRows = [
    ...nbCur.x.map((n, i) => [encName(model.xEnc, ctx.index), String(i + 1), model.events[n.idx].id, model.events[n.idx].source_id, model.events[n.idx].text, n.sim?.toFixed(4) ?? '', sharedSet.has(n.idx) ? 'yes' : 'no', n.same_source ? 'yes' : 'no']),
    ...nbCur.y.map((n, i) => [encName(model.yEnc, ctx.index), String(i + 1), model.events[n.idx].id, model.events[n.idx].source_id, model.events[n.idx].text, n.sim?.toFixed(4) ?? '', sharedSet.has(n.idx) ? 'yes' : 'no', n.same_source ? 'yes' : 'no']),
  ];

  mount.innerHTML = `<div class="fig-card" id="fig-neighbors">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Fig. 6.2 · Bipartite Neighbor Agreement</span>
        <h3 class="fig-title">Bipartite neighbor agreement graph — ${esc(model.ds.name)} · ${esc(pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders))}</h3>
      </div>
      ${exportToolbarHtml('fig-neighbors')}
    </div>
    <div class="q-chip-strip">
      <span class="q-chip">${ctx.excludeSameRec ? '<b>Other recordings only</b>' : 'All held-out clips'} · Within-space top-10</span>
      <span class="q-chip is-guard">Deterministic encoder-seed tie-break on identical texts</span>
      ${!analytic && ctx.shareManifest?.ego4d_text_redacted ? `<span class="q-chip is-warn">Ego4D narrations redacted in public build</span>` : ''}
    </div>

    <div class="nb-toolbar">
      <label class="nb-toggle-pill${ctx.excludeSameRec ? ' is-on' : ''}">
        <input type="checkbox" id="nb-exclude-rec" ${ctx.excludeSameRec ? 'checked' : ''}>
        Exclude Same-Recording Neighbors
      </label>
      <label style="display:inline-flex;align-items:center;gap:0.4rem">Query clip
        <select id="nb-query-select" style="max-width:320px">${queryPool.map((idx) => {
          const e = model.events[idx];
          const lbl = analytic ? e.id : clip(e.text || e.id, 38);
          return `<option value="${idx}"${idx === localQueryIdx ? ' selected' : ''}>#${idx + 1} · ${esc(lbl)} (${esc(e.source_id || e.id)})</option>`;
        }).join('')}</select>
      </label>
      <div style="display:inline-flex;gap:0.25rem">
        <button type="button" class="btn-sm" id="nb-prev" title="Previous clip">← Prev</button>
        <button type="button" class="btn-sm" id="nb-next" title="Next clip">Next →</button>
      </div>
      ${!model.exemplarOnly ? `<div class="seg-group" role="group" aria-label="Clip subset">
        <button type="button" class="seg-btn" data-nb-filter="all" aria-pressed="${clipFilter === 'all'}">All ${model.events.length} Clips</button>
        <button type="button" class="seg-btn" data-nb-filter="exemplars" aria-pressed="${clipFilter === 'exemplars'}">6 Preregistered</button>
      </div>` : ''}
      <label style="display:inline-flex;align-items:center;gap:0.35rem">Map pick
        <select id="nb-map-method">
          <option value="auto"${mapMethod === 'auto' ? ' selected' : ''}>Auto (GeoWarP → Paired)</option>
          <option value="paired_procrustes"${mapMethod === 'paired_procrustes' ? ' selected' : ''}>Paired Orthogonal</option>
          <option value="whitened_procrustes"${mapMethod === 'whitened_procrustes' ? ' selected' : ''}>PC-Deflated Procrustes (0.1·I)</option>
          <option value="wasserstein_procrustes"${mapMethod === 'wasserstein_procrustes' ? ' selected' : ''}>Unpaired GeoWarP (6 exemplars)</option>
        </select>
      </label>
    </div>

    ${leakageBanner}

    <div class="nb-main">
      <div class="nb-graph-wrap">
        <svg class="nb-svg" viewBox="0 0 800 ${svgH}" role="img" aria-label="Bipartite top-10 neighbor agreement graph">
          <text x="400" y="15" text-anchor="middle" font-size="10.5" fill="${C.subtle}">Curved lines link identical held-out event IDs (${sharedCur.length}/10 shared${ctx.excludeSameRec ? ', other recordings only' : ''})</text>
          <text x="${LX + 8}" y="34" text-anchor="end" font-size="14" font-weight="700" fill="${C.ink}">${esc(encName(model.xEnc, ctx.index))}</text>
          <text x="${LX + 8}" y="49" text-anchor="end" font-size="10.5" fill="${C.muted}">Own top-10 (no map)${nbCur.xTies ? ` · ${nbCur.xTies} ties@10` : ''}</text>
          <text x="${RX - 8}" y="34" text-anchor="start" font-size="14" font-weight="700" fill="${C.ink}">${esc(encName(model.yEnc, ctx.index))}</text>
          <text x="${RX - 8}" y="49" text-anchor="start" font-size="10.5" fill="${C.muted}">Own top-10 (no map)${nbCur.yTies ? ` · ${nbCur.yTies} ties@10` : ''}</text>
          <line x1="${LX}" y1="${TOP - 6}" x2="${LX}" y2="${TOP + nRows * ROW - 6}" stroke="${C.rule}" stroke-width="2"/>
          <line x1="${RX}" y1="${TOP - 6}" x2="${RX}" y2="${TOP + nRows * ROW - 6}" stroke="${C.rule}" stroke-width="2"/>
          <text x="400" y="${sepY}" text-anchor="middle" font-size="11" font-style="italic" fill="${C.muted}">${csHit ? `${esc(methodNice(csHit.method))} (${esc(model.dir)}): Partner ranked #${csHit.entry.partner_rank} of ${model.events.length}` : 'No fitted-map score for this clip & method'}</text>
          ${edgeSvg}${nodeSvg}
        </svg>
      </div>
      <div class="nb-side">
        <section class="clip-card is-query">
          <h4><span>Query Event (Q)</span><button type="button" class="btn-sm" id="nb-open-q">Open in Media Explorer →</button></h4>
          ${clipMedia(qEv)}
        </section>
        <section class="clip-card is-selected">
          <h4><span>Selected Node</span><button type="button" class="btn-sm" id="nb-open-sel">Set as Query in Explorer →</button></h4>
          ${clipMedia(selEv)}
          <ul class="clip-notes">${selNotes.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        </section>
      </div>
    </div>
  </div>`;

  // Wire controls
  mount.querySelector('#nb-exclude-rec')?.addEventListener('change', (e) => ctx.actions.setExcludeSameRec(e.target.checked));
  mount.querySelector('#nb-query-select')?.addEventListener('change', (e) => {
    localQueryIdx = Number(e.target.value);
    selectedNode = null;
    renderExplorer(ctx);
  });
  mount.querySelector('#nb-prev')?.addEventListener('click', () => {
    const pos = queryPool.indexOf(localQueryIdx);
    localQueryIdx = queryPool[(pos - 1 + queryPool.length) % queryPool.length];
    selectedNode = null;
    renderExplorer(ctx);
  });
  mount.querySelector('#nb-next')?.addEventListener('click', () => {
    const pos = queryPool.indexOf(localQueryIdx);
    localQueryIdx = queryPool[(pos + 1) % queryPool.length];
    selectedNode = null;
    renderExplorer(ctx);
  });
  mount.querySelectorAll('[data-nb-filter]').forEach((b) => b.addEventListener('click', () => {
    clipFilter = b.dataset.nbFilter;
    selectedNode = null;
    renderExplorer(ctx);
  }));
  mount.querySelector('#nb-map-method')?.addEventListener('change', (e) => {
    mapMethod = e.target.value;
    selectedNode = null;
    renderExplorer(ctx);
  });
  mount.querySelectorAll('.nb-node').forEach((g) => {
    const pick = () => {
      selectedNode = { idx: Number(g.dataset.nbIdx), side: g.dataset.nbSide, query: g.dataset.nbQuery === '1', qIdx: localQueryIdx };
      renderExplorer(ctx);
    };
    g.addEventListener('click', pick);
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } });
  });
  mount.querySelector('#nb-open-q')?.addEventListener('click', () => ctx.actions.openClipInExplorer(model.ds.id, qEv.id));
  mount.querySelector('#nb-open-sel')?.addEventListener('click', () => ctx.actions.openClipInExplorer(model.ds.id, selEv.id));

  wireExportToolbar(document.getElementById('fig-neighbors'), {
    slug: () => `fig3-neighbors-${model.ds.id}-${qEv.id}-${ctx.excludeSameRec ? 'other-rec' : 'all'}`,
    getSvg: () => document.querySelector('#fig-neighbors svg.nb-svg'),
    getMeta: () => ({
      title: `Fig. 3: Neighbor Agreement — ${model.ds.name} (${pairLabel(ctx.pair, ctx.index, ctx.tier1Encoders)})`,
      subtitle: `Query: ${qEv.id}${analytic ? '' : ` ("${clip(qEv.text, 50)}")`} · ${ctx.excludeSameRec ? 'Same-recording excluded' : 'All held-out clips'} · ${sharedCur.length}/10 shared`,
      footer: `Sight · Sound · Text · ${new Date().toISOString().slice(0, 10)}`,
    }),
    getCsv: () => ({ headers: csvHeaders, rows: csvRows }),
  });

  mount.setAttribute('aria-busy', 'false');
}
