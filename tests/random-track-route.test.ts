import { NextRequest } from "next/server";
import { beforeEach, describe, expect, test } from "vitest";
import { GET } from "@/app/api/regions/[code]/random-track/route";
import { noSongsMessage } from "@/lib/messages";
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
      error: noSongsMessage,
    });
  });

  test("returns 404 for a region with no songs when seeded", async () => {
    const response = await getRandomTrack("FRA", "?seed=abc&position=0");

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({
      error: noSongsMessage,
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
      explicit: false,
      total: 1,
    });
  });

  test("says when a song is explicit", async () => {
    await seedTracks("FRA", 1, 1);

    const body = await (await getRandomTrack("FRA")).json();

    expect(body.explicit).toBe(true);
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

  describe("explicit songs", () => {
    test.each(["true", "TRUE"])(
      "are included when explicit is %s",
      async (value) => {
        await seedTracks("FRA", 4, 2);

        const names = new Set<string>();
        for (let position = 0; position < 4; position++) {
          const body = await (
            await getRandomTrack(
              "FRA",
              `?seed=abc&position=${position}&explicit=${value}`,
            )
          ).json();
          expect(body.total).toBe(4);
          names.add(body.name);
        }
        expect(names.size).toBe(4);
      },
    );

    test("are included when explicit is left out", async () => {
      await seedTracks("FRA", 4, 2);

      const body = await (
        await getRandomTrack("FRA", "?seed=abc&position=0")
      ).json();

      expect(body.total).toBe(4);
    });

    test.each(["false", "FALSE"])(
      "are left out when explicit is %s",
      async (value) => {
        await seedTracks("FRA", 4, 2);

        const names: string[] = [];
        for (let position = 0; position < 2; position++) {
          const response = await getRandomTrack(
            "FRA",
            `?seed=abc&position=${position}&explicit=${value}`,
          );
          expect(response.status).toBe(200);
          const body = await response.json();
          expect(body.total).toBe(2);
          names.push(body.name);
        }
        expect(names.sort()).toEqual(["FRA song 3", "FRA song 4"]);

        const past = await getRandomTrack(
          "FRA",
          `?seed=abc&position=2&explicit=${value}`,
        );
        expect(past.status).toBe(404);
        expect(await past.json()).toEqual({
          error: "No more songs for this region",
        });
      },
    );

    test("are left out of a random song when explicit is false", async () => {
      await seedTracks("FRA", 4, 3);

      for (let attempt = 0; attempt < 20; attempt++) {
        const body = await (
          await getRandomTrack("FRA", "?explicit=false")
        ).json();
        expect(body.name).toBe("FRA song 4");
      }
    });

    test("leave a region with only explicit songs looking empty when explicit is false", async () => {
      await seedTracks("FRA", 3, 3);

      const response = await getRandomTrack("FRA", "?explicit=false");

      expect(response.status).toBe(404);
      expect(await response.json()).toEqual({
        error: noSongsMessage,
      });
    });

    test.each([
      ["an unrecognised value", "?explicit=maybe"],
      ["an empty value", "?explicit="],
    ])("return 400 for %s", async (_label, query) => {
      await seedTracks("FRA", 3, 1);

      const response = await getRandomTrack("FRA", query);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({
        error: "Invalid explicit provided",
      });
    });
  });
});
