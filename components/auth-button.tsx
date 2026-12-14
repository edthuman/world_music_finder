import { Suspense } from "react";
import { cookies } from "next/headers";
import HideOnSettings from "@/components/hide-on-settings";
import SettingsLink from "@/components/settings-link";
import SpotifyLogo from "@/components/spotify-logo";
import { spotifyCookies } from "@/lib/spotify";

const logInClass =
  "cursor-pointer rounded-full bg-spotify px-[0.9rem] py-2 font-semibold text-white hover:bg-spotify-hover";

const logOutClass =
  "cursor-pointer rounded-full border border-ink px-[0.9rem] py-2 font-semibold text-ink hover:bg-ink/8 disabled:cursor-default disabled:opacity-60 settings:border-fg settings:text-fg settings:hover:bg-fg/8";

export default async function AuthButton() {
  const cookieStore = await cookies();
  const loggedIn = cookieStore.has(spotifyCookies.accessToken);

  return loggedIn ? (
    <div className="flex items-center gap-2">
      <HideOnSettings>
        <Suspense>
          <SettingsLink />
        </Suspense>
      </HideOnSettings>
      <form action="/api/auth/logout" method="post">
        <button type="submit" className={logOutClass}>
          Log out
        </button>
      </form>
    </div>
  ) : (
    <a href="/api/auth/login" className={logInClass}>
      Log in with Spotify
      <SpotifyLogo />
    </a>
  );
}
