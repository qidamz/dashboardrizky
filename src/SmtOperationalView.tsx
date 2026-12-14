import { Fragment, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import {
  ActivityCategory,
  ActivityLogRecord,
  ActivityRefItem,
  ScoreCalculationResult,
  SessionUser,
  SmtSalesPerformance,
  StatusThresholds,
} from '../types/app';
import {
  ACTIVITY_CATEGORIES,
  computePersonalKpiSummary,
  formatCurrencyIDR,
  formatTimestampID,
} from '../utils/kpiLogic';

function formatPctSigned(val: number): string {
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`;
}
import { AnimatedNumber } from './AnimatedNumber';
import { BentoTile } from './CameraStage';
import { RadialGauge } from './RadialGauge';
import { StatusBadge } from './StatusBadge';

interface SmtOperationalViewProps {
  user: SessionUser;
  refItems: ActivityRefItem[];
  thresholds: StatusThresholds;
  logs: ActivityLogRecord[];
  smtSalesPerformance?: SmtSalesPerformance | null;
  activeSubSection: 'input' | 'kpi' | 'history';
  activeCategory: ActivityCategory;
  activityDate: string;
  quantities: Record<string, number>;
  liveScore: ScoreCalculationResult;
  onSelectCategory: (cat: ActivityCategory) => void;
  onChangeDate: (date: string) => void;
  onUpdateQuantity: (id: string, qty: number) => void;
  onResetQuantities: () => void;
  onSubmitActivity: (notes: string) => Promise<void>;
}

export function SmtOperationalView({
  user,
  refItems,
  thresholds,
  logs,
  smtSalesPerformance,
  activeSubSection,
  activeCategory,
  activityDate,
  quantities,
  liveScore,
  onSelectCategory,
  onChangeDate,
  onUpdateQuantity,
  onResetQuantities,
  onSubmitActivity,
}: SmtOperationalViewProps) {
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [historySearch, setHistorySearch] = useState('');
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);

  const personalKpi = useMemo(
    () =>
      computePersonalKpiSummary(
        logs,
        user.username,
        activityDate,
        user.dailyPointTarget,
        user.monthlyPointTarget,
        thresholds
      ),
    [logs, user.username, activityDate, user.dailyPointTarget, user.monthlyPointTarget, thresholds]
  );

  const userLogs = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (l.username.toLowerCase() !== user.username.toLowerCase()) return false;
      if (!q) return true;
      return (
        l.activityDate.includes(q) ||
        l.notes.toLowerCase().includes(q) ||
        l.status.toLowerCase().includes(q)
      );
    });
  }, [logs, user.username, historySearch]);

  const categoryItems = useMemo(
    () => refItems.filter((item) => item.category === activeCategory),
    [refItems, activeCategory]
  );

  async function handleSave() {
    if (liveScore.breakdown.length === 0) return;
    setIsSubmitting(true);
    try {
      await onSubmitActivity(notes);
      setNotes('');
    } finally {
      setIsSubmitting(false);
    }
  }

  /* ==========================================================================
   * MODE 1: FORM INPUT BERSIH (BENTO 2-KOLOM + ANIMATED GAUGE & NUMBERS)
   * ========================================================================== */
  if (activeSubSection === 'input') {
    const draftPct =
      user.dailyPointTarget > 0
        ? Math.round((liveScore.totalScore / user.dailyPointTarget) * 100)
        : 0;

    return (
      <div className="grid grid-cols-12 gap-4 items-start">
        {/* Mobile-only compact horizontal category selector */}
        <div className="col-span-12 lg:hidden bg-[#FFFDF9]/92 backdrop-blur-xl border border-[#264653]/12 rounded-2xl p-2 flex overflow-x-auto gap-1.5">
          {ACTIVITY_CATEGORIES.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onSelectCategory(cat)}
                className={`px-3 py-2 text-[11px] font-semibold rounded-xl whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#E76F51] text-white font-bold'
                    : 'bg-[#F4EDE4]/70 text-[#264653] hover:bg-[#F4EDE4]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Left Bento Tile (8 cols): Clean Form Input Only */}
        <BentoTile className="col-span-12 lg:col-span-8 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold text-[#2A9D8F]">
                Kategori Aktif · {user.role} {user.store}
              </p>
              <h1 className="text-lg font-bold tracking-tight text-[#264653] mt-0.5">
                {activeCategory}
              </h1>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="activity-date" className="text-xs font-medium text-[#4F6D7A]">
                Tanggal:
              </label>
              <input
                id="activity-date"
                type="date"
                value={activityDate}
                onChange={(e) => onChangeDate(e.target.value)}
                className="px-3 py-1.5 text-xs font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
              />
            </div>
          </div>

          <div className="p-5 space-y-3">
            {categoryItems.map((item) => {
              const qty = quantities[item.id] ?? 0;
              const subtotal = qty * item.weight;
              return (
                <div
                  key={item.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-[#F4EDE4]/45 border border-[#264653]/10 hover:border-[#2A9D8F]/45 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#2A9D8F]">
                        {item.code}
                      </span>
                      <span aria-hidden="true" className="text-[#9EB1B8]">·</span>
                      <span className="text-[#4F6D7A]">
                        Bobot <strong className="text-[#264653]">{item.weight} pts</strong> / {item.unitLabel}
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-[#264653] mt-1">
                      {item.name}
                    </p>
                    <p className="text-xs text-[#4F6D7A] mt-0.5">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 shrink-0">
                    <div className="flex items-center border border-[#264653]/15 rounded-xl overflow-hidden bg-white">
                      <button
                        type="button"
                        aria-label={`Kurangi kuantitas ${item.name}`}
                        onClick={() => onUpdateQuantity(item.id, qty - 1)}
                        className="w-9 h-9 flex items-center justify-center text-[#264653] hover:bg-[#F4EDE4] transition-colors cursor-pointer"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <input
                        type="number"
                        min={0}
                        aria-label={`Kuantitas ${item.name}`}
                        value={qty}
                        onChange={(e) => onUpdateQuantity(item.id, Number(e.target.value))}
                        className="no-spinner w-14 h-9 text-center text-sm font-semibold font-mono-num text-[#264653] bg-transparent border-x border-[#264653]/10 focus:outline-none"
                      />
                      <button
                        type="button"
                        aria-label={`Tambah kuantitas ${item.name}`}
                        onClick={() => onUpdateQuantity(item.id, qty + 1)}
                        className="w-9 h-9 flex items-center justify-center text-[#264653] hover:bg-[#F4EDE4] transition-colors cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="w-20 text-right">
                      <p className="text-[11px] text-[#4F6D7A]">Skor</p>
                      <p className="text-sm font-bold text-[#1E756B] font-mono-num">
                        {subtotal} pts
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </BentoTile>

        {/* Right Bento Tile (4 cols): Animated Gauge, Live Score & Submit */}
        <aside className="col-span-12 lg:col-span-4 space-y-4">
          <BentoTile className="p-5 space-y-4" delay={0.06}>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-[#4F6D7A]">
                Total Skor Draft
              </p>
              <div data-testid="live-status-badge">
                <StatusBadge status={liveScore.status} />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div>
                <p
                  className="text-3xl font-bold text-[#264653] font-mono-num"
                  data-testid="draft-total-score"
                >
                  <AnimatedNumber
                    value={liveScore.totalScore}
                    durationMs={450}
                    formatter={(v) => `${Math.round(v)} pts`}
                  />
                </p>
                <p className="text-xs text-[#4F6D7A] mt-1">
                  {liveScore.totalActivitiesCount} kuantitas · Target {user.dailyPointTarget} pts
                </p>
              </div>
              <RadialGauge percentage={draftPct} label="Target" size={88} />
            </div>

            <div className="pt-3 border-t border-[#264653]/10 space-y-1.5">
              <p className="text-[11px] font-semibold text-[#4F6D7A]">
                Rekap per Kategori
              </p>
              {ACTIVITY_CATEGORIES.map((cat) => {
                const sub = liveScore.categorySubtotals[cat] ?? 0;
                return (
                  <div
                    key={cat}
                    className="flex items-center justify-between text-xs gap-2"
                  >
                    <span className="text-[#264653] truncate">{cat}</span>
                    <span
                      className={`font-mono-num font-semibold shrink-0 ${
                        sub > 0 ? 'text-[#2A9D8F]' : 'text-[#7C929B]'
                      }`}
                    >
                      {sub} pts
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="pt-3 border-t border-[#264653]/10 space-y-3">
              <div>
                <label
                  htmlFor="activity-notes"
                  className="block text-xs font-medium text-[#264653] mb-1.5"
                >
                  Catatan Aktivitas (Opsional)
                </label>
                <textarea
                  id="activity-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Tulis ringkasan closing / kendala lapangan..."
                  className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE4]/55 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F]"
                />
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetQuantities();
                    setNotes('');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-[#264653] bg-[#F4EDE4]/70 hover:bg-[#F4EDE4] border border-[#264653]/15 rounded-xl transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset</span>
                </button>
                <button
                  type="button"
                  disabled={isSubmitting || liveScore.breakdown.length === 0}
                  onClick={handleSave}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#E76F51] hover:bg-[#D45D40] disabled:bg-[#264653]/15 disabled:text-[#6E8690] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-[0_6px_18px_rgba(231,111,81,0.22)] disabled:shadow-none"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{isSubmitting ? 'Menyimpan...' : 'Simpan Daily Activity'}</span>
                </button>
              </div>
            </div>
          </BentoTile>

          <BentoTile className="p-4 text-xs text-[#4F6D7A] space-y-1" delay={0.12}>
            <p className="font-semibold text-[#264653]">Acuan Nilai Sheet A_STATUS</p>
            <p className="font-mono-num">
              EXCELLENT ≥ {thresholds.excellentMin} · GOOD ≥ {thresholds.goodMin} · POOR ≤ {thresholds.poorMax}
            </p>
          </BentoTile>
        </aside>
      </div>
    );
  }

  /* ==========================================================================
   * MODE 2: DASHBOARD KPI PERSONAL (BENTO GRID + ANIMATED COUNT-UP)
   * ========================================================================== */
  if (activeSubSection === 'kpi') {
    return (
      <div className="grid grid-cols-12 gap-4">
        <BentoTile className="col-span-12 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[#264653]">
              Dashboard KPI Personal ({user.role})
            </h1>
            <p className="text-xs text-[#4F6D7A] mt-0.5">
              {user.fullName} · Store {user.store}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <RadialGauge percentage={personalKpi.todayTargetPct} label="Harian" size={88} />
            <StatusBadge status={personalKpi.latestStatus} />
          </div>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-6 xl:col-span-3 p-5" delay={0.04}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#4F6D7A]">Poin Hari Ini ({activityDate})</p>
            <Trophy className="w-4 h-4 text-[#E76F51]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#264653] mt-2 font-mono-num" data-testid="kpi-today-points">
            <AnimatedNumber value={personalKpi.todayPoints} formatter={(v) => `${Math.round(v)} pts`} />
          </p>
          <p className="text-xs text-[#4F6D7A] mt-1 tabular-nums">
            Target: {user.dailyPointTarget} pts ({personalKpi.todayTargetPct}%)
          </p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-6 xl:col-span-3 p-5" delay={0.08}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#4F6D7A]">Total Poin Bulan Ini</p>
            <Calendar className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#264653] mt-2 font-mono-num" data-testid="kpi-month-points">
            <AnimatedNumber value={personalKpi.monthlyPoints} formatter={(v) => `${Math.round(v)} pts`} />
          </p>
          <p className="text-xs text-[#4F6D7A] mt-1 tabular-nums">
            Target: {user.monthlyPointTarget} pts ({personalKpi.monthlyTargetPct}%)
          </p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-6 xl:col-span-3 p-5" delay={0.12}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#4F6D7A]">Total Input Tersimpan</p>
            <ClipboardList className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#264653] mt-2 font-mono-num">
            <AnimatedNumber value={personalKpi.totalSubmissions} />
          </p>
          <p className="text-xs text-[#4F6D7A] mt-1">Tercatat di LOG_ACTIVITY</p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-6 xl:col-span-3 p-5" delay={0.16}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-[#4F6D7A]">Standar A_STATUS</p>
            <Target className="w-4 h-4 text-[#264653]" aria-hidden="true" />
          </div>
          <p className="text-lg font-bold text-[#264653] mt-2 font-mono-num">
            ≥ {thresholds.excellentMin} pts
          </p>
          <p className="text-xs text-[#4F6D7A] mt-1 font-mono-num">
            GOOD ≥ {thresholds.goodMin} · POOR ≤ {thresholds.poorMax}
          </p>
        </BentoTile>

        {smtSalesPerformance && (
          <>
            {/* Closing MTD Store Performance (CLOSING KHI / CLOSING NAGA Kolom B-K Baris 30-36) */}
            <BentoTile
              className="col-span-12 lg:col-span-7 p-5 space-y-4"
              delay={0.2}
              data-testid="smt-closing-card"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#264653]/10">
                <div>
                  <p className="text-[11px] font-semibold text-[#2A9D8F]">
                    {smtSalesPerformance.closingSheet} · Kolom B–K Baris 30–36
                  </p>
                  <h2 className="text-base font-bold text-[#264653]">
                    Capaian Sales &amp; Closing MTD ({smtSalesPerformance.store})
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold font-mono-num border self-start sm:self-auto ${
                    smtSalesPerformance.growthLyPct >= 0
                      ? 'bg-[#2A9D8F]/15 text-[#1E756B] border-[#2A9D8F]/35'
                      : 'bg-[#E76F51]/15 text-[#B84A2F] border-[#E76F51]/35'
                  }`}
                >
                  {smtSalesPerformance.growthLyPct >= 0 ? (
                    <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  Growth LY {formatPctSigned(smtSalesPerformance.growthLyPct)}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/60 border border-[#264653]/10">
                  <p className="text-[11px] text-[#4F6D7A]">Target SMT</p>
                  <p className="text-sm font-bold text-[#264653] mt-1 font-mono-num">
                    {formatCurrencyIDR(smtSalesPerformance.targetSales)}
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/60 border border-[#264653]/10">
                  <p className="text-[11px] text-[#4F6D7A]">Sales Harian</p>
                  <p className="text-sm font-bold text-[#E76F51] mt-1 font-mono-num">
                    <AnimatedNumber
                      value={smtSalesPerformance.dailySales}
                      formatter={(v) => formatCurrencyIDR(v)}
                    />
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#F4EDE4]/60 border border-[#264653]/10">
                  <p className="text-[11px] text-[#4F6D7A]">MTD SMT</p>
                  <p className="text-sm font-bold text-[#1E756B] mt-1 font-mono-num">
                    <AnimatedNumber
                      value={smtSalesPerformance.mtdSales}
                      formatter={(v) => formatCurrencyIDR(v)}
                    />
                  </p>
                </div>
                <div className="p-3.5 rounded-xl bg-[#264653] text-[#F4EDE4]">
                  <p className="text-[11px] text-[#B8D0D5]">Ach % MTD</p>
                  <p className="text-lg font-bold text-white mt-0.5 font-mono-num">
                    <AnimatedNumber
                      value={smtSalesPerformance.mtdAchPct}
                      formatter={(v) => `${v.toFixed(1)}%`}
                    />
                  </p>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[#4F6D7A]">
                  <span>Progres Target MTD ({smtSalesPerformance.smtName})</span>
                  <span className="font-mono-num font-semibold text-[#264653]">
                    LY MTD: {formatCurrencyIDR(smtSalesPerformance.lyMtdSales)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-[#264653]/12 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#2A9D8F] to-[#E76F51] transition-all duration-700"
                    style={{ width: `${Math.min(100, smtSalesPerformance.mtdAchPct)}%` }}
                  />
                </div>
              </div>
            </BentoTile>

            {/* YTD Achievement Card (YTD (KHI) / YTD (NAGA) Kolom O-X) */}
            <BentoTile
              className="col-span-12 lg:col-span-5 p-5 space-y-4"
              delay={0.24}
              data-testid="smt-ytd-card"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#264653]/10">
                <div>
                  <p className="text-[11px] font-semibold text-[#2A9D8F]">
                    {smtSalesPerformance.ytdSheet} · Kolom O–X
                  </p>
                  <h2 className="text-base font-bold text-[#264653]">
                    Pencapaian YTD SMT
                  </h2>
                </div>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold font-mono-num border ${
                    smtSalesPerformance.ytdGrowthLyPct >= 0
                      ? 'bg-[#2A9D8F]/15 text-[#1E756B] border-[#2A9D8F]/35'
                      : 'bg-[#E76F51]/15 text-[#B84A2F] border-[#E76F51]/35'
                  }`}
                >
                  {formatPctSigned(smtSalesPerformance.ytdGrowthLyPct)} LY
                </span>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div className="space-y-2 min-w-0">
                  <div>
                    <p className="text-[11px] text-[#4F6D7A]">Actual YTD</p>
                    <p className="text-xl font-bold text-[#264653] font-mono-num">
                      <AnimatedNumber
                        value={smtSalesPerformance.ytdActual}
                        formatter={(v) => formatCurrencyIDR(v)}
                      />
                    </p>
                  </div>
                  <div className="text-xs text-[#4F6D7A] space-y-0.5 font-mono-num">
                    <p>Target YTD: {formatCurrencyIDR(smtSalesPerformance.ytdTarget)}</p>
                    <p>LY YTD: {formatCurrencyIDR(smtSalesPerformance.ytdLy)}</p>
                  </div>
                </div>
                <RadialGauge
                  percentage={smtSalesPerformance.ytdAchPct}
                  label="YTD Ach"
                  size={92}
                />
              </div>
            </BentoTile>

            {/* Pillar Targets: Comser, Elpro, ETW (CLOSING KHI / CLOSING NAGA Kolom B-N Baris 53-60) */}
            <BentoTile
              className="col-span-12 p-5 space-y-4"
              delay={0.28}
              data-testid="smt-pillars-card"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
                  <div>
                    <h2 className="text-sm font-bold text-[#264653]">
                      Target Pilar SMT: COMSER, ELPRO &amp; ETW
                    </h2>
                    <p className="text-[11px] text-[#4F6D7A]">
                      Sumber: {smtSalesPerformance.closingSheet} · Kolom B–N Baris 53–60
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  {
                    title: 'COMSER',
                    subtitle: 'Commercial Service & Protection',
                    pillar: smtSalesPerformance.comser,
                    accent: '#2A9D8F',
                  },
                  {
                    title: 'ELPRO',
                    subtitle: 'Electronic Protection',
                    pillar: smtSalesPerformance.elpro,
                    accent: '#E76F51',
                  },
                  {
                    title: 'ETW',
                    subtitle: 'Extended Warranty',
                    pillar: smtSalesPerformance.etw,
                    accent: '#264653',
                  },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="p-4 rounded-xl bg-[#F4EDE4]/55 border border-[#264653]/12 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-[#264653]">{item.title}</p>
                        <p className="text-[11px] text-[#4F6D7A]">{item.subtitle}</p>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg text-xs font-bold font-mono-num bg-white border border-[#264653]/12 text-[#264653]">
                        {item.pillar.achPct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-base font-bold text-[#1E756B] font-mono-num">
                        {formatCurrencyIDR(item.pillar.actual)}
                      </span>
                      {typeof item.pillar.qty === 'number' && (
                        <span className="text-xs font-semibold text-[#E76F51] font-mono-num">
                          {item.pillar.qty} unit
                        </span>
                      )}
                    </div>

                    <div className="h-2 w-full rounded-full bg-[#264653]/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-700"
                        style={{
                          width: `${Math.min(100, item.pillar.achPct)}%`,
                          backgroundColor: item.accent,
                        }}
                      />
                    </div>

                    <p className="text-[11px] text-[#4F6D7A] font-mono-num">
                      Target: {formatCurrencyIDR(item.pillar.target)}
                    </p>
                  </div>
                ))}
              </div>
            </BentoTile>
          </>
        )}
      </div>
    );
  }

  /* ==========================================================================
   * MODE 3: RIWAYAT LOG_ACTIVITY
   * ========================================================================== */
  return (
    <BentoTile className="overflow-hidden">
      <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-[#264653]">
            Riwayat Input Harian (Sheet LOG_ACTIVITY)
          </h1>
          <p className="text-xs text-[#4F6D7A]">
            Menampilkan riwayat milik {user.fullName} ({user.role})
          </p>
        </div>
        <div className="relative w-full sm:w-64">
          <Search
            className="w-3.5 h-3.5 text-[#4F6D7A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={historySearch}
            onChange={(e) => setHistorySearch(e.target.value)}
            placeholder="Cari tanggal, status, atau catatan..."
            aria-label="Cari riwayat aktivitas"
            className="w-full pl-8 pr-3 py-2 text-xs bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F]"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left" data-testid="smt-history-table">
          <thead className="bg-[#F4EDE4]/80 text-xs font-semibold text-[#4F6D7A] border-b border-[#264653]/10">
            <tr>
              <th className="px-4 py-3">Tanggal Aktivitas</th>
              <th className="px-4 py-3">Store · Role</th>
              <th className="px-4 py-3 text-right">Total Poin</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Catatan</th>
              <th className="px-4 py-3 text-right">Rincian</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#264653]/8">
            {userLogs.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#4F6D7A]">
                  Belum ada riwayat input aktivitas yang sesuai.
                </td>
              </tr>
            ) : (
              userLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                return (
                  <Fragment key={log.id}>
                    <tr className="hover:bg-[#F4EDE4]/45 transition-colors">
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-semibold text-[#264653] font-mono-num">
                          {log.activityDate}
                        </p>
                        <p className="text-[11px] text-[#4F6D7A]">
                          {formatTimestampID(log.timestamp)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4F6D7A] whitespace-nowrap">
                        {log.store} · {log.role}
                      </td>
                      <td className="px-4 py-3 text-right font-mono-num font-bold text-[#1E756B] whitespace-nowrap">
                        {log.totalPoints} pts
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={log.status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-xs text-[#4F6D7A] max-w-xs truncate">
                        {log.notes || '-'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedLogId((prev) => (prev === log.id ? null : log.id))
                          }
                          aria-expanded={isExpanded}
                          className="text-xs font-semibold text-[#E76F51] hover:text-[#D45D40] cursor-pointer"
                        >
                          {isExpanded ? 'Tutup' : `Lihat (${log.items.length})`}
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-[#F4EDE4]/55">
                        <td colSpan={6} className="px-5 py-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                            {log.items.map((item) => (
                              <div
                                key={`${log.id}-${item.activityId}`}
                                className="bg-white border border-[#264653]/10 rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2"
                              >
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#264653] truncate">
                                    {item.name}
                                  </p>
                                  <p className="text-[11px] text-[#4F6D7A]">
                                    {item.code} · {item.quantity} × {item.weight} pts
                                  </p>
                                </div>
                                <span className="font-mono-num font-bold text-[#1E756B] shrink-0">
                                  {item.subtotal} pts
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </BentoTile>
  );
}
