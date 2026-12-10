import { useEffect } from 'react'

const SITE = 'fluffygamenights'

/** Sets "<title> · fluffygamenights" (or just the site name when no title is given). */
export function useDocumentTitle(title?: string) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE}` : SITE
  }, [title])
}
