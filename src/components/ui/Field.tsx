/**
 * Form primitives — 07_DESIGN_SYSTEM.md §Forms.
 * Labels above inputs, required fields marked, inline validation, numeric
 * inputs carrying their unit. Placeholders are never used as labels.
 */

import { useId } from 'react';
import type { ReactNode } from 'react';

interface FieldProps {
  label: string;
  required?: boolean;
  error?: string;
  /** Assumption or format guidance shown under the control. */
  hint?: string;
  children: (props: { id: string; invalid: boolean; describedBy: string | undefined }) => ReactNode;
}

export function Field({ label, required, error, hint, children }: FieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hintId = `${id}-hint`;
  const describedBy = error ? errorId : hint ? hintId : undefined;

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-small font-medium text-ink">
        {label}
        {required ? (
          <span className="ml-1 text-red-600" aria-hidden>
            *
          </span>
        ) : (
          <span className="ml-1 text-muted">（選填）</span>
        )}
      </label>
      {children({ id, invalid: Boolean(error), describedBy })}
      {error ? (
        <p id={errorId} role="alert" className="mt-1.5 text-small text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1.5 text-small text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const CONTROL_BASE =
  'h-10 w-full rounded-lg border bg-surface px-3 text-body text-ink transition-colors duration-200 ' +
  'placeholder:text-muted disabled:bg-subtle disabled:text-muted';

function controlClasses(invalid: boolean, extra?: string) {
  return [CONTROL_BASE, invalid ? 'border-red-600' : 'border-line', extra].filter(Boolean).join(' ');
}

/* ------------------------------------------------------------------- text */

interface TextInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  describedBy?: string;
  placeholder?: string;
  type?: 'text' | 'email' | 'date';
  disabled?: boolean;
}

export function TextInput({
  id,
  value,
  onChange,
  invalid = false,
  describedBy,
  placeholder,
  type = 'text',
  disabled,
}: TextInputProps) {
  return (
    <input
      id={id}
      type={type}
      value={value}
      disabled={disabled}
      placeholder={placeholder}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value)}
      className={controlClasses(invalid)}
    />
  );
}

/* ---------------------------------------------------------------- numeric */

interface NumberInputProps {
  id: string;
  value: number | null;
  onChange: (value: number | null) => void;
  invalid?: boolean;
  describedBy?: string;
  /** Unit or currency shown inside the control, e.g. `NT$`, `%`, `歲`. */
  unit?: string;
  unitPosition?: 'leading' | 'trailing';
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
}

export function NumberInput({
  id,
  value,
  onChange,
  invalid = false,
  describedBy,
  unit,
  unitPosition = 'trailing',
  min,
  max,
  step,
  disabled,
}: NumberInputProps) {
  return (
    <div className="relative">
      {unit && unitPosition === 'leading' ? (
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-small text-muted">
          {unit}
        </span>
      ) : null}
      <input
        id={id}
        type="number"
        inputMode="numeric"
        value={value === null ? '' : String(value)}
        disabled={disabled}
        min={min}
        max={max}
        step={step}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        onChange={(event) => {
          const raw = event.target.value;
          onChange(raw === '' ? null : Number(raw));
        }}
        className={controlClasses(
          invalid,
          `tnum ${unit && unitPosition === 'leading' ? 'pl-12' : ''} ${
            unit && unitPosition === 'trailing' ? 'pr-12' : ''
          }`,
        )}
      />
      {unit && unitPosition === 'trailing' ? (
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-small text-muted">
          {unit}
        </span>
      ) : null}
    </div>
  );
}

/* ----------------------------------------------------------------- select */

interface SelectInputProps<T extends string> {
  id: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
  invalid?: boolean;
  describedBy?: string;
}

export function SelectInput<T extends string>({
  id,
  value,
  onChange,
  options,
  invalid = false,
  describedBy,
}: SelectInputProps<T>) {
  return (
    <select
      id={id}
      value={value}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.target.value as T)}
      className={controlClasses(invalid, 'appearance-none pr-8')}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

/* ------------------------------------------------------------ radio cards */

interface RadioCardGroupProps<T extends string> {
  legend: string;
  value: T | '';
  onChange: (value: T) => void;
  options: { value: T; label: string; description?: string }[];
  columns?: 1 | 2 | 3;
  error?: string;
}

/** Selectable cards with an unmistakable selected state (05_ONBOARDING.md §L3 step 3). */
export function RadioCardGroup<T extends string>({
  legend,
  value,
  onChange,
  options,
  columns = 1,
  error,
}: RadioCardGroupProps<T>) {
  const gridClass = columns === 3 ? 'sm:grid-cols-3' : columns === 2 ? 'sm:grid-cols-2' : '';

  return (
    <fieldset>
      <legend className="sr-only">{legend}</legend>
      <div className={`grid gap-2 ${gridClass}`}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <label
              key={option.value}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 transition-colors duration-200',
                selected
                  ? 'border-blue-600 bg-blue-100'
                  : error
                    ? 'border-red-600 bg-surface hover:bg-subtle'
                    : 'border-line bg-surface hover:bg-subtle',
              ].join(' ')}
            >
              <input
                type="radio"
                name={legend}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
                className="mt-1 h-4 w-4 accent-blue-600"
              />
              <span>
                <span
                  className={`block text-body ${selected ? 'font-semibold text-ink' : 'text-ink'}`}
                >
                  {option.label}
                </span>
                {option.description ? (
                  <span className="mt-0.5 block text-small text-muted">{option.description}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="mt-2 text-small text-red-600">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}

/* --------------------------------------------------------------- checkbox */

interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: ReactNode;
  error?: string;
}

export function Checkbox({ checked, onChange, label, error }: CheckboxProps) {
  return (
    <div>
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          className="mt-0.5 h-4 w-4 accent-blue-600"
        />
        <span className="text-body text-ink">{label}</span>
      </label>
      {error ? (
        <p role="alert" className="mt-1.5 text-small text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Two-column responsive form grid. */
export function FormGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-5 sm:grid-cols-2">{children}</div>;
}

/** A titled group of related fields within a long step. */
export function FormSection({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h3 className="text-h3 text-ink">{title}</h3>
        {description ? <p className="mt-1 text-small text-muted">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}
