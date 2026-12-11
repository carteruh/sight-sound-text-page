// Universal publication-grade SVG, 300-DPI PNG, and CSV exporter for all figures.
// Zero external dependencies; inlines typography & styles so Illustrator/Inkscape/Typst render cleanly.

const SVG_NS = 'http://www.w3.org/2000/svg';

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function sanitizeFilename(slug, ext) {
  const clean = String(slug || 'figure')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'figure';
  return `${clean}.${ext}`;
}

function wrapTextLines(text, maxChars) {
  const s = String(text || '').trim();
  if (!s) return [];
  const cap = Math.max(36, maxChars);
  const words = s.split(/\s+/);
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length > cap && cur) {
      lines.push(cur);
      cur = w;
    } else {
      cur = next;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

export function serializeStandaloneSvg(
  svgEl,
  { title = '', subtitle = '', footer = '', n_test = '', seeds = '', chance = '', comparator = '', bg = '#ffffff' } = {},
) {
  if (!svgEl) throw new Error('No SVG element available to export');
  const clone = svgEl.cloneNode(true);
  clone.setAttribute('xmlns', SVG_NS);
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink');

  const vb = (clone.getAttribute('viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const origW = (vb.length === 4 && vb[2] > 0) ? vb[2] : (svgEl.getBoundingClientRect().width || 800);
  const origH = (vb.length === 4 && vb[3] > 0) ? vb[3] : (svgEl.getBoundingClientRect().height || 400);

  const pad = 14;
  const outW = Math.ceil(origW + pad * 2);
  const usableW = Math.max(320, outW - pad * 2);

  const subLines = wrapTextLines(subtitle, Math.floor(usableW / 5.6));
  const metaParts = [
    n_test ? `N_test=${n_test}` : '',
    seeds ? `Seeds: ${seeds}` : '',
    chance ? `Chance: ${chance}` : '',
    comparator ? `Comparators: ${comparator}` : '',
    footer || `Sight · Sound · Text · ${new Date().toISOString().slice(0, 10)}`,
  ].filter(Boolean);
  const footLines = wrapTextLines(metaParts.join(' · '), Math.floor(usableW / 4.9));

  const headH = title ? (22 + subLines.length * 14 + (subLines.length ? 4 : 0)) : 0;
  const footH = footLines.length ? (8 + footLines.length * 12) : 0;
  const outH = Math.ceil(origH + headH + footH + pad * 2);

  const wrapper = document.createElementNS(SVG_NS, 'g');
  wrapper.setAttribute('transform', `translate(${pad}, ${pad + headH})`);
  while (clone.firstChild) wrapper.appendChild(clone.firstChild);

  const styleEl = document.createElementNS(SVG_NS, 'style');
  styleEl.textContent = `
    text { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; }
    .exp-title { font-family: Georgia, "Iowan Old Style", "Times New Roman", serif; font-size: 13.5px; font-weight: 700; fill: #1c1917; }
    .exp-sub { font-size: 9.8px; fill: #57524a; }
    .exp-foot { font-size: 8.8px; fill: #787166; }
  `;
  clone.appendChild(styleEl);

  const bgRect = document.createElementNS(SVG_NS, 'rect');
  bgRect.setAttribute('x', '0');
  bgRect.setAttribute('y', '0');
  bgRect.setAttribute('width', String(outW));
  bgRect.setAttribute('height', String(outH));
  bgRect.setAttribute('fill', bg);
  clone.appendChild(bgRect);

  if (title) {
    const t = document.createElementNS(SVG_NS, 'text');
    t.setAttribute('x', String(pad));
    t.setAttribute('y', String(pad + 14));
    t.setAttribute('class', 'exp-title');
    t.textContent = title;
    clone.appendChild(t);
    subLines.forEach((line, idx) => {
      const s = document.createElementNS(SVG_NS, 'text');
      s.setAttribute('x', String(pad));
      s.setAttribute('y', String(pad + 30 + idx * 14));
      s.setAttribute('class', 'exp-sub');
      s.textContent = line;
      clone.appendChild(s);
    });
  }

  clone.appendChild(wrapper);

  footLines.forEach((line, idx) => {
    const f = document.createElementNS(SVG_NS, 'text');
    f.setAttribute('x', String(pad));
    f.setAttribute('y', String(pad + headH + origH + 14 + idx * 12));
    f.setAttribute('class', 'exp-foot');
    f.textContent = line;
    clone.appendChild(f);
  });

  clone.setAttribute('viewBox', `0 0 ${outW} ${outH}`);
  clone.setAttribute('width', String(outW));
  clone.setAttribute('height', String(outH));

  const xml = new XMLSerializer().serializeToString(clone);
  return { xml: `<?xml version="1.0" encoding="UTF-8"?>\n${xml}`, width: outW, height: outH };
}

export function exportSvg(svgEl, slug, meta = {}) {
  const { xml } = serializeStandaloneSvg(svgEl, meta);
  const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, sanitizeFilename(slug, 'svg'));
}

export function exportPng(svgEl, slug, meta = {}, scale = 3) {
  return new Promise((resolve, reject) => {
    try {
      const { xml, width, height } = serializeStandaloneSvg(svgEl, meta);
      const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(width * scale);
          canvas.height = Math.round(height * scale);
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = meta.bg || '#ffffff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.scale(scale, scale);
          ctx.drawImage(img, 0, 0, width, height);
          URL.revokeObjectURL(url);
          canvas.toBlob((pngBlob) => {
            if (!pngBlob) return reject(new Error('PNG encoding failed'));
            triggerDownload(pngBlob, sanitizeFilename(slug, 'png'));
            resolve();
          }, 'image/png');
        } catch (err) {
          URL.revokeObjectURL(url);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error('Could not rasterize SVG to PNG'));
      };
      img.src = url;
    } catch (err) {
      reject(err);
    }
  });
}

function csvCell(v) {
  const s = v == null ? '' : String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function exportCsv(slug, headers, rows) {
  const lines = [headers.map(csvCell).join(',')];
  for (const row of rows) lines.push(row.map(csvCell).join(','));
  const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' });
  triggerDownload(blob, sanitizeFilename(slug, 'csv'));
}

export function exportToolbarHtml(idPrefix, { hasCsv = true } = {}) {
  return `<div class="fig-export-bar" data-export-group="${idPrefix}">
    <button type="button" class="btn-sm" data-export="svg" title="Download standalone vector SVG">SVG</button>
    <button type="button" class="btn-sm" data-export="png" title="Download 300-DPI PNG (3x raster)">PNG 300dpi</button>
    ${hasCsv ? '<button type="button" class="btn-sm" data-export="csv" title="Download exact plotted values as CSV">CSV</button>' : ''}
  </div>`;
}

export function wireExportToolbar(cardEl, { slug, getSvg, getMeta, getCsv }) {
  if (!cardEl) return;
  const bar = cardEl.querySelector('.fig-export-bar');
  if (!bar) return;
  const metaOf = () => (typeof getMeta === 'function' ? getMeta() : (getMeta || {}));
  const slugOf = () => (typeof slug === 'function' ? slug() : slug);

  bar.querySelector('[data-export="svg"]')?.addEventListener('click', () => {
    const svg = typeof getSvg === 'function' ? getSvg() : cardEl.querySelector('svg');
    if (svg) exportSvg(svg, slugOf(), metaOf());
  });
  bar.querySelector('[data-export="png"]')?.addEventListener('click', (e) => {
    const btn = e.currentTarget;
    const svg = typeof getSvg === 'function' ? getSvg() : cardEl.querySelector('svg');
    if (!svg) return;
    btn.disabled = true;
    exportPng(svg, slugOf(), metaOf(), 3).catch(() => {}).finally(() => { btn.disabled = false; });
  });
  bar.querySelector('[data-export="csv"]')?.addEventListener('click', () => {
    if (typeof getCsv !== 'function') return;
    const res = getCsv();
    if (res && res.headers && res.rows) exportCsv(slugOf(), res.headers, res.rows);
  });
}
