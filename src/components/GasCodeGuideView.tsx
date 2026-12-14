import { useState } from 'react';
import { Check, Code2, Copy, Download, FileSpreadsheet, Image as ImageIcon } from 'lucide-react';
import codeGsRaw from '../../gas/Code.gs?raw';
import gasIndexHtmlRaw from '../../gas/index.html?raw';
import { SPREADSHEET_ID } from '../data/seedData';
import { BrandLogo } from './BrandLogo';
import { BentoTile } from './CameraStage';

interface GasCodeGuideViewProps {
  logoUrl: string;
  onUpdateLogoUrl: (url: string) => void;
}

const COLUMN_MAPPINGS = [
  {
    sheet: 'A_INPUT',
    purpose: 'Menyimpan logo perusahaan/brand di Kolom A (mendukung URL gambar, link Drive, =IMAGE("..."), atau CellImage).',
    columns: [
      ['Kolom A (idx 0)', 'LOGO', 'URL gambar / link Drive / =IMAGE("...") / Insert Image in Cell'],
    ],
  },
  {
    sheet: 'A_HOME',
    purpose: 'Autentikasi user, profil, hak akses Role (SM, SL, SMT), penempatan store, dan avatar Base64.',
    columns: [
      ['Kolom A (idx 0)', 'USERNAME', 'Username login unik (mis. sm.informa, smt.vivin)'],
      ['Kolom B (idx 1)', 'PASSWORD', 'Kata sandi login'],
      ['Kolom C (idx 2)', 'FULL_NAME', 'Nama lengkap yang tampil di Header Global'],
      ['Kolom D (idx 3)', 'ROLE', 'SM | SL | SMT'],
      ['Kolom E (idx 4)', 'STORE', 'Kota Harapan Indah | Naga Tambun | All Stores'],
      ['Kolom F (idx 5)', 'AVATAR', 'URL gambar atau string Base64 terkompresi'],
      ['Kolom G (idx 6)', 'DAILY_TARGET', 'Target poin aktivitas harian (default 100)'],
      ['Kolom H (idx 7)', 'MONTHLY_TARGET', 'Target poin aktivitas bulanan (default 2400)'],
      ['Kolom I (idx 8)', 'UPDATED_AT', 'Timestamp update foto profil terakhir'],
    ],
  },
  {
    sheet: 'DASHBOARD',
    purpose: 'Rekapan performa Store Manager: Kota Harapan Indah (Kolom A–I) & Naga Tambun (Kolom K–S).',
    columns: [
      ['Kolom A & K, Baris 10–11', 'VALUE MTD & % STORE', 'A10:A11 untuk KHI dan K10:K11 untuk Naga Tambun'],
      ['B43:I55 & K43:S55', 'KPI STORE (ACT, LM, LY)', 'Sales, Elpro, Comser, Kels (ACT, LM, LY) per store'],
      ['B57:I63 & K57:S63', 'CAPAIAN WEEKLY', 'Actual vs Plan mingguan KHI (B57:I63) & Naga Tambun (K57:S63)'],
      ['A83:I106 & K83:S106', 'DEPT · COMMODITY · BRAND', 'Capaian Departement, Commodity, dan Brand per store'],
      ['Baris 167–171', 'PAYMENT CONTRIBUTION', 'Indodana (C/M 167–168), Kredivo (F/P 167–168), Home Credit (I/S 167–168), VA (C/M 170–171), Transfer (F/P 170–171), Dana Kini (I/S 170–171)'],
      ['A174:I180 & K174:S180', 'PAYMENT PILIHAN BANK', 'Breakdown Debit, CC, dan QRIS per pilihan bank'],
    ],
  },
  {
    sheet: 'CLOSING KHI & CLOSING NAGA',
    purpose: 'Data capaian closing harian, MTD, Growth LY, serta target Comser, Elpro & ETW masing-masing SMT/SL per store.',
    columns: [
      ['Kolom B–K, Baris 30–36', 'CLOSING SALES SMT', 'Target SMT, Sales Harian, MTD SMT, Ach %, & Growth LY sesuai nama SMT'],
      ['Kolom B–N, Baris 53–60', 'COMSER · ELPRO · ETW', 'Target & aktual Comser, Elpro, dan ETW masing-masing SMT'],
    ],
  },
  {
    sheet: 'YTD (KHI) & YTD (NAGA)',
    purpose: 'Rekapan pencapaian kumulatif Year-To-Date (YTD) masing-masing SMT/SL di store KHI dan Naga Tambun.',
    columns: [
      ['Kolom O–X', 'PENCAPAIAN YTD SMT', 'Target YTD, Actual YTD, Ach %, LY YTD & Growth LY per nama SMT'],
    ],
  },
  {
    sheet: 'A_REF_LoPe',
    purpose: 'Referensi 5 kategori utama pengisian aktivitas harian.',
    columns: [
      ['Kolom A (idx 0)', 'CATEGORY_ID', 'Kode / ID kategori'],
      ['Kolom B (idx 1)', 'CATEGORY_NAME', 'CUSTOMER & TRANSACTION, CUSTOMER FOLLOW UP, SALES AND MARKETING ACTIVITY, STORE ACTIVITY, SUPPORT AND ADMINISTRATION'],
      ['Kolom C (idx 2)', 'SORT_ORDER', 'Urutan tampilan tab sub-menu'],
    ],
  },
  {
    sheet: 'A_REFact',
    purpose: 'Daftar item aktivitas beserta bobot poin per kuantitas.',
    columns: [
      ['Kolom A (idx 0)', 'CODE', 'Kode aktivitas (mis. CT-01)'],
      ['Kolom B (idx 1)', 'CATEGORY_ID', 'Nama/ID kategori yang merujuk ke A_REF_LoPe'],
      ['Kolom C (idx 2)', 'ACTIVITY_NAME', 'Nama item aktivitas'],
      ['Kolom D (idx 3)', 'DESCRIPTION', 'Deskripsi aktivitas'],
      ['Kolom E (idx 4)', 'UNIT', 'Satuan kuantitas (Transaksi, Kontak, Sesi, dll.)'],
      ['Kolom F (idx 5)', 'WEIGHT', 'Bobot nilai poin (angka) dikalikan jumlah input'],
    ],
  },
  {
    sheet: 'A_STATUS',
    purpose: 'Acuan standar penilaian status performa harian.',
    columns: [
      ['Kolom A (idx 0)', 'EXCELLENT', 'Skor minimum status EXCELLENT (mis. 100)'],
      ['Kolom B (idx 1)', 'GOOD', 'Skor minimum status GOOD (mis. 70)'],
      ['Kolom C (idx 2)', 'POOR', 'Batas maksimum status POOR (mis. 69)'],
    ],
  },
  {
    sheet: 'LOG_ACTIVITY',
    purpose: 'Riwayat input harian SMT & SL (diinisialisasi otomatis oleh ensureLogActivitySheet_ di Code.gs).',
    columns: [
      ['Kolom A–G', 'METADATA LOG', 'LOG_ID, TIMESTAMP, ACTIVITY_DATE, USERNAME, FULL_NAME, ROLE, STORE'],
      ['Kolom H–K', 'SKOR & DETAIL', 'TOTAL_POINTS, STATUS, NOTES, ITEMS_JSON'],
    ],
  },
  {
    sheet: 'WA_CUSTOMERS',
    purpose: 'Daftar leads customer WA Blast yang di-upload oleh Manager dan ditugaskan ke SMT/SL tertentu (auto-init).',
    columns: [
      ['Kolom A–D', 'DATA CUSTOMER', 'LEAD_ID, CUSTOMER_NAME, WA_NUMBER (62...), RAW_NUMBER'],
      ['Kolom E–G', 'TARGET TIM', 'ASSIGNED_TO_USERNAME, ASSIGNED_TO_NAME, ASSIGNED_STORE'],
      ['Kolom H–J', 'TRACKING BLAST', 'UPLOADED_BY, UPLOADED_AT, STATUS (PENDING / SENT)'],
    ],
  },
  {
    sheet: 'WA_TEMPLATES',
    purpose: 'Template pesan WhatsApp pribadi milik masing-masing SMT/SL (auto-init di Code.gs).',
    columns: [
      ['Kolom A–B', 'PEMILIK TEMPLATE', 'USERNAME, FULL_NAME'],
      ['Kolom C–D', 'TEMPLATE & LOG', 'TEMPLATE_TEXT (mendukung {nama}, {sales}, {store}), UPDATED_AT'],
    ],
  },
];

export function GasCodeGuideView({ logoUrl, onUpdateLogoUrl }: GasCodeGuideViewProps) {
  const [activeTab, setActiveTab] = useState<'mapping' | 'code_gs' | 'index_html'>('mapping');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logoDraft, setLogoDraft] = useState(logoUrl);

  async function handleCopy(key: string, text: string) {
    await navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  }

  function handleDownload(filename: string, content: string) {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <BentoTile className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#2A9D8F]">
            Integrasi Google Apps Script
          </p>
          <h1 className="text-xl font-bold tracking-tight text-[#264653] mt-0.5">
            Kode Google Apps Script (GAS) &amp; Panduan Kolom
          </h1>
          <p className="text-xs text-[#4F6D7A] mt-0.5">
            Spreadsheet ID: <span className="font-mono font-semibold text-[#264653]">{SPREADSHEET_ID}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('mapping')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
              activeTab === 'mapping'
                ? 'bg-[#E76F51] text-white font-bold shadow-sm'
                : 'bg-[#F4EDE4]/70 border border-[#264653]/15 text-[#264653] hover:bg-[#F4EDE4]'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mapping Kolom</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('code_gs')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
              activeTab === 'code_gs'
                ? 'bg-[#E76F51] text-white font-bold shadow-sm'
                : 'bg-[#F4EDE4]/70 border border-[#264653]/15 text-[#264653] hover:bg-[#F4EDE4]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Code.gs</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('index_html')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors cursor-pointer ${
              activeTab === 'index_html'
                ? 'bg-[#E76F51] text-white font-bold shadow-sm'
                : 'bg-[#F4EDE4]/70 border border-[#264653]/15 text-[#264653] hover:bg-[#F4EDE4]'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>index.html</span>
          </button>
        </div>
      </BentoTile>

      {activeTab === 'mapping' && (
        <div className="grid grid-cols-12 gap-4">
          <BentoTile className="col-span-12 lg:col-span-7 p-5">
            <h2 className="text-sm font-bold text-[#264653] mb-2">
              Langkah Deploy ke Google Apps Script
            </h2>
            <ol className="list-decimal list-inside space-y-1.5 text-xs sm:text-sm text-[#4F6D7A]">
              <li>Buka Spreadsheet Anda, lalu klik menu <strong className="text-[#264653]">Extensions → Apps Script</strong>.</li>
              <li>Salin seluruh isi tab <strong className="text-[#264653]">Code.gs</strong> ke file <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 text-[#264653] px-1.5 py-0.5 rounded">Code.gs</code>.</li>
              <li>Buat file HTML bernama <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 text-[#264653] px-1.5 py-0.5 rounded">index</code> dan tempel isi tab <strong className="text-[#264653]">index.html</strong>.</li>
              <li>Isi logo perusahaan pada sheet <strong className="text-[#264653]">A_INPUT Kolom A</strong> (URL gambar, link Drive, atau rumus <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 text-[#264653] px-1.5 py-0.5 rounded">=IMAGE(&quot;...&quot;)</code>).</li>
              <li>Klik <strong className="text-[#264653]">Deploy → New deployment → Web app</strong>. Sheet <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 px-1 py-0.5 rounded text-[#264653]">LOG_ACTIVITY</code>, <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 px-1 py-0.5 rounded text-[#264653]">WA_CUSTOMERS</code>, dan <code className="font-mono text-xs bg-[#F4EDE4] border border-[#264653]/15 px-1 py-0.5 rounded text-[#264653]">WA_TEMPLATES</code> dibuat otomatis saat pertama kali dipakai.</li>
            </ol>
          </BentoTile>

          <BentoTile className="col-span-12 lg:col-span-5 p-5 space-y-3" delay={0.06}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[#2A9D8F]" aria-hidden="true" />
                <h2 className="text-sm font-bold text-[#264653]">Simulasi Logo (A_INPUT Kolom A)</h2>
              </div>
              <BrandLogo logoUrl={logoUrl} size="md" />
            </div>
            <p className="text-xs text-[#4F6D7A]">
              Pada GAS, logo otomatis diambil dari <strong className="text-[#264653]">A_INPUT Kolom A</strong> via <code className="font-mono text-[#2A9D8F] font-semibold">getAppLogo_()</code>. Uji tampilan logo di pratinjau:
            </p>
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={logoDraft}
                onChange={(e) => setLogoDraft(e.target.value)}
                placeholder="Tempel URL logo atau kosongkan untuk default..."
                aria-label="URL Logo Simulasi A_INPUT Kolom A"
                className="flex-1 px-3 py-2 text-xs bg-[#F4EDE4]/55 border border-[#264653]/20 rounded-xl text-[#264653] placeholder:text-[#4F6D7A]/60 focus:outline-none focus:border-[#E76F51]"
              />
              <button
                type="button"
                onClick={() => onUpdateLogoUrl(logoDraft.trim())}
                className="px-3.5 py-2 bg-[#E76F51] hover:bg-[#D45D3F] text-white text-xs font-bold rounded-xl cursor-pointer whitespace-nowrap transition-colors"
              >
                Terapkan
              </button>
            </div>
          </BentoTile>

          {COLUMN_MAPPINGS.map((m, idx) => (
            <BentoTile
              key={m.sheet}
              delay={Math.min(idx * 0.04, 0.24)}
              className="col-span-12 lg:col-span-6 p-5 space-y-3"
            >
              <div>
                <h3 className="text-sm font-bold text-[#2A9D8F] font-mono">{m.sheet}</h3>
                <p className="text-xs text-[#4F6D7A] mt-0.5">{m.purpose}</p>
              </div>
              <div className="overflow-x-auto rounded-xl border border-[#264653]/10">
                <table className="w-full text-xs text-left">
                  <thead className="bg-[#F4EDE4]/70 text-[#4F6D7A] border-b border-[#264653]/12">
                    <tr>
                      <th className="px-2.5 py-2">Posisi</th>
                      <th className="px-2.5 py-2">Field</th>
                      <th className="px-2.5 py-2">Keterangan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#264653]/8">
                    {m.columns.map(([pos, field, desc]) => (
                      <tr key={field} className="hover:bg-[#F4EDE4]/45">
                        <td className="px-2.5 py-2 font-mono text-[#4F6D7A] whitespace-nowrap">
                          {pos}
                        </td>
                        <td className="px-2.5 py-2 font-semibold text-[#264653] whitespace-nowrap">
                          {field}
                        </td>
                        <td className="px-2.5 py-2 text-[#4F6D7A]">{desc}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </BentoTile>
          ))}
        </div>
      )}

      {activeTab === 'code_gs' && (
        <BentoTile className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#264653]/12 flex items-center justify-between gap-3 bg-[#F4EDE4]/65">
            <span className="text-xs font-mono font-bold text-[#264653]">gas/Code.gs</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy('code_gs', codeGsRaw)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#264653]/15 rounded-xl text-[#264653] hover:bg-[#F4EDE4] cursor-pointer"
              >
                {copiedKey === 'code_gs' ? (
                  <Check className="w-3.5 h-3.5 text-[#2A9D8F]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'code_gs' ? 'Tersalin' : 'Salin Code.gs'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('Code.gs', codeGsRaw)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#E76F51] text-white rounded-xl hover:bg-[#D45D3F] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </button>
            </div>
          </div>
          <pre className="p-4 text-xs font-mono text-[#F4EDE4] overflow-x-auto max-h-[600px] leading-relaxed bg-[#264653]">
            <code>{codeGsRaw}</code>
          </pre>
        </BentoTile>
      )}

      {activeTab === 'index_html' && (
        <BentoTile className="overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#264653]/12 flex items-center justify-between gap-3 bg-[#F4EDE4]/65">
            <span className="text-xs font-mono font-bold text-[#264653]">gas/index.html</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopy('index_html', gasIndexHtmlRaw)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#FFFDF9] border border-[#264653]/15 rounded-xl text-[#264653] hover:bg-[#F4EDE4] cursor-pointer"
              >
                {copiedKey === 'index_html' ? (
                  <Check className="w-3.5 h-3.5 text-[#2A9D8F]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'index_html' ? 'Tersalin' : 'Salin index.html'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownload('index.html', gasIndexHtmlRaw)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-[#E76F51] text-white rounded-xl hover:bg-[#D45D3F] cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Unduh</span>
              </button>
            </div>
          </div>
          <pre className="p-4 text-xs font-mono text-[#F4EDE4] overflow-x-auto max-h-[600px] leading-relaxed bg-[#264653]">
            <code>{gasIndexHtmlRaw}</code>
          </pre>
        </BentoTile>
      )}
    </div>
  );
}
