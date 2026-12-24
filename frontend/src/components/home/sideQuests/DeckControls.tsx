import { useTranslation } from 'react-i18next'

import { DECK_SPREAD } from '@/utils/deckPose'

import { DeckButton } from './DeckButton'

interface DeckControlsProps {
  /** Id of the hint, referenced by the deck's aria-describedby. */
  hintId: string
  onPrevious: () => void
  onNext: () => void
}

/**
 * Previous / next buttons under the deck, for whoever cannot drag, around
 * the hint on how to flip through it. As wide as the top card, without the
 * fan on its right.
 */
export const DeckControls = ({
  hintId,
  onPrevious,
  onNext,
}: DeckControlsProps) => {
  const { t } = useTranslation()

  return (
    <div
      style={{ paddingRight: DECK_SPREAD.x }}
      className="mx-auto flex w-full max-w-[406px] items-center justify-between gap-3"
    >
      <DeckButton
        direction="previous"
        label={t('home.sideQuests.previousCard')}
        onClick={onPrevious}
      />
      <p id={hintId} className="text-center text-[13px] text-muted">
        {t('home.sideQuests.hint')}
        <span className="sr-only">{t('home.sideQuests.hintKeys')}</span>
      </p>
      <DeckButton
        direction="next"
        label={t('home.sideQuests.nextCard')}
        onClick={onNext}
      />
    </div>
  )
}
