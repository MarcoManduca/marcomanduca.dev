interface TagProps {
  label: string
}

/** Small pill for a technology, a skill or an article tag. */
export const Tag = ({ label }: TagProps) => (
  <span className="inline-flex items-center rounded-md border border-edge bg-raised px-2 py-0.5 text-[13px] leading-[18px] text-body">
    {label}
  </span>
)
