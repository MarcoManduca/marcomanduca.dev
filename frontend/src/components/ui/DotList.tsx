import { Fragment } from 'react'

interface DotListProps {
  items: string[]
}

/** Items on running lines, split by dots; lines break only between items. */
export const DotList = ({ items }: DotListProps) =>
  items.map((item, index) => (
    <Fragment key={item}>
      {index > 0 && ' · '}
      <span className="inline-block">{item}</span>
    </Fragment>
  ))
