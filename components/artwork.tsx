"use client";

import { useState } from "react";
import ArtworkPlaceholder from "@/components/artwork-placeholder";

/** Square album artwork that fades in once loaded, with a placeholder if it is missing or fails to load. */
export default function Artwork({
  url,
  alt,
}: {
  url: string | null;
  alt: string;
}) {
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
