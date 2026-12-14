<p align="center">
    <picture>
        <source media="(prefers-color-scheme: dark)" srcset="art/logo-dark.svg">
        <source media="(prefers-color-scheme: light)" srcset="art/logo-light.svg">
        <img src="art/logo-light.svg" alt="FastAPI Startkit Docs" width="416">
    </picture>
</p>

<p align="center">
    <a href="https://github.com/fastapi-startkit/fastapi-startkit.github.io/actions/workflows/deploy.yml"><img src="https://github.com/fastapi-startkit/fastapi-startkit.github.io/actions/workflows/deploy.yml/badge.svg" alt="Deploy"></a>
    <a href="https://fastapi-startkit.github.io"><img src="https://img.shields.io/website?url=https%3A%2F%2Ffastapi-startkit.github.io&label=docs" alt="Documentation Site"></a>
    <a href="https://vitepress.dev/"><img src="https://img.shields.io/badge/built%20with-VitePress-646cff.svg" alt="Built with VitePress"></a>
    <a href="https://opensource.org/licenses/MIT"><img src="https://img.shields.io/badge/license-MIT-blue.svg" alt="License"></a>
</p>

## Introduction

FastAPI Startkit Docs is the source repository for the official [FastAPI Startkit documentation website](https://fastapi-startkit.github.io), built with [VitePress](https://vitepress.dev/).

## Official Documentation

The published documentation can be read on the [FastAPI Startkit website](https://fastapi-startkit.github.io).

## Local Development

```bash
npm install
npm run docs:dev
```

To build and preview the production site locally:

```bash
npm run docs:build
npm run docs:preview
```

## Build and Deployment

Every push to `main` builds the site and deploys it to GitHub Pages through [.github/workflows/deploy.yml](.github/workflows/deploy.yml).

## Repository Structure

- `docs/`: documentation pages in Markdown.
- `tutorials/`: guided tutorial courses and lessons.
- `.vitepress/`: VitePress configuration and custom theme.
- `index.md`: the landing page.

## Contributing

Contributions are welcome. Please open an issue to discuss a change before sending a pull request.

## Code of Conduct

In order to ensure that the FastAPI Startkit community is welcoming to all, please treat fellow contributors with respect and maintain constructive, inclusive discussions across issues, pull requests, and community channels.

## Security Vulnerabilities

If you discover a security vulnerability within FastAPI Startkit Docs, please report it privately via [GitHub Security Advisories](https://github.com/fastapi-startkit/fastapi-startkit.github.io/security/advisories/new) or by emailing `tmgbedu@gmail.com` rather than opening a public issue. All security vulnerabilities will be promptly addressed.

## License

FastAPI Startkit Docs is open-sourced software licensed under the [MIT license](https://opensource.org/licenses/MIT).
