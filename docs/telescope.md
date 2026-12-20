---
outline: deep
title: Telescope
description: Local debugging dashboard for FastAPI Startkit apps built on OpenTelemetry. Inspect requests, SQL queries, cache operations, outgoing HTTP calls, logs, and exceptions.
keywords: telescope, debugging, opentelemetry, tracing, profiling, fastapi startkit
---

# Telescope

Telescope is a debugging dashboard for FastAPI Startkit applications built on OpenTelemetry. It records incoming requests, FastAPI handler and serialization spans, SQLAlchemy queries, cache operations, outgoing `httpx` and `requests` calls, log entries, and exceptions, and displays them in a built-in Vue 3 interface.

::: warning No Built-In Authentication
`fastapi-startkit-telescope` does not currently include authentication or authorization on its dashboard or API routes. That includes destructive endpoints such as clearing entries, pruning, resolving exceptions, and changing monitored tags. Keep Telescope disabled in production (the default when `APP_ENV` is not `local` or `development` and debug mode is off), or protect the Telescope path externally behind a reverse proxy or authentication layer.
:::

## Installation

Install the package with `uv` or `pip`:

```bash
uv add fastapi-startkit-telescope
```

```bash
pip install fastapi-startkit-telescope
```

Telescope requires Python 3.12+, `fastapi-startkit[fastapi,database,sqlite]>=0.78.3`, `opentelemetry-api>=1.27`, and `opentelemetry-sdk>=1.27`.

Next, register `TelescopeProvider` in `bootstrap/application.py`:

```python
# bootstrap/application.py
from pathlib import Path

from fastapi_startkit import Application
from fastapi_startkit.database import DatabaseProvider
from fastapi_startkit.fastapi import FastAPIProvider
from fastapi_startkit_telescope import TelescopeProvider

app = Application(
    base_path=Path(__file__).resolve().parent.parent,
    providers=[
        DatabaseProvider,
        FastAPIProvider,
        TelescopeProvider,
    ],
)
```

Publish the configuration file and database migration, then run migrations:

```bash
uv run python artisan telescope:install
uv run python artisan db:migrate
```

`telescope:install` writes `config/telescope.py` and `databases/migrations/2026_12_12_000000_create_telescope_tables.py`. If you store Telescope entries on a dedicated database connection, pass `--connection=<name>` to `db:migrate`:

```bash
uv run python artisan db:migrate --connection=telescope
```

Pass your published `TelescopeConfig` instance when registering the provider if you customize it:

```python
# bootstrap/application.py
from config.telescope import TelescopeConfig
from fastapi_startkit_telescope import TelescopeProvider

providers = [
    DatabaseProvider,
    FastAPIProvider,
    (TelescopeProvider, TelescopeConfig()),
]
```

Once running, open `/telescope` in your browser to view the dashboard.

## Configuration

The published `config/telescope.py` defines `TelescopeConfig` and its nested dataclasses. Every environment-backed option is read through `env()` from `fastapi_startkit.environment`.

```python
# config/telescope.py
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any, cast

from fastapi_startkit.environment import env


@dataclass
class DatabaseTablesConfig:
    entries: str = env("TELESCOPE_ENTRIES_TABLE", "telescope_entries")
    tags: str = env("TELESCOPE_TAGS_TABLE", "telescope_entries_tags")
    monitoring: str = env("TELESCOPE_MONITORING_TABLE", "telescope_monitoring")


@dataclass
class DatabaseStorageConfig:
    connection: str | None = cast(str | None, env("TELESCOPE_DB_CONNECTION", None))
    tables: DatabaseTablesConfig = field(default_factory=DatabaseTablesConfig)


@dataclass
class PruneConfig:
    hours: int | float | None = env("TELESCOPE_PRUNE_HOURS", 24)
    max_entries: int | None = env("TELESCOPE_MAX_ENTRIES", 1000)


@dataclass
class StorageConfig:
    database: DatabaseStorageConfig = field(default_factory=DatabaseStorageConfig)
    prune: PruneConfig = field(default_factory=PruneConfig)


@dataclass
class LogIngestionConfig:
    enabled: bool = env("TELESCOPE_LOGS", True)
    level: str = env("TELESCOPE_LOG_LEVEL", "INFO")


@dataclass
class RequestIngestionConfig:
    slow: int | float = env("TELESCOPE_SLOW_REQUEST_MS", 200.0)
    max_body_bytes: int = 65536
    redact_headers: list[str] = field(
        default_factory=lambda: [
            "authorization",
            "proxy-authorization",
            "cookie",
            "set-cookie",
            "x-api-key",
            "x-csrf-token",
            "x-xsrf-token",
        ]
    )
    redact_parameters: list[str] = field(
        default_factory=lambda: [
            "password",
            "password_confirmation",
            "current_password",
            "token",
            "access_token",
            "refresh_token",
            "client_secret",
            "secret",
        ]
    )


@dataclass
class QueryIngestionConfig:
    enabled: bool = env("TELESCOPE_QUERIES", True)
    slow: int | float = env("TELESCOPE_SLOW_QUERY_MS", 100.0)


@dataclass
class IngestionConfig:
    sample_rate: int | float = env("TELESCOPE_SAMPLE_RATE", 1.0)
    ignore_paths: list[str] = field(default_factory=lambda: ["/favicon.ico"])
    log: LogIngestionConfig = field(default_factory=LogIngestionConfig)
    request: RequestIngestionConfig = field(default_factory=RequestIngestionConfig)
    query: QueryIngestionConfig = field(default_factory=QueryIngestionConfig)


@dataclass
class TelescopeConfig:
    enabled: bool | None = cast(bool | None, env("TELESCOPE_ENABLED", None))
    driver: str = env("TELESCOPE_DRIVER", "database")
    path: str = env("TELESCOPE_PATH", "/telescope")
    user_resolver: Callable[[Any], str | None] | None = None
    storage: StorageConfig = field(default_factory=StorageConfig)
    ingestion: IngestionConfig = field(default_factory=IngestionConfig)
```

### Configuration Options

| Config Field | Environment Variable | Default | Notes |
|---|---|---|---|
| `enabled` | `TELESCOPE_ENABLED` | `None` | When `None`, enabled if `APP_ENV` is `local` or `development`, or if debug mode is on. |
| `driver` | `TELESCOPE_DRIVER` | `"database"` | Only `"database"` is currently supported. |
| `path` | `TELESCOPE_PATH` | `"/telescope"` | URL prefix for the dashboard UI and API. |
| `user_resolver` | — | `None` | Optional callable receiving a Starlette `Request` and returning a display string or `None`. |
| `storage.database.connection` | `TELESCOPE_DB_CONNECTION` | `None` | Named database connection from your app config, or `None` for the default connection. |
| `storage.database.tables.entries` | `TELESCOPE_ENTRIES_TABLE` | `"telescope_entries"` | Table name for stored entries. |
| `storage.database.tables.tags` | `TELESCOPE_TAGS_TABLE` | `"telescope_entries_tags"` | Table name for entry tags. |
| `storage.database.tables.monitoring` | `TELESCOPE_MONITORING_TABLE` | `"telescope_monitoring"` | Table name for monitored tags. |
| `storage.prune.hours` | `TELESCOPE_PRUNE_HOURS` | `24` | Delete entries older than this many hours when pruning. |
| `storage.prune.max_entries` | `TELESCOPE_MAX_ENTRIES` | `1000` | Maximum number of entries to keep when pruning. |
| `ingestion.sample_rate` | `TELESCOPE_SAMPLE_RATE` | `1.0` | Fraction of requests to record (`0.0` to `1.0`). |
| `ingestion.ignore_paths` | — | `["/favicon.ico"]` | Request paths skipped by Telescope. |
| `ingestion.log.enabled` | `TELESCOPE_LOGS` | `True` | Record Python log entries during requests. |
| `ingestion.log.level` | `TELESCOPE_LOG_LEVEL` | `"INFO"` | Minimum log level to capture. |
| `ingestion.request.slow` | `TELESCOPE_SLOW_REQUEST_MS` | `200.0` | Threshold in milliseconds for tagging slow requests. |
| `ingestion.request.max_body_bytes` | — | `65536` | Bodies larger than this are replaced with a truncation marker. |
| `ingestion.request.redact_headers` | — | See above | Header names masked with `********` (case-insensitive). |
| `ingestion.request.redact_parameters` | — | See above | Query, JSON, and form parameter names masked with `********` (case-insensitive). |
| `ingestion.query.enabled` | `TELESCOPE_QUERIES` | `True` | Record SQLAlchemy ORM queries. |
| `ingestion.query.slow` | `TELESCOPE_SLOW_QUERY_MS` | `100.0` | Threshold in milliseconds for tagging slow queries. |

If `sqlalchemy` is not installed, `TelescopeProvider` logs a warning and disables Telescope instead of raising an import error.

## Entry Filtering

Use the class-level `reject_*` methods on `Telescope` to skip specific entries before they are stored. Register them in a service provider's `boot()` method:

```python
# app/providers/app_provider.py
from fastapi_startkit.support import Provider
from fastapi_startkit_telescope import Telescope


class AppProvider(Provider):
    def boot(self) -> None:
        Telescope.reject_request(lambda request: request.path.startswith("/health"))
        Telescope.reject_query(lambda query: "sqlite_master" in query.sql)
        Telescope.reject_outgoing_request(lambda req: "metrics.internal" in (req.url or ""))
        Telescope.reject_cache_event(lambda event: (event.key or "").startswith("session:"))
        Telescope.reject_log(lambda log: log.level == "DEBUG")
        Telescope.reject_exception(lambda exc: exc.type == "CancelledError")
```

Each callback receives the recorded event object and returns `True` to drop the entry. If a callback raises an exception, Telescope logs it and records the item anyway.

| Method | Event Type |
|---|---|
| `Telescope.reject_query(callback)` | `QueryEvent` |
| `Telescope.reject_request(callback)` | `RequestEvent` |
| `Telescope.reject_outgoing_request(callback)` | `ClientRequestEvent` |
| `Telescope.reject_cache_event(callback)` | `CacheEvent` |
| `Telescope.reject_log(callback)` | `LogEvent` |
| `Telescope.reject_exception(callback)` | `ExceptionEvent` |
| `Telescope.reset_rejections()` | Clears all registered rejection callbacks (useful in tests). |

## User Attribution

Telescope can record which user triggered a request so you can filter and inspect entries by user in the dashboard.

By default, it checks `scope["state"]["user"]` and then `scope["user"]`:

- If the user object has an `id` attribute (or dict key), Telescope stores `user:<id>`.
- If `is_authenticated` is `False`, nothing is recorded.
- Otherwise, it stores `display_name` or `str(user)`.

To customize this format, pass `user_resolver` in `TelescopeConfig`:

```python
# config/telescope.py
from fastapi import Request
from fastapi_startkit_telescope import TelescopeConfig


def resolve_user(request: Request) -> str | None:
    user = getattr(request.state, "user", None)
    if user is None:
        return None
    return user.email


config = TelescopeConfig(user_resolver=resolve_user)
```

`user_resolver` is strictly for attribution and display on recorded entries. It does not restrict access to the Telescope dashboard or API.

## Sensitive Data Redaction

During capture, Telescope replaces configured header values and parameter values with `********` (case-insensitive).

- **`redact_headers`** defaults to `authorization`, `proxy-authorization`, `cookie`, `set-cookie`, `x-api-key`, `x-csrf-token`, and `x-xsrf-token`.
- **`redact_parameters`** defaults to `password`, `password_confirmation`, `current_password`, `token`, `access_token`, `refresh_token`, `client_secret`, and `secret`.

Parameter redaction applies recursively to query strings, JSON bodies, and `application/x-www-form-urlencoded` bodies. You can override either list on `RequestIngestionConfig` in `config/telescope.py`.

## Pruning And Monitoring

### Pruning Entries

Telescope prunes entries using the `hours` and `max_entries` values in `storage.prune`. `Telescope.store()` also calls `prune()` automatically after storing each request. You can trigger pruning manually from the dashboard or via `POST {path}/api/prune`, which returns the number of removed entries:

```json
{ "removed": 42 }
```

To wipe all recorded entries, use the clear button in the dashboard or call `DELETE {path}/api/entries`.

### Tag Monitoring

You can monitor tags (such as `slow`, `error`, or `user:42`) in the dashboard or through the monitoring endpoints. Tags starting with Telescope's reserved resolution prefix are rejected with HTTP `422`.

## HTTP Endpoints

All Telescope routes are mounted under `telescope.path` (default `/telescope`) and registered with `include_in_schema=False`, so they do not appear in your OpenAPI schema.

| Method | Path | Description |
|---|---|---|
| `GET` | `{path}` / `{path}/` | Dashboard HTML shell. |
| `GET` | `{path}/assets/{asset:path}` | Built `.js` and `.css` dashboard assets. |
| `GET` | `{path}/api/entries` | List entries (up to 200) and dashboard settings. Accepts `filter` (`all`), `search`, and `family` query parameters. |
| `GET` | `{path}/api/entries/{uuid}` | Return full details and spans for a single entry. |
| `DELETE` | `{path}/api/entries` | Delete all stored entries. |
| `POST` | `{path}/api/exceptions/{family_hash}/resolve` | Mark an exception family (32-char lowercase hex hash) as resolved. |
| `DELETE` | `{path}/api/exceptions/{family_hash}/resolve` | Reopen a resolved exception family. |
| `POST` | `{path}/api/prune` | Prune entries according to `storage.prune`. |
| `GET` | `{path}/api/monitoring` | List monitored tags. |
| `POST` | `{path}/api/monitoring` | Add a tag to monitoring (`{"tag": "..."}`). |
| `DELETE` | `{path}/api/monitoring` | Remove a tag from monitoring (`{"tag": "..."}`). |

See [Logging](/docs/logging), [Exception Handling](/docs/exception-handling), and [Database](/docs/database/) for related framework configuration.
