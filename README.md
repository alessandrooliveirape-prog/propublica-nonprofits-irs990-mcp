# US Nonprofits & Foundations IRS Form 990 Intelligence (MCP Ready)

Extract structured intelligence on **US tax-exempt nonprofits, charities, hospitals, universities, and private foundations** from the **ProPublica Nonprofit Explorer (IRS Form 990) API v2** — including EIN, official organization name, IRS 501(c) subsection, NTEE sector code, city, state, and direct IRS 990 filing profile link.

Fast, keyless, zero-proxy, and **MCP-ready** for grant prospectors, B2B sales to nonprofits/healthcare/education, donor research, and AI agents.

## Why use this Actor?

- **Official IRS 990 Index**: Queries ProPublica Nonprofit Explorer API v2 directly across 1.8M+ US tax-exempt entities with zero proxy overhead.
- **Precision Sector Filters**: Filter by `searchQuery`, `state`, IRS `subsectionCode` (`501(c)(3)`, `501(c)(4)`, `501(c)(6)`), and `nteeCategory` (Health, Education, Environment, Arts, etc.).
- **MCP & Automation Ready**: Connect directly to Claude, ChatGPT (`https://mcp.apify.com`), n8n, Make, Zapier, or Clay.

## Input Parameters

| Field | Type | Default | Description |
| --- | --- | --- | --- |
| `searchQuery` | string | `"foundation"` | Keyword matching nonprofit name or city |
| `state` | string | `""` | Optional 2-letter US state code (`CA`, `NY`, `TX`, `DC`) |
| `subsectionCode` | string | `ALL` | `ALL`, `3` (`501(c)(3)`), `4` (`501(c)(4)`), or `6` (`501(c)(6)`) |
| `nteeCategory` | string | `ALL` | Optional NTEE sector (`1` through `10`) |
| `maxItems` | integer | `50` | Maximum nonprofit records to return (`1` to `2500`) |

## Sample Output

```json
{
  "ein": "94-1634554",
  "organizationName": "Oroville Hospital",
  "subsectionCode": "501(c)(3)",
  "nteeCode": "E220",
  "city": "Oroville",
  "state": "CA",
  "location": "Oroville, CA",
  "relevanceScore": 48.77,
  "propublicaUrl": "https://projects.propublica.org/nonprofits/organizations/941634554",
  "scrapedAt": "2026-12-17T08:30:00.000Z"
}
```

## Pricing & Data Source

Uses **Pay-Per-Event (PPE)** billing so you only pay for the exact nonprofit records delivered (`apify-default-dataset-item`). Data is retrieved live from the public **ProPublica Nonprofit Explorer API v2** (IRS Form 990 public data). This Actor is an independent tool and is not affiliated with ProPublica or the IRS.
