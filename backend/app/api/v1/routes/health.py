"""Health check, SEO landing page, robots.txt, and sitemap.xml endpoints."""

from fastapi import APIRouter
from fastapi.responses import HTMLResponse, PlainTextResponse, Response
from pydantic import BaseModel

router = APIRouter()

_SITE_URL = "https://web-companion-api.onrender.com"
_REPO_URL = "https://github.com/ayushkushwaha020/Web-companion"

_LANDING_HTML = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>OverlayAgent — Screen-Aware AI Browser Agent Extension</title>
  <meta name="description" content="OverlayAgent is a Chrome side-panel AI agent that reads screen context, fills e-commerce forms, drafts emails, and automates web tasks using Gemini." />
  <meta name="robots" content="index, follow" />
  <meta name="theme-color" content="#0f172a" />
  <link rel="canonical" href="{_SITE_URL}/" />

  <meta property="og:type" content="website" />
  <meta property="og:site_name" content="OverlayAgent" />
  <meta property="og:title" content="OverlayAgent — Screen-Aware AI Browser Agent Extension" />
  <meta property="og:description" content="Automate form filling, product listings, email drafting, and cross-tab AI prompt transfers directly inside Chrome." />
  <meta property="og:url" content="{_SITE_URL}/" />

  <meta name="twitter:card" content="summary" />
  <meta name="twitter:title" content="OverlayAgent — Screen-Aware AI Browser Agent Extension" />
  <meta name="twitter:description" content="Automate form filling, product listings, email drafting, and cross-tab AI prompt transfers directly inside Chrome." />

  <script type="application/ld+json">
  {{
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": "OverlayAgent",
    "applicationCategory": "BrowserApplication",
    "operatingSystem": "Chrome",
    "description": "Screen-aware AI browser agent overlay that reads active tab context and automates web tasks via natural language.",
    "url": "{_SITE_URL}/",
    "codeRepository": "{_REPO_URL}",
    "offers": {{
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "USD"
    }}
  }}
  </script>

  <style>
    :root {{ color-scheme: dark; --bg: #0f172a; --surface: #1e293b; --border: #334155; --text: #f1f5f9; --muted: #94a3b8; --primary: #6366f1; }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{ font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }}
    .wrap {{ max-width: 880px; margin: 0 auto; padding: 36px 20px 64px; }}
    header {{ display: flex; justify-content: space-between; align-items: center; margin-bottom: 48px; }}
    .brand {{ font-weight: 700; font-size: 18px; letter-spacing: -0.02em; }}
    nav a {{ color: var(--muted); text-decoration: none; margin-left: 18px; font-size: 14px; }}
    nav a:hover {{ color: var(--text); }}
    h1 {{ font-size: clamp(28px, 5vw, 42px); line-height: 1.15; letter-spacing: -0.03em; margin-bottom: 16px; }}
    .lead {{ color: var(--muted); font-size: 17px; max-width: 640px; margin-bottom: 28px; }}
    .cta {{ display: inline-flex; gap: 12px; flex-wrap: wrap; margin-bottom: 48px; }}
    .btn {{ padding: 10px 18px; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 14px; }}
    .btn-primary {{ background: var(--primary); color: #fff; }}
    .btn-secondary {{ background: var(--surface); color: var(--text); border: 1px solid var(--border); }}
    .grid {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 16px; margin-bottom: 48px; }}
    .card {{ background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 18px; }}
    .card h2 {{ font-size: 16px; margin-bottom: 8px; }}
    .card p {{ font-size: 14px; color: var(--muted); }}
    footer {{ border-top: 1px solid var(--border); padding-top: 20px; color: var(--muted); font-size: 13px; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 12px; }}
    footer a {{ color: var(--muted); }}
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <span class="brand">OverlayAgent</span>
      <nav aria-label="Primary navigation">
        <a href="/docs">API Docs</a>
        <a href="/health">Health</a>
        <a href="{_REPO_URL}" rel="noopener noreferrer">GitHub</a>
      </nav>
    </header>

    <main>
      <h1>Screen-aware AI browser agent inside your Chrome side panel</h1>
      <p class="lead">
        OverlayAgent reads your active tab context and executes web tasks via natural language —
        auto-filling product listings, drafting human-sounding emails, and moving context between apps
        with human-in-the-loop confirmation.
      </p>

      <div class="cta">
        <a class="btn btn-primary" href="{_REPO_URL}" rel="noopener noreferrer">Get the Chrome Extension</a>
        <a class="btn btn-secondary" href="/docs">Explore FastAPI Docs</a>
      </div>

      <section class="grid" aria-label="Core capabilities">
        <article class="card">
          <h2>Smart Form Filling</h2>
          <p>Extracts page fields and product details from screenshots or DOM context and fills forms safely before you submit.</p>
        </article>
        <article class="card">
          <h2>Humanized Drafting</h2>
          <p>Writes natural emails, course applications, and product descriptions directly into Gmail or web editors.</p>
        </article>
        <article class="card">
          <h2>Token-Saving &amp; BYOK</h2>
          <p>Auto-skips screenshots on text tasks and lets every user connect their own free Google AI Studio key.</p>
        </article>
      </section>
    </main>

    <footer>
      <span>OverlayAgent API v0.1.0</span>
      <span><a href="/sitemap.xml">Sitemap</a> · <a href="/robots.txt">Robots</a></span>
    </footer>
  </div>
</body>
</html>
"""

_ROBOTS_TXT = f"""User-agent: *
Allow: /
Disallow: /api/

Sitemap: {_SITE_URL}/sitemap.xml
"""

_SITEMAP_XML = f"""<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>{_SITE_URL}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
  <url>
    <loc>{_SITE_URL}/docs</loc>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>
</urlset>
"""


class HealthResponse(BaseModel):
    status: str
    version: str


@router.get("/", response_class=HTMLResponse, include_in_schema=False)
async def landing() -> HTMLResponse:
    return HTMLResponse(content=_LANDING_HTML)


@router.get("/robots.txt", response_class=PlainTextResponse, include_in_schema=False)
async def robots_txt() -> PlainTextResponse:
    return PlainTextResponse(content=_ROBOTS_TXT)


@router.get("/sitemap.xml", include_in_schema=False)
async def sitemap_xml() -> Response:
    return Response(content=_SITEMAP_XML, media_type="application/xml")


@router.get("/health", response_model=HealthResponse, summary="API health check")
async def health() -> HealthResponse:
    return HealthResponse(status="ok", version="0.1.0")
