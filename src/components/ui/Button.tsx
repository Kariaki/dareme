import type { ButtonHTMLAttributes, ComponentType, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'whatsapp' | 'ghost';
type Size = 'md' | 'lg';

const VARIANTS: Record<Variant, string> = {
  primary: 'bg-yellow text-ink shadow-[0_5px_0_#0B0B0B]',
  secondary: 'bg-cream text-ink shadow-[0_5px_0_#0B0B0B]',
  danger: 'bg-cherry text-cream shadow-[0_5px_0_#0B0B0B]',
  whatsapp: 'bg-whatsapp text-ink shadow-[0_5px_0_#0B0B0B]',
  ghost: 'bg-transparent text-current ring-2 ring-current',
};
const SIZES: Record<Size, string> = {
  md: 'min-h-12 px-5 text-base',
  lg: 'min-h-14 px-6 text-xl',
};

export const buttonClasses = (variant: Variant = 'primary', size: Size = 'md', className = '') =>
  [
    'inline-flex w-full select-none items-center justify-center gap-3 rounded-full font-display font-black tracking-tight',
    'transition-transform active:translate-y-1 active:shadow-none disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
    className,
  ].join(' ');

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
  trailing?: ReactNode;
}

export function Button({ variant = 'primary', size = 'md', icon: Icon, trailing, className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClasses(variant, size, className)} {...rest}>
      {Icon && <Icon className="size-6 shrink-0" aria-hidden />}
      <span className="flex-1 text-left first:text-center">{children}</span>
      {trailing}
    </button>
  );
}
