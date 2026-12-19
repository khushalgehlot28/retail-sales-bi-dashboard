'use strict';
/* Dashboard wiring: filters -> analytics -> KPIs/charts/table. Browser only. */
(function () {
  const A = window.RetailAnalytics, C = window.RetailCharts;
  const orders = Array.isArray(window.SAMPLE_ORDERS) ? window.SAMPLE_ORDERS : [];
  const $ = (id) => document.getElementById(id);
  const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let sortField = 'date', sortDir = 'desc';

  function fillSelect(id, values) {
    const sel = $(id);
    values.forEach((v) => { const o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o); });
  }
  fillSelect('filter-region', A.uniqueValues(orders, 'region'));
  fillSelect('filter-category', A.uniqueValues(orders, 'category'));
  fillSelect('filter-month', A.uniqueMonths(orders));

  function currentFilters() {
    return { region: $('filter-region').value, category: $('filter-category').value,
      month: $('filter-month').value, from: $('filter-from').value || undefined,
      to: $('filter-to').value || undefined };
  }

  function render() {
    const f = currentFilters();
    if (f.from && f.to && f.from > f.to) {
      $('filter-status').textContent = 'Invalid date range: "From" is after "To". No results shown.';
      renderEmpty(); return;
    }
    const rows = A.filterOrders(orders, f);
    const k = A.kpis(rows);
    $('kpi-revenue').textContent = inr(k.totalRevenue);
    $('kpi-orders').textContent = k.orders.toLocaleString('en-IN');
    $('kpi-aov').textContent = inr(k.averageOrderValue);
    $('kpi-category').textContent = k.topCategory;
    $('kpi-region').textContent = k.topRegion;
    $('chart-category').innerHTML = C.barChart(A.groupBy(rows, 'category'), 'Revenue by category');
    $('chart-trend').innerHTML = C.lineChart(A.monthlyTrend(rows), 'Monthly revenue trend');
    $('chart-region').innerHTML = C.donutChart(A.groupBy(rows, 'region'), 'Revenue share by region');
    const sorted = A.sortOrders(rows, sortField, sortDir).slice(0, 50);
    $('orders-body').innerHTML = sorted.map((o) =>
      `<tr><td>${esc(o.id)}</td><td>${esc(o.date)}</td><td>${esc(o.region)}</td><td>${esc(o.category)}</td>` +
      `<td>${esc(o.product)}</td><td>${esc(o.quantity)}</td><td>${inr(o.revenue)}</td><td>${esc(o.channel)}</td></tr>`
    ).join('') || '<tr><td colspan="8">No orders match the current filters.</td></tr>';
    $('table-count').textContent = `(${rows.length} matching, sorted by ${sortField} ${sortDir})`;
    $('filter-status').textContent = rows.length === orders.length
      ? `Showing all ${orders.length} sample orders.`
      : `Showing ${rows.length} of ${orders.length} sample orders.`;
  }
  function renderEmpty() {
    ['kpi-revenue', 'kpi-orders', 'kpi-aov', 'kpi-category', 'kpi-region'].forEach((id) => { $(id).textContent = '—'; });
    $('chart-category').innerHTML = C.barChart([], 'Revenue by category');
    $('chart-trend').innerHTML = C.lineChart([], 'Monthly revenue trend');
    $('chart-region').innerHTML = C.donutChart([], 'Revenue share by region');
    $('orders-body').innerHTML = '<tr><td colspan="8">No orders to show.</td></tr>';
    $('table-count').textContent = '(0 matching)';
  }

  ['filter-region', 'filter-category', 'filter-month', 'filter-from', 'filter-to']
    .forEach((id) => $(id).addEventListener('change', render));
  $('filter-reset').addEventListener('click', () => {
    $('filter-region').value = 'All'; $('filter-category').value = 'All';
    $('filter-month').value = 'All'; $('filter-from').value = ''; $('filter-to').value = '';
    render();
  });
  document.querySelectorAll('[data-sort]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const field = btn.getAttribute('data-sort');
      if (field === sortField) sortDir = sortDir === 'asc' ? 'desc' : 'asc';
      else { sortField = field; sortDir = 'desc'; }
      render();
    });
  });

  if (orders.length === 0) {
    $('filter-status').textContent = 'Sample data failed to load (src/data.js). Run: node scripts/generate-data.js';
    renderEmpty();
  } else render();
})();
