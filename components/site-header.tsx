import { Suspense } from "react";
import AuthButton from "@/components/auth-button";
import ExplicitToggle from "@/components/explicit-toggle";
import HideOnSettings from "@/components/hide-on-settings";
import SiteTitle from "@/components/site-title";

export default function SiteHeader() {
  return (
    <header className="z-3 flex h-13 flex-none items-center justify-between border-b border-ink/16 bg-white px-5 font-sans text-sm/none text-ink settings:border-edge settings:bg-surface settings:text-fg">
      <SiteTitle />
      <div className="flex items-center gap-1">
        <HideOnSettings>
          <ExplicitToggle />
        </HideOnSettings>
        <Suspense>
          <AuthButton />
        </Suspense>
      </div>
    </header>
  );
}
