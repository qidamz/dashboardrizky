import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildWaMeUrl,
  DEFAULT_WA_TEMPLATE,
  normalizeWaNumber,
  parseCustomerSpreadsheetRows,
  parseDelimitedText,
  renderWaTemplate,
} from './waBlastLogic';

test('normalizeWaNumber converts 08, 8, +62 and rejects invalid numbers', () => {
  assert.equal(normalizeWaNumber('0812-3456-7890'), '6281234567890');
  assert.equal(normalizeWaNumber('+62 813 9988 7766'), '6281399887766');
  assert.equal(normalizeWaNumber('81298765432'), '6281298765432');
  assert.equal(normalizeWaNumber('12345'), null);
});

test('parseDelimitedText handles CSV and tab-delimited spreadsheet paste', () => {
  const csv = parseDelimitedText('Nama,No WA\nBudi Santoso,081234567890\nSiti Aminah,085611223344');
  assert.equal(csv.length, 3);
  assert.equal(csv[1][0], 'Budi Santoso');

  const tsv = parseDelimitedText('Nama\tNomor WA\nAndi Wijaya\t081900112233');
  assert.equal(tsv.length, 2);
  assert.equal(tsv[1][1], '081900112233');
});

test('parseCustomerSpreadsheetRows assigns target SMT, skips invalid, and deduplicates', () => {
  const rows = [
    ['Nama Customer', 'No WA'],
    ['Budi Santoso', '081234567890'],
    ['Budi Duplikat', '+62 812 3456 7890'],
    ['Invalid Row', '123'],
    ['Dewi Lestari', '081377889900'],
  ];

  const parsed = parseCustomerSpreadsheetRows(
    rows,
    { username: 'smt.vivin', fullName: 'Vivin Handayani', store: 'Kota Harapan Indah' },
    'Rina Kusuma',
    []
  );

  assert.equal(parsed.validLeads.length, 2);
  assert.equal(parsed.duplicateCount, 1);
  assert.equal(parsed.skippedCount, 1);
  assert.equal(parsed.validLeads[0].assignedToUsername, 'smt.vivin');
  assert.equal(parsed.validLeads[0].waNumber, '6281234567890');
  assert.equal(parsed.validLeads[0].status, 'PENDING');
});

test('renderWaTemplate & buildWaMeUrl substitute placeholders and encode text', () => {
  const msg = renderWaTemplate(
    DEFAULT_WA_TEMPLATE,
    { customerName: 'Pak Hendra', assignedStore: 'Kota Harapan Indah' },
    'Vivin Handayani'
  );
  assert.ok(msg.includes('Pak Hendra'));
  assert.ok(msg.includes('Vivin Handayani'));
  assert.ok(msg.includes('Kota Harapan Indah'));

  const url = buildWaMeUrl('081234567890', msg);
  assert.ok(url.startsWith('https://wa.me/6281234567890?text='));
});
