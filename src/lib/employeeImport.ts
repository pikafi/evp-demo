/**
 * Employee list import and template download.
 *
 * NET-NEW (Task 0 risk R5/R7): the legacy build's 「下載範本」/「匯入 Excel」
 * buttons have no handlers and no template file exists anywhere in the
 * repository, so the column contract is defined here, derived from the
 * `Employee` interface in domain/types.ts, and reused by the onboarding import
 * steps and later by the standalone import screens.
 *
 * Excel parsing is dynamically imported so the reader is only fetched when a
 * user actually drops an .xlsx file.
 */

import type { SheetData } from 'write-excel-file/browser';

import type { RiskKey } from '@/domain/types';
import type { ImportedEmployeeRow } from '@/domain/onboarding';

export interface ImportColumn {
  key: keyof ImportedEmployeeRow;
  header: string;
  required: boolean;
  hint: string;
}

export const EMPLOYEE_COLUMNS: ImportColumn[] = [
  { key: 'employeeId', header: '員工編號', required: true, hint: '例如 E001，需唯一' },
  { key: 'name', header: '姓名', required: true, hint: '員工姓名' },
  { key: 'department', header: '部門', required: true, hint: '例如 研發部' },
  { key: 'riskKey', header: '風險屬性', required: false, hint: 'RR3、RR4 或 RR5，留空表示尚未評估' },
  { key: 'employerContribution', header: '公提金', required: false, hint: '每月雇主提撥金額' },
  { key: 'employeeContribution', header: '自提金', required: false, hint: '每月員工自提金額' },
];

export interface ParsedRow {
  rowNumber: number;
  row: ImportedEmployeeRow;
  errors: string[];
}

export interface ParseResult {
  fileName: string;
  rows: ParsedRow[];
  validCount: number;
  invalidCount: number;
  /** Fatal problem with the file itself (unreadable, wrong headers, empty). */
  fatal: string | null;
}

const RISK_KEYS: RiskKey[] = ['RR3', 'RR4', 'RR5'];

/* ------------------------------------------------------------------ parsing */

/** RFC-4180-ish CSV splitter: handles quoted fields and embedded commas. */
function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i++;
        } else inQuotes = false;
      } else current += char;
    } else if (char === '"') inQuotes = true;
    else if (char === ',') {
      out.push(current);
      current = '';
    } else current += char;
  }
  out.push(current);
  return out.map((value) => value.trim());
}

function parseCsv(text: string): string[][] {
  // Strip a UTF-8 BOM so the first header does not silently mismatch.
  const clean = text.replace(/^﻿/, '');
  return clean
    .split(/\r\n|\n|\r/)
    .filter((line) => line.trim().length > 0)
    .map(splitCsvLine);
}

function toNumber(raw: string): number | null | 'invalid' {
  const trimmed = raw.replace(/[,\s]/g, '');
  if (!trimmed) return null;
  const value = Number(trimmed);
  if (!Number.isFinite(value)) return 'invalid';
  return value;
}

/** Maps a header row onto column keys, tolerating extra or reordered columns. */
function buildHeaderIndex(header: string[]): Map<keyof ImportedEmployeeRow, number> {
  const index = new Map<keyof ImportedEmployeeRow, number>();
  header.forEach((cell, position) => {
    const normalized = cell.replace(/\s/g, '');
    const column = EMPLOYEE_COLUMNS.find((candidate) => candidate.header === normalized);
    if (column) index.set(column.key, position);
  });
  return index;
}

function parseMatrix(matrix: string[][], fileName: string): ParseResult {
  if (matrix.length === 0) {
    return { fileName, rows: [], validCount: 0, invalidCount: 0, fatal: '檔案沒有任何內容。' };
  }

  const headerIndex = buildHeaderIndex(matrix[0]);
  const missing = EMPLOYEE_COLUMNS.filter((c) => c.required && !headerIndex.has(c.key));
  if (missing.length > 0) {
    return {
      fileName,
      rows: [],
      validCount: 0,
      invalidCount: 0,
      fatal: `找不到必要欄位：${missing.map((c) => c.header).join('、')}。請使用下載的範本格式。`,
    };
  }

  const body = matrix.slice(1);
  if (body.length === 0) {
    return { fileName, rows: [], validCount: 0, invalidCount: 0, fatal: '檔案只有標題列，沒有資料。' };
  }

  const seenIds = new Set<string>();
  const rows: ParsedRow[] = body.map((cells, position) => {
    const read = (key: keyof ImportedEmployeeRow) => {
      const at = headerIndex.get(key);
      return at === undefined ? '' : (cells[at] ?? '').trim();
    };

    const errors: string[] = [];
    const employeeId = read('employeeId');
    const name = read('name');
    const department = read('department');
    const riskRaw = read('riskKey').toUpperCase();

    if (!employeeId) errors.push('缺少員工編號');
    else if (seenIds.has(employeeId)) errors.push(`員工編號 ${employeeId} 重複`);
    else seenIds.add(employeeId);

    if (!name) errors.push('缺少姓名');
    if (!department) errors.push('缺少部門');

    let riskKey: RiskKey | '' = '';
    if (riskRaw) {
      if ((RISK_KEYS as string[]).includes(riskRaw)) riskKey = riskRaw as RiskKey;
      else errors.push(`風險屬性「${riskRaw}」無效，請填 RR3、RR4 或 RR5`);
    }

    const employer = toNumber(read('employerContribution'));
    if (employer === 'invalid') errors.push('公提金不是有效數字');
    else if (typeof employer === 'number' && employer < 0) errors.push('公提金不得為負數');

    const employee = toNumber(read('employeeContribution'));
    if (employee === 'invalid') errors.push('自提金不是有效數字');
    else if (typeof employee === 'number' && employee < 0) errors.push('自提金不得為負數');

    return {
      // +2: one for the header row, one for 1-based spreadsheet numbering.
      rowNumber: position + 2,
      row: {
        employeeId,
        name,
        department,
        riskKey,
        employerContribution: typeof employer === 'number' ? employer : null,
        employeeContribution: typeof employee === 'number' ? employee : null,
      },
      errors,
    };
  });

  return {
    fileName,
    rows,
    validCount: rows.filter((r) => r.errors.length === 0).length,
    invalidCount: rows.filter((r) => r.errors.length > 0).length,
    fatal: null,
  };
}

export async function parseEmployeeFile(file: File): Promise<ParseResult> {
  const name = file.name.toLowerCase();

  try {
    if (name.endsWith('.csv') || name.endsWith('.txt')) {
      return parseMatrix(parseCsv(await file.text()), file.name);
    }

    if (name.endsWith('.xlsx')) {
      // Both packages expose only subpath exports; `/browser` is the build that
      // reads a File in the browser rather than a Node stream.
      const { default: readXlsxFile } = await import('read-excel-file/browser');
      // The library types the sheet as a nominal `Sheet`; every cell is already
      // coerced to string/number/Date/boolean, so normalising to strings here
      // keeps one validation path shared with CSV.
      const sheet = (await readXlsxFile(file)) as unknown as unknown[][];
      const matrix = sheet.map((row) =>
        row.map((cell) => (cell === null || cell === undefined ? '' : String(cell))),
      );
      return parseMatrix(matrix, file.name);
    }

    return {
      fileName: file.name,
      rows: [],
      validCount: 0,
      invalidCount: 0,
      fatal: '僅支援 .xlsx 與 .csv 檔案。舊版 .xls 請另存為 .xlsx 後再上傳。',
    };
  } catch (cause) {
    return {
      fileName: file.name,
      rows: [],
      validCount: 0,
      invalidCount: 0,
      fatal: `無法讀取檔案：${cause instanceof Error ? cause.message : String(cause)}`,
    };
  }
}

/* ----------------------------------------------------------------- template */

/** Downloads a real .xlsx template with the required headers and one example row. */
export async function downloadEmployeeTemplate(): Promise<void> {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');

  // Annotated as SheetData so TypeScript picks the cell-grid overload rather
  // than the object-schema one, which takes a different options shape.
  const rows: SheetData = [
    EMPLOYEE_COLUMNS.map((column) => ({
      value: column.header,
      type: String,
      fontWeight: 'bold' as const,
    })),
    [
      { value: 'E001', type: String },
      { value: '王大明', type: String },
      { value: '研發部', type: String },
      { value: 'RR5', type: String },
      { value: 15000, type: Number },
      { value: 8000, type: Number },
    ],
  ];

  // The browser build returns { toBlob, toFile }; `toFile` triggers the download.
  await writeXlsxFile(rows).toFile('員工名單範本.xlsx');
}
