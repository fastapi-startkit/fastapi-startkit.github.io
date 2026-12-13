<?xml version="1.0" encoding="UTF-8"?>
<xsl:stylesheet
    version="1.0"
    xmlns:xsl="http://www.w3.org/1999/XSL/Transform"
    xmlns:sitemap="http://www.sitemaps.org/schemas/sitemap/0.9"
    exclude-result-prefixes="sitemap">
  <xsl:output method="html" version="1.0" encoding="UTF-8" indent="yes"/>

  <xsl:template match="/">
    <xsl:variable name="hasLastmod" select="count(sitemap:urlset/sitemap:url/sitemap:lastmod) &gt; 0"/>
    <html lang="en">
      <head>
        <meta charset="UTF-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title>XML Sitemap — FastAPI Startkit</title>
        <link rel="icon" type="image/svg+xml" href="/favicon.svg"/>
        <style>
          :root {
            --bg: #fbfaf7;
            --bg-alt: #f3efe7;
            --card: #ffffff;
            --ink: #111110;
            --ink-soft: #45423c;
            --muted: #6b665d;
            --line-soft: #d9d4c9;
            --accent: #ee6633;
            --accent-ink: #b4461b;
            --accent-soft: rgba(238, 102, 51, 0.14);
            --sans: "Instrument Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
            --mono: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
          }
          @media (prefers-color-scheme: dark) {
            :root {
              --bg: #121110;
              --bg-alt: #1a1917;
              --card: #1c1b19;
              --ink: #f3efe7;
              --ink-soft: #cdc7bb;
              --muted: #a49d91;
              --line-soft: #3a3733;
              --accent: #ee6633;
              --accent-ink: #ff8a5c;
              --accent-soft: rgba(238, 102, 51, 0.18);
            }
          }
          * {
            box-sizing: border-box;
          }
          body {
            margin: 0;
            background: var(--bg);
            color: var(--ink);
            font-family: var(--sans);
            line-height: 1.6;
            -webkit-font-smoothing: antialiased;
          }
          main {
            max-width: 960px;
            margin: 0 auto;
            padding: 40px 24px 64px;
          }
          header {
            margin-bottom: 28px;
          }
          .eyebrow {
            display: inline-block;
            font-family: var(--mono);
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            color: var(--accent-ink);
            background: var(--accent-soft);
            padding: 3px 10px;
            border-radius: 999px;
            text-decoration: none;
          }
          .eyebrow:hover {
            text-decoration: underline;
          }
          h1 {
            margin: 12px 0 8px;
            font-size: 32px;
            font-weight: 700;
            letter-spacing: -0.02em;
            line-height: 1.2;
          }
          .summary {
            margin: 0;
            color: var(--ink-soft);
            font-size: 15px;
          }
          .summary strong {
            color: var(--ink);
            font-weight: 600;
          }
          .card {
            background: var(--card);
            border: 1px solid var(--line-soft);
            border-radius: 10px;
            overflow: hidden;
          }
          table {
            width: 100%;
            border-collapse: collapse;
            font-size: 14px;
          }
          thead {
            background: var(--bg-alt);
            border-bottom: 1px solid var(--line-soft);
          }
          th {
            text-align: left;
            padding: 12px 16px;
            font-size: 12px;
            font-weight: 600;
            letter-spacing: 0.04em;
            text-transform: uppercase;
            color: var(--muted);
          }
          td {
            padding: 11px 16px;
            border-top: 1px solid var(--line-soft);
            vertical-align: top;
          }
          tbody tr:first-child td {
            border-top: none;
          }
          tbody tr:hover {
            background: var(--bg-alt);
          }
          td.url {
            font-family: var(--mono);
            font-size: 13px;
            word-break: break-all;
          }
          td.url a {
            color: var(--accent-ink);
            text-decoration: none;
          }
          td.url a:hover {
            text-decoration: underline;
          }
          td.lastmod {
            white-space: nowrap;
            font-family: var(--mono);
            font-size: 12.5px;
            color: var(--muted);
            width: 1%;
          }
          footer {
            margin-top: 20px;
            font-size: 13px;
            color: var(--muted);
          }
          footer a {
            color: var(--accent-ink);
            text-decoration: none;
          }
          footer a:hover {
            text-decoration: underline;
          }
          @media (max-width: 640px) {
            main {
              padding: 24px 16px 48px;
            }
            h1 {
              font-size: 26px;
            }
            th, td {
              padding: 10px 12px;
            }
          }
        </style>
      </head>
      <body>
        <main>
          <header>
            <a class="eyebrow" href="/">FastAPI Startkit</a>
            <h1>XML Sitemap</h1>
            <p class="summary">
              This sitemap contains
              <strong><xsl:value-of select="count(sitemap:urlset/sitemap:url)"/></strong>
              URLs indexed for search engines.
            </p>
          </header>

          <div class="card">
            <table>
              <thead>
                <tr>
                  <th>URL</th>
                  <xsl:if test="$hasLastmod">
                    <th>Last Modified</th>
                  </xsl:if>
                </tr>
              </thead>
              <tbody>
                <xsl:for-each select="sitemap:urlset/sitemap:url">
                  <xsl:sort select="sitemap:loc"/>
                  <tr>
                    <td class="url">
                      <a href="{sitemap:loc}">
                        <xsl:value-of select="sitemap:loc"/>
                      </a>
                    </td>
                    <xsl:if test="$hasLastmod">
                      <td class="lastmod">
                        <xsl:choose>
                          <xsl:when test="sitemap:lastmod">
                            <xsl:value-of select="substring(sitemap:lastmod, 1, 10)"/>
                            <xsl:if test="string-length(sitemap:lastmod) &gt;= 16">
                              <xsl:text> </xsl:text>
                              <xsl:value-of select="substring(sitemap:lastmod, 12, 5)"/>
                              <xsl:text> UTC</xsl:text>
                            </xsl:if>
                          </xsl:when>
                          <xsl:otherwise>—</xsl:otherwise>
                        </xsl:choose>
                      </td>
                    </xsl:if>
                  </tr>
                </xsl:for-each>
              </tbody>
            </table>
          </div>

          <footer>
            Generated for <a href="https://fastapi-startkit.github.io/">FastAPI Startkit</a> documentation.
          </footer>
        </main>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
