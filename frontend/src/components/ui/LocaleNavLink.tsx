import { NavLink, type NavLinkProps } from 'react-router'

import { useLocalePath } from '@/hooks/useLocalePath'

/** A `NavLink` to a public page that stays in the current language. */
export const LocaleNavLink = ({ to, ...props }: NavLinkProps) => {
  const localize = useLocalePath()

  return <NavLink to={typeof to === 'string' ? localize(to) : to} {...props} />
}
