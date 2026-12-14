import SettingsIcon from "@/components/settings-icon";
import { getAdmin } from "@/lib/admin";

export default async function SettingsLink() {
  if (!(await getAdmin())) return null;

  return (
    <a
      href="/settings"
      className="grid size-[2.1rem] place-items-center rounded-full text-ink hover:bg-ink/8 settings:text-fg settings:hover:bg-fg/8"
      aria-label="Settings"
    >
      <SettingsIcon />
    </a>
  );
}
