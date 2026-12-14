import { and, count, eq, sql } from "drizzle-orm";
import { tracks } from "@/db/schema";
import { getDb } from "@/lib/db";

export type RandomTrack = {
  name: string;
  artists: string;
  spotifyUrl: string;
  /** Largest album artwork on Spotify, or null if the album has no artwork. */
  imageUrl: string | null;
  explicit: boolean;
};

export type RandomTrackOptions = {
  /** Fixes the order of the region's songs, so positions can be walked without repeats. */
  seed?: string;
  /** Which song of the seeded order to return, from 0. Ignored without a seed. */
  position?: number;
  /** Whether explicit songs should be returned and counted. Defaults to true. */
  includeExplicit?: boolean;
};

/**
 * A song saved for the region, plus how many songs the region has.
 *
 * With a seed, songs are put in an order fixed by the seed and the song at
 * `position` (0 if omitted) is returned. Without one, the song is random.
 * `track` is null if the region has no songs or the position is past the end.
 * With `includeExplicit: false`, explicit songs are left out of both the order
 * and the total.
 */
export async function getRandomTrack(
  regionCode: string,
  { seed, position = 0, includeExplicit = true }: RandomTrackOptions = {},
): Promise<{ track: RandomTrack | null; total: number }> {
  const db = getDb();
  const inRegion = includeExplicit
    ? eq(tracks.regionCode, regionCode)
    : and(eq(tracks.regionCode, regionCode), eq(tracks.explicit, false));

  const [{ total }] = await db
    .select({ total: count() })
    .from(tracks)
    .where(inRegion);

  const query = db
    .select({
      spotifyTrackId: tracks.spotifyTrackId,
      name: tracks.name,
      artists: tracks.artists,
      imageUrl: tracks.imageUrl,
      explicit: tracks.explicit,
    })
    .from(tracks)
    .where(inRegion);
  const [row] =
    seed === undefined
      ? await query.orderBy(sql`random()`).limit(1)
      : await query
          .orderBy(
            sql`md5(${seed}::text || ${tracks.spotifyTrackId})`,
            tracks.id,
          )
          .limit(1)
          .offset(position);

  if (!row) return { track: null, total };

  return {
    track: {
      name: row.name,
      artists: row.artists,
      spotifyUrl: `https://open.spotify.com/track/${row.spotifyTrackId}`,
      imageUrl: row.imageUrl,
      explicit: row.explicit,
    },
    total,
  };
}
