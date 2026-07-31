/**
 * Employee import — 05_ONBOARDING.md §L1 step 4 and §L2 step 3 ("Same import
 * experience as L1"). One implementation, parameterised, per the reuse rule in
 * 08_COMPONENT_LIBRARY.md.
 *
 * Template download, drag-and-drop Excel/CSV, parsed-row preview with invalid
 * rows highlighted, manual add, and the imported count.
 */

import { useRef, useState } from 'react';

import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field, FormGrid, NumberInput, SelectInput, TextInput } from '@/components/ui/Field';
import { InlineAlert, StatusBadge } from '@/components/feedback/states';
import {
  EMPLOYEE_COLUMNS,
  downloadEmployeeTemplate,
  parseEmployeeFile,
} from '@/lib/employeeImport';
import type { ParseResult } from '@/lib/employeeImport';
import type { EmployeeImportState, ImportedEmployeeRow } from '@/domain/onboarding';
import type { RiskKey } from '@/domain/types';

const RISK_OPTIONS: { value: RiskKey | ''; label: string }[] = [
  { value: '', label: '尚未評估' },
  { value: 'RR3', label: '保守型 (RR3)' },
  { value: 'RR4', label: '穩健型 (RR4)' },
  { value: 'RR5', label: '積極型 (RR5)' },
];

const EMPTY_ROW: ImportedEmployeeRow = {
  employeeId: '',
  name: '',
  department: '',
  riskKey: '',
  employerContribution: null,
  employeeContribution: null,
};

interface EmployeeImportStepProps {
  value: EmployeeImportState;
  onChange: (next: EmployeeImportState) => void;
  /** Explains which imported fields can be corrected later (L2 step 3). */
  updatableFieldsNote?: string;
}

export function EmployeeImportStep({
  value,
  onChange,
  updatableFieldsNote,
}: EmployeeImportStepProps) {
  const [parse, setParse] = useState<ParseResult | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [manual, setManual] = useState<ImportedEmployeeRow>({ ...EMPTY_ROW });
  const [manualError, setManualError] = useState<string | null>(null);
  const [templateError, setTemplateError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setBusy(true);
    const result = await parseEmployeeFile(file);
    setParse(result);
    setBusy(false);

    if (!result.fatal) {
      // Only valid rows are committed; invalid ones stay visible for correction.
      onChange({
        rows: result.rows.filter((r) => r.errors.length === 0).map((r) => r.row),
        fileName: result.fileName,
        skipped: false,
      });
    }
  };

  const addManual = () => {
    if (!manual.employeeId.trim() || !manual.name.trim() || !manual.department.trim()) {
      setManualError('員工編號、姓名與部門為必填。');
      return;
    }
    if (value.rows.some((row) => row.employeeId === manual.employeeId.trim())) {
      setManualError(`員工編號 ${manual.employeeId.trim()} 已存在。`);
      return;
    }
    setManualError(null);
    onChange({
      ...value,
      skipped: false,
      rows: [
        ...value.rows,
        {
          ...manual,
          employeeId: manual.employeeId.trim(),
          name: manual.name.trim(),
          department: manual.department.trim(),
        },
      ],
    });
    setManual({ ...EMPTY_ROW });
  };

  const removeRow = (employeeId: string) => {
    onChange({ ...value, rows: value.rows.filter((row) => row.employeeId !== employeeId) });
  };

  const downloadTemplate = async () => {
    setTemplateError(null);
    try {
      await downloadEmployeeTemplate();
    } catch (cause) {
      setTemplateError(cause instanceof Error ? cause.message : '範本下載失敗。');
    }
  };

  return (
    <>
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="text-h3 text-ink">上傳名單</h3>
            <p className="mt-1 text-small text-muted">
              支援 .xlsx 與 .csv。請先下載範本以確認欄位格式。
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={downloadTemplate}>
            下載範本
          </Button>
        </div>

        {templateError ? (
          <div className="mt-4">
            <InlineAlert tone="error">{templateError}</InlineAlert>
          </div>
        ) : null}

        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            const file = event.dataTransfer.files[0];
            if (file) void handleFile(file);
          }}
          className={[
            'mt-4 rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors duration-200',
            dragging ? 'border-blue-600 bg-blue-100' : 'border-line bg-subtle',
          ].join(' ')}
        >
          <p className="text-body text-ink">將檔案拖曳至此</p>
          <p className="mt-1 text-small text-muted">或</p>
          <div className="mt-3 flex justify-center">
            <Button variant="secondary" onClick={() => fileInput.current?.click()} disabled={busy}>
              {busy ? '解析中…' : '選擇檔案'}
            </Button>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept=".xlsx,.csv,.txt"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void handleFile(file);
              event.target.value = '';
            }}
          />
        </div>

        <details className="mt-4">
          <summary className="cursor-pointer text-small text-muted">檢視欄位說明</summary>
          <ul className="mt-2 space-y-1">
            {EMPLOYEE_COLUMNS.map((column) => (
              <li key={column.key} className="text-small text-muted">
                <span className="text-ink">{column.header}</span>
                {column.required ? '（必填）' : '（選填）'} — {column.hint}
              </li>
            ))}
          </ul>
        </details>

        {updatableFieldsNote ? (
          <div className="mt-4">
            <InlineAlert tone="info">{updatableFieldsNote}</InlineAlert>
          </div>
        ) : null}
      </Card>

      {parse?.fatal ? (
        <InlineAlert tone="error" title={`無法匯入 ${parse.fileName}`}>
          {parse.fatal}
        </InlineAlert>
      ) : null}

      {parse && !parse.fatal ? (
        <Card>
          <h3 className="text-h3 text-ink">解析結果</h3>
          <p className="mt-1 text-small text-muted">
            檔案 {parse.fileName}：共 {parse.rows.length} 列，成功 {parse.validCount} 列
            {parse.invalidCount > 0 ? `，${parse.invalidCount} 列需修正` : ''}。
          </p>

          {parse.invalidCount > 0 ? (
            <div className="mt-4">
              <InlineAlert tone="warning" title="部分資料未匯入">
                以下標示的列未通過驗證，尚未加入名單。請於原始檔案修正後重新上傳，或以手動新增補齊。
              </InlineAlert>
            </div>
          ) : null}

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[720px] border-collapse text-small">
              <thead>
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="py-2 pr-3 font-semibold">列</th>
                  {EMPLOYEE_COLUMNS.map((column) => (
                    <th key={column.key} className="py-2 pr-3 font-semibold">
                      {column.header}
                    </th>
                  ))}
                  <th className="py-2 font-semibold">狀態</th>
                </tr>
              </thead>
              <tbody>
                {parse.rows.map((parsed) => {
                  const invalid = parsed.errors.length > 0;
                  return (
                    <tr
                      key={parsed.rowNumber}
                      className={`border-b border-line align-top ${invalid ? 'bg-red-100' : ''}`}
                    >
                      <td className="tnum py-2 pr-3 text-muted">{parsed.rowNumber}</td>
                      <td className="py-2 pr-3 text-ink">{parsed.row.employeeId || '—'}</td>
                      <td className="py-2 pr-3 text-ink">{parsed.row.name || '—'}</td>
                      <td className="py-2 pr-3 text-ink">{parsed.row.department || '—'}</td>
                      <td className="py-2 pr-3 text-ink">{parsed.row.riskKey || '尚未評估'}</td>
                      <td className="tnum py-2 pr-3 text-right text-ink">
                        {parsed.row.employerContribution ?? '—'}
                      </td>
                      <td className="tnum py-2 pr-3 text-right text-ink">
                        {parsed.row.employeeContribution ?? '—'}
                      </td>
                      <td className="py-2">
                        {invalid ? (
                          <span className="text-red-600">{parsed.errors.join('；')}</span>
                        ) : (
                          <StatusBadge tone="success">可匯入</StatusBadge>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-h3 text-ink">目前名單</h3>
          <StatusBadge tone={value.rows.length > 0 ? 'success' : 'inactive'}>
            已加入 {value.rows.length} 位員工
          </StatusBadge>
        </div>

        {value.rows.length === 0 ? (
          <p className="mt-3 text-body text-muted">
            尚未加入任何員工。您可以上傳名單、手動新增，或選擇「稍後再設定」於管理頁面再匯入。
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-small">
              <thead>
                <tr className="border-b border-line text-left text-label text-muted">
                  <th className="py-2 pr-3 font-semibold">員工編號</th>
                  <th className="py-2 pr-3 font-semibold">姓名</th>
                  <th className="py-2 pr-3 font-semibold">部門</th>
                  <th className="py-2 pr-3 font-semibold">風險屬性</th>
                  <th className="py-2 pr-3 text-right font-semibold">公提金</th>
                  <th className="py-2 pr-3 text-right font-semibold">自提金</th>
                  <th className="py-2 font-semibold">操作</th>
                </tr>
              </thead>
              <tbody>
                {value.rows.map((row) => (
                  <tr key={row.employeeId} className="border-b border-line">
                    <td className="py-2 pr-3 text-ink">{row.employeeId}</td>
                    <td className="py-2 pr-3 text-ink">{row.name}</td>
                    <td className="py-2 pr-3 text-ink">{row.department}</td>
                    <td className="py-2 pr-3 text-ink">{row.riskKey || '尚未評估'}</td>
                    <td className="tnum py-2 pr-3 text-right text-ink">
                      {row.employerContribution ?? '—'}
                    </td>
                    <td className="tnum py-2 pr-3 text-right text-ink">
                      {row.employeeContribution ?? '—'}
                    </td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => removeRow(row.employeeId)}
                        className="text-small text-red-600 transition-colors duration-200 hover:underline"
                      >
                        移除
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card>
        <h3 className="text-h3 text-ink">手動新增員工</h3>
        <p className="mt-1 text-small text-muted">沒有名單檔案時，也可以逐筆加入。</p>

        <div className="mt-4 space-y-5">
          <FormGrid>
            <Field label="員工編號" required>
              {({ id }) => (
                <TextInput
                  id={id}
                  value={manual.employeeId}
                  onChange={(next) => setManual({ ...manual, employeeId: next })}
                />
              )}
            </Field>
            <Field label="姓名" required>
              {({ id }) => (
                <TextInput
                  id={id}
                  value={manual.name}
                  onChange={(next) => setManual({ ...manual, name: next })}
                />
              )}
            </Field>
            <Field label="部門" required>
              {({ id }) => (
                <TextInput
                  id={id}
                  value={manual.department}
                  onChange={(next) => setManual({ ...manual, department: next })}
                />
              )}
            </Field>
            <Field label="風險屬性">
              {({ id }) => (
                <SelectInput
                  id={id}
                  value={manual.riskKey}
                  onChange={(next) => setManual({ ...manual, riskKey: next })}
                  options={RISK_OPTIONS}
                />
              )}
            </Field>
            <Field label="公提金">
              {({ id }) => (
                <NumberInput
                  id={id}
                  value={manual.employerContribution}
                  onChange={(next) => setManual({ ...manual, employerContribution: next })}
                  unit="NT$"
                  unitPosition="leading"
                  min={0}
                />
              )}
            </Field>
            <Field label="自提金">
              {({ id }) => (
                <NumberInput
                  id={id}
                  value={manual.employeeContribution}
                  onChange={(next) => setManual({ ...manual, employeeContribution: next })}
                  unit="NT$"
                  unitPosition="leading"
                  min={0}
                />
              )}
            </Field>
          </FormGrid>

          {manualError ? <InlineAlert tone="error">{manualError}</InlineAlert> : null}

          <Button variant="secondary" onClick={addManual}>
            加入名單
          </Button>
        </div>
      </Card>
    </>
  );
}
