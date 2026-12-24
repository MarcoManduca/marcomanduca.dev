import { useTranslation } from 'react-i18next'

import { Card } from '@/components/ui/Card'
import { Tag } from '@/components/ui/Tag'
import { SKILL_GROUPS } from '@/types'

/** The skills of the CV, a card per group, closed by the languages. */
export const SkillCards = () => {
  const { t } = useTranslation()
  const listOf = (key: string) => t(key, { returnObjects: true }) as string[]
  const cards = [
    ...SKILL_GROUPS.map((group) => ({
      title: t(`about.skillGroups.${group}`),
      items: listOf(`about.skills.${group}`),
    })),
    { title: t('about.languagesTitle'), items: listOf('about.languages') },
  ]

  return (
    <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map(({ title, items }) => (
        <Card key={title}>
          <h3 className="mb-3 font-semibold text-heading">{title}</h3>
          <div className="flex flex-wrap gap-1.5">
            {items.map((item) => (
              <Tag key={item} label={item} />
            ))}
          </div>
        </Card>
      ))}
    </div>
  )
}
