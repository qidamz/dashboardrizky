import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authenticateUser,
  calculateActivityScore,
  computePersonalKpiSummary,
  computeSmKpiSummary,
  evaluatePerformanceStatus,
  filterWeeklyRows,
  findSmtSalesPerformance,
  rankSalesmenByStore,
  sanitizeQuantity,
} from './kpiLogic';
import {
  ActivityLogRecord,
  ActivityRefItem,
  SalesmanPerformance,
  SmtSalesPerformance,
  StatusThresholds,
  StoreSalesMatrix,
  UserAccount,
  WeeklyPlanRow,
} from '../types/app';

const thresholds: StatusThresholds = {
  excellentMin: 100,
  goodMin: 70,
  poorMax: 69,
};

const sampleRefItems: ActivityRefItem[] = [
  {
    id: 'act-1',
    code: 'CT-01',
    category: 'CUSTOMER & TRANSACTION',
    name: 'Closing Transaksi Elektronik',
    description: 'Transaksi penjualan produk utama',
    unitLabel: 'Transaksi',
    weight: 15,
  },
  {
    id: 'act-2',
    code: 'CF-01',
    category: 'CUSTOMER FOLLOW UP',
    name: 'Follow Up Pelanggan Member',
    description: 'Hubungi pelanggan pasca transaksi',
    unitLabel: 'Kontak',
    weight: 5,
  },
  {
    id: 'act-3',
    code: 'SA-01',
    category: 'STORE ACTIVITY',
    name: 'Pengecekan Display & Kebersihan Area',
    description: 'Audit display harian',
    unitLabel: 'Sesi',
    weight: 10,
  },
];

test('sanitizeQuantity handles negatives, decimals, strings, and NaN', () => {
  assert.equal(sanitizeQuantity(-5), 0);
  assert.equal(sanitizeQuantity('4.8'), 4);
  assert.equal(sanitizeQuantity('abc'), 0);
  assert.equal(sanitizeQuantity(3), 3);
});

test('evaluatePerformanceStatus respects A_STATUS thresholds', () => {
  assert.equal(evaluatePerformanceStatus(120, thresholds), 'EXCELLENT');
  assert.equal(evaluatePerformanceStatus(100, thresholds), 'EXCELLENT');
  assert.equal(evaluatePerformanceStatus(99, thresholds), 'GOOD');
  assert.equal(evaluatePerformanceStatus(70, thresholds), 'GOOD');
  assert.equal(evaluatePerformanceStatus(69, thresholds), 'POOR');
  assert.equal(evaluatePerformanceStatus(0, thresholds), 'POOR');
});

test('calculateActivityScore multiplies quantities by weights and computes subtotals', () => {
  const result = calculateActivityScore(
    { 'act-1': 5, 'act-2': 6, 'act-3': 1 },
    sampleRefItems,
    thresholds
  );
  // 5*15 + 6*5 + 1*10 = 75 + 30 + 10 = 115 -> EXCELLENT
  assert.equal(result.totalScore, 115);
  assert.equal(result.totalActivitiesCount, 12);
  assert.equal(result.categorySubtotals['CUSTOMER & TRANSACTION'], 75);
  assert.equal(result.categorySubtotals['CUSTOMER FOLLOW UP'], 30);
  assert.equal(result.categorySubtotals['STORE ACTIVITY'], 10);
  assert.equal(result.status, 'EXCELLENT');
  assert.equal(result.breakdown.length, 3);
});

test('authenticateUser validates credentials case-insensitively on username and strips password', () => {
  const accounts: UserAccount[] = [
    {
      username: 'sm.harapan',
      password: '123',
      fullName: 'Rina Kusuma',
      role: 'SM',
      store: 'All Stores',
      avatarUrl: '',
      monthlyPointTarget: 0,
      dailyPointTarget: 0,
    },
  ];
  const emptyRes = authenticateUser('', '123', accounts);
  assert.equal(emptyRes.ok, false);

  const badRes = authenticateUser('sm.harapan', 'wrong', accounts);
  assert.equal(badRes.ok, false);

  const okRes = authenticateUser('SM.HARAPAN', '123', accounts);
  assert.equal(okRes.ok, true);
  if (okRes.ok) {
    assert.equal(okRes.user.role, 'SM');
    assert.equal('password' in okRes.user, false);
  }
});

test('filterWeeklyRows & computeSmKpiSummary filter store and achievement accurately', () => {
  const matrices: StoreSalesMatrix[] = [
    {
      store: 'Kota Harapan Indah',
      displayName: 'Informa Electronics Kota Harapan Indah',
      salesMtd: 231927702,
      mtdPercentage: 55.7,
      salesGrowthPct: -9.6,
      goesTo100Jt: -199.7,
      transactionsMtd: 88,
      transactionsLy: 88,
      trafficMtd: 109,
      trafficLy: 118,
      scrMtdPct: 80.73,
      scrLyPct: 74.58,
      basketSizeMtdJt: 2.64,
      basketSizeLyJt: 2.83,
      inventoryValue: 1868698725,
      kpiPillars: {
        salesActJt: 232,
        salesGrowthPct: -9.6,
        elproActJt: 2.7,
        elproQty: 23,
        elproGrowthPct: 24.0,
        comserActJt: 0.9,
        comserGrowthPct: -3.1,
        kelsActLabel: '10.3 Jt',
        kelsGrowthPct: -15.0,
      },
      topDepartments: [],
      topCommodities: [],
      topBrands: [],
      paymentMix: { cashPct: 4.29, debitTotal: 0, qrisTotal: 0, ccTotal: 0 },
    },
    {
      store: 'Naga Tambun',
      displayName: 'Informa Electronics Naga Tambun',
      salesMtd: 277454010,
      mtdPercentage: 63.9,
      salesGrowthPct: -1.7,
      goesTo100Jt: -172.5,
      transactionsMtd: 105,
      transactionsLy: 110,
      trafficMtd: 113,
      trafficLy: 125,
      scrMtdPct: 92.92,
      scrLyPct: 88.0,
      basketSizeMtdJt: 2.64,
      basketSizeLyJt: 5.0,
      inventoryValue: 2482251199,
      kpiPillars: {
        salesActJt: 277,
        salesGrowthPct: -1.7,
        elproActJt: 3.8,
        elproQty: 36,
        elproGrowthPct: 0.7,
        comserActJt: 2.3,
        comserGrowthPct: 99.5,
        kelsActLabel: '21.1 Jt',
        kelsGrowthPct: 41.86,
      },
      topDepartments: [],
      topCommodities: [],
      topBrands: [],
      paymentMix: { cashPct: 4.29, debitTotal: 0, qrisTotal: 0, ccTotal: 0 },
    },
  ];

  const weekly: WeeklyPlanRow[] = [
    {
      id: 'w1-khi',
      store: 'Kota Harapan Indah',
      weekLabel: '1-Nov - 8-Nov',
      actualSales: 125060451,
      actualTraffic: 58,
      actualTransactions: 49,
      planSales: 107900000,
      planTraffic: 44,
      planTransactions: 36,
    },
    {
      id: 'w2-khi',
      store: 'Kota Harapan Indah',
      weekLabel: '9-Nov - 15-Nov',
      actualSales: 81394278,
      actualTraffic: 41,
      actualTransactions: 32,
      planSales: 97110000,
      planTraffic: 39,
      planTransactions: 32,
    },
  ];

  const achieved = filterWeeklyRows(weekly, {
    store: 'Kota Harapan Indah',
    weekLabel: 'ALL',
    dimension: 'ALL_OVERVIEW',
    achievement: 'ACHIEVED',
    primaryMetric: 'sales',
  });
  assert.equal(achieved.length, 1);
  assert.equal(achieved[0].weekLabel, '1-Nov - 8-Nov');

  const summaryAll = computeSmKpiSummary(matrices, weekly, {
    store: 'ALL',
    weekLabel: 'ALL',
    dimension: 'ALL_OVERVIEW',
    achievement: 'ALL',
    primaryMetric: 'sales',
  });
  assert.equal(summaryAll.totalSalesMtd, 231927702 + 277454010);
  assert.equal(summaryAll.totalElproQty, 59);
});

test('computePersonalKpiSummary sums today and monthly logs accurately', () => {
  const logs: ActivityLogRecord[] = [
    {
      id: 'log-1',
      timestamp: '2026-11-19T10:00:00Z',
      activityDate: '2026-11-19',
      username: 'smt.khi',
      fullName: 'Vivin',
      role: 'SMT',
      store: 'Kota Harapan Indah',
      totalPoints: 110,
      status: 'EXCELLENT',
      notes: '',
      items: [],
    },
    {
      id: 'log-2',
      timestamp: '2026-11-18T17:00:00Z',
      activityDate: '2026-11-18',
      username: 'smt.khi',
      fullName: 'Vivin',
      role: 'SMT',
      store: 'Kota Harapan Indah',
      totalPoints: 80,
      status: 'GOOD',
      notes: '',
      items: [],
    },
  ];

  const summary = computePersonalKpiSummary(logs, 'smt.khi', '2026-11-19', 100, 2200, thresholds);
  assert.equal(summary.todayPoints, 110);
  assert.equal(summary.monthlyPoints, 190);
  assert.equal(summary.todayTargetPct, 110);
  assert.equal(summary.latestStatus, 'EXCELLENT');
});

test('rankSalesmenByStore sorts highest to lowest MTD sales per store and assigns storeRank', () => {
  const sampleSalesmen: SalesmanPerformance[] = [
    {
      id: '1',
      nik: '101',
      name: 'Budi',
      store: 'Kota Harapan Indah',
      mtdSales: 40000000,
      mtdKels: 0,
      mtdElproValue: 0,
      mtdElproQty: 0,
      mtdComser: 0,
      transactions: 10,
      basketSize: 4000000,
      ytdSales: 200000000,
    },
    {
      id: '2',
      nik: '102',
      name: 'Siti',
      store: 'Kota Harapan Indah',
      mtdSales: 95000000,
      mtdKels: 0,
      mtdElproValue: 0,
      mtdElproQty: 0,
      mtdComser: 0,
      transactions: 20,
      basketSize: 4750000,
      ytdSales: 500000000,
    },
    {
      id: '3',
      nik: '201',
      name: 'Andi',
      store: 'Naga Tambun',
      mtdSales: 65000000,
      mtdKels: 0,
      mtdElproValue: 0,
      mtdElproQty: 0,
      mtdComser: 0,
      transactions: 15,
      basketSize: 4333333,
      ytdSales: 300000000,
    },
  ];

  const rankedKhi = rankSalesmenByStore(sampleSalesmen, 'Kota Harapan Indah');
  assert.equal(rankedKhi.length, 2);
  assert.equal(rankedKhi[0].name, 'Siti');
  assert.equal(rankedKhi[0].storeRank, 1);
  assert.equal(rankedKhi[1].name, 'Budi');
  assert.equal(rankedKhi[1].storeRank, 2);

  const rankedAll = rankSalesmenByStore(sampleSalesmen, 'ALL', 'andi');
  assert.equal(rankedAll.length, 1);
  assert.equal(rankedAll[0].storeRank, 1);
});

test('findSmtSalesPerformance matches by username or fullName token and store', () => {
  const records: SmtSalesPerformance[] = [
    {
      username: 'smt.vivin',
      smtName: 'Vivin Handayani',
      store: 'Kota Harapan Indah',
      closingSheet: 'CLOSING KHI',
      ytdSheet: 'YTD (KHI)',
      targetSales: 115000000,
      dailySales: 6850000,
      mtdSales: 79184955,
      mtdAchPct: 68.9,
      lyMtdSales: 73048850,
      growthLyPct: 8.4,
      comser: { target: 450000, actual: 288288, achPct: 64.1 },
      elpro: { target: 1500000, actual: 1286484, qty: 12, achPct: 85.8 },
      etw: { target: 600000, actual: 450000, achPct: 75.0 },
      ytdTarget: 1500000000,
      ytdActual: 1307782262,
      ytdAchPct: 87.2,
      ytdLy: 1198400000,
      ytdGrowthLyPct: 9.1,
    },
  ];

  const foundByUsername = findSmtSalesPerformance(records, {
    username: 'SMT.VIVIN',
    fullName: 'Vivin Handayani',
    store: 'Kota Harapan Indah',
  });
  assert.ok(foundByUsername);
  assert.equal(foundByUsername.closingSheet, 'CLOSING KHI');

  const foundByName = findSmtSalesPerformance(records, {
    username: 'other.user',
    fullName: 'Vivin',
    store: 'Kota Harapan Indah',
  });
  assert.ok(foundByName);
  assert.equal(foundByName.ytdSheet, 'YTD (KHI)');
});
