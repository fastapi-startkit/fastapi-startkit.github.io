import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { defineConfig } from 'vitepress'
// @ts-ignore
import tailwindcss from '@tailwindcss/vite'

const SITEMAP_STYLESHEET_PI = '<?xml-stylesheet type="text/xsl" href="/sitemap.xsl"?>'

async function injectSitemapStylesheet(outDir: string): Promise<void> {
    const sitemapPath = join(outDir, 'sitemap.xml')
    const deadline = Date.now() + 5000

    let xml = ''
    while (Date.now() < deadline) {
        try {
            xml = await readFile(sitemapPath, 'utf-8')
            if (xml.includes('</urlset>')) break
        } catch {
        }
        await new Promise((resolve) => setTimeout(resolve, 25))
    }

    if (!xml.includes('</urlset>') || xml.includes('<?xml-stylesheet')) {
        return
    }

    const updated = xml.replace(/(<\?xml[^?]*\?>)/, `$1${SITEMAP_STYLESHEET_PI}`)
    if (updated !== xml) {
        await writeFile(sitemapPath, updated, 'utf-8')
    }
}

// https://vitepress.dev/reference/site-config
export default defineConfig({
    title: "FastAPI Startkit",
    description: "Laravel-inspired modular framework for shipping Python AI/research to production. FastAPI for HTTP when you need it, optional for workers and scripts. Providers for database, queues, storage, logging, console, agents, and MCP.",
    cleanUrls: true,
    lastUpdated: true,
    srcExclude: ['README.md', 'docs/adr/**', 'docs/STYLE.md'],
    markdown: {
        config(md) {
            // The wrapper scrolls on small screens, so the table itself can fill the width.
            md.renderer.rules.table_open = () => '<div class="table-wrap" tabindex="0"><table>\n'
            md.renderer.rules.table_close = () => '</table></div>\n'
        },
    },
    sitemap: {
        hostname: 'https://fastapi-startkit.github.io'
    },
    async buildEnd(siteConfig) {
        await injectSitemapStylesheet(siteConfig.outDir)
    },
    head: [
        ['meta', { name: 'google-site-verification', content: 'RpM5amadnjbR3TF0J4L4MXB4TWYVesPz0ssaXg7-jYM' }],
        ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
        ['link', { rel: 'preconnect', href: 'https://fonts.googleapis.com' }],
        ['link', { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' }],
        ['link', { rel: 'stylesheet', href: 'https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800;900&family=Instrument+Sans:wght@400..700&family=Instrument+Serif:ital@1&family=JetBrains+Mono:wght@400;500;600;700&display=swap' }],
    ],

    vite: {
        plugins: [
            tailwindcss(),
        ],
    },

    transformHead: ({ pageData }) => {
        const defaultDescription = 'Laravel-inspired modular framework for shipping Python AI/research to production. FastAPI for HTTP when you need it, optional for workers and scripts. Providers for database, queues, storage, logging, console, agents, and MCP.'
        const defaultKeywords = 'FastAPI, Python AI framework, ship AI to production, Python research to production, Laravel-inspired Python framework, modular Python framework, service providers, FastAPI optional, queue workers, background scripts, MCP, AI agents, SQLAlchemy, async ORM, migrations, FastAPI CLI, async Python'

        const title = pageData.frontmatter.title || pageData.title || 'FastAPI Startkit'
        const description = pageData.frontmatter.description || pageData.description || defaultDescription
        const url = `https://fastapi-startkit.github.io/${pageData.relativePath.replace(/\.md$/, '')}`
        const keywords = pageData.frontmatter.keywords || defaultKeywords
        const datePublished = pageData.frontmatter.date || new Date().toISOString()
        const dateModified = pageData.lastUpdated ? new Date(pageData.lastUpdated).toISOString() : datePublished

        const head: any[] = [
            ['link', { rel: 'canonical', href: url }],
            ['meta', { property: 'og:title', content: title }],
            ['meta', { property: 'og:description', content: description }],
            ['meta', { property: 'og:url', content: url }],
            ['meta', { property: 'og:type', content: 'website' }],
            ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
            ['meta', { name: 'twitter:title', content: title }],
            ['meta', { name: 'twitter:description', content: description }],
        ]

        if (keywords) {
            head.push(['meta', { name: 'keywords', content: keywords }])
        }

        // Generate Breadcrumbs
        const pathParts = pageData.relativePath.split('/').filter(p => p && p !== 'index.md')
        const breadcrumbs = [
            {
                "@type": "ListItem",
                "position": 1,
                "name": "Home",
                "item": "https://fastapi-startkit.github.io/"
            },
            ...pathParts.map((part, index) => {
                const path = pathParts.slice(0, index + 1).join('/')
                const name = part.replace(/-/g, ' ').replace(/\.md$/, '')
                return {
                    "@type": "ListItem",
                    "position": index + 2,
                    "name": name.charAt(0).toUpperCase() + name.slice(1),
                    "item": `https://fastapi-startkit.github.io/${path.replace(/\.md$/, '')}`
                }
            })
        ]

        // Custom JSON-LD from frontmatter or dynamic generation
        let jsonLd: any = pageData.frontmatter.jsonLd

        if (!jsonLd) {
            const isBlog = pageData.relativePath.startsWith('blog/') || pageData.frontmatter.layout === 'blog'
            const isDoc = pageData.relativePath.startsWith('docs/') || pageData.relativePath.startsWith('tutorials/')

            const graph: any[] = [
                {
                    "@type": "WebPage",
                    "@id": `${url}#webpage`,
                    "url": url,
                    "name": title,
                    "isPartOf": { "@id": "https://fastapi-startkit.github.io/#website" },
                    "description": description,
                    "breadcrumb": { "@id": `${url}#breadcrumb` },
                    "inLanguage": "en-US",
                    "potentialAction": [{ "@type": "ReadAction", "target": [url] }]
                },
                {
                    "@type": "WebSite",
                    "@id": "https://fastapi-startkit.github.io/#website",
                    "url": "https://fastapi-startkit.github.io/",
                    "name": "FastAPI Startkit",
                    "description": defaultDescription,
                    "inLanguage": "en-US",
                    "publisher": {
                        "@type": "Organization",
                        "name": "FastAPI Startkit",
                        "logo": {
                            "@type": "ImageObject",
                            "url": "https://fastapi-startkit.github.io/logo.png"
                        }
                    }
                },
                {
                    "@type": "BreadcrumbList",
                    "@id": `${url}#breadcrumb`,
                    "itemListElement": breadcrumbs
                }
            ]

            if (isBlog || isDoc) {
                const type = isBlog ? "BlogPosting" : "TechArticle"
                graph.push({
                    "@type": type,
                    "@id": `${url}#mainEntity`,
                    "headline": title,
                    "description": description,
                    "datePublished": datePublished,
                    "dateModified": dateModified,
                    "author": { "@id": "https://fastapi-startkit.github.io/#author" },
                    "publisher": { "@id": "https://fastapi-startkit.github.io/#website" },
                    "keywords": keywords,
                    "mainEntityOfPage": { "@id": `${url}#webpage` }
                })
                graph.push({
                    "@type": "Person",
                    "@id": "https://fastapi-startkit.github.io/#author",
                    "name": pageData.frontmatter.author || "FastAPI Startkit Team",
                    "url": "https://github.com/fastapi-startkit"
                })
            }

            jsonLd = {
                "@context": "https://schema.org",
                "@graph": graph
            }
        } else {
            jsonLd = {
                "@context": "https://schema.org",
                "@graph": jsonLd["@graph"] || [jsonLd]
            }
        }

        head.push(['script', { type: 'application/ld+json' }, JSON.stringify(jsonLd)])

        return head as any
    },

    themeConfig: {
        sidebar: {
            '/docs/': [
                {
                    text: 'Guide',
                    items: [
                        { text: 'Introduction', link: '/docs/introduction' },
                        { text: 'Getting Started', link: '/docs/getting-started' },
                        { text: 'Configuration', link: '/docs/configuration' },
                        { text: 'FastAPI', link: '/docs/fastapi' },
                        { text: 'Exception Handling', link: '/docs/exception-handling' },
                        { text: 'Logging', link: '/docs/logging' },
                        { text: 'Console Commands', link: '/docs/console' }
                    ]
                },
                {
                    text: 'AI',
                    items: [
                        { text: 'Agents', link: '/docs/ai/agent' },
                        { text: 'Image', link: '/docs/ai/image' },
                        { text: 'Audio', link: '/docs/ai/audio' },
                        { text: 'Embeddings', link: '/docs/ai/embeddings' },
                        { text: 'MCP', link: '/docs/ai/mcp' },
                        { text: 'Skills', link: '/docs/ai/skills' },
                    ]
                },
                {
                    text: 'Database',
                    items: [
                        { text: 'Introduction', link: '/docs/database/' },
                        { text: 'Models', link: '/docs/database/models' },
                        { text: 'Casts', link: '/docs/database/casts' },
                        { text: 'Migrations', link: '/docs/database/migrations' },
                        { text: 'Seeds', link: '/docs/database/seeds' },
                        { text: 'Factories', link: '/docs/orm-factory' },
                        { text: 'Relationships', link: '/docs/database/relationships' },
                    ]
                },
                {
                    text: 'Frontend',
                    items: [
                        { text: 'Introduction', link: '/docs/frontend/' },
                        { text: 'Vite', link: '/docs/frontend/vite' },
                        { text: 'Inertia', link: '/docs/frontend/inertia' },
                    ]
                },
                {
                    text: 'Digging Deeper',
                    items: [
                        { text: 'Validation', link: '/docs/validation' },
                        { text: 'Storage', link: '/docs/storage' },
                        { text: 'Cache', link: '/docs/cache' },
                        { text: 'Redis', link: '/docs/redis' },
                        { text: 'Queues', link: '/docs/queues' },
                        { text: 'Process', link: '/docs/process' },
                        { text: 'Broadcasting', link: '/docs/broadcasting' },
                        { text: 'Mail', link: '/docs/mail' },
                        { text: 'Notifications', link: '/docs/notifications' },
                        { text: 'Events', link: '/docs/events' },
                        { text: 'Rate Limiting', link: '/docs/rate-limiting' },
                        { text: 'JSON:API Resources', link: '/docs/jsonapi' },
                    ]
                },
                {
                    text: 'Packages',
                    items: [
                        { text: 'Authentication', link: '/docs/authentication' },
                        { text: 'Socialite', link: '/docs/socialite' },
                        { text: 'Xito', link: '/docs/xito' },
                        { text: 'Package Development', link: '/docs/package-development' },
                    ]
                },
                {
                    text: 'Testing',
                    items: [
                        { text: 'FastAPI Testing', link: '/docs/testing/fastapi' },
                        { text: 'Database Testing', link: '/docs/testing/database' },
                        { text: 'Browser Testing', link: '/docs/testing/browser' },
                    ]
                }
            ],
        },

        search: {
            provider: 'local'
        },

        socialLinks: [
            { icon: 'github', link: 'https://github.com/fastapi-startkit/fastapi-startkit' }
        ]
    }
})
