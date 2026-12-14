import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import PlaylistManager from "@/components/playlist-manager";
import { getAdmin } from "@/lib/admin";
import { getRegionStatuses } from "@/lib/region-status";
import { regions } from "@/lib/regions";
import { hasAdminScopes } from "@/lib/spotify";

export const contentClass =
  "mx-auto mt-4 flex min-h-0 w-full max-w-xl flex-1 flex-col";
const paragraphClass = "mb-4 flex-none text-fg-muted";

export default async function SettingsContent() {
  const admin = await getAdmin();
  if (!admin) redirect("/");

  if (!hasAdminScopes(await cookies())) {
    return (
      <div className={contentClass}>
        <p className={paragraphClass}>
          As an admin for World Music Finder, you have the ability to update the
          playlists for regions on the map. In order to do so, you need to grant
          permission for World Music Finder to read and edit Spotify playlists
          on your behalf. Only playlists created by World Music Finder will be
          edited.
        </p>
        <a
          href="/api/auth/login?scope=admin&returnTo=/settings"
          className="block w-full flex-none cursor-pointer rounded-lg bg-accent px-4 py-3 text-center font-semibold text-white enabled:hover:bg-accent-hover"
        >
          Grant playlist permissions
        </a>
      </div>
    );
  }

  return (
    <div className={contentClass}>
      <PlaylistManager
        regions={regions}
        statuses={await getRegionStatuses(admin.userId)}
      />
    </div>
  );
}
