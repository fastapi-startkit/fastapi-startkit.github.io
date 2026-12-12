---
outline: deep
title: Writing a Package
description: Build a reusable FastAPI Startkit package with a provider, a typed config, publishable files, console commands and an install command.
keywords: package, provider, extension, config, publish, install command, extras, pyproject
---

# Writing a Package

A package bundles a feature so other applications can add it with one dependency and one line in `bootstrap/application.py`. The framework's own features, such as Redis and Vite, are built this way. This page builds a small webhooks package, `startkit-webhooks`, from layout to install command.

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
from .config import WebhookConfig
from .manager import WebhookManager
from .provider import WebhookProvider

__all__ = ["WebhookConfig", "WebhookManager", "WebhookProvider"]
```

## Defining Configuration

Define the package's settings as a dataclass and read each value with `env()`. The config can be any dataclass; it does not need a framework base class:

```python
# src/startkit_webhooks/config.py
from dataclasses import dataclass

from fastapi_startkit.environment import env


@dataclass
class WebhookConfig:
    secret: str = env("WEBHOOK_SECRET", "")
    timeout: int = env("WEBHOOK_TIMEOUT", 10)
    retries: int = env("WEBHOOK_RETRIES", 3)
```

`env()` casts the environment value to the type of the default. See [Configuration](/docs/configuration).

## Writing a Provider

A provider extends `fastapi_startkit.support.Provider`. `register()` binds services into the container. `boot()` runs after every provider has registered, so it can resolve other services.

```python
# src/startkit_webhooks/provider.py
from pathlib import Path

from fastapi_startkit.support import Provider

from .commands import WebhookSendCommand
from .config import WebhookConfig
from .manager import WebhookManager


class WebhookProvider(Provider):
    provider_key = "webhooks"

    def register(self) -> None:
        config = self.resolve_config(WebhookConfig)
        self.merge_config_from(config, self.provider_key)

        source = self.config or WebhookConfig()
        self.app.bind(WebhookConfig, source)
        self.app.bind("webhooks", WebhookManager(WebhookConfig(**config)))

    def boot(self) -> None:
        stubs = Path(__file__).resolve().parent / "stubs"
        self.publishes({stubs / "config.py.stub": "config/webhooks.py"})
        self.commands([WebhookSendCommand])
```

- `provider_key` names the provider's config entry. If you leave it out, the framework derives it from the class name.
- `resolve_config(WebhookConfig)` merges the defaults with the config object the application passed to the provider. The user's values win.
- `merge_config_from(config, key)` stores the merged values under `webhooks`, so `Config.get("webhooks.timeout")` works.
- `self.app.bind(...)` registers the service under a key. Users resolve it with `app.make("webhooks")`.

Users register the provider on its own, or pair it with their config class:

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

Binding the config class in `register()`, as above, lets the application read the same object the provider was configured with. Anywhere in the application, call `Config.resolve()`:

```python
from fastapi_startkit import Config
from startkit_webhooks import WebhookConfig

config = Config.resolve(WebhookConfig)
```

In a route handler, pass the class to `Depends`:

```python
from fastapi_startkit import Depends
from startkit_webhooks import WebhookConfig


async def settings(config: WebhookConfig = Depends(WebhookConfig)):
    return {"timeout": config.timeout, "retries": config.retries}
```

A config class that no provider has bound is built by the container, so it falls back to its `env()` defaults.

## Publishing Files

`publishes()` maps a file in your package to a path in the user's project. The path is relative to the application's base path:

```python
self.publishes({stubs / "config.py.stub": "config/webhooks.py"})
```

Users copy the files with `provider:publish`, and pass your `provider_key` to publish only its files:

```bash
uv run python artisan provider:publish --provider=webhooks
```

The command asks before it overwrites a file that already exists. Ship the files inside the package, and include them in the wheel. With Hatchling, files under `src/startkit_webhooks/` are included by default.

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

The command is available once a provider that registers it is booted. The framework's `db:install` follows the same pattern. Users run it once:

```bash
uv run python artisan webhooks:install
```

It copies each stub, skipping files that exist unless `--force` is passed, and adds the provider and its config class to the `providers` list in `bootstrap/application.py`. If it cannot edit the file, it prints the lines to add by hand.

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

See [Configuration](/docs/configuration) for `env()` and environment files, and [Console Commands](/docs/console) for the full command API.
