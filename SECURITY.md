# Security policy

## Supported versions

Fader UI is pre-1.0 and not yet published. Security fixes land on the `master` branch only.

## Reporting a vulnerability

Please do not open a public issue for a security problem.

Report it privately through GitHub: open the repository's **Security** tab and choose **Report a vulnerability**. Include:

- what is affected (a component, the registry build, the MCP server, the docs site),
- steps to reproduce, or a proof of concept,
- the impact you expect.

You should get a first response within 7 days. We will keep you updated while we work on a fix and credit you in the release notes unless you prefer otherwise.

## Scope

In scope: code in this repository, including `apps/web` (components, registry tooling, docs site) and `mcp` (the MCP server).

Out of scope: vulnerabilities in third-party dependencies that are not exploitable through Fader UI. Please report those upstream.
