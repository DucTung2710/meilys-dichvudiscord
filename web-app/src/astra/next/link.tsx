// Stand-in for next/link: router navigation for app paths, a plain anchor for external or hash links.
import type { AnchorHTMLAttributes } from "react"
import { Link as RouterLink } from "react-router-dom"

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string; prefetch?: boolean; scroll?: boolean; replace?: boolean }

export default function Link({ href, prefetch: _p, scroll: _s, replace, ...rest }: Props) {
  if (!href.startsWith("/") || href.includes("#")) return <a href={href} {...rest} />
  return <RouterLink to={href} replace={replace} {...rest} />
}
