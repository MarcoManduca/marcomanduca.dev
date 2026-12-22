export interface HighlightGroupProps {
  /** Theme of the highlights, empty when the entry has a single group. */
  title: string
  highlights: string[]
}

/** Bullet highlights of a job, under the theme they share. */
export const HighlightGroup = ({ title, highlights }: HighlightGroupProps) => (
  <>
    {title && (
      <h4 className="mt-4 text-sm font-semibold text-heading">{title}</h4>
    )}
    <ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-body marker:text-highlight">
      {highlights.map((highlight) => (
        <li key={highlight}>{highlight}</li>
      ))}
    </ul>
  </>
)
