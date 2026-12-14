import { useEffect, useMemo, useState } from 'react';
import { CameraStage } from './components/CameraStage';
import { GasCodeGuideView } from './components/GasCodeGuideView';
import { GlobalHeader } from './components/GlobalHeader';
import { LoginView } from './components/LoginView';
import { NavTabId, SidebarNav } from './components/SidebarNav';
import { SmDashboardView } from './components/SmDashboardView';
import { SmWaUploadView } from './components/SmWaUploadView';
import { SmtOperationalView } from './components/SmtOperationalView';
import { SmtWaBlastView } from './components/SmtWaBlastView';
import {
  ACTIVITY_REFERENCES,
  INITIAL_ACCOUNTS,
  INITIAL_ACTIVITY_LOGS,
  INITIAL_THRESHOLDS,
  INITIAL_WA_CUSTOMERS,
  SALESMAN_DATA,
  SMT_CLOSING_YTD_DATA,
  STORE_MATRICES,
  WEEKLY_PLAN_ROWS,
} from './data/seedData';
import {
  ActivityCategory,
  ActivityLogRecord,
  SessionUser,
  SmDimensionView,
  UserAccount,
  WaBlastStatus,
  WaCustomerLead,
} from './types/app';
import {
  authenticateUser,
  calculateActivityScore,
  findSmtSalesPerformance,
} from './utils/kpiLogic';
import { DEFAULT_WA_TEMPLATE } from './utils/waBlastLogic';

const STORAGE_KEYS = {
  SESSION: 'retailops_session_v1',
  ACCOUNTS: 'retailops_accounts_v1',
  LOGS: 'retailops_logs_v1',
  LAST_UPDATE: 'retailops_last_update_v1',
  LOGO_URL: 'retailops_logo_url_v1',
  WA_LEADS: 'retailops_wa_leads_v1',
  WA_TEMPLATES: 'retailops_wa_templates_v1',
};

interface ToastState {
  id: number;
  message: string;
  tone: 'success' | 'error';
}

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [accounts, setAccounts] = useState<UserAccount[]>(() =>
    loadFromStorage<UserAccount[]>(STORAGE_KEYS.ACCOUNTS, INITIAL_ACCOUNTS)
  );
  const [logs, setLogs] = useState<ActivityLogRecord[]>(() =>
    loadFromStorage<ActivityLogRecord[]>(STORAGE_KEYS.LOGS, INITIAL_ACTIVITY_LOGS)
  );
  const [waLeads, setWaLeads] = useState<WaCustomerLead[]>(() =>
    loadFromStorage<WaCustomerLead[]>(STORAGE_KEYS.WA_LEADS, INITIAL_WA_CUSTOMERS)
  );
  const [waTemplates, setWaTemplates] = useState<Record<string, string>>(() =>
    loadFromStorage<Record<string, string>>(STORAGE_KEYS.WA_TEMPLATES, {})
  );
  const [sessionUser, setSessionUser] = useState<SessionUser | null>(() =>
    loadFromStorage<SessionUser | null>(STORAGE_KEYS.SESSION, null)
  );
  const [dateUpdateIso, setDateUpdateIso] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.LAST_UPDATE, '2026-11-19T10:45:00+07:00')
  );
  const [logoUrl, setLogoUrl] = useState<string>(() =>
    loadFromStorage<string>(STORAGE_KEYS.LOGO_URL, '')
  );

  const [activeTab, setActiveTab] = useState<NavTabId>(() => {
    const saved = loadFromStorage<SessionUser | null>(STORAGE_KEYS.SESSION, null);
    if (!saved) return 'sm_dashboard';
    return saved.role === 'SM' ? 'sm_dashboard' : 'smt_input';
  });

  // Lifted state for sidebar-driven Bento navigation
  const [activeCategory, setActiveCategory] = useState<ActivityCategory>(
    'CUSTOMER & TRANSACTION'
  );
  const [activityDate, setActivityDate] = useState<string>('2026-11-19');
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [smDimension, setSmDimension] = useState<SmDimensionView>('ALL_OVERVIEW');

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastState[]>([]);

  const liveScore = useMemo(
    () => calculateActivityScore(quantities, ACTIVITY_REFERENCES, INITIAL_THRESHOLDS),
    [quantities]
  );

  const smtSalesPerformance = useMemo(() => {
    if (!sessionUser || sessionUser.role === 'SM') return null;
    return findSmtSalesPerformance(SMT_CLOSING_YTD_DATA, sessionUser);
  }, [sessionUser]);

  const pendingWaCount = useMemo(() => {
    if (!sessionUser) return 0;
    if (sessionUser.role === 'SM') {
      return waLeads.filter((l) => l.status === 'PENDING').length;
    }
    return waLeads.filter(
      (l) =>
        l.assignedToUsername.toLowerCase() === sessionUser.username.toLowerCase() &&
        l.status === 'PENDING'
    ).length;
  }, [sessionUser, waLeads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ACCOUNTS, JSON.stringify(accounts));
  }, [accounts]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGS, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WA_LEADS, JSON.stringify(waLeads));
  }, [waLeads]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.WA_TEMPLATES, JSON.stringify(waTemplates));
  }, [waTemplates]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LAST_UPDATE, JSON.stringify(dateUpdateIso));
  }, [dateUpdateIso]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.LOGO_URL, JSON.stringify(logoUrl));
  }, [logoUrl]);

  useEffect(() => {
    if (sessionUser) {
      localStorage.setItem(STORAGE_KEYS.SESSION, JSON.stringify(sessionUser));
    } else {
      localStorage.removeItem(STORAGE_KEYS.SESSION);
    }
  }, [sessionUser]);

  function pushToast(message: string, tone: 'success' | 'error' = 'success') {
    const id = Date.now() + Math.floor(Math.random() * 100);
    setToasts((prev) => [...prev.slice(-1), { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }

  async function handleLogin(username: string, password: string) {
    setLoginError(null);
    setIsLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const res = authenticateUser(username, password, accounts);
      if (!res.ok) {
        setLoginError(res.error);
        return;
      }
      setSessionUser(res.user);
      setActiveTab(res.user.role === 'SM' ? 'sm_dashboard' : 'smt_input');
      setDateUpdateIso(new Date().toISOString());
      pushToast(`Login berhasil sebagai ${res.user.fullName} (${res.user.role})`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleLogout() {
    setSessionUser(null);
    setMobileMenuOpen(false);
    setLoginError(null);
    pushToast('Anda telah keluar dari sesi.');
  }

  async function handleUpdateAvatar(compressedDataUrl: string) {
    if (!sessionUser) return;
    setIsLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 150));
      const updatedUser: SessionUser = {
        ...sessionUser,
        avatarUrl: compressedDataUrl,
      };
      setSessionUser(updatedUser);
      setAccounts((prev) =>
        prev.map((acc) =>
          acc.username.toLowerCase() === sessionUser.username.toLowerCase()
            ? { ...acc, avatarUrl: compressedDataUrl }
            : acc
        )
      );
      setDateUpdateIso(new Date().toISOString());
      pushToast('Foto profil berhasil diperbarui dan disimpan ke A_HOME.');
    } finally {
      setIsLoading(false);
    }
  }

  function handleUpdateQuantity(id: string, nextVal: number) {
    const clean = Math.max(0, Math.floor(Number.isFinite(nextVal) ? nextVal : 0));
    setQuantities((prev) => ({
      ...prev,
      [id]: clean,
    }));
  }

  async function handleSubmitActivity(notes: string) {
    if (!sessionUser) return;
    setIsLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 180));
      if (liveScore.breakdown.length === 0) {
        pushToast('Masukkan minimal 1 kuantitas aktivitas.', 'error');
        return;
      }

      const now = new Date().toISOString();
      const newRecord: ActivityLogRecord = {
        id: `LOG-${Date.now()}`,
        timestamp: now,
        activityDate,
        username: sessionUser.username,
        fullName: sessionUser.fullName,
        role: sessionUser.role,
        store: sessionUser.store,
        totalPoints: liveScore.totalScore,
        status: liveScore.status,
        notes: notes.trim(),
        items: liveScore.breakdown,
      };

      setLogs((prev) => [newRecord, ...prev]);
      setQuantities({});
      setDateUpdateIso(now);
      pushToast(
        `Aktivitas tersimpan! Total ${liveScore.totalScore} pts (${liveScore.status}).`
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleUploadWaLeads(newLeads: WaCustomerLead[]) {
    if (newLeads.length === 0) return;
    setIsLoading(true);
    try {
      await new Promise((r) => setTimeout(r, 180));
      setWaLeads((prev) => [...newLeads, ...prev]);
      const now = new Date().toISOString();
      setDateUpdateIso(now);
      pushToast(
        `${newLeads.length} customer berhasil didistribusikan ke ${newLeads[0].assignedToName}.`
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleDeleteWaLead(leadId: string) {
    setWaLeads((prev) => prev.filter((l) => l.id !== leadId));
    pushToast('Data customer dihapus dari daftar WA Blast.');
  }

  function handleMarkWaStatus(leadId: string, status: WaBlastStatus) {
    setWaLeads((prev) =>
      prev.map((l) => (l.id === leadId ? { ...l, status } : l))
    );
    setDateUpdateIso(new Date().toISOString());
    pushToast(
      status === 'SENT'
        ? 'Status WA Blast ditandai TERKIRIM.'
        : 'Status dikembalikan ke PENDING.'
    );
  }

  function handleSaveWaTemplate(nextTemplate: string) {
    if (!sessionUser) return;
    const key = sessionUser.username.toLowerCase();
    setWaTemplates((prev) => ({
      ...prev,
      [key]: nextTemplate,
    }));
    setDateUpdateIso(new Date().toISOString());
    pushToast('Template pesan WA pribadi berhasil disimpan.');
  }

  const breadcrumbLabel = !sessionUser
    ? ''
    : activeTab === 'gas_guide'
      ? `${sessionUser.role} / Kode GAS & Panduan Kolom`
      : sessionUser.role === 'SM'
        ? activeTab === 'sm_wa_upload'
          ? 'Store Manager / Upload Customer WA Blast'
          : 'Store Manager / Monitoring Penjualan Bento'
        : activeTab === 'smt_wa_blast'
          ? `${sessionUser.role} / WA Blast Customer`
          : activeTab === 'smt_kpi'
            ? `${sessionUser.role} / Dashboard KPI Personal`
            : activeTab === 'smt_history'
              ? `${sessionUser.role} / Riwayat LOG_ACTIVITY`
              : `${sessionUser.role} / Form Input · ${activeCategory}`;

  const sceneKey = !sessionUser
    ? 'login'
    : `${sessionUser.role}-${activeTab}-${activeTab === 'smt_input' ? activeCategory : ''}-${activeTab === 'sm_dashboard' ? smDimension : ''}`;

  const userSavedTemplate = sessionUser
    ? waTemplates[sessionUser.username.toLowerCase()] ?? DEFAULT_WA_TEMPLATE
    : DEFAULT_WA_TEMPLATE;

  return (
    <div
      className="min-h-screen bg-[#F4EDE4] text-[#264653]"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 80% 55% at 50% -10%, rgba(42, 157, 143, 0.12), transparent 65%), radial-gradient(circle at 85% 85%, rgba(231, 111, 81, 0.1), transparent 45%)',
      }}
    >
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-50 bg-[#264653]/35 backdrop-blur-xs flex items-center justify-center"
        >
          <div className="bg-[#FFFDF9] border border-[#264653]/15 rounded-2xl px-5 py-3.5 shadow-2xl flex items-center gap-3">
            <div className="w-4 h-4 border-2 border-[#E76F51] border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold text-[#264653]">
              Memproses data Spreadsheet...
            </span>
          </div>
        </div>
      )}

      <div
        aria-live="polite"
        className="fixed bottom-5 right-6 z-50 flex flex-col items-end gap-2 max-w-sm pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold backdrop-blur-xl border pointer-events-auto ${
              t.tone === 'error'
                ? 'bg-[#E76F51] text-white border-[#B84A2F]/40'
                : 'bg-[#264653] text-[#F4EDE4] border-[#2A9D8F]/40'
            }`}
          >
            {t.message}
          </div>
        ))}
      </div>

      {!sessionUser ? (
        <LoginView
          accounts={accounts}
          logoUrl={logoUrl}
          isLoading={isLoading}
          errorMessage={loginError}
          onLogin={handleLogin}
        />
      ) : (
        <div className="min-h-screen flex">
          <SidebarNav
            role={sessionUser.role}
            logoUrl={logoUrl}
            activeTab={activeTab}
            activeCategory={activeCategory}
            categorySubtotals={liveScore.categorySubtotals}
            smDimension={smDimension}
            pendingWaCount={pendingWaCount}
            mobileOpen={mobileMenuOpen}
            onSelectTab={setActiveTab}
            onSelectCategory={setActiveCategory}
            onSelectSmDimension={setSmDimension}
            onCloseMobile={() => setMobileMenuOpen(false)}
            onLogout={handleLogout}
          />

          <div className="flex-1 flex flex-col min-w-0">
            <GlobalHeader
              user={sessionUser}
              breadcrumb={breadcrumbLabel}
              dateUpdateIso={dateUpdateIso}
              onUpdateAvatar={handleUpdateAvatar}
              onOpenMobileMenu={() => setMobileMenuOpen(true)}
            />

            <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
              <CameraStage sceneKey={sceneKey}>
                {activeTab === 'gas_guide' ? (
                  <GasCodeGuideView
                    logoUrl={logoUrl}
                    onUpdateLogoUrl={(url) => {
                      setLogoUrl(url);
                      pushToast(
                        url
                          ? 'Logo simulasi A_INPUT Kolom A diperbarui.'
                          : 'Logo dikembalikan ke default.'
                      );
                    }}
                  />
                ) : sessionUser.role === 'SM' ? (
                  activeTab === 'sm_wa_upload' ? (
                    <SmWaUploadView
                      manager={sessionUser}
                      accounts={accounts}
                      waLeads={waLeads}
                      onUploadLeads={handleUploadWaLeads}
                      onDeleteLead={handleDeleteWaLead}
                    />
                  ) : (
                    <SmDashboardView
                      storeMatrices={STORE_MATRICES}
                      weeklyRows={WEEKLY_PLAN_ROWS}
                      salesmanData={SALESMAN_DATA}
                      activeDimension={smDimension}
                    />
                  )
                ) : activeTab === 'smt_wa_blast' ? (
                  <SmtWaBlastView
                    user={sessionUser}
                    leads={waLeads}
                    savedTemplate={userSavedTemplate}
                    onSaveTemplate={handleSaveWaTemplate}
                    onMarkStatus={handleMarkWaStatus}
                  />
                ) : (
                  <SmtOperationalView
                    user={sessionUser}
                    refItems={ACTIVITY_REFERENCES}
                    thresholds={INITIAL_THRESHOLDS}
                    logs={logs}
                    smtSalesPerformance={smtSalesPerformance}
                    activeSubSection={
                      activeTab === 'smt_kpi'
                        ? 'kpi'
                        : activeTab === 'smt_history'
                          ? 'history'
                          : 'input'
                    }
                    activeCategory={activeCategory}
                    activityDate={activityDate}
                    quantities={quantities}
                    liveScore={liveScore}
                    onSelectCategory={setActiveCategory}
                    onChangeDate={setActivityDate}
                    onUpdateQuantity={handleUpdateQuantity}
                    onResetQuantities={() => setQuantities({})}
                    onSubmitActivity={handleSubmitActivity}
                  />
                )}
              </CameraStage>
            </main>
          </div>
        </div>
      )}
    </div>
  );
}
