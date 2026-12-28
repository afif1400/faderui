import { createLocalStorage, createPreference, usePreference } from "@/components/ui/preferences";
import { PACKAGE_MANAGERS } from "@/lib/install-command";

/** What a visitor installs with. Picked once, it is in every command, on the next page and the next visit too. */
export const packageManager = createPreference({
  values: PACKAGE_MANAGERS,
  defaultValue: "npm",
  attribute: "data-package-manager",
  storage: createLocalStorage("faderui-package-manager"),
});

export const usePackageManager = () => usePreference(packageManager).value;
