export type UserRole = 'SM' | 'SL' | 'SMT';

export type StoreName = 'Kota Harapan Indah' | 'Naga Tambun';

export type PerformanceStatus = 'EXCELLENT' | 'GOOD' | 'POOR';

export type ActivityCategory =
  | 'CUSTOMER & TRANSACTION'
  | 'CUSTOMER FOLLOW UP'
  | 'SALES AND MARKETING ACTIVITY'
  | 'STORE ACTIVITY'
  | 'SUPPORT AND ADMINISTRATION';

export interface UserAccount {
  username: string;
  password: string;
  fullName: string;
  role: UserRole;
  store: StoreName | 'All Stores';
  avatarUrl: string;
  monthlyPointTarget: number;
  dailyPointTarget: number;
}

export interface SessionUser {
  username: string;
  fullName: string;
  role: UserRole;
  store: StoreName | 'All Stores';
  avatarUrl: string;
  monthlyPointTarget: number;
  dailyPointTarget: number;
}

export interface WeeklyPlanRow {
  id: string;
  store: StoreName;
  weekLabel: string;
  actualSales: number;
  actualTraffic: number;
  actualTransactions: number;
  planSales: number;
  planTraffic: number;
  planTransactions: number;
}

export interface KpiActLmLy {
  act: number;
  lm: number;
  ly: number;
  actLabel?: string;
  lmLabel?: string;
  lyLabel?: string;
  qty?: number;
  growthLmPct: number;
  growthLyPct: number;
}

export interface PaymentContributionItem {
  channel:
    | 'Indodana'
    | 'Kredivo'
    | 'Home Credit'
    | 'Virtual Account'
    | 'Transfer'
    | 'Dana Kini';
  amount: number;
  sharePct: number;
  cellRef: string;
}

export interface BankPaymentItem {
  bank: string;
  debit: number;
  cc: number;
  qris: number;
  total: number;
  sharePct: number;
}

export interface SmtPillarTarget {
  target: number;
  actual: number;
  achPct: number;
  qty?: number;
}

export interface SmtSalesPerformance {
  username: string;
  smtName: string;
  store: StoreName;
  closingSheet: 'CLOSING KHI' | 'CLOSING NAGA';
  ytdSheet: 'YTD (KHI)' | 'YTD (NAGA)';
  targetSales: number;
  dailySales: number;
  mtdSales: number;
  mtdAchPct: number;
  lyMtdSales: number;
  growthLyPct: number;
  comser: SmtPillarTarget;
  elpro: SmtPillarTarget;
  etw: SmtPillarTarget;
  ytdTarget: number;
  ytdActual: number;
  ytdAchPct: number;
  ytdLy: number;
  ytdGrowthLyPct: number;
}

export interface StoreSalesMatrix {
  store: StoreName;
  displayName: string;
  salesMtd: number;
  mtdPercentage: number;
  salesGrowthPct: number;
  goesTo100Jt: number;
  transactionsMtd: number;
  transactionsLy: number;
  trafficMtd: number;
  trafficLy: number;
  scrMtdPct: number;
  scrLyPct: number;
  basketSizeMtdJt: number;
  basketSizeLyJt: number;
  inventoryValue: number;
  kpiPillars: {
    salesActJt: number;
    salesGrowthPct: number;
    elproActJt: number;
    elproQty: number;
    elproGrowthPct: number;
    comserActJt: number;
    comserGrowthPct: number;
    kelsActLabel: string;
    kelsGrowthPct: number;
  };
  kpiComparison?: {
    sales: KpiActLmLy;
    elpro: KpiActLmLy;
    comser: KpiActLmLy;
    kels: KpiActLmLy;
  };
  topDepartments: { name: string; sharePct: number }[];
  topCommodities: { name: string; sharePct: number }[];
  topBrands: { name: string; sharePct: number; growthLyPct?: number }[];
  paymentMix: {
    cashPct: number;
    debitTotal: number;
    qrisTotal: number;
    ccTotal: number;
  };
  paymentContributions?: PaymentContributionItem[];
  bankPayments?: BankPaymentItem[];
}

export interface SalesmanPerformance {
  id: string;
  nik: string;
  name: string;
  store: StoreName;
  avatarUrl?: string;
  targetSales?: number;
  achPct?: number;
  growthLyPct?: number;
  mtdSales: number;
  mtdKels: number;
  mtdElproValue: number;
  mtdElproQty: number;
  mtdComser: number;
  mtdEtw?: number;
  transactions: number;
  basketSize: number;
  ytdSales: number;
}

export interface ActivityRefItem {
  id: string;
  code: string;
  category: ActivityCategory;
  name: string;
  description: string;
  unitLabel: string;
  weight: number;
}

export interface StatusThresholds {
  excellentMin: number;
  goodMin: number;
  poorMax: number;
}

export interface ActivityBreakdownItem {
  activityId: string;
  code: string;
  category: ActivityCategory;
  name: string;
  quantity: number;
  weight: number;
  subtotal: number;
}

export interface ActivityLogRecord {
  id: string;
  timestamp: string;
  activityDate: string;
  username: string;
  fullName: string;
  role: UserRole;
  store: string;
  totalPoints: number;
  status: PerformanceStatus;
  notes: string;
  items: ActivityBreakdownItem[];
}

export type WaBlastStatus = 'PENDING' | 'SENT';

export interface WaCustomerLead {
  id: string;
  customerName: string;
  waNumber: string; // normalized 628...
  rawNumber: string;
  assignedToUsername: string;
  assignedToName: string;
  assignedStore: string;
  uploadedBy: string;
  uploadedAt: string;
  status: WaBlastStatus;
  lastSentAt?: string;
}

export type AchievementFilter = 'ALL' | 'ACHIEVED' | 'BELOW_TARGET';

export type MetricKey = 'sales' | 'traffic' | 'transactions';

export type SmDimensionView =
  | 'ALL_OVERVIEW'
  | 'WEEKLY_PLAN'
  | 'KPI_PILLAR'
  | 'DEPT_BRAND'
  | 'SALESMAN'
  | 'INVENTORY_PAYMENT';

export interface SmFilterState {
  store: 'ALL' | StoreName;
  weekLabel: 'ALL' | string;
  dimension: SmDimensionView;
  achievement: AchievementFilter;
  primaryMetric: MetricKey;
}

export interface SmKpiSummary {
  totalSalesMtd: number;
  totalPlanSales: number;
  achievementRate: number;
  totalTransactionsMtd: number;
  totalTrafficMtd: number;
  avgScrPct: number;
  avgBasketSizeJt: number;
  totalInventory: number;
  totalElproQty: number;
}

export interface ScoreCalculationResult {
  totalScore: number;
  totalActivitiesCount: number;
  categorySubtotals: Record<ActivityCategory, number>;
  breakdown: ActivityBreakdownItem[];
  status: PerformanceStatus;
}
