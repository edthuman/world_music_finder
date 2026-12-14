"use client";

import EyeIcon from "@/components/eye-icon";
import { setIncludeExplicit, useIncludeExplicit } from "@/lib/include-explicit";

/** A header button that shows whether explicit songs are shown, and flips it when clicked. */
export default function ExplicitToggle() {
  const include = useIncludeExplicit();

  return (
    <button
      type="button"
      title={include ? "Hide explicit songs" : "Show explicit songs"}
      onClick={() => setIncludeExplicit(!include)}
      className={`flex cursor-pointer items-center gap-2 rounded-full px-[0.7rem] py-2 font-semibold hover:bg-ink/8 max-sm:size-[2.1rem] max-sm:justify-center max-sm:p-0 ${include ? "text-red-700" : "text-ink-muted"}`}
    >
      <EyeIcon slashed={!include} />
      <span className="grid text-center max-sm:sr-only">
        <span
          className={`col-start-1 row-start-1 ${include ? "" : "invisible"}`}
        >
          Explicit shown
        </span>
        <span
          className={`col-start-1 row-start-1 ${include ? "invisible" : ""}`}
        >
          Explicit hidden
        </span>
      </span>
    </button>
  );
}
