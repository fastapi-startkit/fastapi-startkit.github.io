---
outline: deep
title: Introducing Xito
description: Xito is an async web framework with Starlette's API, compiled to a native binary with Codon. See how it works and how it compares with Axum and Starlette under load.
keywords: xito, codon, starlette alternative, compiled python, async web framework, http benchmark, axum, uvicorn, granian
author: FastAPI Startkit Team
date: 2026-12-27
---

<script setup>
import BenchmarkChart from '../.vitepress/theme/BenchmarkChart.vue'
</script>

# Introducing Xito

**Xito** (छिटो, "fast" in Nepali) is an async web framework with the API of [Starlette](https://www.starlette.io/). You write your app in Python syntax, and [Codon](https://docs.exaloop.io/) compiles it to a native binary that includes its own HTTP server.

In our load test, Xito handled 3.2 to 4 times as many requests per second as Starlette on Uvicorn, and 91 to 105% as many as Axum, a Rust framework:

<BenchmarkChart
  caption="Requests per second on eight cores (higher is better)"
  highlight="Xito"
  :servers="['Xito', 'Axum', 'Starlette on Granian', 'Starlette on Uvicorn']"
  :tests="[
    { name: 'Small JSON', values: [173099, 180861, 72835, 46406] },
    { name: 'Parameters', values: [161858, 175724, 65151, 40108] },
    { name: 'Echo (1 KB JSON)', values: [100220, 99083, 32850, 31344] },
  ]"
/>

See [how we tested](#testing-under-load) and the [full results](#comparing-the-results), with latency and memory.

Use Xito for small HTTP services where the framework itself takes a real share of the time. It is new, and it can't import Python packages, so check [what is missing](#checking-what-is-missing) before you choose it.

## Installing Xito

Xito runs on Macs with Apple silicon, and on Linux (x86_64 and arm64). On Debian or Ubuntu, install the build tools it needs first:

```bash
sudo apt install curl g++ zlib1g-dev
```

Create a project with [uv](https://docs.astral.sh/uv/) and add Xito from [PyPI](https://pypi.org/project/xito/):

```bash
uv init blog
cd blog
uv add xito
```

This adds the `xito` command, which compiles your app. You don't need to install Codon, because the command downloads it the first time you build.

## Creating an App

Save this app in the project:

```python
# app.py
from xito import JSON
from xito.applications import Xito
from xito.exceptions import HTTPException
from xito.responses import JSONResponse
from xito.routing import Route


async def show_post(request):
    id = int(request.path_params["id"])
    if id > 100:
        raise HTTPException(404, "No such post")
    post = JSON.object()
    post["id"] = id
    post["title"] = request.query_params.get("title", "Untitled")
    return JSONResponse(post)


async def create_post(request):
    return JSONResponse(await request.json(), status_code=201)


app = Xito(routes=[
    Route("/posts/{id:int}", show_post),
    Route("/posts", create_post, methods=["POST"]),
])
app.run(host="127.0.0.1", port=8000)
```

Compile it and start the server:

```bash
uv run xito build app.py
build/app
```

In another terminal, call it:

```bash
curl "http://127.0.0.1:8000/posts/7?title=Hello"
# {"id":7,"title":"Hello"}

curl -d '{"title":"Hello"}' http://127.0.0.1:8000/posts
# {"title":"Hello"}
```

There is no Uvicorn to install. The `build/app` file accepts the connections, parses the requests and runs your handlers. It loads Codon's libraries from `~/.cache/xito`, so copy that folder to the same path if you run the app on another machine.

## Using Every CPU Core

An app uses one core by default. Pass `workers=0` to start one worker for each core, or give a number:

```python
# app.py
app.run(host="127.0.0.1", port=8000, workers=0)
```

Each worker is a separate process, and they share the incoming connections. They don't share memory, so keep counters, caches and sessions in a database or in Redis.

## Moving From Starlette

The modules have the same names, so most changes are in the imports:

```python
from starlette.routing import Route  # Starlette
from xito.routing import Route       # Xito
```

Routes, requests, responses, middleware and `HTTPException` work the way they do in Starlette. Some code needs changes, because Codon compiles it and Python never runs it:

- Handlers must be `async`.
- Path parameters are strings, so write `int(request.path_params["id"])`, even with `{id:int}`.
- The values in a dictionary must share a type. Build a `JSON.object()` for mixed values, as the example above does.
- `request.json()` returns a `JSON` value. Call `.as_int()` or `.as_str()` to get a plain value from it.

## Checking What Is Missing

Xito doesn't replace FastAPI or the framework today. FastAPI Startkit is a Python package, so it can't run on Xito. These are also missing:

- Python packages, ASGI servers and ASGI middleware
- FastAPI-style validation and OpenAPI docs
- WebSockets, streaming, file uploads, static files, templates and background tasks
- TLS, HTTP/2 and chunked request bodies

Put a proxy such as Nginx in front of Xito for TLS and HTTP/2.

## Testing Under Load

We ran the same small API on four servers. No test uses a database, so the numbers show the cost of the framework and its server.

| Server | Versions |
|---|---|
| Xito | Codon 0.20.9 |
| Axum | Axum 0.8.9, Rust 1.100.1 |
| Starlette on Granian | Starlette 1.11.2, Granian 2.8.10, Python 3.15.2 |
| Starlette on Uvicorn | Starlette 1.11.2, Uvicorn 0.58.0, Python 3.15.2 |

Each server answers three requests:

| Test | Request | Answer |
|---|---|---|
| Small JSON | `GET /` | `{"hello":"world"}` |
| Parameters | `GET /items/7?name=Ada` | `{"id":7,"name":"Ada"}` |
| Echo | `POST /echo` | The 1 KB JSON body, parsed and written again |

This is how we measured:

- **Two rented machines** in the same data center, connected by a private network. The server has 8 dedicated virtual cores of an AMD EPYC 7713, and the load generator has 16.
- **256 connections**, kept open by `wrk`, which sends requests as fast as the server answers them for 10 seconds.
- **Latency at a fixed rate**, measured with `wrk2` in two separate runs of 20 seconds. Every server gets the same number of requests per second: 70% of what the slowest one can handle, so none is overloaded.
- **Three rounds** for throughput and two for latency, each in a new random order. Every run starts a new server process, checks its answer and warms it up. The tables show the median.
- **One core and eight cores**, with one worker or thread for each core.

## Comparing the Results

The best result in each row is in bold. Requests per second on one core, where higher is better:

| Test | Xito | Axum | Starlette on Granian | Starlette on Uvicorn |
|---|---:|---:|---:|---:|
| Small JSON | 31,368 | **32,202** | 18,959 | 8,288 |
| Parameters | 28,608 | **31,467** | 15,707 | 7,418 |
| Echo | **18,239** | 17,447 | 7,555 | 5,189 |

Requests per second on eight cores:

| Test | Xito | Axum | Starlette on Granian | Starlette on Uvicorn |
|---|---:|---:|---:|---:|
| Small JSON | 173,099 | **180,861** | 72,835 | 46,406 |
| Parameters | 161,858 | **175,724** | 65,151 | 40,108 |
| Echo | **100,220** | 99,083 | 32,850 | 31,344 |

Latency on eight cores, in milliseconds, where lower is better. This is the 99th percentile: 99 of 100 requests were at least this fast.

| Test | Requests per second | Xito | Axum | Starlette on Granian | Starlette on Uvicorn |
|---|---:|---:|---:|---:|---:|
| Small JSON | 32,484 | **2.1** | 4.2 | 3.4 | 3.2 |
| Parameters | 28,075 | **2.1** | 2.2 | 3.0 | 3.1 |
| Echo | 21,940 | **2.2** | 3.1 | 9.3 | 4.9 |

Memory under load on eight cores, where lower is better:

| Test | Xito | Axum | Starlette on Granian | Starlette on Uvicorn |
|---|---:|---:|---:|---:|
| Small JSON | 36 MB | **7 MB** | 223 MB | 207 MB |
| Parameters | 37 MB | **7 MB** | 223 MB | 208 MB |
| Echo | 41 MB | **10 MB** | 227 MB | 208 MB |

Axum is 3 to 10% ahead of Xito on the two `GET` tests, and the echo test is about even. Differences of a few percent are too small to name a winner from three runs. Axum uses the least memory in every test.

Xito has the lowest latency on eight cores, but on one core Axum does: 2.0 to 2.1 ms, against 2.3 to 2.4 ms for Xito. Each figure is the middle of only two runs, and some pairs were far apart. For Axum's echo test they were 2.1 and 4.1 ms.

Out of 42 million requests, 49 failed. All of them were requests to Starlette on Uvicorn that took longer than 5 seconds, in the echo test on one core.

Your own app will show smaller differences. These handlers do almost no work, and in most apps the database and your own code take most of the time.

## Running the Benchmark Yourself

The apps, the scripts and the method are in the [benchmark repository](https://github.com/fastapi-startkit/fastapi-starkit-benchmark), with the result of every run. To put a light load on a server that's already running, use its [k6](https://k6.io/) script:

```bash
k6 run -e URL=http://127.0.0.1:8000 -e RATE=500 -e DURATION=30s scripts/k6/load.js
```

The script expects the three endpoints from the table above, so point it at one of the apps in that repository.

See [Getting Started](/docs/getting-started) to create an app with FastAPI Startkit.
