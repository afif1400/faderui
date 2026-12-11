import OAuthProvider from "@cloudflare/workers-oauth-provider";
import { createMcpHandler } from "agents/mcp";
import { WorkerEntrypoint } from "cloudflare:workers";
import {
  handleAuthorization,
  type McpOAuthProps,
  type OAuthEnv,
  PRO_MCP_SCOPE,
  resolveLicenseToken,
} from "./oauth.js";
import { createFreeServer } from "./free-server.js";
import { isProEnabled } from "./pro-registry.js";
import { createProServer } from "./pro-server.js";
import { resolveRegistryUrl, type RegistryEnv } from "./registry.js";

interface Env extends OAuthEnv, RegistryEnv {
  MCP_URL?: string;
  PRO_REGISTRY_URL?: string;
}

const DEFAULT_MCP_URL = "http://localhost:8787";

function resolveMcpEndpoint(request: Request, env: Env): string {
  const configured = env.MCP_URL?.trim();
  const origin = new URL(request.url).origin;
  const base = (configured || (origin && origin !== "null" ? origin : DEFAULT_MCP_URL)).replace(
    /\/+$/,
    "",
  );
  return base.endsWith("/mcp") ? base : `${base}/mcp`;
}

function landingText(request: Request, env: Env): string {
  const mcpEndpoint = resolveMcpEndpoint(request, env);
  const docsUrl = resolveRegistryUrl(env);
  return `Fader UI MCP server

Animated, agent-operable React components, micro-interactions, and synthesized sounds you copy into a project as source.

Connect your MCP client to:
  ${mcpEndpoint}   (stateless Streamable HTTP)

Tools: get_setup, list_components, search_components, get_component_docs,
       get_component, get_install_command
Docs:  ${docsUrl}
`;
}

class ProMcpHandler extends WorkerEntrypoint<Env, McpOAuthProps> {
  async fetch(request: Request) {
    const server = createProServer(
      this.env,
      this.ctx.props.registryAuthorization,
    );
    const response = await createMcpHandler(server, { route: "/pro/mcp" })(
      request,
      this.env,
      this.ctx,
    );
    response.headers.set("cache-control", "private, no-store");
    return response;
  }
}

const defaultHandler: ExportedHandler<Env> = {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Pro routes reach this handler only while Pro is switched off.
    if (url.pathname === "/authorize" || url.pathname.startsWith("/pro")) {
      if (url.pathname === "/authorize" && isProEnabled(env)) return handleAuthorization(request, env);
      return new Response("Not found", { status: 404 });
    }

    if (url.pathname === "/mcp") {
      // Stateless tools do not need a standalone session/listen stream.
      if (request.method === "GET") {
        return new Response("Send Streamable HTTP requests to /mcp with POST.", {
          status: 405,
          headers: { allow: "POST, DELETE, OPTIONS", "access-control-allow-origin": "*" },
        });
      }
      return createMcpHandler(createFreeServer(env), {
        route: "/mcp",
        enableJsonResponse: true,
      })(request, env, ctx);
    }

    if (url.pathname === "/sse" || url.pathname.startsWith("/sse/")) {
      return new Response("This server no longer offers SSE. Point your client at /mcp, which speaks Streamable HTTP.", {
        status: 410,
      });
    }

    return new Response(landingText(request, env), {
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  },
};

function proProvider(resource: string) {
  return new OAuthProvider<Env>({
    apiRoute: "/pro/mcp",
    apiHandler: ProMcpHandler,
    defaultHandler,
    authorizeEndpoint: "/authorize",
    tokenEndpoint: "/token",
    clientRegistrationEndpoint: "/register",
    clientIdMetadataDocumentEnabled: true,
    scopesSupported: [PRO_MCP_SCOPE],
    resourceMetadata: {
      resource,
      scopes_supported: [PRO_MCP_SCOPE],
      bearer_methods_supported: ["header"],
      resource_name: "Fader UI Pro MCP",
    },
    resolveExternalToken: resolveLicenseToken(resource),
  });
}

// Pro is off unless it is configured (see isProEnabled); the free server
// then answers alone and Pro routes are 404.
export default {
  fetch(request, env, ctx) {
    if (!isProEnabled(env)) return defaultHandler.fetch!(request, env, ctx);
    return proProvider(`${new URL(request.url).origin}/pro/mcp`).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
