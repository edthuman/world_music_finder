"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import SpotifyLogo from "@/components/spotify-logo";
import { useIncludeExplicit } from "@/lib/include-explicit";
import type { RandomTrack } from "@/lib/random-track";

type TrackState =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "error" }
  | { status: "ready"; track: RandomTrack; position: number; total: number }
  | { status: "finished" };

type TrackResponse = RandomTrack & { total: number };

/** Shown in place of album artwork the song doesn't have or that fails to load. */
function ArtworkPlaceholder() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-1/3 fill-none stroke-ink stroke-[1.5] opacity-35 [stroke-linecap:round] [stroke-linejoin:round]"
    >
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  );
}

/** Square album artwork that fades in once loaded, with a placeholder if it is missing or fails to load. */
function Artwork({ url, alt }: { url: string | null; alt: string }) {
  const [status, setStatus] = useState<"loading" | "loaded" | "failed">(
    "loading",
  );

  return (
    <div className="mb-2 grid size-56 place-items-center overflow-hidden rounded-[0.3rem] bg-ink/8">
      {!url || status === "failed" ? (
        <ArtworkPlaceholder />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
          className={`size-full object-cover transition-opacity duration-300 ${status === "loaded" ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setStatus("loaded")}
          onError={() => setStatus("failed")}
        />
      )}
    </div>
  );
}

// aria-disabled rather than disabled on these buttons, so they keep focus while loading
function secondaryButtonClass(busy: boolean) {
  return `rounded-full border border-ink px-4 py-2 font-bold text-ink ${busy ? "cursor-default opacity-60" : "cursor-pointer hover:bg-ink/8"}`;
}

function RerollError() {
  return (
    <p className="text-ink-muted">
      Couldn&apos;t get another song - please try again
    </p>
  );
}

/** Fetches the song at a position in the seeded order, or undefined if the request was aborted. */
function fetchTrack(
  code: string,
  seed: string,
  position: number,
  includeExplicit: boolean,
  signal?: AbortSignal,
): Promise<TrackState | undefined> {
  const explicit = includeExplicit ? "" : "&explicit=false";
  return fetch(
    `/api/regions/${code}/random-track?seed=${seed}&position=${position}${explicit}`,
    {
      signal,
    },
  )
    .then(async (response): Promise<TrackState> => {
      if (response.status === 404) return { status: "empty" };
      if (!response.ok) return { status: "error" };
      const { total, ...track }: TrackResponse = await response.json();
      return { status: "ready", track, position, total };
    })
    .catch((error): TrackState | undefined =>
      error instanceof DOMException && error.name === "AbortError"
        ? undefined
        : { status: "error" },
    );
}

export default function RegionModal({
  name,
  code,
  onClose,
}: {
  name: string;
  code: string;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const seed = useRef("");
  const includeExplicit = useIncludeExplicit();
  const [state, setState] = useState<TrackState>({ status: "loading" });
  const [rerolling, setRerolling] = useState(false);
  const [rerollFailed, setRerollFailed] = useState(false);
  // Once the list has been restarted, the re-roll button takes focus back from the button that was replaced
  const [restarted, setRestarted] = useState(false);

  useEffect(() => {
    // Not closed on cleanup: that would fire onClose and clear the selection under StrictMode
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  useEffect(() => {
    // A new order of the region's songs each time the modal opens
    seed.current = crypto.randomUUID();
    const controller = new AbortController();
    fetchTrack(code, seed.current, 0, includeExplicit, controller.signal).then(
      (next) => {
        if (next) setState(next);
      },
    );
    return () => controller.abort();
  }, [code, includeExplicit]);

  // React's autoFocus skips links, so focus the Listen link by hand when it first appears
  const focusOnMount = useCallback((link: HTMLAnchorElement | null) => {
    link?.focus();
  }, []);

  async function showSong(position: number) {
    setRerolling(true);
    setRerollFailed(false);
    const next = await fetchTrack(
      code,
      seed.current,
      position,
      includeExplicit,
    );
    if (next?.status === "ready") setState(next);
    else setRerollFailed(true);
    setRerolling(false);
  }

  function reroll() {
    if (rerolling || state.status !== "ready") return;
    if (state.position + 1 >= state.total) setState({ status: "finished" });
    else showSong(state.position + 1);
  }

  function startAgain() {
    if (rerolling) return;
    seed.current = crypto.randomUUID();
    setRestarted(true);
    showSong(0);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="region-modal-title"
      className="m-auto w-[min(26rem,calc(100%-2rem))] rounded-[0.4rem] border border-ink/16 bg-white p-0 font-sans text-ink shadow-[0_3px_14px_rgba(20,39,31,0.14)] backdrop:bg-ink/40"
      onClose={onClose}
      onClick={(event) => {
        // A click on the backdrop is reported as a click on the dialog itself
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
    >
      <div className="relative grid gap-3 p-5">
        <h2 id="region-modal-title" className="pr-8 text-xl font-bold">
          {name}
        </h2>
        <div
          aria-live="polite"
          className="grid justify-items-center gap-1 pt-5 pb-3 text-center text-sm/[1.4]"
        >
          {state.status === "loading" && (
            <p className="text-ink-muted">Finding a song…</p>
          )}
          {state.status === "empty" && (
            <p className="text-ink-muted">No songs for this region yet</p>
          )}
          {state.status === "error" && (
            <p className="text-ink-muted">
              Something went wrong - please try again later
            </p>
          )}
          {state.status === "ready" && (
            <>
              <Artwork
                key={state.track.imageUrl ?? "none"}
                url={state.track.imageUrl}
                alt={`Album artwork for ${state.track.name}`}
              />
              <strong className="text-xl">{state.track.name}</strong>
              <span className="text-base text-ink-muted">
                {state.track.artists}
              </span>
              {/* Always takes up its line, hidden for clean songs, so the modal doesn't change height between songs */}
              <span
                className={`text-xs font-extrabold tracking-wide uppercase ${state.track.explicit ? "text-red-700" : "invisible"}`}
              >
                Explicit
              </span>
              <div className="mt-3 flex flex-wrap items-center justify-center gap-3">
                <a
                  href={state.track.spotifyUrl}
                  target="_blank"
                  rel="noreferrer"
                  ref={restarted ? undefined : focusOnMount}
                  className="w-fit rounded-full bg-spotify px-4 py-2 font-bold text-white hover:bg-spotify-hover"
                >
                  Listen on Spotify
                  <SpotifyLogo />
                </a>
                <button
                  type="button"
                  aria-disabled={rerolling}
                  autoFocus={restarted}
                  onClick={reroll}
                  className={secondaryButtonClass(rerolling)}
                >
                  {rerolling ? "Finding a song…" : "Find another song"}
                </button>
              </div>
              {rerollFailed && <RerollError />}
            </>
          )}
          {state.status === "finished" && (
            <>
              <p className="text-base">
                You&apos;ve reached the end of the list for {name}
              </p>
              <button
                type="button"
                aria-disabled={rerolling}
                autoFocus
                onClick={startAgain}
                className={`mt-4 ${secondaryButtonClass(rerolling)}`}
              >
                {rerolling ? "Finding a song…" : "Shuffle list and start again"}
              </button>
              {rerollFailed && <RerollError />}
            </>
          )}
        </div>
        <button
          type="button"
          className="absolute top-2 right-4 cursor-pointer text-[1.25rem]"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          &times;
        </button>
      </div>
    </dialog>
  );
}
