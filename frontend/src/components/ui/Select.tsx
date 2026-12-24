import type { SelectHTMLAttributes } from 'react'
import { useId } from 'react'

import { cn } from '@/utils/cn'

export interface SelectOption {
  value: string
  label: string
}

export interface SelectGroup {
  label: string
  options: SelectOption[]
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string
  /** Plain options, or options under group headings. */
  options: (SelectOption | SelectGroup)[]
}

const renderOption = ({ value, label }: SelectOption) => (
  <option key={value} value={value}>
    {label}
  </option>
)

export const Select = ({
  label,
  options,
  className,
  id,
  ...props
}: SelectProps) => {
  const generatedId = useId()
  const selectId = id ?? generatedId

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={selectId} className="text-sm font-medium text-heading">
        {label}
      </label>
      <select
        id={selectId}
        className={cn(
          'rounded-lg border border-edge bg-surface px-3 py-2 text-sm text-body',
          'focus:border-accent focus:outline-hidden',
          className,
        )}
        {...props}
      >
        {options.map((option) =>
          'options' in option ? (
            <optgroup key={option.label} label={option.label}>
              {option.options.map(renderOption)}
            </optgroup>
          ) : (
            renderOption(option)
          ),
        )}
      </select>
    </div>
  )
}
