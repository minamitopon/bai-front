import { cleanup, render, screen, within } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { SearchContext } from "@/contexts/SearchContext"
import type { SearchResult } from "@/interfaces/pages/search"
import SearchResultTable from "./SearchResultTable"

afterEach(cleanup)

it("renders missing player details and distinct board and room results", () => {
  const result: SearchResult = {
    match: { id: 1, date: null, name: "Match", team_open: null, team_close: null },
    match_progress: null,
    players: null,
    board_number: 3,
    room: "o",
  }
  const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})
  try {
    render(
      <SearchContext.Provider value={{
        condition: {
          playerName: "", teamName: "", matchEventName: "",
          hands: { spade: "", heart: "", diamond: "", club: "" },
          auction: [],
        },
        results: [result, { ...result, room: "c" }],
        setCondition: vi.fn(),
        setResults: vi.fn(),
        findByCondition: vi.fn(),
      }}>
        <SearchResultTable />
      </SearchContext.Provider>,
    )
    expect(screen.getAllByText("Match")).toHaveLength(2)
    const rows = screen.getAllByRole("row").slice(1)
    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(within(row).getByText("3")).toBeTruthy()
      expect(within(row).getAllByText("- - -")).toHaveLength(4)
    }
    expect(consoleError).not.toHaveBeenCalled()
  } finally {
    consoleError.mockRestore()
  }
})
