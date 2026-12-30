import { useCallback, useEffect, useRef, useState, type ReactNode } from "react"
import { MatchesContext, type MatchRecord, type MatchesContextType } from "@/contexts/MatchesContext"

interface Props {
  children: ReactNode
}

interface MatchesPage {
  items: MatchesContextType["matches"]
  next_cursor: number | null
}

type Check = (value: unknown) => boolean

const isString: Check = value => typeof value === "string"
const isNumber: Check = value => typeof value === "number"
const nullable = (check: Check): Check => value => value === null || check(value)
const optional = (check: Check): Check => value => value === undefined || check(value)

// Requiring a check per key keeps the validation in sync with MatchRecord
const shape = <T,>(checks: Record<keyof T, Check>): Check => value =>
  typeof value === "object" && value !== null &&
  Object.entries<Check>(checks).every(([key, check]) => check((value as Record<string, unknown>)[key]))

const isMatchRecord = shape<MatchRecord>({
  match: shape<MatchRecord["match"]>({
    id: isNumber,
    uuid: isString,
    name: nullable(isString),
    date: optional(nullable(isString)),
    team_open: nullable(isString),
    team_close: nullable(isString),
  }),
  match_progress: nullable(shape<NonNullable<MatchRecord["match_progress"]>>({
    id: isNumber,
    uuid: isString,
    round: nullable(isString),
    start_board: nullable(isNumber),
    last_board: nullable(isNumber),
    imp_open: nullable(isNumber),
    imp_close: nullable(isNumber),
  })),
  players: nullable(shape<NonNullable<MatchRecord["players"]>>({
    id: isNumber,
    uuid: isString,
    north_open: nullable(isString),
    east_open: nullable(isString),
    south_open: nullable(isString),
    west_open: nullable(isString),
    north_close: nullable(isString),
    east_close: nullable(isString),
    south_close: nullable(isString),
    west_close: nullable(isString),
  })),
})

const isMatchesPage = (value: unknown): value is MatchesPage => {
  if (typeof value !== "object" || value === null || !("items" in value) || !("next_cursor" in value)) {
    return false
  }
  return Array.isArray(value.items) && value.items.every(isMatchRecord) &&
    (value.next_cursor === null ||
      (typeof value.next_cursor === "number" && Number.isSafeInteger(value.next_cursor) && value.next_cursor > 0))
}

const DataCenter = ({ children }: Props) => {
  const [matches, setMatches] = useState<MatchesContextType["matches"]>([])
  const [nextCursor, setNextCursor] = useState<number | null>(null)
  const [hasLoaded, setHasLoaded] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const request = useRef<AbortController | null>(null)

  const loadPage = useCallback(async (cursor: number | null): Promise<number | null> => {
    if (request.current && !request.current.signal.aborted) return null

    const controller = new AbortController()
    request.current = controller
    setIsLoading(true)
    setError(null)
    try {
      const url = cursor === null ? "/api/matches" : `/api/matches?cursor=${cursor}`
      const response = await fetch(url, { signal: controller.signal })
      if (!response.ok) throw new Error(`Failed to fetch matches: ${response.status}`)
      const page: unknown = await response.json()
      if (!isMatchesPage(page) ||
        (page.next_cursor !== null && (page.items.length === 0 || (cursor !== null && page.next_cursor <= cursor)))) {
        throw new Error("Invalid matches response")
      }
      if (controller.signal.aborted) return null

      setMatches(previous => cursor === null ? page.items : [...previous, ...page.items])
      setNextCursor(page.next_cursor)
      setHasLoaded(true)
      return page.items.length
    } catch (reason) {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : "Failed to fetch matches")
      }
      return null
    } finally {
      if (request.current === controller) {
        request.current = null
        if (!controller.signal.aborted) setIsLoading(false)
      }
    }
  }, [])

  useEffect(() => {
    void loadPage(null)
    return () => request.current?.abort()
  }, [loadPage])

  const loadMore = useCallback(() => {
    if (!hasLoaded || nextCursor === null) return Promise.resolve(null)
    return loadPage(nextCursor)
  }, [hasLoaded, nextCursor, loadPage])

  const retry = useCallback(() => {
    return hasLoaded ? loadMore() : loadPage(null)
  }, [hasLoaded, loadMore, loadPage])

  return (
    <MatchesContext.Provider value={{ matches, hasLoaded, hasMore: nextCursor !== null, isLoading, error, loadMore, retry }}>
      {children}
    </MatchesContext.Provider>
  )
}

export default DataCenter