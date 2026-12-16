---
outline: deep
title: Package Development
description: Build a reusable FastAPI Startkit package with a provider, a typed config, publishable files, console commands and an install command.
keywords: package, provider, extension, config, publish, install command, extras, pyproject
---

# Package Development

FastAPI Startkit is modular. Every component in the framework — database, queues, cache, Redis, mail, storage, broadcasting, Vite, Inertia, Socialite and FastAPI — is built as a package on the same provider system. Packages are how you extend the framework: a package adds its own config, routes, middleware, migrations, assets, facades and console commands to an application through the exact same conventions the built-in components use. You can share a package across your own projects or publish it for others.

A package bundles a feature so an application adds it with one dependency and one line in `bootstrap/application.py`. This page builds a small webhooks package, `startkit-webhooks`, from layout to install command.

## Package Layout

A package is a normal Python distribution that depends on `fastapi-startkit`:

```text
startkit-webhooks/
├── pyproject.toml
└── src/
    └── startkit_webhooks/
        ├── __init__.py
        ├── config.py
        ├── manager.py
        ├── provider.py
        ├── commands.py
        └── stubs/
            └── config.py.stub
```

```toml
# pyproject.toml
[project]
name = "startkit-webhooks"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["fastapi-startkit"]

[project.optional-dependencies]
fastapi = ["fastapi-startkit[fastapi]"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"
```

Put a dependency in `dependencies` only if every user needs it. Put the rest in an extra, so `uv add "startkit-webhooks[fastapi]"` installs it on request.

Export the names users import from the package root:

```python
# src/startkit_webhooks/__init__.py
from .config import WebhookSettings
from .manager import WebhookManager
from .provider import WebhookProvider

__all__ = ["WebhookSettings", "WebhookManager", "WebhookProvider"]
```

## Defining Configuration

Describe the settings your package reads as a `runtime_checkable` Protocol. The package doesn't ship a config class; the application owns it, so any dataclass, Pydantic model or plain object with these attributes works:

```python
# src/startkit_webhooks/config.py
from typing import Protocol, runtime_checkable


@runtime_checkable
class WebhookSettings(Protocol):
    secret: str
    timeout: int
    retries: int
```

### Publishing the Config File

Ship the config as a stub. Users publish it into `config/`, where they edit the values:

```python
# src/startkit_webhooks/stubs/config.py.stub
from dataclasses import dataclass

from fastapi_startkit.environment import env


@dataclass
class WebhookConfig:
    secret: str = env("WEBHOOK_SECRET", "")
    timeout: int = env("WEBHOOK_TIMEOUT", 10)
    retries: int = env("WEBHOOK_RETRIES", 3)
```

```python
self.publishes({stubs / "config.py.stub": "config/webhooks.py"})
```

The application passes its class to the provider as `(WebhookProvider, WebhookConfig)`. `env()` casts each environment value to the type of the default. See [Configuration](/docs/configuration).

### Shipping Default Configuration

If your package has sensible defaults and should work even when registered without a config class (as `CacheProvider`, `RedisProvider`, `MailProvider`, `FastAPIProvider` and `SocialiteProvider` do), pair your `Settings` Protocol with a default dataclass and call `resolve_config()` in `register()`:

```python
# src/startkit_webhooks/config.py
from dataclasses import dataclass
from typing import Protocol, runtime_checkable

from fastapi_startkit.environment import env


@runtime_checkable
class WebhookSettings(Protocol):
    secret: str
    timeout: int
    retries: int


@dataclass
class WebhookConfig:
    secret: str = env("WEBHOOK_SECRET", "")
    timeout: int = env("WEBHOOK_TIMEOUT", 10)
    retries: int = env("WEBHOOK_RETRIES", 3)
```

```python
# src/startkit_webhooks/provider.py
def register(self) -> None:
    config = self.resolve_config(WebhookConfig, WebhookSettings)
    self.merge_config_from(config, self.provider_key)
    self.app.bind("webhooks", WebhookManager(config))
```

`resolve_config()` merges the application's config over the defaults and checks its shape against `WebhookSettings` when one is provided. Users can then register `WebhookProvider` bare for defaults or `(WebhookProvider, WebhookConfig)` to customize it. Use `validate_config()` in `config()` instead when a package requires the application to supply its own config.

## Writing a Provider

A provider extends `fastapi_startkit.support.Provider`. `register()` binds services into the container. `boot()` runs after every provider has registered, so it can resolve other services.

```python
# src/startkit_webhooks/provider.py
from pathlib import Path

from fastapi_startkit import Depends
from fastapi_startkit.support import Provider

from .commands import WebhookSendCommand
from .config import WebhookSettings
from .manager import WebhookManager


class WebhookProvider(Provider):
    provider_key = "webhooks"

    def config(self) -> WebhookSettings:
        return self.validate_config(WebhookSettings, self._config)

    def register(self) -> None:
        settings = Depends(WebhookSettings)
        self.app.bind("webhooks", WebhookManager(settings))

    def boot(self) -> None:
        stubs = Path(__file__).resolve().parent / "stubs"
        self.publishes({stubs / "config.py.stub": "config/webhooks.py"})
        self.commands([WebhookSendCommand])
```

- `provider_key` names the provider's config entry. If you leave it out, the framework derives it from the class name.
- `config()` declares the provider's config. `validate_config()` checks the config the application passed to the provider against `WebhookSettings`, then registers it globally: it merges the values into the config tree and binds the object in the container. It raises a `TypeError` that lists the missing attributes when the config doesn't conform or none was passed. The framework calls `config()` before `register()`.
- `Depends(WebhookSettings)` returns that registered config object. It works anywhere, not only in route handlers.
- `self.app.bind(...)` registers the service under a key. Users resolve it with `app.make("webhooks")`.

Users register the provider paired with their config class:

```python
# bootstrap/application.py
from startkit_webhooks import WebhookProvider

from config.webhooks import WebhookConfig

app = Application(
    base_path=Path(__file__).resolve().parent.parent,
    config=AppConfig,
    providers=[
        (WebhookProvider, WebhookConfig),
    ],
)
```

## Reading Configuration

Once a provider has registered its config, `Depends(WebhookSettings)` returns it from any code: another provider, a console command, a queue worker or a route handler.

```python
from fastapi_startkit import Depends
from startkit_webhooks import WebhookSettings


class WebhookSendCommand(Command):
    def handle(self) -> int:
        settings = Depends(WebhookSettings)
        self.line(f"Timeout: {settings.timeout}")
        return 0
```

In a route handler, use it as a parameter default:

```python
async def settings(config: WebhookSettings = Depends(WebhookSettings)):
    return {"timeout": config.timeout, "retries": config.retries}
```

Pass the Protocol your package declares, or the application's own config class when it was registered under that class. Values are also available by key with `Config.get("webhooks.timeout")`.

## Adding a Facade

Built-in components (`Cache`, `Redis`, `Mail`, `Queue`, `Socialite`, `Storage`) expose a facade so users can call the bound service without resolving it from the container by hand. Create a class with `metaclass=Facade` and set `key` to the binding name your provider registers:

```python
# src/startkit_webhooks/facade.py
from fastapi_startkit.facades import Facade


class Webhooks(metaclass=Facade):
    key = "webhooks"
```

Export `Webhooks` from `__init__.py` so users call methods on the bound `WebhookManager` directly:

```python
from startkit_webhooks import Webhooks

Webhooks.send("https://example.com/hook", {"event": "order.paid"})
```

## Publishing Files

`publishes()` maps a file in your package to a path in the user's project. The path is relative to the application's base path:

```python
self.publishes({stubs / "config.py.stub": "config/webhooks.py"})
```

`provider:publish` copies every file a provider publishes, config, migrations and assets together. Users run it, and pass your `provider_key` to publish only its files:

```bash
uv run python artisan provider:publish --provider=webhooks
```

The command asks before it overwrites a file that already exists. Ship the files inside the package, and include them in the wheel. With Hatchling, files under `src/startkit_webhooks/` are included by default.

## Adding Routes

Include a router from `register()` or `boot()` with `self.app.include_router()`, passing the `APIRouter` that a `Router` exposes as `.router`. The application must register a FastAPI provider so the router has an application to attach to:

```python
# src/startkit_webhooks/routes.py
from fastapi_startkit.fastapi import Router

async def receive(payload: dict):
    return {"received": True}


router = Router(prefix="/webhooks")
router.post("/receive", receive)
```

```python
def register(self) -> None:
    from .routes import router

    self.app.include_router(router.router)
```

List your provider after the FastAPI provider, because the FastAPI provider creates the application that the router attaches to. Import FastAPI-dependent modules inside the method, as above, so the package still imports in applications that don't install the `fastapi` extra.

To let users own the routes instead, publish a routes file and let them include it themselves:

```python
self.publishes({stubs / "routes.py.stub": "routes/webhooks.py"})
```

## Adding Middleware

A middleware is an ASGI class that takes the wrapped `app` first. Add it from `boot()` with `self.app.add_middleware()`; keyword arguments are passed to the class:

```python
# src/startkit_webhooks/middleware.py
from starlette.types import ASGIApp, Message, Receive, Scope, Send

from fastapi_startkit.application import app


class WebhookTimeoutHeader:
    def __init__(self, app: ASGIApp, header: str = "x-webhook-timeout") -> None:
        self.app = app
        self.header = header.encode()

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            return await self.app(scope, receive, send)

        timeout = str(app().make("config").get("webhooks.timeout")).encode()

        async def send_with_header(message: Message) -> None:
            if message["type"] == "http.response.start":
                message["headers"] = [*message.get("headers", []), (self.header, timeout)]
            await send(message)

        await self.app(scope, receive, send_with_header)
```

```python
def boot(self) -> None:
    from .middleware import WebhookTimeoutHeader

    self.app.add_middleware(WebhookTimeoutHeader, header="x-webhook-timeout")
```

Resolve services from the container inside `__call__`, as above, so the middleware reads the final configuration.

To protect only some routes, don't add global middleware. Export a dependency instead and let users attach it to their own router:

```python
from fastapi import Depends, HTTPException, Request

from fastapi_startkit import Config


async def verify_signature(request: Request) -> None:
    if request.headers.get("x-webhook-signature") != Config.get("webhooks.secret"):
        raise HTTPException(status_code=401)


router = Router(dependencies=[Depends(verify_signature)])
```

## Adding Migrations

Database packages ship migrations as stubs and publish them into the application's migrations directory, `databases/migrations` by default. Write each migration as a normal migration class:

```python
# src/startkit_webhooks/stubs/migrations/create_webhook_calls_table.py.stub
from fastapi_startkit.masoniteorm.migrations import Migration


class CreateWebhookCallsTable(Migration):
    async def up(self):
        async with await self.schema.create("webhook_calls") as table:
            table.increments("id")
            table.string("url")
            table.integer("status").nullable()
            table.timestamps()

    async def down(self):
        await self.schema.drop("webhook_calls")
```

Publish it with a timestamped file name, because migrations run in file-name order:

```python
def register(self) -> None:
    migrations = Path(__file__).resolve().parent / "stubs" / "migrations"
    self.publishes(
        {migrations / "create_webhook_calls_table.py.stub": "databases/migrations/2026_01_01_000000_create_webhook_calls_table.py"}
    )
```

Users publish and run the migration:

```bash
uv run python artisan provider:publish --provider=webhooks
uv run python artisan db:migrate
```

Declare the database extra so the migration's dependencies are installed with your package:

```toml
[project.optional-dependencies]
database = ["fastapi-startkit[database]"]
```

See [Migrations](/docs/database/migrations) for the schema builder.

## Serving Assets

To serve files that ship inside your package, such as a stylesheet, a script or images, without asking users to copy them, mount the directory from `register()` or `boot()`:

```python
from pathlib import Path


def boot(self) -> None:
    from fastapi.staticfiles import StaticFiles

    public = Path(__file__).resolve().parent / "public"
    self.app.fastapi.mount("/webhooks/assets", StaticFiles(directory=public), name="webhooks_assets")
```

A file at `src/startkit_webhooks/public/dashboard.css` is then served at `/webhooks/assets/dashboard.css`. Prefix the URL with your package's name so it doesn't collide with the application's own routes, and list your provider after the FastAPI provider, as for routes.

Files under `public/` ship in the wheel with the rest of the package. To let users edit them instead, publish them as described next.

## Publishing Views and Assets

Any file can be published, not only Python files. Map each source file to a destination in the application:

```python
self.publishes(
    {
        stubs / "templates/webhook.html": "resources/templates/webhooks/webhook.html",
        stubs / "css/webhooks.css": "resources/css/webhooks.css",
    }
)
```

`provider:publish` creates missing directories and asks before it overwrites a file that exists. Files are copied byte for byte, so binary assets work.

## Exception Handling

A package can ship its own exceptions and decide how they are reported and rendered. Register them on the application's exception manager from `register()`:

```python
# src/startkit_webhooks/exceptions.py
class DeliveryFailed(Exception):
    def __init__(self, url: str, status: int) -> None:
        super().__init__(f"Delivery to {url} failed with status {status}")
        self.status = status
```

```python
def register(self) -> None:
    from starlette.responses import JSONResponse

    from .exceptions import DeliveryFailed

    exceptions = self.app.exception_manager
    exceptions.dont_report([DeliveryFailed])
    exceptions.register_render(
        DeliveryFailed,
        lambda request, exc: JSONResponse(
            {"error": "delivery_failed", "message": str(exc)},
            status_code=502,
        ),
    )
```

`dont_report()` keeps `DeliveryFailed` and its subclasses out of the log, and `register_render()` turns it into a `502` JSON response. A renderer may also be an `async` function. Use `register_report()` to send the exception to your own reporter instead. See [Exception Handling](/docs/exception-handling) for handler objects and the default rendering.

## Registering Console Commands

A command extends `fastapi_startkit.console.Command`. Register it from `boot()` with `self.commands([...])`:

```python
# src/startkit_webhooks/commands.py
from cleo.helpers import argument

from fastapi_startkit.console import Command


class WebhookSendCommand(Command):
    name = "webhooks:send"
    description = "Send a test payload to a webhook URL"

    arguments = [
        argument("url", description="The URL to call"),
    ]

    def handle(self) -> int:
        manager = self.container.make("webhooks")
        manager.send(self.argument("url"), {"event": "ping"})
        self.line(f"Sent to <info>{self.argument('url')}</info>")
        return 0
```

Prefix command names with your package's name, as `webhooks:send` does, so they don't collide with other packages. See [Console Commands](/docs/console) for arguments, options and output.

## Adding an Install Command

An install command publishes your files and registers the provider in the user's `bootstrap/application.py`. Extend `InstallCommand` and list the stubs to copy and the providers to register:

```python
# src/startkit_webhooks/commands.py
from importlib.resources import files

from fastapi_startkit.console.install_command import InstallCommand, ProviderEntry


class WebhookInstallCommand(InstallCommand):
    name = "webhooks:install"
    description = "Publish config/webhooks.py and register WebhookProvider."

    stubs = ((files("startkit_webhooks").joinpath("stubs/config.py.stub"), "config/webhooks.py"),)
    providers = (ProviderEntry.of("startkit_webhooks.WebhookProvider", "config.webhooks.WebhookConfig"),)
```

Register it next to your other commands:

```python
self.commands([WebhookSendCommand, WebhookInstallCommand])
```

The command is available once a provider that registers it is booted. The framework's `db:install` and `queue:install` follow the same pattern. Users run it once:

```bash
uv run python artisan webhooks:install
```

It copies each stub, skipping files that exist unless `--force` is passed, and adds the provider and its config class to the `providers` list in `bootstrap/application.py`. If it cannot edit the file, it prints the lines to add by hand.

When an install command needs CLI options or templated files — such as `db:install --driver=postgres` or `queue:install --worker` — override `publish()` and write each generated file with `self.publish_file(destination, content)`.

::: tip
An install command runs inside an application, and the application can only load your provider after it is listed. For the first install, users add `WebhookProvider` to `providers` by hand, or you document a one-line bootstrap change in your package's readme.
:::

## Publishing the Package

Build and upload with uv:

```bash
uv build
uv publish
```

Document the install steps in your readme:

```bash
uv add "startkit-webhooks[fastapi]"
uv run python artisan webhooks:install
```

## Related Pages

See [Configuration](/docs/configuration) for `env()` and environment files, [Database](/docs/database/) and [Queues](/docs/queues) for built-in component install commands, and [Console Commands](/docs/console) for the full command API.
