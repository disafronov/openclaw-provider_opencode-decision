# OpenCode Decision

Typed decision provider for OpenClaw that talks to OpenCode's System One
decision API. One model list in the picker covers Go-subscription,
API-billed, and free routes.

## Based on

This plugin is derived from `@ibiproductions/opencode-jev` (MIT), a typed
decision provider for OpenCode Jev models. The original copyright notices are
retained in `LICENSE`.

Changes in this fork:

- OpenCode Go endpoint routing, selected per model (free models use the
  standard System One endpoint, paid models use Go when the subscription is
  available);
- the provider id is independent of the upstream plugin
  (`opencode-decision`), so both can be installed side by side;
- the free model is kept and paid models share one list, routed to Go or the
  standard endpoint.

## What it does

- Registers the `opencode-decision` decision provider for OpenClaw's
  `decisionModel` role.
- Serves `decision_evaluate` with `boolean`, `choice`, and `score` questions.
- Routes free models to the standard System One endpoint, and paid models to
  the OpenCode Go endpoint when a Go subscription is available (otherwise the
  standard endpoint).
- One bounded request per evaluation, no retries, and no credentials in logs.

## Models

The repository ships `decisionModels` as an empty list; the picker list is
filled locally by `sync_models.mjs` from OpenCode's provider catalog. Names
carry a `(Go)` or `(Free)` suffix.

## Configuration

```json5
{
  plugins: {
    entries: {
      "opencode-decision": {
        enabled: true,
        config: {
          apiKey: { source: "env", provider: "default", id: "OPENCODE_API_KEY" },
          // keyFile: "~/.openclaw/.secrets/opencode-decision.key",
          // timeoutMs: 25000,
          // endpointGo: "https://opencode.ai/inference/go/systemone/v1/systemone",
          // endpointStandard: "https://opencode.ai/inference/systemone/v1/systemone",
        },
      },
    },
  },
  agents: {
    defaults: { decisionModel: "opencode-decision/jev-1.14" },
  },
}
```

## Refreshing the model list

The list of decision models in `openclaw.plugin.json` is not refreshed
automatically. To update it, run the sync script manually and reload the
plugin:

```sh
node sync_models.mjs
openclaw plugins reload opencode-decision --accept-capabilities
```

The script reads OpenCode's provider catalog and rewrites `decisionModels`.
It also writes `go-status.json` with `available: true|false`, which decides
whether paid models use the Go endpoint or the standard one. When the catalog
is unavailable, Go entries are dropped and only free models remain.

## Development

```sh
node --test
```

## License

MIT. Derived from `@ibiproductions/opencode-jev` (MIT); the original
copyright notice is retained in `LICENSE`.

<!-- refactor: test npm ->

