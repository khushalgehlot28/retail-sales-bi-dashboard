'use strict';
/** Dependency-free SVG chart builders. Each returns an SVG string.
 *  Works in browser (window.RetailCharts) and Node (module.exports). */
(function (global) {
  const COLORS = ['#2563eb', '#16a34a', '#f59e0b', '#dc2626', '#7c3aed', '#0891b2', '#db2777', '#65a30d'];
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function emptySvg(label) {
    return `<svg viewBox="0 0 640 300" role="img" aria-label="${esc(label)}: no data" class="chart"><text x="320" y="150" text-anchor="middle" class="chart-empty">No data for current filters</text></svg>`;
  }
  function fmt(n) { return '₹' + Math.round(n).toLocaleString('en-IN'); }

  function barChart(rows, label) { // rows: [{key, revenue}]
    if (!rows || rows.length === 0) return emptySvg(label || 'Bar chart');
    const W = 640, H = 300, padL = 70, padB = 48, padT = 24;
    const max = Math.max(...rows.map((r) => r.revenue), 1);
    const bw = (W - padL - 16) / rows.length;
    let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || 'Bar chart')}" class="chart">`;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (H - padB - padT) * (1 - i / 4);
      out += `<line x1="${padL}" y1="${y}" x2="${W - 16}" y2="${y}" class="grid"/><text x="${padL - 6}" y="${y + 4}" text-anchor="end" class="axis">${fmt(max * i / 4)}</text>`;
    }
    rows.forEach((r, i) => {
      const h = (H - padB - padT) * (r.revenue / max);
      const x = padL + i * bw + bw * 0.15, y = H - padB - h;
      out += `<rect x="${x}" y="${y}" width="${bw * 0.7}" height="${h}" rx="4" fill="${COLORS[i % COLORS.length]}"><title>${esc(r.key)}: ${fmt(r.revenue)}</title></rect>`;
      out += `<text x="${x + bw * 0.35}" y="${y - 6}" text-anchor="middle" class="value">${fmt(r.revenue)}</text>`;
      out += `<text x="${x + bw * 0.35}" y="${H - padB + 18}" text-anchor="middle" class="axis">${esc(r.key)}</text>`;
    });
    return out + '</svg>';
  }

  function lineChart(rows, label) { // rows: [{month, revenue}]
    if (!rows || rows.length === 0) return emptySvg(label || 'Line chart');
    const W = 640, H = 300, padL = 70, padB = 48, padT = 24;
    const max = Math.max(...rows.map((r) => r.revenue), 1);
    const stepX = rows.length > 1 ? (W - padL - 32) / (rows.length - 1) : 0;
    const pts = rows.map((r, i) => [padL + 8 + i * stepX, padT + (H - padB - padT) * (1 - r.revenue / max)]);
    let out = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label || 'Line chart')}" class="chart">`;
    for (let i = 0; i <= 4; i++) {
      const y = padT + (H - padB - padT) * (1 - i / 4);
      out += `<line x1="${padL}" y1="${y}" x2="${W - 16}" y2="${y}" class="grid"/><text x="${padL - 6}" y="${y + 4}" text-anchor="end" class="axis">${fmt(max * i / 4)}</text>`;
    }
    out += `<polyline fill="none" stroke="${COLORS[0]}" stroke-width="3" points="${pts.map((p) => p.join(',')).join(' ')}"/>`;
    rows.forEach((r, i) => {
      out += `<circle cx="${pts[i][0]}" cy="${pts[i][1]}" r="4" fill="${COLORS[0]}"><title>${esc(r.month)}: ${fmt(r.revenue)}</title></circle>`;
      if (rows.length <= 12 || i % 2 === 0) {
        out += `<text x="${pts[i][0]}" y="${H - padB + 18}" text-anchor="middle" class="axis">${esc(r.month.slice(2))}</text>`;
      }
    });
    return out + '</svg>';
  }

  function donutChart(rows, label) { // rows: [{key, revenue}]
    if (!rows || rows.length === 0) return emptySvg(label || 'Donut chart');
    const total = rows.reduce((s, r) => s + r.revenue, 0) || 1;
    const cx = 170, cy = 150, r = 105, sw = 42;
    const C = 2 * Math.PI * r;
    let offset = 0, out = `<svg viewBox="0 0 640 300" role="img" aria-label="${esc(label || 'Donut chart')}" class="chart">`;
    rows.forEach((row, i) => {
      const frac = row.revenue / total;
      out += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${COLORS[i % COLORS.length]}" stroke-width="${sw}" stroke-dasharray="${(frac * C).toFixed(2)} ${C.toFixed(2)}" stroke-dashoffset="${(-offset * C).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"><title>${esc(row.key)}: ${fmt(row.revenue)} (${(frac * 100).toFixed(1)}%)</title></circle>`;
      offset += frac;
      const ly = 60 + i * 34;
      out += `<rect x="330" y="${ly - 12}" width="14" height="14" rx="3" fill="${COLORS[i % COLORS.length]}"/><text x="352" y="${ly}" class="legend">${esc(row.key)} — ${fmt(row.revenue)} (${(frac * 100).toFixed(1)}%)</text>`;
    });
    out += `<text x="${cx}" y="${cy}" text-anchor="middle" class="donut-total">${fmt(total)}</text></svg>`;
    return out;
  }

  const api = { barChart, lineChart, donutChart, COLORS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.RetailCharts = api;
})(typeof window !== 'undefined' ? window : globalThis);
