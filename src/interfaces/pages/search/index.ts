export interface Hand {
  spade: string
  heart: string
  diamond: string
  club: string
}

export interface SearchCondition {
  playerName: string
  teamName: string
  matchEventName: string
  hands: Hand,
  auction: Array<any>
}

export interface SearchResult {
  match: {
    id: number
    date: string | null
    name: string | null
    team_open: string | null
    team_close: string | null
  }
  match_progress: {
    id: number,
    uuid: string,
    round: string | null,
    start_board: number | null,
    last_board: number | null,
    imp_open: number | null,
    imp_close: number | null,
  } | null
  players: {
    north_open: string | null
    east_open: string | null
    south_open: string | null
    west_open: string | null
    north_close: string | null
    east_close: string | null
    south_close: string | null
    west_close: string | null
  } | null
  board_number: number | null
  room: "o" | "c" | null
}