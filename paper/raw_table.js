// Module 5B: Complete 236-Clip Raw Per-Event Observation Table
// Searchable, filterable, multi-column sortable ledger of every held-out clip with lazy inline playback
// (preload="none", zero autoplay), exact ranks/cosines across GeoWarP/Paired/PC-Deflated, and CSV/JSON export.
import { esc, pairLabel, isAnalyticOnly, isMediaAvailable, mediaOmittedHtml } from './app.js';
import { exportCsv } from './export.js';

let cohortFilter = 'all';   // 'all' | 'teaser' | <dataset_id>
let searchTerm = '';
let sortKey = 'dataset';    // 'dataset' | 'source' | 'shared_all' | 'shared_other' | 'gw_rank' | 'paired_rank' | 'white_rank' | 'paired_cos'
let sortAsc = true;
const expandedMediaIds = new Set();

const fin = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const fmtRank = (v, n) => (v != null ? `#${Number.isInteger(v) ? v : v.toFixed(1)}/${n}` : '—');
const fmtCos = (v) => (v != null ? v.toFixed(3) : '—');
const clip = (s, n = 42) => {
  const t = String(s || '');
  return t.length > n ? `${t.slice(0, n - 1)}…` : t;
};

export function renderRawEventsTable(ctx) {
  const mount = document.getElementById('raw-table-mount');
  if (!mount) return;

  if (ctx.stage2Loading && !ctx.rawEventsTable) {
    mount.innerHTML = `<div class="fig-card"><p class="rs-loading">Loading 236-clip raw observation table…</p></div>`;
    mount.setAttribute('aria-busy', 'true');
    return;
  }

  const root = ctx.rawEventsTable;
  if (!root?.datasets) {
    mount.innerHTML = `<div class="fig-card"><div class="pp-empty">Raw 236-clip per-event observation table (<code>../prh/raw-events-table.json</code>) is unavailable.</div></div>`;
    mount.setAttribute('aria-busy', 'false');
    return;
  }

  const pair = ctx.pair;
  const dir = ctx.direction;

  // Flatten all rows across ordered datasets
  const allRows = [];
  for (const ds of ctx.datasets) {
    const rtDs = root.datasets[ds.id];
    if (!rtDs?.rows) continue;
    for (const r of rtDs.rows) {
      const p = r.pairs?.[pair] || {};
      const gw = p.geowarp?.[dir] || {};
      const po = p.paired_orthogonal?.[dir] || {};
      const wp = p.whitened_procrustes?.[dir] || {};
      const primaryTop1 = po.available ? po : (gw.available ? gw : wp);
      allRows.push({
        raw: r,
        nTest: rtDs.n_test,
        sharedAll: fin(p.shared_top10_all),
        sharedOther: fin(p.shared_top10_other_rec),
        gwRank: gw.available ? fin(gw.partner_rank) : null,
        gwCos: gw.available ? fin(gw.partner_cosine) : null,
        poRank: po.available ? fin(po.partner_rank) : null,
        poCos: po.available ? fin(po.partner_cosine) : null,
        wpRank: wp.available ? fin(wp.partner_rank) : null,
        wpCos: wp.available ? fin(wp.partner_cosine) : null,
        top1: primaryTop1,
        gwAvailable: Boolean(gw.available),
      });
    }
  }

  // Filter
  const term = searchTerm.trim().toLowerCase();
  const filtered = allRows.filter((item) => {
    const r = item.raw;
    if (cohortFilter === 'teaser' && !r.is_teaser_exemplar) return false;
    if (cohortFilter !== 'all' && cohortFilter !== 'teaser' && r.dataset_id !== cohortFilter) return false;
    if (!term) return true;
    return `${r.dataset_name} ${r.id} ${r.source_id} ${r.text} ${item.top1?.top1_text || ''}`.toLowerCase().includes(term);
  });

  // Sort
  const numCmp = (a, b) => {
    if (a == null && b == null) return 0;
    if (a == null) return 1;
    if (b == null) return -1;
    return sortAsc ? (a - b) : (b - a);
  };
  const strCmp = (a, b) => (sortAsc ? String(a).localeCompare(String(b)) : String(b).localeCompare(String(a)));
  filtered.sort((a, b) => {
    if (sortKey === 'source') return strCmp(a.raw.source_id, b.raw.source_id) || a.raw.idx - b.raw.idx;
    if (sortKey === 'shared_all') return numCmp(a.sharedAll, b.sharedAll);
    if (sortKey === 'shared_other') return numCmp(a.sharedOther, b.sharedOther);
    if (sortKey === 'gw_rank') return numCmp(a.gwRank, b.gwRank);
    if (sortKey === 'paired_rank') return numCmp(a.poRank, b.poRank);
    if (sortKey === 'white_rank') return numCmp(a.wpRank, b.wpRank);
    if (sortKey === 'paired_cos') return numCmp(a.poCos, b.poCos);
    return strCmp(a.raw.dataset_id, b.raw.dataset_id) || (sortAsc ? a.raw.idx - b.raw.idx : b.raw.idx - a.raw.idx);
  });

  const sortBtn = (key, label) => {
    const arrow = sortKey === key ? (sortAsc ? ' ↑' : ' ↓') : '';
    return `<button type="button" class="rt-sort-btn" data-rt-sort="${key}">${esc(label)}${arrow}</button>`;
  };

  const rowsHtml = filtered.map((it) => {
    const r = it.raw;
    const expanded = expandedMediaIds.has(r.id);
    const t1 = it.top1 || {};
    const tieCnt = Number.isFinite(t1.top1_tie_count) && t1.top1_tie_count > 1 ? t1.top1_tie_count : null;
    const rawCredit = fin(t1.top1_tie_split_credit ?? t1.top1_credit ?? t1.tie_split_credit);
    const credit = rawCredit != null ? rawCredit : (tieCnt && t1.top1_is_partner ? 1 / tieCnt : null);
    const tieBadge = tieCnt
      ? `<span class="badge badge-accent" title="Exact score tie among ${tieCnt} candidates; tie-split R@1 credit = ${credit != null ? credit.toFixed(2) : '0.00'}">tie ×${tieCnt}${credit != null ? ` · credit ${credit.toFixed(2)}` : ''}</span>`
      : '';
    const top1Badges = [
      t1.top1_is_partner ? '<span class="badge badge-paired">★ Partner</span>' : '',
      tieBadge,
      t1.top1_same_recording && !t1.top1_is_partner ? '<span class="badge badge-warn">Same Rec</span>' : '',
      t1.top1_same_text && !t1.top1_is_partner ? '<span class="badge">Same Text</span>' : '',
    ].filter(Boolean).join(' ');

    const analytic = isAnalyticOnly(ctx);
    return `<tr>
      <td>
        <b>${esc(r.dataset_name)}</b>${r.is_teaser_exemplar ? ' <span class="badge badge-core">Pre-set</span>' : ''}<br>
        <code style="font-size:10.5px">${esc(r.id)}</code>
      </td>
      <td>
        <code style="font-size:10.5px">${esc(r.source_id)}</code>
        ${r.same_recording_count > 1 ? `<br><span class="badge badge-warn">${r.same_recording_count} clips/rec</span>` : ''}
      </td>
      <td style="min-width:170px">
        ${analytic ? `<div><code>${esc(r.id)}</code></div>` : `<div>“${esc(clip(r.text || r.id, 64))}”</div>`}
        <div style="margin-top:0.25rem;display:flex;gap:0.25rem;flex-wrap:wrap">
          ${analytic ? '' : `<button type="button" class="btn-sm" data-rt-play="${esc(r.id)}">${expanded ? 'Hide media' : 'Play clip'}</button>`}
          <button type="button" class="btn-sm" data-rt-jump="graph" data-ds="${esc(r.dataset_id)}" data-id="${esc(r.id)}">Graph</button>
          <button type="button" class="btn-sm" data-rt-jump="proj" data-ds="${esc(r.dataset_id)}" data-id="${esc(r.id)}">3D</button>
          <button type="button" class="btn-sm" data-rt-jump="media" data-ds="${esc(r.dataset_id)}" data-id="${esc(r.id)}">${analytic ? 'Inspect' : 'Media'}</button>
        </div>
        ${!analytic && expanded ? `<div class="rt-inline-media">
          ${r.has_video && r.video ? (isMediaAvailable(ctx, r.video) ? `<video controls playsinline preload="none" src="${esc(r.video)}#t=0.1"></video>` : mediaOmittedHtml(ctx, 'Video')) : ''}
          ${r.has_audio && r.audio ? (isMediaAvailable(ctx, r.audio) ? `<audio controls preload="none" src="${esc(r.audio)}"></audio>` : mediaOmittedHtml(ctx, 'Audio')) : ''}
        </div>` : ''}
      </td>
      <td class="n">${it.sharedAll != null ? `${it.sharedAll}/10` : '—'}<br><small style="color:var(--ink-subtle)">other: ${it.sharedOther != null ? `${it.sharedOther}/10` : '—'}</small></td>
      <td class="n">${fmtRank(it.gwRank, it.nTest)}<br><small style="color:var(--ink-subtle)">cos ${fmtCos(it.gwCos)}</small></td>
      <td class="n">${fmtRank(it.poRank, it.nTest)}<br><small style="color:var(--ink-subtle)">cos ${fmtCos(it.poCos)}</small></td>
      <td class="n">${fmtRank(it.wpRank, it.nTest)}<br><small style="color:var(--ink-subtle)">cos ${fmtCos(it.wpCos)}</small></td>
      <td style="min-width:155px">
        ${t1.top1_id ? `<div title="${esc(t1.top1_id)}">${analytic ? `<code>${esc(t1.top1_id)}</code>` : esc(clip(t1.top1_text || t1.top1_id, 40))}</div><div>${top1Badges}</div>` : '—'}
      </td>
    </tr>`;
  }).join('');

  const csvHeaders = [
    'Dataset', 'Event_ID', 'Recording_ID', 'Same_Rec_Count', 'Is_Teaser', 'Text',
    'Shared_Top10_All', 'Shared_Top10_OtherRec',
    'GeoWarP_Rank', 'GeoWarP_Cosine',
    'Paired_Orth_Rank', 'Paired_Orth_Cosine',
    'PC_Deflated_Rank', 'PC_Deflated_Cosine',
    'Top1_Predicted_ID', 'Top1_Predicted_Text', 'Top1_Is_Partner', 'Top1_Tie_Count', 'Top1_Tie_Split_Credit', 'Top1_Same_Recording',
  ];

  const buildCsvRows = () => filtered.map((it) => {
    const t1 = it.top1 || {};
    const tieCnt = Number.isFinite(t1.top1_tie_count) ? t1.top1_tie_count : '';
    const credit = fin(t1.top1_tie_split_credit ?? t1.top1_credit ?? t1.tie_split_credit);
    return [
      it.raw.dataset_name, it.raw.id, it.raw.source_id, String(it.raw.same_recording_count ?? ''),
      it.raw.is_teaser_exemplar ? 'yes' : 'no', it.raw.text || '',
      it.sharedAll ?? '', it.sharedOther ?? '',
      it.gwRank ?? '', it.gwCos != null ? it.gwCos.toFixed(4) : '',
      it.poRank ?? '', it.poCos != null ? it.poCos.toFixed(4) : '',
      it.wpRank ?? '', it.wpCos != null ? it.wpCos.toFixed(4) : '',
      t1.top1_id || '', t1.top1_text || '',
      t1.top1_is_partner ? 'yes' : 'no', String(tieCnt), credit != null ? credit.toFixed(4) : '',
      t1.top1_same_recording ? 'yes' : 'no',
    ];
  });

  const pairOpts = (ctx.pairKeys || []).map((k) =>
    `<option value="${esc(k)}"${k === pair ? ' selected' : ''}>${esc(pairLabel(k, ctx.index, ctx.tier1Encoders))}</option>`
  ).join('');

  mount.innerHTML = `<div class="fig-card" id="fig-raw-table">
    <div class="fig-head">
      <div class="fig-title-wrap">
        <span class="fig-num">Table 6.1 · Raw Data Ledger</span>
        <h3 class="fig-title">All ${allRows.length} held-out events — ${esc(pairLabel(pair, ctx.index, ctx.tier1Encoders))} (${esc(dir)})</h3>
      </div>
      <div class="fig-export-bar">
        <button type="button" class="btn-sm" id="rt-dl-csv">CSV (${filtered.length} rows)</button>
        <a class="btn-sm" href="../prh/raw-events-table.json" download="raw-events-table.json" style="text-decoration:none">Raw JSON</a>
      </div>
    </div>
    <div class="q-chip-strip">
      <span class="q-chip">Showing <b>${filtered.length}/${allRows.length}</b> held-out clips</span>
      <span class="q-chip is-guard">Tie-split R@1 credit · <code>preload="none"</code></span>
    </div>

    <div class="rt-controls">
      <div class="seg-group" role="group" aria-label="Cohort filter">
        <button type="button" class="seg-btn" data-rt-cohort="all" aria-pressed="${cohortFilter === 'all'}">All (${allRows.length})</button>
        <button type="button" class="seg-btn" data-rt-cohort="teaser" aria-pressed="${cohortFilter === 'teaser'}">24 Teaser Exemplars</button>
        ${ctx.datasets.map((d) => `<button type="button" class="seg-btn" data-rt-cohort="${esc(d.id)}" aria-pressed="${cohortFilter === d.id}">${esc(d.name)}</button>`).join('')}
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:0.5rem;align-items:center">
        <select id="rt-pair-sel" aria-label="Table pair">${pairOpts}</select>
        <input type="search" id="rt-search" value="${esc(searchTerm)}" placeholder="Filter ID, recording, text, top-1 pick…" style="min-width:210px;padding:0.3rem 0.55rem;border:1px solid var(--rule-strong);border-radius:var(--r-sm);font-size:12.5px">
      </div>
    </div>

    <div class="rt-table-wrap">
      <table class="pp-table rt-table">
        <thead>
          <tr>
            <th>${sortBtn('dataset', 'Cohort & Event ID')}</th>
            <th>${sortBtn('source', 'Recording')}</th>
            <th>Text / Actions</th>
            <th class="n">${sortBtn('shared_all', 'Shared Top-10')}</th>
            <th class="n">${sortBtn('gw_rank', 'GeoWarP ↓')}</th>
            <th class="n">${sortBtn('paired_rank', 'Paired Orth ↓')}</th>
            <th class="n">${sortBtn('white_rank', 'PC-Deflated ↓')}</th>
            <th>Top-1 Pick (Paired)</th>
          </tr>
        </thead>
        <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:1.2rem;color:var(--ink-subtle)">No held-out clips match this filter.</td></tr>'}</tbody>
      </table>
    </div>
  </div>`;

  // Wire pair, filters, sorting, inline media toggle, cross-module jumps & CSV download
  mount.querySelector('#rt-pair-sel')?.addEventListener('change', (e) => ctx.actions.setPair(e.target.value));
  mount.querySelectorAll('[data-rt-cohort]').forEach((b) => b.addEventListener('click', () => {
    cohortFilter = b.dataset.rtCohort;
    renderRawEventsTable(ctx);
  }));
  mount.querySelector('#rt-search')?.addEventListener('input', (e) => {
    searchTerm = e.target.value;
    const pos = e.target.selectionStart;
    renderRawEventsTable(ctx);
    const inp = document.getElementById('rt-search');
    if (inp) { inp.focus(); inp.setSelectionRange(pos, pos); }
  });
  mount.querySelectorAll('[data-rt-sort]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.rtSort;
    if (sortKey === k) sortAsc = !sortAsc;
    else { sortKey = k; sortAsc = k !== 'shared_all' && k !== 'shared_other' && k !== 'paired_cos'; }
    renderRawEventsTable(ctx);
  }));
  mount.querySelectorAll('[data-rt-play]').forEach((b) => b.addEventListener('click', () => {
    const id = b.dataset.rtPlay;
    if (expandedMediaIds.has(id)) expandedMediaIds.delete(id);
    else expandedMediaIds.add(id);
    renderRawEventsTable(ctx);
  }));
  mount.querySelectorAll('[data-rt-jump]').forEach((b) => b.addEventListener('click', () => {
    const kind = b.dataset.rtJump, dsId = b.dataset.ds, clipId = b.dataset.id;
    if (kind === 'graph') ctx.actions.openClipInNeighborGraph(dsId, clipId);
    else if (kind === 'proj') ctx.actions.openClipInProjection(dsId, clipId);
    else ctx.actions.openClipInExplorer(dsId, clipId);
  }));
  mount.querySelector('#rt-dl-csv')?.addEventListener('click', () => {
    exportCsv(`table2-raw-events-${cohortFilter}-${pair.replace('->', '-to-')}-${dir}`, csvHeaders, buildCsvRows());
  });

  mount.setAttribute('aria-busy', 'false');
}
