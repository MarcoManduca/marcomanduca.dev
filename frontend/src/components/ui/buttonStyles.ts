import { cn } from '@/utils/cn'

const VARIANTS = {
  // Warm accent for primary actions; dark text keeps strong contrast.
  primary: 'bg-warm text-background hover:bg-warm-hover',
  secondary:
    'border-2 border-edge text-heading hover:border-highlight hover:text-highlight',
  danger: 'bg-red-600 text-white hover:bg-red-500',
} as const

const SIZES = {
  /** Rows and forms of the admin panel. */
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-4 text-base',
  /** The calls to action of a project page. */
  lg: 'h-14 gap-2.5 px-6 text-lg',
} as const

export interface ButtonLook {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
}

/** The look of every button, for links that act as one too. */
export const buttonStyles = ({
  variant = 'primary',
  size = 'md',
}: ButtonLook = {}): string =>
  cn(
    'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl font-display font-bold uppercase tracking-[0.04em] transition-colors',
    'focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
    'disabled:cursor-not-allowed disabled:opacity-50',
    VARIANTS[variant],
    SIZES[size],
  )
