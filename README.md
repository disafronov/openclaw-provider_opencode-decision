# semantic-basic-template

This template repository publishes releases from `main`. Stable template tags
drive automatic propagation to consumers.

The shared `.github/workflows/semantic.yml` validates pull requests targeting
`main` and optional `rc`, and runs semantic-release on pushes to those branches.

Maintenance releases run weekly on Mondays at 03:23 UTC and can also be
triggered manually on `main` using `workflow_dispatch`.
They publish accumulated production dependency updates using `--maintenance`.
If no release-worthy changes exist, the run completes without publishing.
Maintenance and regular releases share the same concurrency group.

Configure `SEMANTIC_RELEASE_TOKEN` with a suitable personal access token
and permissions. The token is required for release jobs and allows
release-created pushes and tags to trigger downstream GitHub Actions
workflows.

The former `release` branch and its automatic synchronization to `main` are no longer supported.
