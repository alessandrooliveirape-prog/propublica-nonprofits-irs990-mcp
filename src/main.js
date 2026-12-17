import { Actor, log } from 'apify';

const API_URL = 'https://projects.propublica.org/nonprofits/api/v2/search.json';

function cleanText(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace(/\s+/g, ' ').trim();
}

async function fetchJsonWithRetry(url, maxRetries = 3) {
    let lastError = null;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            const response = await fetch(url, {
                method: 'GET',
                headers: {
                    Accept: 'application/json',
                    'User-Agent': 'b2bdataforge-nonprofits-990-mcp/0.1 (+https://apify.com/b2bdataforge)',
                },
            });
            if (response.status === 429 || response.status >= 500) {
                const waitMs = 1000 * attempt * attempt;
                log.warning(`ProPublica API returned HTTP ${response.status}. Retrying in ${waitMs}ms (${attempt}/${maxRetries}).`);
                await new Promise((r) => setTimeout(r, waitMs));
                continue;
            }
            if (!response.ok) {
                const text = await response.text().catch(() => '');
                throw new Error(`ProPublica API HTTP ${response.status}: ${text.slice(0, 400)}`);
            }
            return await response.json();
        } catch (err) {
            lastError = err;
            if (attempt < maxRetries) {
                await new Promise((r) => setTimeout(r, 800 * attempt));
            }
        }
    }
    throw lastError || new Error('Failed to fetch from ProPublica Nonprofits API after retries.');
}

await Actor.init();

const startedAt = Date.now();
const input = (await Actor.getInput()) || {};

const searchQuery = cleanText(input.searchQuery) || 'foundation';
const stateCode = cleanText(input.state).toUpperCase();
const subsectionCode = cleanText(input.subsectionCode) || 'ALL';
const nteeCategory = cleanText(input.nteeCategory) || 'ALL';
const maxItems = Math.min(Math.max(Number(input.maxItems) || 50, 1), 2500);

log.info('Starting ProPublica IRS 990 Nonprofits extraction.', {
    searchQuery,
    state: stateCode || null,
    subsectionCode,
    nteeCategory,
    maxItems,
});

let page = 0;
let totalSaved = 0;
let totalResults = 0;
let requestsMade = 0;
const seenEins = new Set();

while (totalSaved < maxItems) {
    const params = new URLSearchParams();
    params.set('q', searchQuery);
    params.set('page', String(page));
    if (/^[A-Z]{2}$/.test(stateCode)) params.set('state[id]', stateCode);
    if (subsectionCode !== 'ALL' && /^\d+$/.test(subsectionCode)) params.set('c_code[id]', subsectionCode);
    if (nteeCategory !== 'ALL' && /^\d+$/.test(nteeCategory)) params.set('ntee[id]', nteeCategory);

    const requestUrl = `${API_URL}?${params.toString()}`;
    requestsMade += 1;

    const payload = await fetchJsonWithRetry(requestUrl);
    totalResults = Number(payload?.total_results || 0);
    const orgs = Array.isArray(payload?.organizations) ? payload.organizations : [];
    if (orgs.length === 0) break;

    const batch = [];
    for (const org of orgs) {
        if (totalSaved + batch.length >= maxItems) break;
        const einDigits = cleanText(org?.ein);
        const einFormatted = cleanText(org?.strein) || einDigits || 'N/A';
        if (!einDigits || seenEins.has(einDigits)) continue;
        seenEins.add(einDigits);

        const city = cleanText(org?.city) || 'Not specified';
        const state = cleanText(org?.state).toUpperCase() || 'N/A';
        const location = city !== 'Not specified' && state !== 'N/A'
            ? `${city}, ${state}`
            : (city !== 'Not specified' ? city : state);
        const subsec = org?.subseccd !== null && org?.subseccd !== undefined && org?.subseccd !== ''
            ? `501(c)(${org.subseccd})`
            : 'Unspecified';
        const scoreNum = Number.isFinite(Number(org?.score)) ? Math.round(Number(org.score) * 100) / 100 : 0;

        batch.push({
            ein: einFormatted,
            organizationName: cleanText(org?.name) || 'Unknown Organization',
            subsectionCode: subsec,
            nteeCode: cleanText(org?.ntee_code || org?.raw_ntee_code) || 'Unclassified',
            city,
            state,
            location,
            relevanceScore: scoreNum,
            propublicaUrl: `https://projects.propublica.org/nonprofits/organizations/${encodeURIComponent(einDigits)}`,
            einNumeric: einDigits,
            subName: cleanText(org?.sub_name) || null,
            scrapedAt: new Date().toISOString(),
        });
    }

    if (batch.length > 0) {
        await Actor.pushData(batch);
        totalSaved += batch.length;
    }

    const numPages = Number(payload?.num_pages || 0);
    page += 1;
    if (numPages > 0 && page >= numPages) break;
}

const metrics = {
    itemsSaved: totalSaved,
    totalMatchingOrganizations: totalResults,
    requestsMade,
    durationMs: Date.now() - startedAt,
    filtersApplied: {
        searchQuery,
        state: stateCode || null,
        subsectionCode,
        nteeCategory,
    },
};

await Actor.setValue('RUN_METRICS', metrics);
log.info('ProPublica IRS 990 Nonprofits extraction completed.', metrics);

await Actor.exit();
