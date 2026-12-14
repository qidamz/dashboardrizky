import { ChangeEvent, useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Send,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { SessionUser, UserAccount, WaCustomerLead } from '../types/app';
import {
  parseCustomerSpreadsheetRows,
  parseDelimitedText,
  ParsedWaParseResult,
} from '../utils/waBlastLogic';
import { AnimatedNumber } from './AnimatedNumber';
import { BentoTile } from './CameraStage';

interface SmWaUploadViewProps {
  manager: SessionUser;
  accounts: UserAccount[];
  waLeads: WaCustomerLead[];
  onUploadLeads: (newLeads: WaCustomerLead[]) => Promise<void>;
  onDeleteLead: (leadId: string) => void;
}

export function SmWaUploadView({
  manager,
  accounts,
  waLeads,
  onUploadLeads,
  onDeleteLead,
}: SmWaUploadViewProps) {
  const targetTeamUsers = useMemo(
    () => accounts.filter((a) => a.role === 'SMT' || a.role === 'SL'),
    [accounts]
  );

  const [selectedTargetUsername, setSelectedTargetUsername] = useState<string>(
    () => targetTeamUsers[0]?.username ?? ''
  );
  const [pasteInput, setPasteInput] = useState('');
  const [fileName, setFileName] = useState<string>('');
  const [rawRows, setRawRows] = useState<unknown[][]>([]);
  const [filterTarget, setFilterTarget] = useState<string>('ALL');
  const [isSaving, setIsSaving] = useState(false);

  const targetUserObj = useMemo(
    () =>
      targetTeamUsers.find((u) => u.username === selectedTargetUsername) ??
      targetTeamUsers[0],
    [targetTeamUsers, selectedTargetUsername]
  );

  const parsedPreview: ParsedWaParseResult | null = useMemo(() => {
    if (!targetUserObj || rawRows.length === 0) return null;
    return parseCustomerSpreadsheetRows(
      rawRows,
      {
        username: targetUserObj.username,
        fullName: targetUserObj.fullName,
        store: targetUserObj.store,
      },
      manager.fullName,
      waLeads
    );
  }, [rawRows, targetUserObj, manager.fullName, waLeads]);

  const filteredLeads = useMemo(() => {
    if (filterTarget === 'ALL') return waLeads;
    return waLeads.filter((l) => l.assignedToUsername === filterTarget);
  }, [waLeads, filterTarget]);

  const stats = useMemo(() => {
    const total = waLeads.length;
    const sent = waLeads.filter((l) => l.status === 'SENT').length;
    const pending = total - sent;
    return { total, sent, pending };
  }, [waLeads]);

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const buffer = await file.arrayBuffer();
    const wb = XLSX.read(buffer, { type: 'array' });
    const firstSheetName = wb.SheetNames[0];
    const ws = wb.Sheets[firstSheetName];
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
      header: 1,
      raw: false,
    });
    setRawRows(matrix);
  }

  function handleParsePaste(text: string) {
    setPasteInput(text);
    setFileName('');
    const matrix = parseDelimitedText(text);
    setRawRows(matrix);
  }

  function handleDownloadTemplate() {
    const csv =
      'Nama Customer,Nomor WA\nBapak Andi Wijaya,081234567890\nIbu Kartika Sari,085611223344\n';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'template_customer_wa_blast.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  async function handleConfirmUpload() {
    if (!parsedPreview || parsedPreview.validLeads.length === 0) return;
    setIsSaving(true);
    try {
      await onUploadLeads(parsedPreview.validLeads);
      setRawRows([]);
      setPasteInput('');
      setFileName('');
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Bento Stats & Header */}
      <div className="grid grid-cols-12 gap-4">
        <BentoTile className="col-span-12 lg:col-span-6 p-5 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-[#2A9D8F]">
              Manager Distribusi Leads
            </p>
            <h1 className="text-xl font-bold tracking-tight text-[#264653] mt-0.5">
              Upload Customer untuk WA Blast Tim
            </h1>
            <p className="text-xs text-[#4F6D7A] mt-1">
              Unggah file spreadsheet (.xlsx, .xls, .csv) berisi Nama &amp; Nomor WA, lalu pilih SMT/SL penerima.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl bg-[#F4EDE4]/70 hover:bg-[#F4EDE4] text-[#264653] border border-[#264653]/15 transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#2A9D8F]" aria-hidden="true" />
              <span>Unduh Contoh CSV</span>
            </button>
          </div>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.05}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#4F6D7A]">Total Leads</span>
            <Users className="w-4 h-4 text-[#264653]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#264653] mt-2 font-mono-num">
            <AnimatedNumber value={stats.total} />
          </p>
          <p className="text-[11px] text-[#4F6D7A] mt-1">Semua tim SMT/SL</p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.1}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#4F6D7A]">Sudah Blast</span>
            <CheckCircle2 className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#2A9D8F] mt-2 font-mono-num">
            <AnimatedNumber value={stats.sent} />
          </p>
          <p className="text-[11px] text-[#4F6D7A] mt-1">Terkirim oleh SMT</p>
        </BentoTile>

        <BentoTile className="col-span-12 sm:col-span-4 lg:col-span-2 p-5" delay={0.15}>
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#4F6D7A]">Menunggu Blast</span>
            <Send className="w-4 h-4 text-[#E76F51]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-[#E76F51] mt-2 font-mono-num">
            <AnimatedNumber value={stats.pending} />
          </p>
          <p className="text-[11px] text-[#4F6D7A] mt-1">Antrean aktif</p>
        </BentoTile>
      </div>

      {/* Upload + Preview Bento Row */}
      <div className="grid grid-cols-12 gap-4 items-start">
        <BentoTile className="col-span-12 lg:col-span-5 p-5 space-y-4">
          <div>
            <label
              htmlFor="wa-target-smt"
              className="block text-xs font-semibold text-[#264653] mb-1.5"
            >
              1. Pilih Target SMT / SL Penerima Data
            </label>
            <select
              id="wa-target-smt"
              value={selectedTargetUsername}
              onChange={(e) => setSelectedTargetUsername(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
            >
              {targetTeamUsers.map((u) => (
                <option key={u.username} value={u.username}>
                  {u.fullName} ({u.role} · {u.store})
                </option>
              ))}
            </select>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#264653] mb-1.5">
              2. Unggah File Spreadsheet (.xlsx / .xls / .csv)
            </p>
            <label
              htmlFor="wa-spreadsheet-file"
              className="flex flex-col items-center justify-center gap-2 p-5 border border-dashed border-[#2A9D8F]/45 rounded-xl bg-[#F4EDE4]/45 hover:bg-[#F4EDE4]/85 transition-colors cursor-pointer text-center"
            >
              <Upload className="w-6 h-6 text-[#2A9D8F]" aria-hidden="true" />
              <span className="text-xs font-semibold text-[#264653]">
                {fileName || 'Klik untuk pilih file Excel atau CSV'}
              </span>
              <span className="text-[11px] text-[#4F6D7A]">
                Kolom otomatis terdeteksi: Nama Customer &amp; Nomor WA
              </span>
              <input
                id="wa-spreadsheet-file"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          <div>
            <label
              htmlFor="wa-paste-area"
              className="block text-xs font-semibold text-[#264653] mb-1.5"
            >
              Atau Paste Langsung dari Excel / Google Sheets
            </label>
            <textarea
              id="wa-paste-area"
              rows={4}
              value={pasteInput}
              onChange={(e) => handleParsePaste(e.target.value)}
              placeholder={'Nama Customer,Nomor WA\nBudi Santoso,081234567890\nSiti Aminah,085699887766'}
              className="w-full px-3.5 py-2.5 text-xs font-mono bg-[#F4EDE4]/55 border border-[#264653]/15 rounded-xl text-[#264653] placeholder:text-[#6E8690] focus:outline-none focus:bg-white focus:border-[#2A9D8F]"
            />
          </div>
        </BentoTile>

        {/* Preview & Confirm Tile */}
        <BentoTile className="col-span-12 lg:col-span-7 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#264653]">
                Pratinjau Data Upload ({targetUserObj?.fullName ?? '-'})
              </h2>
              <p className="text-xs text-[#4F6D7A]">
                {parsedPreview
                  ? `${parsedPreview.validLeads.length} valid · ${parsedPreview.duplicateCount} duplikat · ${parsedPreview.skippedCount} dilewati`
                  : 'Unggah file atau tempel data di panel kiri untuk melihat pratinjau.'}
              </p>
            </div>
            <button
              type="button"
              disabled={isSaving || !parsedPreview || parsedPreview.validLeads.length === 0}
              onClick={handleConfirmUpload}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#E76F51] hover:bg-[#D45D40] disabled:bg-[#264653]/15 disabled:text-[#6E8690] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed whitespace-nowrap shadow-[0_6px_16px_rgba(231,111,81,0.22)] disabled:shadow-none"
            >
              <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
              <span>
                {isSaving
                  ? 'Mengunggah...'
                  : `Distribusikan (${parsedPreview?.validLeads.length ?? 0})`}
              </span>
            </button>
          </div>

          <div className="overflow-x-auto max-h-72">
            <table className="w-full text-xs text-left" data-testid="sm-wa-preview-table">
              <thead className="bg-[#F4EDE4]/80 text-[#4F6D7A] border-b border-[#264653]/10 sticky top-0">
                <tr>
                  <th className="px-4 py-2.5">Nama Customer</th>
                  <th className="px-4 py-2.5">Nomor WA Normalisasi</th>
                  <th className="px-4 py-2.5">Target SMT / SL</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#264653]/8">
                {!parsedPreview || parsedPreview.validLeads.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-[#4F6D7A]">
                      Belum ada baris siap upload.
                    </td>
                  </tr>
                ) : (
                  parsedPreview.validLeads.map((lead) => (
                    <tr key={lead.id} className="hover:bg-[#F4EDE4]/45">
                      <td className="px-4 py-2.5 font-medium text-[#264653]">
                        {lead.customerName}
                      </td>
                      <td className="px-4 py-2.5 font-mono-num text-[#1E756B] font-semibold">
                        +{lead.waNumber}
                      </td>
                      <td className="px-4 py-2.5 text-[#4F6D7A]">
                        {lead.assignedToName} ({lead.assignedStore})
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </BentoTile>
      </div>

      {/* Monitoring Distributed Leads Table */}
      <BentoTile className="overflow-hidden">
        <div className="px-5 py-4 border-b border-[#264653]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#264653]">
              Daftar Customer WA Blast Terdistribusi (Sheet WA_CUSTOMERS)
            </h2>
            <p className="text-xs text-[#4F6D7A]">
              Pantau progres pengiriman WA tim SMT &amp; SL secara real-time
            </p>
          </div>
          <select
            aria-label="Filter daftar customer berdasarkan SMT"
            value={filterTarget}
            onChange={(e) => setFilterTarget(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-[#F4EDE4]/65 border border-[#264653]/15 rounded-xl text-[#264653] focus:outline-none focus:border-[#2A9D8F]"
          >
            <option value="ALL">Semua SMT / SL</option>
            {targetTeamUsers.map((u) => (
              <option key={u.username} value={u.username}>
                {u.fullName} ({u.role})
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs sm:text-sm text-left" data-testid="sm-wa-leads-table">
            <thead className="bg-[#F4EDE4]/80 text-xs font-semibold text-[#4F6D7A] border-b border-[#264653]/10">
              <tr>
                <th className="px-4 py-3">Nama Customer</th>
                <th className="px-4 py-3">Nomor WA</th>
                <th className="px-4 py-3">Ditugaskan Ke</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#264653]/8">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-[#4F6D7A]">
                    Belum ada data customer untuk filter ini.
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-[#F4EDE4]/45 transition-colors">
                    <td className="px-4 py-3 font-semibold text-[#264653] whitespace-nowrap">
                      {lead.customerName}
                    </td>
                    <td className="px-4 py-3 font-mono-num text-[#1E756B] font-semibold whitespace-nowrap">
                      +{lead.waNumber}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4F6D7A] whitespace-nowrap">
                      {lead.assignedToName} · {lead.assignedStore}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-bold border ${
                          lead.status === 'SENT'
                            ? 'bg-[#2A9D8F]/12 text-[#1E756B] border-[#2A9D8F]/30'
                            : 'bg-[#E76F51]/12 text-[#B84A2F] border-[#E76F51]/35'
                        }`}
                      >
                        {lead.status === 'SENT' ? 'TERKIRIM' : 'PENDING'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onDeleteLead(lead.id)}
                        aria-label={`Hapus customer ${lead.customerName}`}
                        className="p-1.5 rounded-lg text-[#4F6D7A] hover:text-[#E76F51] hover:bg-[#E76F51]/12 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </BentoTile>
    </div>
  );
}
