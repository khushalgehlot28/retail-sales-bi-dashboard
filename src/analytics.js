'use strict';
/**
 * Pure aggregation logic for the Retail Sales BI Dashboard.
 * Works in the browser (window.RetailAnalytics) and Node (module.exports).
 * No DOM, no network, no dependencies.
 */
(function (global) {
  function assertOrders(orders) {
    if (!Array.isArray(orders)) throw new TypeError('orders must be an array');
  }
  function isValidOrder(o) {
    return o && typeof o === 'object' &&
      typeof o.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.date) &&
      typeof o.region === 'string' && o.region.length > 0 &&
      typeof o.category === 'string' && o.category.length > 0 &&
      Number.isFinite(Number(o.revenue)) && Number(o.revenue) >= 0;
  }
  function validOrders(orders) { assertOrders(orders); return orders.filter(isValidOrder); }

  /** Filter by region/category (exact, 'All'/''/undefined = no filter),
   *  month ('YYYY-MM'), and/or inclusive date range from/to ('YYYY-MM-DD'). */
  function filterOrders(orders, filters) {
    const f = filters || {};
    return validOrders(orders).filter((o) => {
      if (f.region && f.region !== 'All' && o.region !== f.region) return false;
      if (f.category && f.category !== 'All' && o.category !== f.category) return false;
      if (f.month && f.month !== 'All' && o.date.slice(0, 7) !== f.month) return false;
      if (f.from && o.date < f.from) return false;
      if (f.to && o.date > f.to) return false;
      return true;
    });
  }

  function totalRevenue(orders) {
    return round2(validOrders(orders).reduce((s, o) => s + Number(o.revenue), 0));
  }
  function averageOrderValue(orders) {
    const v = validOrders(orders);
    return v.length === 0 ? 0 : round2(totalRevenue(v) / v.length);
  }
  function round2(n) { return Math.round((n + Number.EPSILON) * 100) / 100; }

  /** Group revenue+orders by a field, sorted by revenue desc. */
  function groupBy(orders, field) {
    if (!['region', 'category', 'channel', 'segment'].includes(field)) {
      throw new RangeError('unsupported group field: ' + field);
    }
    const map = new Map();
    for (const o of validOrders(orders)) {
      const key = o[field] || 'Unknown';
      const row = map.get(key) || { key, revenue: 0, orders: 0 };
      row.revenue += Number(o.revenue); row.orders += 1; map.set(key, row);
    }
    return [...map.values()]
      .map((r) => ({ ...r, revenue: round2(r.revenue) }))
      .sort((a, b) => b.revenue - a.revenue || a.key.localeCompare(b.key));
  }

  /** Monthly buckets 'YYYY-MM', chronological, only months present in data. */
  function monthlyTrend(orders) {
    const map = new Map();
    for (const o of validOrders(orders)) {
      const key = o.date.slice(0, 7);
      const row = map.get(key) || { month: key, revenue: 0, orders: 0 };
      row.revenue += Number(o.revenue); row.orders += 1; map.set(key, row);
    }
    return [...map.values()]
      .map((r) => ({ ...r, revenue: round2(r.revenue) }))
      .sort((a, b) => a.month.localeCompare(b.month));
  }

  function topN(rows, n) {
    if (!Array.isArray(rows)) throw new TypeError('rows must be an array');
    const count = Math.max(0, Math.floor(Number(n) || 0));
    return rows.slice(0, count);
  }

  function kpis(orders) {
    const v = validOrders(orders);
    const byCategory = groupBy(v, 'category');
    const byRegion = groupBy(v, 'region');
    return {
      totalRevenue: totalRevenue(v),
      orders: v.length,
      averageOrderValue: averageOrderValue(v),
      topCategory: byCategory[0] ? byCategory[0].key : '—',
      topRegion: byRegion[0] ? byRegion[0].key : '—',
    };
  }

  function uniqueValues(orders, field) {
    return [...new Set(validOrders(orders).map((o) => o[field]).filter(Boolean))].sort();
  }
  function uniqueMonths(orders) {
    return [...new Set(validOrders(orders).map((o) => o.date.slice(0, 7)))].sort();
  }

  /** Non-mutating sort. direction: 'asc' | 'desc'. Numeric-aware. */
  function sortOrders(orders, field, direction) {
    const dir = direction === 'asc' ? 1 : -1;
    return validOrders(orders).slice().sort((a, b) => {
      const av = a[field], bv = b[field];
      if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
      return String(av == null ? '' : av).localeCompare(String(bv == null ? '' : bv)) * dir;
    });
  }

  const api = { isValidOrder, filterOrders, totalRevenue, averageOrderValue,
    groupBy, monthlyTrend, topN, kpis, uniqueValues, uniqueMonths, sortOrders, round2 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.RetailAnalytics = api;
})(typeof window !== 'undefined' ? window : globalThis);
