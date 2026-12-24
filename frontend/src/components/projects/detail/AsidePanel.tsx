import { useId, type ReactNode } from 'react'

import { LABEL, PANEL } from '@/components/ui/styles'

interface AsidePanelProps {
  title: string
  children: ReactNode
}

/** A titled panel of the side column. */
export const AsidePanel = ({ title, children }: AsidePanelProps) => {
  const titleId = useId()

  return (
    <section aria-labelledby={titleId} className={PANEL}>
      <h2 id={titleId} className={LABEL}>
        {title}
      </h2>
      {children}
    </section>
  )
}
