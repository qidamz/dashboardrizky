import { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  MessageSquare,
  RotateCcw,
  Save,
  Search,
  Send,
} from 'lucide-react';
import { SessionUser, WaBlastStatus, WaCustomerLead } from '../types/app';
import {
  buildWaMeUrl,
  DEFAULT_WA_TEMPLATE,
  renderWaTemplate,
} from '../utils/waBlastLogic';
import { AnimatedNumber } from './AnimatedNumber';
import { BentoTile } from './CameraStage';

interface SmtWaBlastViewProps {
  user: SessionUser;
  leads: WaCustomerLead[];
  savedTemplate: string;
  onSaveTemplate: (nextTemplate: string) => void;
  onMarkStatus: (leadId: string, status: WaBlastStatus) => void;
}

export function SmtWaBlastView({
  user,
  leads,
  savedTemplate,
  onSaveTemplate,
  onMarkStatus,
}: SmtWaBlastViewProps) {
  const [templateDraft, setTemplateDraft] = useState(
    savedTemplate || DEFAULT_WA_TEMPLATE
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | WaBlastStatus>('ALL');
  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const myLeads = useMemo(
    () =>
      leads.filter(
        (l) =>
          l.assignedToUsername.toLowerCase() === user.username.toLowerCase()
      ),
    [leads, user.username]
  );

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return myLeads.filter((l) => {
      if (statusFilter !== 'ALL' && l.status !== statusFilter) return false;
      if (
        q &&
        !l.customerName.toLowerCase().includes(q) &&
        !l.waNumber.includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [myLeads, statusFilter, searchQuery]);

  const previewLead = useMemo(
    () =>
      filteredLeads.find((l) => l.id === selectedLeadId) ??
      filteredLeads[0] ?? {
        id: 'sample',
        customerName: 'Bapak Budi',
        waNumber: '6281234567890',
        rawNumber: '081234567890',
        assignedToUsername: user.username,
        assignedToName: user.fullName,
        assignedStore: user.store,
        uploadedBy: 'Manager',
        uploadedAt: '',
        status: 'PENDING' as WaBlastStatus,
      },
    [filteredLeads, selectedLeadId, user]
  );

  const livePreviewMessage = useMemo(
    () => renderWaTemplate(templateDraft, previewLead, user.fullName),
    [templateDraft, previewLead, user.fullName]
  );

  const stats = useMemo(() => {
    const total = myLeads.length;
    const sent = myLeads.filter((l) => l.status === 'SENT').length;
    return { total, sent, pending: total - sent };
  }, [myLeads]);

  async function handleCopyMessage(lead: WaCustomerLead) {
    const msg = renderWaTemplate(templateDraft, lead, user.fullName);
    await navigator.clipboard.writeText(msg);
    setCopiedId(lead.id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  return (
    <div className="space-y-4">
      {/* Top Bento Stats */}
      <div className="grid grid-cols-12 gap-4">
        <BentoTile className="col-span-12 lg:col-span-6 p-5">
          <p className="text-xs font-semibold text-[#2A9D8F]">
            WA Blast Personal · {user.role} {user.store}
          </p>
          <h1 className="text-xl font-bold tracking-tight text-[#264653] mt-0.5">
            Daftar Customer &amp; Template WhatsApp
          </h1>
          <p className="text-xs text-[#4F6D7A] mt-1">
            Sesuaikan template pesan Anda sendiri, lalu klik Kirim WA pada setiap customer yang di-assign oleh Manager.
          </p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.05}>
          <p className="text-xs text-[#4F6D7A]">Total Tugas</p>
          <p className="text-2xl font-bold text-[#264653] mt-2 font-mono-num" data-testid="smt-wa-total">
            <AnimatedNumber value={stats.total} />
          </p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.1}>
          <p className="text-xs text-[#4F6D7A]">Belum Dikirim</p>
          <p className="text-2xl font-bold text-[#E76F51] mt-2 font-mono-num">
            <AnimatedNumber value={stats.pending} />
          </p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.15}>
          <p className="text-xs text-[#4F6D7A]">Terkirim</p>
          <p className="text-2xl font-bold text-[#2A9D8F] mt-2 font-mono-num" data-testid="smt-wa-sent">
            <AnimatedNumber value={stats.sent} />
          </p>
        </BentoTile>
      </div>

      {/* Main Bento 2-Col: Left = Customer Queue, Right = Personal Template Editor */}
      <div className="grid grid-cols-12 gap-4 items-start">
        <BentoTile className="col-span-12 xl:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-[#264653]">
              Antrean Customer untuk Di-Blast
            </h2>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-[#4F6D7A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama / nomor..."
                  aria-label="Cari customer WA blast"
                  className="pl-8 pr-3 py-1.5 text-xs bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F] w-44"
                />
              </div>
              <select
                aria-label="Filter status WA blast"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | WaBlastStatus)}
                className="px-2.5 py-1.5 text-xs bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
              >
                <option value="ALL">Semua</option>
                <option value="PENDING">Pending</option>
                <option value="SENT">Terkirim</option>
              </select>
            </div>
          </div>

          <div className="divide-y divide-[#264653]/8" data-testid="smt-wa-queue">
            {filteredLeads.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-[#4F6D7A]">
                Belum ada data customer WA dari Manager untuk akun Anda.
              </div>
            ) : (
              filteredLeads.map((lead) => {
                const msg = renderWaTemplate(templateDraft, lead, user.fullName);
                const waUrl = buildWaMeUrl(lead.waNumber, msg);
                const isSelected = previewLead.id === lead.id;

                return (
                  <div
                    key={lead.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                      isSelected ? 'bg-[#2A9D8F]/10' : 'hover:bg-[#F4EDE4]/45'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-semibold text-[#264653] truncate">
                          {lead.customerName}
                        </p>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                            lead.status === 'SENT'
                              ? 'bg-[#2A9D8F]/12 text-[#1E756B] border-[#2A9D8F]/30'
                              : 'bg-[#E76F51]/12 text-[#B84A2F] border-[#E76F51]/35'
                          }`}
                        >
                          {lead.status === 'SENT' ? 'TERKIRIM' : 'PENDING'}
                        </span>
                      </div>
                      <p className="text-xs font-mono-num text-[#1E756B] font-semibold mt-0.5">
                        +{lead.waNumber}
                      </p>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopyMessage(lead)}
                        aria-label={`Salin pesan WA untuk ${lead.customerName}`}
                        className="inline-flex items-center gap-1 px-2.5 py-2 text-xs font-medium rounded-xl bg-[#F4EDE4]/70 hover:bg-[#F4EDE4] text-[#264653] border border-[#264653]/15 transition-colors cursor-pointer"
                      >
                        {copiedId === lead.id ? (
                          <Check className="w-3.5 h-3.5 text-[#2A9D8F]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === lead.id ? 'Tersalin' : 'Salin'}</span>
                      </button>

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => onMarkStatus(lead.id, 'SENT')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-xl bg-[#2A9D8F] hover:bg-[#238579] text-white transition-colors whitespace-nowrap"
                      >
                        <Send className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Kirim WA</span>
                      </a>

                      {lead.status === 'PENDING' ? (
                        <button
                          type="button"
                          onClick={() => onMarkStatus(lead.id, 'SENT')}
                          aria-label={`Tandai terkirim untuk ${lead.customerName}`}
                          className="p-2 rounded-xl bg-[#F4EDE4]/70 hover:bg-[#2A9D8F]/15 text-[#264653] hover:text-[#1E756B] border border-[#264653]/15 transition-colors cursor-pointer"
                          title="Tandai sudah terkirim"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onMarkStatus(lead.id, 'PENDING')}
                          aria-label={`Kembalikan ke pending untuk ${lead.customerName}`}
                          className="p-2 rounded-xl bg-[#F4EDE4]/70 hover:bg-[#E76F51]/15 text-[#264653] hover:text-[#B84A2F] border border-[#264653]/15 transition-colors cursor-pointer"
                          title="Reset ke Pending"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </BentoTile>

        {/* Right Bento Tile: Personal WA Template Customizer */}
        <BentoTile className="col-span-12 xl:col-span-5 p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
              <h2 className="text-sm font-bold text-[#264653]">
                Template Pesan WA ({user.fullName})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setTemplateDraft(DEFAULT_WA_TEMPLATE)}
              className="text-[11px] font-semibold text-[#E76F51] hover:text-[#D45D40] cursor-pointer"
            >
              Reset Default
            </button>
          </div>

          <p className="text-xs text-[#4F6D7A]">
            Variabel otomatis: <code className="font-mono text-[#1E756B] font-semibold">{'{nama}'}</code>,{' '}
            <code className="font-mono text-[#1E756B] font-semibold">{'{sales}'}</code>,{' '}
            <code className="font-mono text-[#1E756B] font-semibold">{'{store}'}</code>
          </p>

          <div>
            <label
              htmlFor="wa-template-textarea"
              className="block text-xs font-medium text-[#264653] mb-1.5"
            >
              Isi Template Pesan Anda
            </label>
            <textarea
              id="wa-template-textarea"
              rows={5}
              value={templateDraft}
              onChange={(e) => setTemplateDraft(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#F4EDE4]/55 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:bg-white focus:border-[#2A9D8F]"
            />
          </div>

          <button
            type="button"
            onClick={() => onSaveTemplate(templateDraft)}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#E76F51] hover:bg-[#D45D40] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-[0_6px_16px_rgba(231,111,81,0.22)]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Simpan Template Pribadi</span>
          </button>

          <div className="pt-3 border-t border-[#264653]/10">
            <p className="text-[11px] font-semibold text-[#4F6D7A] mb-1.5">
              Live Preview untuk {previewLead.customerName}:
            </p>
            <div
              data-testid="wa-template-preview"
              className="p-3.5 rounded-xl bg-[#F4EDE4]/70 border border-[#264653]/12 text-xs text-[#264653] leading-relaxed whitespace-pre-wrap"
            >
              {livePreviewMessage}
            </div>
          </div>
        </BentoTile>
      </div>
    </div>
  );
}
