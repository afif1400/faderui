/** The Pro site's origin. Unset: there is no Pro tier yet, so nothing links to it. */
export const PRO_SITE_URL: string | undefined = undefined;

/** A Pro link tagged with the `free_to_pro` campaign; `content` names the page. Null while Pro is off. */
export function proLink(path: string, content: string) {
  if (!PRO_SITE_URL) return null;
  const params = new URLSearchParams({
    utm_source: "faderui",
    utm_medium: "referral",
    utm_campaign: "free_to_pro",
    utm_content: content,
  });
  return `${PRO_SITE_URL}${path}?${params}`;
}
