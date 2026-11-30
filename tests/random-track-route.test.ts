import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test } from "vitest";
import { GET } from "@/app/api/regions/[code]/random-track/route";
import { clearTracks, seedTracks } from "./helpers";

function getRandomTrack(code: string, query = "") {
  return GET(
    new NextRequest(
      `http://localhost/api/regions/${code}/random-track${query}`,
    ),
    { params: Promise.resolve({ code }) },
  );
}

describe("GET /api/regions/[code]/random-track", () => {
  beforeEach(clearTracks);

  test("returns 404 for a region code that isn't on the map", async () => {
    const response = await getRandomTrack("RANDOM");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Unknown region" });
  });

  test("returns 404 for a region with no songs", async () => {
    const response = await getRandomTrack("FRA");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: "No songs for this region yet",
    });
  });

  test("returns 404 for a region with no songs when seeded", async () => {
    const response = await getRandomTrack("FRA", "?seed=abc&position=0");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: "No songs for this region yet",
    });
  });

  test("returns a song and the region's total, without caching it", async () => {
    await seedTracks("FRA", 1);

    const response = await getRandomTrack("FRA");

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(await response.json()).toEqual({
      name: "FRA song 1",
      artists: "FRA artist 1",
      spotifyUrl: "https://open.spotify.com/track/FRA-track-1",
      imageUrl: null,
      total: 1,
    });
  });

  test("walking positions with one seed returns every song once", async () => {
    await seedTracks("FRA", 6);

    const names: string[] = [];
    for (let position = 0; position < 6; position++) {
      const response = await getRandomTrack(
        "FRA",
        `?seed=abc&position=${position}`,
      );
      expect(response.status).toBe(200);
      const body = await response.json();
      expect(body.total).toBe(6);
      names.push(body.name);
    }

    expect(new Set(names).size).toBe(6);
  });

  test("a seed without a position returns the first song of that order", async () => {
    await seedTracks("FRA", 6);

    const first = await (
      await getRandomTrack("FRA", "?seed=abc&position=0")
    ).json();
    const unpositioned = await (
      await getRandomTrack("FRA", "?seed=abc")
    ).json();

    expect(unpositioned).toEqual(first);
  });

  test("a position without a seed still returns a song", async () => {
    await seedTracks("FRA", 3);

    const response = await getRandomTrack("FRA", "?position=2");

    expect(response.status).toBe(200);
    expect((await response.json()).total).toBe(3);
  });

  test("returns 404 when the position is past the last song", async () => {
    await seedTracks("FRA", 3);

    const response = await getRandomTrack("FRA", "?seed=abc&position=3");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: "No more songs for this region",
    });
  });

  test.each([
    ["an empty seed", "?seed="],
    ["a seed with unsafe characters", "?seed=a%20b%2F%3F"],
    ["a seed that is too long", `?seed=${"a".repeat(65)}`],
    ["a negative position", "?seed=abc&position=-1"],
    ["a fractional position", "?seed=abc&position=1.5"],
    ["a non-numeric position", "?seed=abc&position=first"],
    ["an empty position", "?seed=abc&position="],
    ["an invalid position without a seed", "?position=-1"],
  ])("returns 400 for %s", async (_label, query) => {
    await seedTracks("FRA", 3);

    const response = await getRandomTrack("FRA", query);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: expect.any(String),
    });
  });
});
