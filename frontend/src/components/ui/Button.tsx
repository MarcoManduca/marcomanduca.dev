import type { ButtonHTMLAttributes, ReactNode } from 'react'

import { cn } from '@/utils/cn'

import { type ButtonLook, buttonStyles } from './buttonStyles'

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>, ButtonLook {
  children: ReactNode
}

export const Button = ({
  variant,
  size,
  className,
  children,
  ...props
}: ButtonProps) => (
  <button className={cn(buttonStyles({ variant, size }), className)} {...props}>
    {children}
  </button>
)
