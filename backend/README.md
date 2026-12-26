# Pulse backend

FastAPI service for Pulse, a self-hosted network observability dashboard.

Requires Python 3.14 or newer and uv. From this directory, install the
locked dependencies and run tests with:

```sh
uv sync --frozen
uv run --frozen pytest -v
```

Tests use synthetic fixtures and an isolated temporary SQLite database.
See the [project README](https://github.com/thegreatkashif/Pulse) for
native and Docker instructions and platform limitations.
