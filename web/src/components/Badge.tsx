import type { ReactNode } from 'react'

type BadgeProps = {
  variant: 'success' | 'warning' | 'neutral'
  children: ReactNode
}

export function Badge({ variant, children }: Readonly<BadgeProps>) {
  return <span className={`badge ${variant}`}>{children}</span>
}
