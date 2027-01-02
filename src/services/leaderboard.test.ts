import { describe, expect, it, vi } from "vitest";
import { LEADERBOARD_CONFIG } from "@/data/config/leaderboard";
import {
  cleanPlayerName,
  fetchTopScores,
  submitScore,
  type LeaderboardEntry,
} from "./leaderboard";

const entry: LeaderboardEntry = {
  playerName: "  גילי   שטרן  ",
  characterId: "sruLik",
  stage: "tel_aviv",
  timeSeconds: 312.8,
  kills: 940,
  level: 17,
  won: false,
};

const respond = (status: number, body: unknown = null) =>
  vi.fn(() =>
    Promise.resolve(
      new Response(body === null ? null : JSON.stringify(body), { status }),
    ),
  );

describe("cleanPlayerName", () => {
  it("trims, collapses spaces and cuts to the longest allowed name", () => {
    expect(cleanPlayerName("  גילי   שטרן  ")).toBe("גילי שטרן");
    expect(cleanPlayerName("x".repeat(40))).toHaveLength(
      LEADERBOARD_CONFIG.maxNameLength,
    );
    expect(cleanPlayerName("   ")).toBe("");
  });
});

describe("submitScore", () => {
  it("posts the run as one row with whole numbers", async () => {
    const fetchMock = respond(201);
    await submitScore(entry, fetchMock as unknown as typeof fetch);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(`${LEADERBOARD_CONFIG.url}/rest/v1/scores`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body as string)).toEqual({
      player_name: "גילי שטרן",
      character_id: "sruLik",
      stage: "tel_aviv",
      time_seconds: 312,
      kills: 940,
      level: 17,
      won: false,
    });
  });

  it("refuses an empty name without calling the server", async () => {
    const fetchMock = respond(201);
    await expect(
      submitScore(
        { ...entry, playerName: "  " },
        fetchMock as unknown as typeof fetch,
      ),
    ).rejects.toThrow();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("throws when the server refuses the row", async () => {
    await expect(
      submitScore(entry, respond(400) as unknown as typeof fetch),
    ).rejects.toThrow("400");
  });
});

describe("fetchTopScores", () => {
  it("asks for the best rows and maps them", async () => {
    const fetchMock = respond(200, [
      {
        player_name: "נהוראי",
        character_id: "nahorai",
        stage: "tel_aviv",
        time_seconds: 640,
        kills: 2100,
        level: 31,
        won: true,
      },
    ]);
    const scores = await fetchTopScores(
      5,
      fetchMock as unknown as typeof fetch,
    );

    const [url] = fetchMock.mock.calls[0] as unknown as [string];
    expect(url).toContain("order=won.desc,kills.desc,time_seconds.desc");
    expect(url).toContain("limit=5");
    expect(scores).toEqual([
      {
        playerName: "נהוראי",
        characterId: "nahorai",
        stage: "tel_aviv",
        timeSeconds: 640,
        kills: 2100,
        level: 31,
        won: true,
      },
    ]);
  });

  it("throws when the server cannot be read", async () => {
    await expect(
      fetchTopScores(5, respond(500) as unknown as typeof fetch),
    ).rejects.toThrow("500");
  });
});
