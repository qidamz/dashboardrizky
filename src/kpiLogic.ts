import {
  ActivityBreakdownItem,
  ActivityCategory,
  ActivityLogRecord,
  ActivityRefItem,
  PerformanceStatus,
  SalesmanPerformance,
  ScoreCalculationResult,
  SessionUser,
  SmFilterState,
  SmKpiSummary,
  SmtSalesPerformance,
  StatusThresholds,
  StoreName,
  StoreSalesMatrix,
  UserAccount,
  WeeklyPlanRow,
} from '../types/app';

export const ACTIVITY_CATEGORIES: ActivityCategory[] = [
  'CUSTOMER & TRANSACTION',
  'CUSTOMER FOLLOW UP',
  'SALES AND MARKETING ACTIVITY',
  'STORE ACTIVITY',
  'SUPPORT AND ADMINISTRATION',
];

export function sanitizeQuantity(raw: number | string): number {
  const parsed = typeof raw === 'string' ? Number(raw) : raw;
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0;
  }
  return Math.floor(parsed);
}

export function evaluatePerformanceStatus(
  score: number,
  thresholds: StatusThresholds
): PerformanceStatus {
  if (score >= thresholds.excellentMin) {
    return 'EXCELLENT';
  }
  if (score >= thresholds.goodMin) {
    return 'GOOD';
  }
  return 'POOR';
}

export function calculateActivityScore(
  quantities: Record<string, number>,
  refItems: ActivityRefItem[],
  thresholds: StatusThresholds
): ScoreCalculationResult {
  const categorySubtotals: Record<ActivityCategory, number> = {
    'CUSTOMER & TRANSACTION': 0,
    'CUSTOMER FOLLOW UP': 0,
    'SALES AND MARKETING ACTIVITY': 0,
    'STORE ACTIVITY': 0,
    'SUPPORT AND ADMINISTRATION': 0,
  };

  const breakdown: ActivityBreakdownItem[] = [];
  let totalScore = 0;
  let totalActivitiesCount = 0;

  for (const item of refItems) {
    const qty = sanitizeQuantity(quantities[item.id] ?? 0);
    const subtotal = qty * item.weight;
    categorySubtotals[item.category] = (categorySubtotals[item.category] ?? 0) + subtotal;
    totalScore += subtotal;
    totalActivitiesCount += qty;

    if (qty > 0) {
      breakdown.push({
        activityId: item.id,
        code: item.code,
        category: item.category,
        name: item.name,
        quantity: qty,
        weight: item.weight,
        subtotal,
      });
    }
  }

  return {
    totalScore,
    totalActivitiesCount,
    categorySubtotals,
    breakdown,
    status: evaluatePerformanceStatus(totalScore, thresholds),
  };
}

export function authenticateUser(
  usernameInput: string,
  passwordInput: string,
  accounts: UserAccount[]
): { ok: true; user: SessionUser } | { ok: false; error: string } {
  const cleanUser = usernameInput.trim().toLowerCase();
  const cleanPass = passwordInput.trim();

  if (!cleanUser || !cleanPass) {
    return { ok: false, error: 'Username dan password wajib diisi.' };
  }

  const matched = accounts.find(
    (acc) => acc.username.toLowerCase() === cleanUser && acc.password === cleanPass
  );

  if (!matched) {
    return {
      ok: false,
      error: 'Username atau password tidak sesuai dengan data A_HOME.',
    };
  }

  const { password: _removed, ...sessionUser } = matched;
  return { ok: true, user: sessionUser };
}

export function filterWeeklyRows(
  rows: WeeklyPlanRow[],
  filters: SmFilterState
): WeeklyPlanRow[] {
  return rows.filter((row) => {
    if (filters.store !== 'ALL' && row.store !== filters.store) {
      return false;
    }
    if (filters.weekLabel !== 'ALL' && row.weekLabel !== filters.weekLabel) {
      return false;
    }
    if (filters.achievement === 'ACHIEVED' && row.actualSales < row.planSales) {
      return false;
    }
    if (filters.achievement === 'BELOW_TARGET' && row.actualSales >= row.planSales) {
      return false;
    }
    return true;
  });
}

export function computeSmKpiSummary(
  storeMatrices: StoreSalesMatrix[],
  weeklyRows: WeeklyPlanRow[],
  filters: SmFilterState
): SmKpiSummary {
  const activeStores =
    filters.store === 'ALL'
      ? storeMatrices
      : storeMatrices.filter((s) => s.store === filters.store);

  const filteredWeekly = filterWeeklyRows(weeklyRows, filters);

  // If filtering by specific week or achievement, sum from weekly rows; otherwise use authoritative MTD matrix when weekLabel === 'ALL' and achievement === 'ALL'
  const useWeeklyTotals = filters.weekLabel !== 'ALL' || filters.achievement !== 'ALL';

  const totalSalesMtd = useWeeklyTotals
    ? filteredWeekly.reduce((sum, r) => sum + r.actualSales, 0)
    : activeStores.reduce((sum, s) => sum + s.salesMtd, 0);

  const totalPlanSales = filteredWeekly.reduce((sum, r) => sum + r.planSales, 0);

  const totalTransactionsMtd = useWeeklyTotals
    ? filteredWeekly.reduce((sum, r) => sum + r.actualTransactions, 0)
    : activeStores.reduce((sum, s) => sum + s.transactionsMtd, 0);

  const totalTrafficMtd = useWeeklyTotals
    ? filteredWeekly.reduce((sum, r) => sum + r.actualTraffic, 0)
    : activeStores.reduce((sum, s) => sum + s.trafficMtd, 0);

  const achievementRate = totalPlanSales > 0 ? (totalSalesMtd / totalPlanSales) * 100 : 0;
  const avgScrPct =
    totalTrafficMtd > 0 ? (totalTransactionsMtd / totalTrafficMtd) * 100 : 0;

  const avgBasketSizeJt =
    totalTransactionsMtd > 0 ? totalSalesMtd / totalTransactionsMtd / 1_000_000 : 0;

  const totalInventory = activeStores.reduce((sum, s) => sum + s.inventoryValue, 0);
  const totalElproQty = activeStores.reduce((sum, s) => sum + s.kpiPillars.elproQty, 0);

  return {
    totalSalesMtd,
    totalPlanSales,
    achievementRate,
    totalTransactionsMtd,
    totalTrafficMtd,
    avgScrPct,
    avgBasketSizeJt,
    totalInventory,
    totalElproQty,
  };
}

export function computePersonalKpiSummary(
  logs: ActivityLogRecord[],
  username: string,
  todayDate: string,
  dailyTarget: number,
  monthlyTarget: number,
  thresholds: StatusThresholds
) {
  const userLogs = logs.filter((l) => l.username.toLowerCase() === username.toLowerCase());
  const currentMonthPrefix = todayDate.slice(0, 7);

  const todayPoints = userLogs
    .filter((l) => l.activityDate === todayDate)
    .reduce((acc, l) => acc + l.totalPoints, 0);

  const monthlyPoints = userLogs
    .filter((l) => l.activityDate.startsWith(currentMonthPrefix))
    .reduce((acc, l) => acc + l.totalPoints, 0);

  const todayTargetPct = dailyTarget > 0 ? Math.round((todayPoints / dailyTarget) * 100) : 0;
  const monthlyTargetPct = monthlyTarget > 0 ? Math.round((monthlyPoints / monthlyTarget) * 100) : 0;

  const latestStatus =
    todayPoints > 0
      ? evaluatePerformanceStatus(todayPoints, thresholds)
      : userLogs.length > 0
        ? userLogs[0].status
        : evaluatePerformanceStatus(0, thresholds);

  return {
    todayPoints,
    monthlyPoints,
    todayTargetPct,
    monthlyTargetPct,
    totalSubmissions: userLogs.length,
    latestStatus,
  };
}

export interface RankedSalesman extends SalesmanPerformance {
  storeRank: number;
}

export function rankSalesmenByStore(
  salesmen: SalesmanPerformance[],
  storeFilter: 'ALL' | StoreName = 'ALL',
  searchQuery = ''
): RankedSalesman[] {
  const q = searchQuery.trim().toLowerCase();
  const stores: StoreName[] =
    storeFilter === 'ALL' ? ['Kota Harapan Indah', 'Naga Tambun'] : [storeFilter];

  const ranked: RankedSalesman[] = [];
  for (const store of stores) {
    const storeRows = salesmen
      .filter((s) => s.store === store)
      .slice()
      .sort((a, b) => b.mtdSales - a.mtdSales)
      .map((s, idx) => ({ ...s, storeRank: idx + 1 }));

    for (const item of storeRows) {
      if (q && !item.name.toLowerCase().includes(q) && !item.nik.toLowerCase().includes(q)) {
        continue;
      }
      ranked.push(item);
    }
  }
  return ranked;
}

export function findSmtSalesPerformance(
  records: SmtSalesPerformance[],
  user: Pick<SessionUser, 'username' | 'fullName' | 'store'>
): SmtSalesPerformance | null {
  const cleanUser = user.username.trim().toLowerCase();
  const byUsername = records.find((r) => r.username.toLowerCase() === cleanUser);
  if (byUsername) return byUsername;

  const nameTokens = user.fullName
    .toLowerCase()
    .split(/\s+/)
    .filter((t) => t.length >= 3);

  const byNameAndStore = records.find((r) => {
    if (user.store !== 'All Stores' && r.store !== user.store) return false;
    const smtLower = r.smtName.toLowerCase();
    return nameTokens.some((tok) => smtLower.includes(tok));
  });
  return byNameAndStore ?? null;
}

export function formatCurrencyIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatCompactNumber(num: number): string {
  return new Intl.NumberFormat('id-ID').format(Math.round(num));
}

export function formatTimestampID(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).format(date);
}
