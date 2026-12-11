declare const __FADERUI_SITE_URL__: string | undefined;
declare const __FADERUI_MCP_URL__: string | undefined;

function normalizeOrigin(value: string | undefined, fallback: string): string {
  const trimmed = value?.trim();
  return (trimmed || fallback).replace(/\/+$/, "");
}

const DEFAULT_SITE_URL = "http://localhost:3000";
const DEFAULT_MCP_URL = "http://localhost:8787";

/** Canonical site origin. Override per environment via FADERUI_SITE_URL (or NEXT_PUBLIC_SITE_URL). */
export const SITE_URL =
  typeof __FADERUI_SITE_URL__ === "string"
    ? __FADERUI_SITE_URL__
    : normalizeOrigin(
        typeof process !== "undefined"
          ? process.env.FADERUI_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL
          : undefined,
        DEFAULT_SITE_URL,
      );

/** Canonical MCP server origin. Override per environment via FADERUI_MCP_URL. */
export const MCP_URL =
  typeof __FADERUI_MCP_URL__ === "string"
    ? __FADERUI_MCP_URL__
    : normalizeOrigin(
        typeof process !== "undefined" ? process.env.FADERUI_MCP_URL : undefined,
        DEFAULT_MCP_URL,
      );

/** Public Streamable HTTP MCP endpoint. */
export const MCP_ENDPOINT = `${MCP_URL}/mcp`;

/** Host (and port, if any) of SITE_URL, for compact display such as social cards. */
export const SITE_HOST = new URL(SITE_URL).host;
