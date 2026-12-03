// The rel of a link, decided in one place for Markdown and for the components.
// A link out of the project's own domain is closed to indexing; a link to a
// page of this site or of a subdomain (the documentation) stays open.

const OWN = /^(?:https?:)?\/\/(?:[a-z0-9-]+\.)*yarilomail\.org(?=[/:?#]|$)/i
const ABSOLUTE = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i

export const EXTERNAL_REL = 'nofollow noopener noreferrer'
export const OWN_REL = 'noopener'

export function linkRel(href: string): string | undefined {
  if (!ABSOLUTE.test(href)) return undefined
  return OWN.test(href) ? OWN_REL : EXTERNAL_REL
}
