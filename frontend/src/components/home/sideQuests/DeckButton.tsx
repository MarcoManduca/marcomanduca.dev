import { StrokeIcon } from '@/components/ui/StrokeIcon'

const ARROWS = {
  previous: ['M19 12H5', 'M12 19l-7-7 7-7'],
  next: ['M5 12h14', 'M12 5l7 7-7 7'],
} as const

interface DeckButtonProps {
  direction: keyof typeof ARROWS
  label: string
  onClick: () => void
}

/** Arrow button that flips the deck by one card. */
export const DeckButton = ({ direction, label, onClick }: DeckButtonProps) => (
  <button
    type="button"
    aria-label={label}
    onClick={onClick}
    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 border-edge text-body transition-colors hover:border-highlight hover:text-highlight"
  >
    <StrokeIcon paths={ARROWS[direction]} className="h-5 w-5" />
  </button>
)
