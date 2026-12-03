---
outline: deep
title: Introduction
description: Why we built FastAPI Startkit, why it pairs Python's AI ecosystem with Laravel ideas, and how its provider-driven core works.
keywords: fastapi startkit, introduction, python framework, laravel, providers, microservices, ai
jsonLd:
  "@type": "TechArticle"
  "headline": "Introduction to FastAPI Startkit"
  "description": "Why FastAPI Startkit exists, how it brings Laravel-inspired structure to Python, and how its provider-driven core works."
  "articleSection": "Guide"
  "author":
    "@type": "Organization"
    "name": "FastAPI Startkit Team"
---

# Introduction

FastAPI Startkit is an application framework for Python. It gives your project the structure and tooling around your business logic: [configuration](/docs/configuration), [logging](/docs/logging), an async [database ORM](/docs/database/) with migrations, [validation](/docs/validation), [console commands](/docs/console), [storage](/docs/storage), [queues](/docs/queues), [cache](/docs/cache), [Redis](/docs/redis), and [AI agents](/docs/ai/agent).

## Why We Built It

FastAPI Startkit started out of repetition. We were building a growing number of Python microservices, and every new service began the same way: copying and pasting environment config, service providers, database setup, logging channels, and CLI commands from the last one. Whenever we fixed a subtle bug or improved a convention, we had to port it across repositories by hand.

Eventually we pulled those shared pieces into a single package so every new service could start from the same foundation.

## Python and Laravel

Python gives us the ecosystem to experiment with almost anything in AI and data work — pandas, ML libraries, LLM SDKs, and model tooling all land here first. The hard part is taking those experiments to production quickly.

Say you are testing a Hugging Face model and want to ship it. You need [logging](/docs/logging), [configuration](/docs/configuration), a [database](/docs/database/), an [HTTP endpoint](/docs/fastapi), maybe [user registration and authentication](/docs/packages/authentication), and [email](/docs/mail) sent from a [background task](/docs/queues). FastAPI handles the HTTP layer well, but it leaves all of that application plumbing up to you.

That is where we borrowed from Laravel. FastAPI Startkit brings Laravel's structure and developer experience to Python — a service container, service providers, facades, typed configuration, an `artisan` [console](/docs/console), an async ORM, and [validation](/docs/validation) — so you can move from experiment to production without rebuilding the plumbing. Every piece is modular, so the framework never forces you to use everything; you pull in only what your service needs.

## Provider-Driven Core

The core of the framework is an `Application` container and a list of providers. Each feature lives behind its own provider, so you only install and boot what the project needs.

Despite the name, FastAPI is one provider among many, not a requirement. Leave `FastAPIProvider` out and FastAPI is never loaded. You can use the same application layout, container, and providers for HTTP APIs, [queue workers and background jobs](/docs/queues), one-off scripts, [console commands](/docs/console), [AI agents](/docs/ai/agent), or [MCP tools](/docs/ai/mcp).

Ready to create a project? Continue to [Getting Started](/docs/getting-started).
