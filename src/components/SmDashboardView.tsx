import { useMemo, useState } from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Award,
  Building2,
  CreditCard,
  Package,
  RotateCcw,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import {
  AchievementFilter,
  MetricKey,
  SalesmanPerformance,
  SmDimensionView,
  SmFilterState,
  StoreSalesMatrix,
  WeeklyPlanRow,
} from '../types/app';
import {
  computeSmKpiSummary,
  filterWeeklyRows,
  formatCompactNumber,
  formatCurrencyIDR,
  rankSalesmenByStore,
} from '../utils/kpiLogic';
import { AnimatedNumber } from './AnimatedNumber';
import { BentoTile } from './CameraStage';
import { ChartCanvas } from './ChartCanvas';
import { RadialGauge } from './RadialGauge';

interface SmDashboardViewProps {
  storeMatrices: StoreSalesMatrix[];
  weeklyRows: WeeklyPlanRow[];
  salesmanData: SalesmanPerformance[];
  activeDimension: SmDimensionView;
}

export function SmDashboardView({
  storeMatrices,
  weeklyRows,
  salesmanData,
  activeDimension,
}: SmDashboardViewProps) {
  const [storeFilter, setStoreFilter] = useState<'ALL' | 'Kota Harapan Indah' | 'Naga Tambun'>('ALL');
  const [weekLabel, setWeekLabel] = useState<string>('ALL');
  const [achievement, setAchievement] = useState<AchievementFilter>('ALL');
  const [primaryMetric, setPrimaryMetric] = useState<MetricKey>('sales');
  const [salesmanSearch, setSalesmanSearch] = useState('');
  const [selectedBank, setSelectedBank] = useState<string>('ALL');

  const filters: SmFilterState = useMemo(
    () => ({
      store: storeFilter,
      weekLabel,
      dimension: activeDimension,
      achievement,
      primaryMetric,
    }),
    [storeFilter, weekLabel, activeDimension, achievement, primaryMetric]
  );

  const uniqueWeeks = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const r of weeklyRows) {
      if (!seen.has(r.weekLabel)) {
        seen.add(r.weekLabel);
        list.push(r.weekLabel);
      }
    }
    return list;
  }, [weeklyRows]);

  const filteredWeekly = useMemo(
    () => filterWeeklyRows(weeklyRows, filters),
    [weeklyRows, filters]
  );

  const summary = useMemo(
    () => computeSmKpiSummary(storeMatrices, weeklyRows, filters),
    [storeMatrices, weeklyRows, filters]
  );

  const activeMatrices = useMemo(
    () =>
      storeFilter === 'ALL'
        ? storeMatrices
        : storeMatrices.filter((s) => s.store === storeFilter),
    [storeMatrices, storeFilter]
  );

  const availableBanks = useMemo(() => {
    const set = new Set<string>();
    for (const st of activeMatrices) {
      for (const b of st.bankPayments ?? []) {
        set.add(b.bank);
      }
    }
    return Array.from(set);
  }, [activeMatrices]);

  const rankedSalesmen = useMemo(
    () => rankSalesmenByStore(salesmanData, storeFilter, salesmanSearch),
    [salesmanData, storeFilter, salesmanSearch]
  );

  const rankedByStoreGroups = useMemo(() => {
    const stores =
      storeFilter === 'ALL'
        ? (['Kota Harapan Indah', 'Naga Tambun'] as const)
        : ([storeFilter] as const);
    return stores.map((store) => ({
      store,
      members: rankedSalesmen.filter((m) => m.store === store),
    }));
  }, [rankedSalesmen, storeFilter]);

  const weeklyChartData = useMemo(() => {
    const labels = filteredWeekly.map((r) => {
      const shortStore = r.store === 'Kota Harapan Indah' ? 'KHI' : 'NT';
      return `${shortStore} · ${r.weekLabel}`;
    });

    const actualValues = filteredWeekly.map((r) =>
      primaryMetric === 'sales'
        ? Math.round(r.actualSales / 1_000_000)
        : primaryMetric === 'traffic'
          ? r.actualTraffic
          : r.actualTransactions
    );

    const planValues = filteredWeekly.map((r) =>
      primaryMetric === 'sales'
        ? Math.round(r.planSales / 1_000_000)
        : primaryMetric === 'traffic'
          ? r.planTraffic
          : r.planTransactions
    );

    const metricUnit =
      primaryMetric === 'sales'
        ? 'Juta Rp'
        : primaryMetric === 'traffic'
          ? 'Pengunjung'
          : 'Transaksi';

    return {
      labels,
      datasets: [
        {
          label: `Actual (${metricUnit})`,
          data: actualValues,
          backgroundColor: '#2A9D8F',
          borderRadius: 8,
          barPercentage: 0.72,
        },
        {
          label: `Plan (${metricUnit})`,
          data: planValues,
          backgroundColor: 'rgba(38, 70, 83, 0.22)',
          borderRadius: 8,
          barPercentage: 0.72,
        },
      ],
    };
  }, [filteredWeekly, primaryMetric]);

  const deptChartData = useMemo(() => {
    const primaryStore = activeMatrices[0];
    if (!primaryStore) {
      return { labels: [], datasets: [] };
    }
    return {
      labels: primaryStore.topDepartments.map((d) => d.name),
      datasets: [
        {
          data: primaryStore.topDepartments.map((d) => d.sharePct),
          backgroundColor: ['#264653', '#2A9D8F', '#E76F51', '#E9C46A', '#8AB17D'],
          borderWidth: 0,
        },
      ],
    };
  }, [activeMatrices]);

  const showSection = (section: SmDimensionView) =>
    activeDimension === 'ALL_OVERVIEW' || activeDimension === section;

  return (
    <div className="space-y-4">
      {/* BENTO ROW 1: Store Overview + Gauge + Animated KPI Tiles */}
      <div className="grid grid-cols-12 gap-4">
        <BentoTile className="col-span-12 xl:col-span-5 p-5 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-[#264653]">
                Monitoring Penjualan All Data
              </h1>
              <p className="text-xs text-[#4F6D7A] mt-0.5">
                Informa Electronics · Kota Harapan Indah &amp; Naga Tambun
              </p>
            </div>
            <RadialGauge
              percentage={summary.achievementRate}
              label="Ach. Plan"
              size={96}
            />
          </div>

          <div
            role="group"
            aria-label="Filter Store"
            className="inline-flex items-center p-1 bg-[#F4EDE4]/85 border border-[#264653]/12 rounded-xl self-start"
          >
            {(['ALL', 'Kota Harapan Indah', 'Naga Tambun'] as const).map((storeOpt) => {
              const active = storeFilter === storeOpt;
              const label = storeOpt === 'ALL' ? 'Semua Store' : storeOpt;
              return (
                <button
                  key={storeOpt}
                  type="button"
                  onClick={() => setStoreFilter(storeOpt)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#264653] text-white shadow-xs'
                      : 'text-[#4F6D7A] hover:text-[#264653]'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {activeMatrices.map((st) => (
              <div
                key={`mtd-pill-${st.store}`}
                className="p-3 rounded-xl bg-[#F4EDE4]/65 border border-[#264653]/12 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold text-[#4F6D7A]">
                    {st.store === 'Kota Harapan Indah' ? 'KHI · A10:A11' : 'Naga Tambun · K10:K11'}
                  </p>
                  <p className="text-sm font-bold text-[#264653] font-mono-num">
                    {formatCurrencyIDR(st.salesMtd)}
                  </p>
                </div>
                <span className="px-2 py-1 rounded-lg bg-[#2A9D8F]/15 text-[#1E756B] text-xs font-bold font-mono-num shrink-0">
                  {st.mtdPercentage.toFixed(1)}%
                </span>
              </div>
            ))}
          </div>
        </BentoTile>

        {/* 4 Animated KPI Bento Tiles */}
        <div className="col-span-12 xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <BentoTile className="p-5" delay={0.04}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#4F6D7A]">Total Sales Actual</p>
              <ShoppingBag className="w-4 h-4 text-[#E76F51]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold text-[#264653] mt-1.5 font-mono-num" data-testid="sm-total-sales">
              <AnimatedNumber
                value={summary.totalSalesMtd}
                formatter={(v) => formatCurrencyIDR(Math.round(v))}
              />
            </p>
            <p className="text-xs text-[#4F6D7A] mt-1 tabular-nums">
              Plan: {formatCurrencyIDR(summary.totalPlanSales)} ·{' '}
              <span className="font-semibold text-[#2A9D8F]">
                {summary.achievementRate.toFixed(1)}%
              </span>
            </p>
          </BentoTile>

          <BentoTile className="p-5" delay={0.08}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#4F6D7A]">Transaksi &amp; Traffic</p>
              <Users className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
            </div>
            <p className="text-2xl font-bold text-[#264653] mt-1.5 font-mono-num">
              <AnimatedNumber
                value={summary.totalTransactionsMtd}
                formatter={(v) => formatCompactNumber(v)}
              />{' '}
              <span className="text-sm font-normal text-[#4F6D7A]">
                / <AnimatedNumber value={summary.totalTrafficMtd} formatter={(v) => formatCompactNumber(v)} /> visits
              </span>
            </p>
            <p className="text-xs text-[#4F6D7A] mt-1 tabular-nums">
              SCR: <span className="font-semibold text-[#1E756B]">{summary.avgScrPct.toFixed(2)}%</span> · Basket Rp {summary.avgBasketSizeJt.toFixed(2)} Jt
            </p>
          </BentoTile>

          <BentoTile className="p-5" delay={0.12}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#4F6D7A]">ELPRO &amp; Inventory</p>
              <Package className="w-4 h-4 text-[#264653]" aria-hidden="true" />
            </div>
            <p className="text-xl font-bold text-[#264653] mt-1.5 font-mono-num">
              <AnimatedNumber
                value={summary.totalInventory}
                formatter={(v) => formatCurrencyIDR(Math.round(v))}
              />
            </p>
            <p className="text-xs text-[#4F6D7A] mt-1 tabular-nums">
              ELPRO Terjual:{' '}
              <span className="font-semibold text-[#264653]">
                <AnimatedNumber value={summary.totalElproQty} /> unit
              </span>
            </p>
          </BentoTile>

          <BentoTile className="p-4 flex flex-col justify-between gap-2.5" delay={0.16}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#264653]">Filter Data Lanjutan</p>
              <button
                type="button"
                onClick={() => {
                  setStoreFilter('ALL');
                  setWeekLabel('ALL');
                  setAchievement('ALL');
                  setPrimaryMetric('sales');
                }}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E76F51] hover:text-[#D45D40] cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <select
                id="filter-week"
                aria-label="Periode Mingguan"
                value={weekLabel}
                onChange={(e) => setWeekLabel(e.target.value)}
                className="px-2.5 py-2 text-xs font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
              >
                <option value="ALL">Minggu: Semua</option>
                {uniqueWeeks.map((wk) => (
                  <option key={wk} value={wk}>
                    {wk}
                  </option>
                ))}
              </select>

              <select
                id="filter-achievement"
                aria-label="Status Pencapaian Plan"
                value={achievement}
                onChange={(e) => setAchievement(e.target.value as AchievementFilter)}
                className="px-2.5 py-2 text-xs font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
              >
                <option value="ALL">Plan: Semua</option>
                <option value="ACHIEVED">Tercapai</option>
                <option value="BELOW_TARGET">Di Bawah</option>
              </select>

              <select
                id="filter-metric"
                aria-label="Metrik Utama Grafik"
                value={primaryMetric}
                onChange={(e) => setPrimaryMetric(e.target.value as MetricKey)}
                className="sm:col-span-2 px-2.5 py-2 text-xs font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
              >
                <option value="sales">Metrik Utama: Sales (Jt)</option>
                <option value="traffic">Metrik Utama: Traffic</option>
                <option value="transactions">Metrik Utama: Transaksi</option>
              </select>
            </div>
          </BentoTile>
        </div>
      </div>

      {/* BENTO ROW 2: Charts & Weekly Table */}
      {showSection('WEEKLY_PLAN') && (
        <div className="grid grid-cols-12 gap-4">
          <BentoTile className="col-span-12 xl:col-span-8 p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-bold text-[#264653]">
                  Grafik Actual vs Plan Mingguan
                </h2>
                <p className="text-xs text-[#4F6D7A]">
                  Metrik: {primaryMetric === 'sales' ? 'Sales (Juta Rp)' : primaryMetric === 'traffic' ? 'Traffic' : 'Transaksi'}
                </p>
              </div>
              <TrendingUp className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
            </div>
            {filteredWeekly.length > 0 ? (
              <div className="h-72">
                <ChartCanvas
                  type="bar"
                  data={weeklyChartData}
                  testId="sm-weekly-chart"
                  ariaLabel="Grafik perbandingan actual dan plan mingguan store"
                  options={{
                    plugins: {
                      legend: {
                        position: 'top',
                        align: 'end',
                        labels: { color: '#264653', boxWidth: 10, usePointStyle: true },
                      },
                    },
                    scales: {
                      x: {
                        grid: { display: false },
                        ticks: { color: '#4F6D7A', font: { size: 11 } },
                      },
                      y: {
                        beginAtZero: true,
                        grid: { color: 'rgba(38, 70, 83, 0.08)' },
                        ticks: { color: '#4F6D7A', font: { size: 11 } },
                      },
                    },
                  }}
                />
              </div>
            ) : (
              <div className="h-72 flex items-center justify-center border border-dashed border-[#264653]/20 rounded-xl text-xs text-[#4F6D7A]">
                Tidak ada data minggu yang sesuai filter saat ini.
              </div>
            )}
          </BentoTile>

          <BentoTile className="col-span-12 xl:col-span-4 p-5">
            <h2 className="text-sm font-bold text-[#264653]">Top 5 Share Departemen</h2>
            <p className="text-xs text-[#4F6D7A] mb-3">{activeMatrices[0]?.store ?? 'Store'}</p>
            <div className="h-64">
              <ChartCanvas
                type="doughnut"
                data={deptChartData}
                testId="sm-dept-chart"
                ariaLabel="Grafik kontribusi top 5 departemen"
                options={{
                  cutout: '64%',
                  plugins: {
                    legend: {
                      position: 'bottom',
                      labels: { color: '#264653', boxWidth: 10, font: { size: 11 } },
                    },
                  },
                }}
              />
            </div>
          </BentoTile>

          <BentoTile className="col-span-12 overflow-hidden">
            <div className="px-5 py-4 border-b border-[#264653]/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-[#264653]">
                Rincian Pencapaian Mingguan (Sheet DASHBOARD)
              </h3>
              <span className="text-xs text-[#4F6D7A] tabular-nums">
                {filteredWeekly.length} baris
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left" data-testid="sm-weekly-table">
                <thead className="bg-[#F4EDE4]/80 text-xs font-semibold text-[#4F6D7A] border-b border-[#264653]/10">
                  <tr>
                    <th className="px-4 py-3">Store</th>
                    <th className="px-4 py-3">Periode Minggu</th>
                    <th className="px-4 py-3 text-right">Actual Sales</th>
                    <th className="px-4 py-3 text-right">Plan Sales</th>
                    <th className="px-4 py-3 text-right">Traffic (Act / Plan)</th>
                    <th className="px-4 py-3 text-right">Transaksi (Act / Plan)</th>
                    <th className="px-4 py-3 text-right">Ach %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#264653]/8">
                  {filteredWeekly.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#4F6D7A]">
                        Tidak ada baris mingguan yang sesuai filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWeekly.map((row) => {
                      const pct = row.planSales > 0 ? (row.actualSales / row.planSales) * 100 : 0;
                      const achieved = row.actualSales >= row.planSales;
                      return (
                        <tr key={row.id} className="hover:bg-[#F4EDE4]/45 transition-colors">
                          <td className="px-4 py-3 font-medium text-[#264653] whitespace-nowrap">
                            {row.store}
                          </td>
                          <td className="px-4 py-3 text-[#4F6D7A] whitespace-nowrap">
                            {row.weekLabel}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-[#264653] whitespace-nowrap">
                            {formatCurrencyIDR(row.actualSales)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-[#4F6D7A] whitespace-nowrap">
                            {formatCurrencyIDR(row.planSales)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-[#4F6D7A] whitespace-nowrap">
                            {row.actualTraffic} / {row.planTraffic}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num text-[#4F6D7A] whitespace-nowrap">
                            {row.actualTransactions} / {row.planTransactions}
                          </td>
                          <td
                            className={`px-4 py-3 text-right font-mono-num font-semibold whitespace-nowrap ${
                              achieved ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                            }`}
                          >
                            {pct.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </BentoTile>
        </div>
      )}

      {/* BENTO ROW 3: KPI Pillars (Sales, Elpro, Comser, Kels — ACT, LM, LY) */}
      {showSection('KPI_PILLAR') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeMatrices.map((st) => {
            const cmp = st.kpiComparison;
            const kpiRows = [
              {
                key: 'SALES',
                act: cmp ? formatCurrencyIDR(cmp.sales.act) : `${st.kpiPillars.salesActJt} Jt`,
                lm: cmp ? formatCurrencyIDR(cmp.sales.lm) : '-',
                ly: cmp ? formatCurrencyIDR(cmp.sales.ly) : '-',
                growthLm: cmp?.sales.growthLmPct ?? 0,
                growthLy: cmp?.sales.growthLyPct ?? st.kpiPillars.salesGrowthPct,
                extra: '',
              },
              {
                key: 'ELPRO',
                act: cmp ? formatCurrencyIDR(cmp.elpro.act) : `${st.kpiPillars.elproActJt} Jt`,
                lm: cmp ? formatCurrencyIDR(cmp.elpro.lm) : '-',
                ly: cmp ? formatCurrencyIDR(cmp.elpro.ly) : '-',
                growthLm: cmp?.elpro.growthLmPct ?? 0,
                growthLy: cmp?.elpro.growthLyPct ?? st.kpiPillars.elproGrowthPct,
                extra: `${cmp?.elpro.qty ?? st.kpiPillars.elproQty} unit`,
              },
              {
                key: 'COMSER',
                act: cmp ? formatCurrencyIDR(cmp.comser.act) : `${st.kpiPillars.comserActJt} Jt`,
                lm: cmp ? formatCurrencyIDR(cmp.comser.lm) : '-',
                ly: cmp ? formatCurrencyIDR(cmp.comser.ly) : '-',
                growthLm: cmp?.comser.growthLmPct ?? 0,
                growthLy: cmp?.comser.growthLyPct ?? st.kpiPillars.comserGrowthPct,
                extra: '',
              },
              {
                key: 'KELS',
                act: cmp ? formatCurrencyIDR(cmp.kels.act) : st.kpiPillars.kelsActLabel,
                lm: cmp ? formatCurrencyIDR(cmp.kels.lm) : '-',
                ly: cmp ? formatCurrencyIDR(cmp.kels.ly) : '-',
                growthLm: cmp?.kels.growthLmPct ?? 0,
                growthLy: cmp?.kels.growthLyPct ?? st.kpiPillars.kelsGrowthPct,
                extra: '',
              },
            ];

            return (
              <BentoTile key={st.store} className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#264653]/10 pb-3">
                  <div>
                    <h3 className="text-sm font-bold text-[#264653]">
                      KPI Store (ACT · LM · LY) — {st.store}
                    </h3>
                    <p className="text-xs text-[#4F6D7A]">
                      Sumber: DASHBOARD {st.store === 'Kota Harapan Indah' ? 'Kolom B-I Baris 43-55' : 'Kolom K-S Baris 43-55'} · SCR {st.scrMtdPct}%
                    </p>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 text-xs font-semibold ${
                      st.salesGrowthPct >= 0 ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                    }`}
                  >
                    {st.salesGrowthPct >= 0 ? (
                      <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <ArrowDownRight className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {st.salesGrowthPct}% vs LY
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {kpiRows.map((item) => (
                    <div
                      key={item.key}
                      className="p-3.5 rounded-xl bg-[#F4EDE4]/55 border border-[#264653]/10 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#264653]">{item.key}</span>
                        {item.extra && (
                          <span className="px-2 py-0.5 rounded-md bg-[#2A9D8F]/15 text-[#1E756B] text-[10px] font-bold font-mono-num">
                            {item.extra}
                          </span>
                        )}
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-[#4F6D7A]">ACT</p>
                        <p className="text-sm font-bold text-[#264653] font-mono-num">{item.act}</p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-[#264653]/10 text-[11px]">
                        <div>
                          <p className="text-[#4F6D7A]">LM</p>
                          <p className="font-semibold text-[#264653] font-mono-num truncate">{item.lm}</p>
                          <p
                            className={`font-mono-num font-semibold ${
                              item.growthLm >= 0 ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                            }`}
                          >
                            {item.growthLm >= 0 ? '+' : ''}
                            {item.growthLm.toFixed(1)}%
                          </p>
                        </div>
                        <div>
                          <p className="text-[#4F6D7A]">LY</p>
                          <p className="font-semibold text-[#264653] font-mono-num truncate">{item.ly}</p>
                          <p
                            className={`font-mono-num font-semibold ${
                              item.growthLy >= 0 ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                            }`}
                          >
                            {item.growthLy >= 0 ? '+' : ''}
                            {item.growthLy.toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </BentoTile>
            );
          })}
        </div>
      )}

      {/* BENTO ROW 4: Capaian Departemen - Commodity - Brand (Baris 83-106) */}
      {showSection('DEPT_BRAND') && (
        <div className="grid grid-cols-1 gap-4">
          {activeMatrices.map((st) => (
            <BentoTile key={`dept-${st.store}`} className="p-5 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#264653]/10 pb-2.5">
                <h3 className="text-sm font-bold text-[#264653]">
                  Capaian Departemen · Commodity · Brand — {st.store}
                </h3>
                <span className="text-[11px] font-mono text-[#4F6D7A]">
                  DASHBOARD {st.store === 'Kota Harapan Indah' ? 'Kolom A-I Baris 83-106' : 'Kolom K-S Baris 83-106'}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/45 border border-[#264653]/10">
                  <p className="text-xs font-bold text-[#264653] mb-2.5">Departemen</p>
                  <ul className="space-y-2">
                    {st.topDepartments.map((d) => (
                      <li key={d.name} className="flex items-center justify-between text-xs gap-2">
                        <span className="text-[#264653] truncate">{d.name}</span>
                        <span className="font-mono-num font-semibold text-[#1E756B] shrink-0">
                          {d.sharePct.toFixed(1)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/45 border border-[#264653]/10">
                  <p className="text-xs font-bold text-[#264653] mb-2.5">Commodity</p>
                  <ul className="space-y-2">
                    {st.topCommodities.map((c) => (
                      <li key={c.name} className="flex items-center justify-between text-xs gap-2">
                        <span className="text-[#264653] truncate">{c.name}</span>
                        <span className="font-mono-num font-semibold text-[#264653] shrink-0">
                          {c.sharePct.toFixed(1)}%
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/45 border border-[#264653]/10">
                  <p className="text-xs font-bold text-[#264653] mb-2.5">Brand &amp; Growth LY</p>
                  <ul className="space-y-2">
                    {st.topBrands.map((b) => (
                      <li key={b.name} className="flex items-center justify-between text-xs gap-2">
                        <span className="text-[#264653] font-medium truncate">{b.name}</span>
                        <span className="font-mono-num text-[#264653] shrink-0">
                          {b.sharePct.toFixed(1)}%
                          {typeof b.growthLyPct === 'number' && (
                            <span
                              className={`ml-1.5 text-[11px] font-semibold ${
                                b.growthLyPct >= 0 ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                              }`}
                            >
                              ({b.growthLyPct >= 0 ? '+' : ''}
                              {b.growthLyPct}%)
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </BentoTile>
          ))}
        </div>
      )}

      {/* BENTO ROW 5: Foto & Detail Capaian Sales Terbaik (Tertinggi ke Terendah per Store) */}
      {showSection('SALESMAN') && (
        <BentoTile className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Award className="w-4 h-4 text-[#E76F51]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#264653]">
                  Peringkat &amp; Foto Sales Terbaik per Store (Tertinggi → Terendah)
                </h2>
              </div>
              <p className="text-xs text-[#4F6D7A] mt-0.5">
                Diurutkan otomatis berdasarkan pencapaian Sales MTD tertinggi per store beserta KELS, ELPRO, COMSER, ETW &amp; YTD
              </p>
            </div>
            <input
              type="search"
              value={salesmanSearch}
              onChange={(e) => setSalesmanSearch(e.target.value)}
              placeholder="Cari nama atau NIK salesman..."
              aria-label="Cari nama atau NIK salesman"
              className="px-3 py-1.5 text-xs bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F] w-full sm:w-64"
            />
          </div>

          <div className="p-5 space-y-6" data-testid="salesman-ranking-board">
            {rankedByStoreGroups.map((group) => (
              <div key={group.store} className="space-y-3">
                <div className="flex items-center justify-between border-b border-[#264653]/10 pb-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#2A9D8F]">
                    {group.store}
                  </h3>
                  <span className="text-xs text-[#4F6D7A] font-mono-num">
                    {group.members.length} personil
                  </span>
                </div>

                {group.members.length === 0 ? (
                  <p className="text-xs text-[#4F6D7A] py-4 text-center">
                    Data salesman tidak ditemukan untuk {group.store}.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {group.members.map((sm) => {
                      const initials = sm.name
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((p) => p[0]?.toUpperCase() ?? '')
                        .join('');
                      const isTop1 = sm.storeRank === 1;
                      return (
                        <div
                          key={sm.id}
                          className={`p-4 rounded-2xl border transition-colors ${
                            isTop1
                              ? 'bg-[#FFFDF9] border-[#E76F51]/45 shadow-sm'
                              : 'bg-[#F4EDE4]/45 border-[#264653]/12'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="relative shrink-0">
                                {sm.avatarUrl ? (
                                  <img
                                    src={sm.avatarUrl}
                                    alt={`Foto ${sm.name}`}
                                    referrerPolicy="no-referrer"
                                    className="w-12 h-12 rounded-full object-cover border-2 border-[#2A9D8F]/50 bg-[#F4EDE4]"
                                  />
                                ) : (
                                  <div className="w-12 h-12 rounded-full bg-[#264653] text-[#F4EDE4] font-bold text-sm flex items-center justify-center border-2 border-[#2A9D8F]/40">
                                    {initials || 'SM'}
                                  </div>
                                )}
                                <span
                                  className={`absolute -top-1 -left-1 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center shadow-xs ${
                                    isTop1
                                      ? 'bg-[#E76F51] text-white'
                                      : 'bg-[#264653] text-white'
                                  }`}
                                >
                                  #{sm.storeRank}
                                </span>
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-[#264653] truncate">
                                  {sm.name}
                                </p>
                                <p className="text-[11px] text-[#4F6D7A] font-mono-num">
                                  NIK {sm.nik} · {sm.transactions} trx · Basket {formatCurrencyIDR(sm.basketSize)}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <p className="text-sm font-bold text-[#1E756B] font-mono-num">
                                {formatCurrencyIDR(sm.mtdSales)}
                              </p>
                              <p className="text-[11px] font-mono-num text-[#4F6D7A]">
                                {typeof sm.achPct === 'number' ? `Ach ${sm.achPct.toFixed(1)}%` : 'MTD Sales'}
                                {typeof sm.growthLyPct === 'number' && (
                                  <span
                                    className={`ml-1.5 font-semibold ${
                                      sm.growthLyPct >= 0 ? 'text-[#1E756B]' : 'text-[#B84A2F]'
                                    }`}
                                  >
                                    ({sm.growthLyPct >= 0 ? '+' : ''}
                                    {sm.growthLyPct}%)
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 pt-3 border-t border-[#264653]/10 text-[11px]">
                            <div>
                              <p className="text-[#4F6D7A]">KELS</p>
                              <p className="font-semibold text-[#264653] font-mono-num">
                                {formatCurrencyIDR(sm.mtdKels)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#4F6D7A]">ELPRO</p>
                              <p className="font-semibold text-[#264653] font-mono-num">
                                {sm.mtdElproQty} qty ({formatCurrencyIDR(sm.mtdElproValue)})
                              </p>
                            </div>
                            <div>
                              <p className="text-[#4F6D7A]">COMSER / ETW</p>
                              <p className="font-semibold text-[#264653] font-mono-num">
                                {formatCurrencyIDR(sm.mtdComser)} / {formatCurrencyIDR(sm.mtdEtw ?? 0)}
                              </p>
                            </div>
                            <div>
                              <p className="text-[#4F6D7A]">YTD Sales</p>
                              <p className="font-semibold text-[#2A9D8F] font-mono-num">
                                {formatCurrencyIDR(sm.ytdSales)}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        </BentoTile>
      )}

      {/* BENTO ROW 6: Payment Type Contribution (167-171) & Bank Selector (174-180) */}
      {showSection('INVENTORY_PAYMENT') && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {activeMatrices.map((st) => {
            const banks = st.bankPayments ?? [];
            const visibleBanks =
              selectedBank === 'ALL'
                ? banks
                : banks.filter((b) => b.bank === selectedBank);

            return (
              <BentoTile key={`inv-${st.store}`} className="p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-[#264653]/10 pb-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-[#264653]">
                      Payment Type &amp; Bank Contribution · {st.store}
                    </h3>
                    <p className="text-[11px] text-[#4F6D7A]">
                      Inventory: {formatCurrencyIDR(st.inventoryValue)} · Cash {st.paymentMix.cashPct.toFixed(2)}%
                    </p>
                  </div>
                  <CreditCard className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
                </div>

                {/* 6 Channel Leasing / Virtual Account / Transfer / Dana Kini */}
                <div>
                  <p className="text-xs font-semibold text-[#264653] mb-2">
                    Kontribusi Payment Type (Baris 167–171)
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
                    {(st.paymentContributions ?? []).map((p) => (
                      <div
                        key={p.channel}
                        className="p-3 bg-[#F4EDE4]/55 rounded-xl border border-[#264653]/10"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-x-1.5 gap-y-0.5">
                          <p className="font-semibold text-[#264653] text-[11px] leading-tight">{p.channel}</p>
                          <span className="text-[10px] font-mono text-[#4F6D7A] shrink-0">{p.cellRef}</span>
                        </div>
                        <p className="text-sm font-bold text-[#1E756B] mt-1 font-mono-num">
                          {formatCurrencyIDR(p.amount)}
                        </p>
                        <p className="text-[11px] text-[#4F6D7A] font-mono-num">
                          Share {p.sharePct.toFixed(2)}%
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Bank Breakdown (Baris 174-180) dengan Pilihan BANK */}
                <div className="pt-2 border-t border-[#264653]/10 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Building2 className="w-3.5 h-3.5 text-[#E76F51]" aria-hidden="true" />
                      <p className="text-xs font-semibold text-[#264653]">
                        Payment Berdasarkan Pilihan BANK ({st.store === 'Kota Harapan Indah' ? 'A174:I180' : 'K174:S180'})
                      </p>
                    </div>
                    <select
                      aria-label={`Pilih Bank ${st.store}`}
                      value={selectedBank}
                      onChange={(e) => setSelectedBank(e.target.value)}
                      className="px-2.5 py-1.5 text-xs font-medium bg-[#F4EDE4]/70 border border-[#264653]/15 rounded-xl text-[#264653]"
                    >
                      <option value="ALL">Semua Bank</option>
                      {availableBanks.map((bank) => (
                        <option key={bank} value={bank}>
                          {bank}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="overflow-x-auto rounded-xl border border-[#264653]/10">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-[#F4EDE4]/80 text-[#4F6D7A] border-b border-[#264653]/10">
                        <tr>
                          <th className="px-3 py-2">Bank</th>
                          <th className="px-3 py-2 text-right">Debit</th>
                          <th className="px-3 py-2 text-right">CC</th>
                          <th className="px-3 py-2 text-right">QRIS</th>
                          <th className="px-3 py-2 text-right">Total (Share)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#264653]/8">
                        {visibleBanks.length === 0 ? (
                          <tr>
                            <td colSpan={5} className="px-3 py-4 text-center text-[#4F6D7A]">
                              Tidak ada transaksi bank terpilih di {st.store}.
                            </td>
                          </tr>
                        ) : (
                          visibleBanks.map((b) => (
                            <tr key={b.bank} className="hover:bg-[#F4EDE4]/45">
                              <td className="px-3 py-2 font-semibold text-[#264653]">{b.bank}</td>
                              <td className="px-3 py-2 text-right font-mono-num text-[#4F6D7A]">
                                {formatCurrencyIDR(b.debit)}
                              </td>
                              <td className="px-3 py-2 text-right font-mono-num text-[#4F6D7A]">
                                {formatCurrencyIDR(b.cc)}
                              </td>
                              <td className="px-3 py-2 text-right font-mono-num text-[#4F6D7A]">
                                {formatCurrencyIDR(b.qris)}
                              </td>
                              <td className="px-3 py-2 text-right font-mono-num font-bold text-[#1E756B]">
                                {formatCurrencyIDR(b.total)} ({b.sharePct.toFixed(1)}%)
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </BentoTile>
            );
          })}
        </div>
      )}
    </div>
  );
}
