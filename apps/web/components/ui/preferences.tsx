"use client";

import {
  createLocalStorage,
  createPreference,
  createSessionStorage,
} from "@ui-sdk/core";
import {
  Preferences as UiPreferences,
  usePreference,
} from "@ui-sdk/react/preferences";
import type { ComponentProps } from "react";

export { createLocalStorage, createPreference, createSessionStorage, usePreference };

export interface PreferencesProps extends ComponentProps<typeof UiPreferences> {}

/**
 * Non-visual preference scope built on `@ui-sdk/react/preferences`.
 * Mirrors declared user preferences onto `data-*` attributes so CSS and React stay synchronized without layout wrappers.
 */
export function Preferences(props: PreferencesProps) {
  return <UiPreferences {...props} />;
}
