import { useTranslation } from 'react-i18next'

interface LabProgressProps {
  received: number
  totalMb: number
}

const BYTES_PER_MB = 1_000_000

/** Download of the model, then its start (which reports no progress). */
export const LabProgress = ({ received, totalMb }: LabProgressProps) => {
  const { t } = useTranslation()
  const share = Math.min(1, received / (totalMb * BYTES_PER_MB))
  const label = t('projects.lab.tryIt.loading')

  return (
    <div className="flex flex-col gap-2">
      <progress
        aria-label={label}
        value={share}
        className="h-2 w-full overflow-hidden rounded-full accent-warm"
      />
      <span className="text-sm text-muted">
        {share < 0.99
          ? `${label}: ${Math.round(share * 100)}%`
          : t('projects.lab.tryIt.starting')}
      </span>
    </div>
  )
}
