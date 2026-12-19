'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../src/analytics.js');
const C = require('../src/charts.js');
const sample = require('../src/data.js');

const FIXTURE = [
  { id: '1', date: '2025-01-05', region: 'North', category: 'Electronics', product: 'A', quantity: 1, revenue: 1000, channel: 'Online' },
  { id: '2', date: '2025-01-20', region: 'South', category: 'Clothing', product: 'B', quantity: 2, revenue: 500, channel: 'Store' },
  { id: '3', date: '2025-02-02', region: 'North', category: 'Clothing', product: 'C', quantity: 1, revenue: 1500, channel: 'Online' },
  { id: '4', date: '2025-02-15', region: 'North', category: 'Electronics', product: 'D', quantity: 3, revenue: 3000, channel: 'Store' },
];

test('totalRevenue and AOV', () => {
  assert.equal(A.totalRevenue(FIXTURE), 6000);
  assert.equal(A.averageOrderValue(FIXTURE), 1500);
  assert.equal(A.averageOrderValue([]), 0);
  assert.equal(A.totalRevenue([]), 0);
});

test('filterOrders by region, category, month and date range', () => {
  assert.equal(A.filterOrders(FIXTURE, { region: 'North' }).length, 3);
  assert.equal(A.filterOrders(FIXTURE, { category: 'Clothing' }).length, 2);
  assert.equal(A.filterOrders(FIXTURE, { month: '2025-01' }).length, 2);
  assert.equal(A.filterOrders(FIXTURE, { region: 'North', category: 'Electronics' }).length, 2);
  assert.deepEqual(A.filterOrders(FIXTURE, { from: '2025-01-20', to: '2025-02-02' }).map((o) => o.id), ['2', '3']);
  assert.equal(A.filterOrders(FIXTURE, { region: 'All', category: 'All', month: 'All' }).length, 4);
  assert.equal(A.filterOrders(FIXTURE, { region: 'East' }).length, 0);
});

test('groupBy sums, counts and sorts desc; rejects bad field', () => {
  assert.deepEqual(A.groupBy(FIXTURE, 'region'), [
    { key: 'North', revenue: 5500, orders: 3 },
    { key: 'South', revenue: 500, orders: 1 },
  ]);
  assert.equal(A.groupBy(FIXTURE, 'category')[0].key, 'Electronics');
  assert.throws(() => A.groupBy(FIXTURE, 'product'), RangeError);
});

test('monthlyTrend buckets chronologically', () => {
  assert.deepEqual(A.monthlyTrend(FIXTURE), [
    { month: '2025-01', revenue: 1500, orders: 2 },
    { month: '2025-02', revenue: 4500, orders: 2 },
  ]);
  assert.deepEqual(A.monthlyTrend([]), []);
});

test('kpis and topN', () => {
  assert.deepEqual(A.kpis(FIXTURE), {
    totalRevenue: 6000, orders: 4, averageOrderValue: 1500,
    topCategory: 'Electronics', topRegion: 'North',
  });
  assert.equal(A.kpis([]).topCategory, '—');
  assert.equal(A.topN(A.groupBy(FIXTURE, 'region'), 1).length, 1);
  assert.deepEqual(A.topN([1, 2], 0), []);
});

test('sortOrders numeric/string, non-mutating', () => {
  assert.deepEqual(A.sortOrders(FIXTURE, 'revenue', 'desc').map((o) => o.id), ['4', '3', '1', '2']);
  assert.deepEqual(A.sortOrders(FIXTURE, 'revenue', 'asc').map((o) => o.id), ['2', '1', '3', '4']);
  assert.equal(FIXTURE[0].id, '1');
});

test('invalid orders are ignored; non-array throws', () => {
  const messy = [...FIXTURE, null, { date: 'bad', region: 'North', category: 'X', revenue: 10 },
    { date: '2025-03-01', region: 'North', category: 'X', revenue: -5 }];
  assert.equal(A.totalRevenue(messy), 6000);
  assert.throws(() => A.totalRevenue('nope'), TypeError);
});

test('sample dataset: 240 fictional orders, internally consistent', () => {
  assert.equal(sample.length, 240);
  for (const o of sample) {
    assert.equal(o.revenue, o.quantity * o.unitPrice);
    assert.match(o.date, /^2025-\d{2}-\d{2}$/);
  }
  assert.equal(A.uniqueMonths(sample).length, 12);
  assert.ok(A.kpis(sample).totalRevenue > 0);
});

test('charts render SVG and handle empty data', () => {
  assert.match(C.barChart(A.groupBy(FIXTURE, 'category'), 'x'), /<svg/);
  assert.match(C.lineChart(A.monthlyTrend(FIXTURE), 'x'), /polyline/);
  assert.match(C.donutChart(A.groupBy(FIXTURE, 'region'), 'x'), /North/);
  assert.match(C.barChart([], 'x'), /No data/);
});
