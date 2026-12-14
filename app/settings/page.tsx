import { Suspense } from "react";
import Link from "next/link";
import SettingsContent, { contentClass } from "@/components/settings-content";

export default function SettingsPage() {
  return (
    <main className="settings-page flex min-h-0 flex-1 flex-col overflow-y-auto px-5 pt-4 pb-5 font-sans text-base/normal text-fg">
      <Link
        href="/"
        className="inline-flex flex-none self-start rounded-full border border-edge px-[0.8rem] py-[0.4rem] text-sm/normal text-fg-muted hover:bg-fg/6 hover:text-fg"
      >
        &larr; Back to map
      </Link>
      <Suspense
        fallback={
          <div
            className={`${contentClass} items-center justify-center`}
            role="status"
            aria-label="Loading"
          >
            <span className="size-7 animate-spinner rounded-full border-3 border-edge border-t-accent opacity-0" />
          </div>
        }
      >
        <SettingsContent />
      </Suspense>
    </main>
  );
}
