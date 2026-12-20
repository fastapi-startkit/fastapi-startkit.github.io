---
outline: deep
title: Introduction
description: Ship Python AI/research to production with Laravel-inspired modular providers. FastAPI for HTTP when you need it, optional for workers and scripts.
keywords: fastapi startkit, introduction, python ai, research to production, laravel, modular providers, fastapi optional, workers, scripts, agents, mcp
jsonLd:
  "@type": "TechArticle"
  "headline": "Introduction to FastAPI Startkit"
  "description": "Ship Python AI/research to production with Laravel-inspired modular providers. FastAPI for HTTP when you need it, optional for workers and scripts."
  "articleSection": "Guide"
  "author":
    "@type": "Organization"
    "name": "FastAPI Startkit Team"
---

# Introduction

FastAPI Startkit is a modular application framework for Python, built on Laravel's concepts and simplicity.

Python is where the AI and research tools live — models, embeddings, agents, data libraries. Shipping them to production is the hard part. FastAPI gives you an excellent HTTP layer, but production also needs [configuration](/docs/configuration), [logging](/docs/logging), a [database](/docs/database/) with migrations, [validation](/docs/validation), [console commands](/docs/console), [storage](/docs/storage), [queues](/docs/queues), [cache](/docs/cache), [mail](/docs/mail), and [auth](/docs/authentication). Startkit is that missing half, packaged as independent providers you load only when you need them.

FastAPI itself is one provider, not a requirement. Add `FastAPIProvider` for an HTTP API. Leave it out and the same project runs queue workers, background scripts, console commands, and agents — FastAPI is never imported.

## Provider-Driven Core

At the center of the framework is an `Application` container and a list of providers. Each feature lives behind its own provider, so you only install and boot what your project needs.

Even FastAPI itself is a provider, not a hard requirement. Leave `FastAPIProvider` out and FastAPI is never loaded. You can keep the same project layout, container, and providers across HTTP APIs, [queue workers](/docs/queues), one-off scripts, [console commands](/docs/console), [AI agents](/docs/ai/agent), and [MCP tools](/docs/ai/mcp).

A worker or script app needs no HTTP layer at all:

```python
# bootstrap/application.py — a worker/script app, no HTTP
from pathlib import Path
from fastapi_startkit import Application
from fastapi_startkit.logging import LogProvider
from fastapi_startkit.masoniteorm import DatabaseProvider
from config.queue import QueueConfig
from providers.queue_provider import QueueProvider

app = Application(
    base_path=Path(__file__).resolve().parent.parent,
    providers=[LogProvider, DatabaseProvider, (QueueProvider, QueueConfig)],
    # No FastAPIProvider: FastAPI is never imported.
)
```

Ready to create a project? Continue to [Getting Started](/docs/getting-started).

## Why We Built FastAPI Startkit

FastAPI stays deliberately small. That's what makes starting a new project feel so fast, and it's also where the repetition begins once a project grows.

Say you're testing a Hugging Face model or an LLM workflow and now you need to ship it. FastAPI handles the [HTTP endpoints](/docs/fastapi) well, but production also asks for [configuration](/docs/configuration), [logging](/docs/logging), a [database](/docs/database/), [authentication](/docs/authentication), [mail](/docs/mail), and [background queues](/docs/queues). Wiring all of that from scratch on every project slows you down before you write the code that matters.

FastAPI Startkit came out of building Python microservices over and over again. Every new repository started with the same chores: copying environment config, logging setup, database connections, migrations, CLI entry points, and dependency wiring from the last service. Whenever we fixed a subtle bug or cleaned up a convention, we had to port it across repos by hand.

So we pulled those shared pieces into one package. You still write FastAPI routes, dependencies, and Pydantic models the way you already know, while the framework takes care of the plumbing around them.

## Borrowed From Laravel

A lot of the structure here is inspired by Laravel. If you've used Laravel, the pieces will feel familiar: a service container, service providers, facades, typed configuration, an `artisan` [console](/docs/console), an async ORM, and [validation](/docs/validation).

The goal isn't to turn Python into PHP. It's to bring that same calm, predictable project layout to Python's ecosystem so you can take an experiment to production without inventing a new architecture every time.

## Why FastAPI

If you've built an API with FastAPI, you already know why it caught on so quickly. It feels like writing plain Python.

You annotate your parameters and return types with standard Python type hints, and FastAPI puts those hints to work. Pydantic validates incoming payloads before your handler runs, your editor knows every field you're working with, and interactive OpenAPI docs are generated straight from the code you already wrote. There's no separate spec drifting out of sync with your routes.

Under the hood, FastAPI runs on Starlette and is async from the start. When your app is waiting on a database query, an external API, or a streaming LLM response, it stays fast without forcing you into awkward workarounds.

There's also a practical reason teams choose it: it's Python. Your HTTP layer lives in the same language as your data pipelines, ML libraries, and AI SDKs. When you want to put a real service in front of a model or an agent, you don't have to bridge two runtimes to do it.
