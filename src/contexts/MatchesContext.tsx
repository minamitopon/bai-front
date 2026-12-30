import { createContext } from "react"

export interface MatchRecord {
  match: {
    id: number
    uuid: string
    name: string | null
    date?: string | null
    team_open: string | null
    team_close: string | null
  }
  match_progress: {
    id: number
    uuid: string
    round: string | null
    start_board: number | null
    last_board: number | null
    imp_open: number | null
    imp_close: number | null
  } | null
  players: {
    id: number
    uuid: string
    north_open: string | null
    east_open: string | null
    south_open: string | null
    west_open: string | null
    north_close: string | null
    east_close: string | null
    south_close: string | null
    west_close: string | null
  } | null
}

export interface MatchesContextType {
  matches: MatchRecord[]
  hasLoaded: boolean
  hasMore: boolean
  isLoading: boolean
  error: string | null
  loadMore: () => Promise<number | null>
  retry: () => Promise<number | null>
}

export const MatchesContext = createContext<MatchesContextType | undefined>(undefined)
