import { WaCustomerLead } from '../types/app';

export const DEFAULT_WA_TEMPLATE =
  'Halo Kak {nama}, saya {sales} dari Informa Electronics {store}. Saat ini ada promo spesial produk elektronik rumah tangga & cicilan ringan. Apakah ada kebutuhan elektronik yang sedang Kakak cari minggu ini?';

/**
 * Normalize Indonesian phone / WhatsApp numbers to international format (628...)
 * Returns null if number is invalid (< 9 digits).
 */
export function normalizeWaNumber(raw: string | number): string | null {
  let digits = String(raw ?? '').replace(/[^\d]/g, '');
  if (!digits) return null;

  if (digits.startsWith('0')) {
    digits = '62' + digits.slice(1);
  } else if (digits.startsWith('8')) {
    digits = '62' + digits;
  } else if (digits.startsWith('620')) {
    digits = '62' + digits.slice(3);
  }

  if (digits.length < 10 || digits.length > 15) {
    return null;
  }
  return digits;
}

/**
 * Parse raw CSV / TSV / semicolon-separated text into 2D string matrix
 */
export function parseDelimitedText(rawText: string): string[][] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length === 0) return [];

  const first = lines[0];
  const delimiter = first.includes('\t')
    ? '\t'
    : first.includes(';')
      ? ';'
      : ',';

  return lines.map((line) =>
    line.split(delimiter).map((cell) => cell.replace(/^"|"$/g, '').trim())
  );
}

export interface ParsedWaParseResult {
  validLeads: WaCustomerLead[];
  skippedCount: number;
  duplicateCount: number;
}

/**
 * Parse spreadsheet rows (either with header row or pure [Name, WA] / [WA, Name])
 * and assign them to the target SMT/SL user.
 */
export function parseCustomerSpreadsheetRows(
  rows: unknown[][],
  targetUser: { username: string; fullName: string; store: string },
  uploadedBy: string,
  existingLeads: WaCustomerLead[] = []
): ParsedWaParseResult {
  const cleanRows = rows
    .map((r) => (Array.isArray(r) ? r.map((c) => String(c ?? '').trim()) : []))
    .filter((r) => r.some((c) => c.length > 0));

  if (cleanRows.length === 0) {
    return { validLeads: [], skippedCount: 0, duplicateCount: 0 };
  }

  // Detect header row
  const header = cleanRows[0].map((c) => c.toLowerCase());
  let nameCol = header.findIndex((h) =>
    /^(nama|name|customer|pelanggan|nama customer|nama pelanggan)$/i.test(h)
  );
  let waCol = header.findIndex((h) =>
    /^(wa|whatsapp|no wa|no\. wa|nomor wa|hp|no hp|telepon|phone|nomor)$/i.test(h)
  );

  let startIndex = 0;
  if (nameCol !== -1 || waCol !== -1) {
    startIndex = 1;
    if (nameCol === -1) nameCol = waCol === 0 ? 1 : 0;
    if (waCol === -1) waCol = nameCol === 0 ? 1 : 0;
  } else {
    // No explicit header: check if col 0 looks like a phone number or col 1 does
    const firstCol0Wa = normalizeWaNumber(cleanRows[0][0] ?? '');
    const firstCol1Wa = normalizeWaNumber(cleanRows[0][1] ?? '');
    if (firstCol0Wa && !firstCol1Wa) {
      waCol = 0;
      nameCol = 1;
    } else {
      nameCol = 0;
      waCol = 1;
    }
  }

  const seenNumbers = new Set<string>(
    existingLeads
      .filter(
        (l) =>
          l.assignedToUsername.toLowerCase() === targetUser.username.toLowerCase()
      )
      .map((l) => l.waNumber)
  );

  const validLeads: WaCustomerLead[] = [];
  let skippedCount = 0;
  let duplicateCount = 0;
  const nowIso = new Date().toISOString();

  for (let i = startIndex; i < cleanRows.length; i++) {
    const row = cleanRows[i];
    const rawName = (row[nameCol] ?? '').trim();
    const rawPhone = (row[waCol] ?? '').trim();
    const normalized = normalizeWaNumber(rawPhone);

    if (!rawName || !normalized) {
      skippedCount++;
      continue;
    }

    if (seenNumbers.has(normalized)) {
      duplicateCount++;
      continue;
    }

    seenNumbers.add(normalized);
    validLeads.push({
      id: `WA-${Date.now()}-${i}`,
      customerName: rawName,
      waNumber: normalized,
      rawNumber: rawPhone,
      assignedToUsername: targetUser.username,
      assignedToName: targetUser.fullName,
      assignedStore: targetUser.store,
      uploadedBy,
      uploadedAt: nowIso,
      status: 'PENDING',
    });
  }

  return { validLeads, skippedCount, duplicateCount };
}

export function renderWaTemplate(
  template: string,
  lead: Pick<WaCustomerLead, 'customerName' | 'assignedStore'>,
  salesFullName: string
): string {
  const base = template.trim() || DEFAULT_WA_TEMPLATE;
  return base
    .replace(/\{nama\}/gi, lead.customerName)
    .replace(/\{store\}/gi, lead.assignedStore)
    .replace(/\{sales\}/gi, salesFullName);
}

export function buildWaMeUrl(waNumber: string, message: string): string {
  const cleanNum = normalizeWaNumber(waNumber) ?? waNumber.replace(/[^\d]/g, '');
  return `https://wa.me/${cleanNum}?text=${encodeURIComponent(message)}`;
}
