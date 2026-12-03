import { Link, type LinkProps } from 'react-router'

import { useLocalePath } from '@/hooks/useLocalePath'

/** A `Link` to a public page that stays in the current language. */
export const LocaleLink = ({ to, ...props }: LinkProps) => {
  const localize = useLocalePath()

  return <Link to={typeof to === 'string' ? localize(to) : to} {...props} />
}
