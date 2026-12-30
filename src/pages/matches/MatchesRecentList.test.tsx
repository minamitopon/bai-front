import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react"
import { StrictMode } from "react"
import { afterEach, describe, expect, it, vi } from "vitest"
import DataCenter from "@/components/pages/matches/DataCenter"
import MatchesRecentList from "@/pages/matches/MatchesRecentList"

const makeMatches = (start: number, count: number) =>
  Array.from({ length: count }, (_, index) => {
    const id = start + index
    return {
      match: { id, uuid: `match-${id}`, name: `Match ${id}`, team_open: "Open", team_close: "Close" },
      match_progress: {
        id, uuid: `progress-${id}`, round: "Final", start_board: 1, last_board: 16, imp_open: 0, imp_close: 0,
      },
      players: {
        id, uuid: `players-${id}`,
        north_open: "N", south_open: "S", east_open: "E", west_open: "W",
        north_close: "N", south_close: "S", east_close: "E", west_close: "W",
      },
    }
  })

const response = (items: ReturnType<typeof makeMatches>, next_cursor: number | null) => ({
  ok: true,
  json: async () => ({ items, next_cursor }),
})

const renderPage = () => render(<DataCenter><MatchesRecentList /></DataCenter>)

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe("matches cursor pagination", () => {
  it("loads the next API page only when needed and reuses loaded pages", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(makeMatches(1, 30), 30))
      .mockResolvedValueOnce(response(makeMatches(31, 5), null))
    vi.stubGlobal("fetch", fetchMock)
    renderPage()

    await screen.findByText("Match 1")
    expect(screen.getByText("Showing 1 to 10 of at least 30 entries")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "3" }))
    expect(screen.getByText("Match 21")).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    await screen.findByText("Match 31")
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toBe("/api/matches?cursor=30")
    expect(screen.getByText("Showing 31 to 35 of 35 entries")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull()

    fireEvent.click(screen.getByRole("button", { name: "Previous page" }))
    expect(screen.getByText("Match 21")).toBeTruthy()
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    expect(screen.getByText("Match 31")).toBeTruthy()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it("stays on the current page if fetched records only fill it", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(response(makeMatches(1, 5), 5))
      .mockResolvedValueOnce(response(makeMatches(6, 5), null)))
    renderPage()

    await screen.findByText("Match 1")
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    await screen.findByText("Showing 1 to 10 of 10 entries")
    expect(screen.getByText("Match 10")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull()
  })

  it("fills an incomplete page before advancing past it", async () => {
    vi.stubGlobal("fetch", vi.fn()
      .mockResolvedValueOnce(response(makeMatches(1, 5), 5))
      .mockResolvedValueOnce(response(makeMatches(6, 30), null)))
    renderPage()

    await screen.findByText("Match 1")
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    await screen.findByText("Showing 1 to 10 of 35 entries")
    expect(screen.getByText("Match 6")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    expect(screen.getByText("Match 11")).toBeTruthy()
  })

  it("shows a failed next-page request and retries the same cursor", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(makeMatches(1, 30), 30))
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce(response(makeMatches(31, 2), null))
    vi.stubGlobal("fetch", fetchMock)
    renderPage()

    await screen.findByText("Match 1")
    fireEvent.click(screen.getByRole("button", { name: "3" }))
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    expect((await screen.findByRole("alert")).textContent).toContain("503")
    expect(screen.getByText("Match 21")).toBeTruthy()

    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull())
    expect(fetchMock.mock.calls[2][0]).toBe("/api/matches?cursor=30")
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    expect(screen.getByText("Match 31")).toBeTruthy()
  })

  it("rejects an invalid initial response and allows retry", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => [] })
      .mockResolvedValueOnce(response([], null))
    vi.stubGlobal("fetch", fetchMock)
    renderPage()

    expect((await screen.findByRole("alert")).textContent).toContain("Invalid matches response")
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    await screen.findByText("Showing 0 to 0 of 0 entries")
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it.each([
    ["an empty item", {}],
    ["a null item", null],
    ["a missing relation", { ...makeMatches(1, 1)[0], players: undefined }],
    ["a mistyped field", { ...makeMatches(1, 1)[0], match_progress: { ...makeMatches(1, 1)[0].match_progress, round: {} } }],
  ])("rejects a page containing %s and allows retry", async (_label, item) => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce({ ok: true, json: async () => ({ items: [item], next_cursor: null }) })
      .mockResolvedValueOnce(response(makeMatches(1, 1), null))
    vi.stubGlobal("fetch", fetchMock)
    renderPage()

    expect((await screen.findByRole("alert")).textContent).toContain("Invalid matches response")
    fireEvent.click(screen.getByRole("button", { name: "Retry" }))
    await screen.findByText("Match 1")
  })

  it("renders records without match progress or players", async () => {
    const [record] = makeMatches(1, 1)
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [{ ...record, match_progress: null, players: null }], next_cursor: null }),
    }))
    renderPage()

    await screen.findByText("Match 1")
    expect(screen.getAllByRole("cell", { name: "-" })).toHaveLength(4)
  })

  it("shows placeholders for individual null fields", async () => {
    const [record] = makeMatches(1, 1)
    const item = {
      ...record,
      match_progress: { ...record.match_progress, round: null, imp_close: null },
      players: {
        ...record.players,
        north_open: null, east_open: null, south_open: null, west_open: null,
        north_close: null, east_close: null, south_close: null, west_close: null,
      },
    }
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ items: [item], next_cursor: null }),
    }))
    renderPage()

    await screen.findByText("Match 1")
    expect(screen.getAllByRole("cell", { name: "-" })).toHaveLength(2)
    expect(screen.getAllByText("- - -")).toHaveLength(4)
  })

  it("restarts the initial request after StrictMode cleanup", async () => {
    const fetchMock = vi.fn()
      .mockImplementationOnce((_url: string, options: RequestInit) => new Promise((_resolve, reject) => {
        options.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")))
      }))
      .mockResolvedValueOnce(response(makeMatches(1, 1), null))
    vi.stubGlobal("fetch", fetchMock)
    render(<StrictMode><DataCenter><MatchesRecentList /></DataCenter></StrictMode>)

    await screen.findByText("Match 1")
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(screen.queryByRole("alert")).toBeNull()
  })

  it("stays on the current page if no records remain when fetching more", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(makeMatches(1, 30), 30))
      .mockResolvedValueOnce(response([], null))
    vi.stubGlobal("fetch", fetchMock)
    renderPage()

    await screen.findByText("Match 1")
    fireEvent.click(screen.getByRole("button", { name: "3" }))
    fireEvent.click(screen.getByRole("button", { name: "Next page" }))
    await screen.findByText("Showing 21 to 30 of 30 entries")
    expect(screen.getByText("Match 21")).toBeTruthy()
    expect(screen.queryByRole("button", { name: "Next page" })).toBeNull()
  })
})
