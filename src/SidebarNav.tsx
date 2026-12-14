import { motion } from 'motion/react';
import {
  BarChart3,
  ClipboardCheck,
  Code2,
  CreditCard,
  History,
  LayoutGrid,
  LogOut,
  MessageSquare,
  PieChart,
  TrendingUp,
  Upload,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityCategory,
  SmDimensionView,
  UserRole,
} from '../types/app';
import { ACTIVITY_CATEGORIES } from '../utils/kpiLogic';
import { BrandLogo } from './BrandLogo';

export type NavTabId =
  | 'sm_dashboard'
  | 'sm_wa_upload'
  | 'smt_input'
  | 'smt_wa_blast'
  | 'smt_kpi'
  | 'smt_history'
  | 'gas_guide';

interface SidebarNavProps {
  role: UserRole;
  logoUrl: string;
  activeTab: NavTabId;
  activeCategory: ActivityCategory;
  categorySubtotals: Record<ActivityCategory, number>;
  smDimension: SmDimensionView;
  pendingWaCount: number;
  mobileOpen: boolean;
  onSelectTab: (tab: NavTabId) => void;
  onSelectCategory: (cat: ActivityCategory) => void;
  onSelectSmDimension: (dim: SmDimensionView) => void;
  onCloseMobile: () => void;
  onLogout: () => void;
}

const SM_DIMENSION_MENU: { id: SmDimensionView; label: string; icon: typeof LayoutGrid }[] = [
  { id: 'ALL_OVERVIEW', label: 'Ringkasan Lengkap', icon: LayoutGrid },
  { id: 'WEEKLY_PLAN', label: 'Weekly Actual vs Plan', icon: BarChart3 },
  { id: 'KPI_PILLAR', label: 'KPI Pillar (4 Pilar)', icon: TrendingUp },
  { id: 'DEPT_BRAND', label: 'Top 5 Dept & Brand', icon: PieChart },
  { id: 'SALESMAN', label: 'Performa Salesman', icon: Users },
  { id: 'INVENTORY_PAYMENT', label: 'Inventory & Payment', icon: CreditCard },
];

export function SidebarNav({
  role,
  logoUrl,
  activeTab,
  activeCategory,
  categorySubtotals,
  smDimension,
  pendingWaCount,
  mobileOpen,
  onSelectTab,
  onSelectCategory,
  onSelectSmDimension,
  onCloseMobile,
  onLogout,
}: SidebarNavProps) {
  const renderNavBtn = (
    key: string,
    label: string,
    isActive: boolean,
    onClick: () => void,
    icon?: typeof LayoutGrid,
    rightBadge?: string | number
  ) => {
    const Icon = icon;
    return (
      <button
        key={key}
        type="button"
        onClick={onClick}
        className={`relative w-full flex items-center justify-between gap-2 px-3 py-2.5 text-xs font-semibold rounded-xl transition-colors text-left cursor-pointer ${
          isActive ? 'text-white' : 'text-[#E3ECEE] hover:text-white hover:bg-white/10'
        }`}
      >
        {isActive && (
          <motion.span
            layoutId="sidebar-active-pill"
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            className="absolute inset-0 rounded-xl bg-[#E76F51] shadow-[0_6px_18px_rgba(231,111,81,0.35)]"
          />
        )}
        <span className="relative z-10 flex items-center gap-2.5 min-w-0">
          {Icon && (
            <Icon
              className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-[#8ECAC3]'}`}
              aria-hidden="true"
            />
          )}
          <span className="truncate">{label}</span>
        </span>
        {rightBadge !== undefined && rightBadge !== 0 && (
          <span
            className={`relative z-10 font-mono-num text-[11px] font-bold shrink-0 ${
              isActive ? 'text-white' : 'text-[#8ECAC3]'
            }`}
          >
            {rightBadge}
          </span>
        )}
      </button>
    );
  };

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="flex-1 overflow-y-auto">
        <div className="h-16 px-4 flex items-center justify-between border-b border-white/12">
          <div className="flex items-center gap-2.5 min-w-0">
            <BrandLogo logoUrl={logoUrl} size="md" />
            <div className="min-w-0">
              <span className="font-display font-bold text-sm tracking-tight text-white block truncate">
                RetailOps Hub
              </span>
              <span className="text-[11px] text-[#B8D0D6] block truncate">
                Informa Electronics
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Tutup menu"
            className="lg:hidden p-1.5 rounded-lg text-[#C8DCE0] hover:bg-white/10 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Navigasi Utama" className="p-3.5 space-y-5">
          {role === 'SM' ? (
            <>
              <div>
                <p className="px-2.5 mb-2 text-[11px] font-semibold text-[#9EBEC5]">
                  Monitoring Penjualan
                </p>
                <div className="space-y-1">
                  {SM_DIMENSION_MENU.map((item) =>
                    renderNavBtn(
                      item.id,
                      item.label,
                      activeTab === 'sm_dashboard' && smDimension === item.id,
                      () => {
                        onSelectTab('sm_dashboard');
                        onSelectSmDimension(item.id);
                        onCloseMobile();
                      },
                      item.icon
                    )
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-white/12 space-y-1">
                <p className="px-2.5 mb-2 text-[11px] font-semibold text-[#9EBEC5]">
                  Tim &amp; Integrasi
                </p>
                {renderNavBtn(
                  'sm_wa_upload',
                  'Upload & Blast WA',
                  activeTab === 'sm_wa_upload',
                  () => {
                    onSelectTab('sm_wa_upload');
                    onCloseMobile();
                  },
                  Upload
                )}
                {renderNavBtn(
                  'gas_guide',
                  'Kode GAS & Panduan',
                  activeTab === 'gas_guide',
                  () => {
                    onSelectTab('gas_guide');
                    onCloseMobile();
                  },
                  Code2
                )}
              </div>
            </>
          ) : (
            <>
              <div>
                <p className="px-2.5 mb-2 text-[11px] font-semibold text-[#9EBEC5]">
                  Input Daily Activity
                </p>
                <div className="space-y-1">
                  {ACTIVITY_CATEGORIES.map((cat) =>
                    renderNavBtn(
                      cat,
                      cat,
                      activeTab === 'smt_input' && activeCategory === cat,
                      () => {
                        onSelectTab('smt_input');
                        onSelectCategory(cat);
                        onCloseMobile();
                      },
                      undefined,
                      categorySubtotals[cat] ?? 0
                    )
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-white/12 space-y-1">
                <p className="px-2.5 mb-2 text-[11px] font-semibold text-[#9EBEC5]">
                  WA Blast &amp; KPI
                </p>
                {renderNavBtn(
                  'smt_wa_blast',
                  'WA Blast Customer',
                  activeTab === 'smt_wa_blast',
                  () => {
                    onSelectTab('smt_wa_blast');
                    onCloseMobile();
                  },
                  MessageSquare,
                  pendingWaCount > 0 ? pendingWaCount : undefined
                )}
                {renderNavBtn(
                  'smt_kpi',
                  'Dashboard KPI Personal',
                  activeTab === 'smt_kpi',
                  () => {
                    onSelectTab('smt_kpi');
                    onCloseMobile();
                  },
                  ClipboardCheck
                )}
                {renderNavBtn(
                  'smt_history',
                  'Riwayat LOG_ACTIVITY',
                  activeTab === 'smt_history',
                  () => {
                    onSelectTab('smt_history');
                    onCloseMobile();
                  },
                  History
                )}
                {renderNavBtn(
                  'gas_guide',
                  'Kode GAS & Panduan',
                  activeTab === 'gas_guide',
                  () => {
                    onSelectTab('gas_guide');
                    onCloseMobile();
                  },
                  Code2
                )}
              </div>
            </>
          )}
        </nav>
      </div>

      <div className="p-3.5 border-t border-white/12">
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-[#E3ECEE] hover:text-white hover:bg-[#E76F51]/25 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
        >
          <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Keluar (Logout)</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Detached Floating Deep Petrol Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 p-4">
        <div className="sticky top-4 h-[calc(100vh-2rem)] bg-[#264653]/95 backdrop-blur-2xl border border-[#264653] rounded-2xl shadow-[0_24px_48px_-16px_rgba(38,70,83,0.45)] overflow-hidden">
          {navContent}
        </div>
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex p-3">
          <div
            className="fixed inset-0 bg-[#264653]/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-[#264653] border border-white/15 rounded-2xl shadow-2xl z-50 overflow-hidden">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
