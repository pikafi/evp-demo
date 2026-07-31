/**
 * Button — 07_DESIGN_SYSTEM.md §Buttons.
 * Primary filled blue, secondary white with border, destructive red, tertiary
 * text-only. Minimum height 40px. One primary CTA per page or workflow step.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Link } from 'react-router-dom';

export type ButtonVariant = 'primary' | 'secondary' | 'destructive' | 'tertiary';
export type ButtonSize = 'md' | 'sm';

const VARIANTS: Record<ButtonVariant, string> = {
  primary: 'bg-blue-600 text-white border border-blue-600 hover:bg-brand-primary-hover',
  secondary: 'bg-surface text-ink border border-line hover:bg-subtle',
  destructive: 'bg-red-600 text-white border border-red-600 hover:bg-[#c13a3a]',
  tertiary: 'bg-transparent text-blue-600 border border-transparent hover:bg-blue-100',
};

const SIZES: Record<ButtonSize, string> = {
  md: 'h-10 px-4 text-body',
  sm: 'h-9 px-3 text-small',
};

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors duration-200 ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

function classesFor(variant: ButtonVariant, size: ButtonSize, className?: string) {
  return [BASE, VARIANTS[variant], SIZES[size], className].filter(Boolean).join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button type={type} className={classesFor(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}

interface ButtonLinkProps {
  to: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
  children: ReactNode;
}

/** Same visual treatment for navigation actions. */
export function ButtonLink({
  to,
  variant = 'primary',
  size = 'md',
  className,
  children,
}: ButtonLinkProps) {
  return (
    <Link to={to} className={classesFor(variant, size, className)}>
      {children}
    </Link>
  );
}
