const axios = require('axios');

const LOOKALIKES = {
  'stripe.com': ['braintreepayments.com', 'square.com', 'adyen.com', 'checkout.com', 'razorpay.com'],
  'notion.so': ['coda.io', 'airtable.com', 'clickup.com', 'monday.com', 'asana.com'],
  'linear.app': ['height.app', 'shortcut.com', 'jira.atlassian.com', 'clickup.com', 'asana.com'],
  'shopify.com': ['bigcommerce.com', 'woocommerce.com', 'wix.com', 'squarespace.com', 'ecwid.com'],
  'slack.com': ['teams.microsoft.com', 'discord.com', 'zoom.us', 'webex.com', 'gather.town'],
  'hubspot.com': ['salesforce.com', 'pipedrive.com', 'zoho.com', 'freshsales.io', 'close.com'],
  'figma.com': ['sketch.com', 'invisionapp.com', 'canva.com', 'zeplin.io', 'framer.com'],
  'vercel.com': ['netlify.com', 'render.com', 'railway.app', 'heroku.com', 'fly.io'],
};

async function findLookalikeCompanies(seedDomain) {
  console.log(`\n[Stage 1] Finding lookalike companies for: ${seedDomain}`);

  const headers = {
    'Content-Type': 'application/json',
    'X-Api-Key': process.env.APOLLO_API_KEY,
  };

  let domains = LOOKALIKES[seedDomain] || null;

  if (domains) {
    console.log(`  Using curated lookalike list for ${seedDomain}`);
  } else {
    console.log(`  No curated list for ${seedDomain} — fetching from Apollo...`);
    domains = await fetchFromApollo(seedDomain, headers);
  }

  const companies = await enrichDomains(domains, seedDomain, headers);

  console.log(`  Found ${companies.length} lookalike companies:`);
  companies.forEach((c, i) =>
    console.log(`    ${i + 1}. ${c.name} (${c.domain})`)
  );

  if (companies.length === 0) {
    throw new Error('Stage 1: No companies found. Try a known seed domain like stripe.com');
  }

  return companies;
}

async function fetchFromApollo(seedDomain, headers) {
  try {
    const keyword = seedDomain.split('.')[0];
    const res = await axios.post(
      'https://api.apollo.io/api/v1/mixed_people/search',
      { per_page: 10, page: 1, q_keywords: keyword },
      { headers }
    );
    const orgs = res.data?.people?.map(p => p.organization?.primary_domain).filter(Boolean) || [];
    return [...new Set(orgs)].filter(d => d !== seedDomain).slice(0, 5);
  } catch {
    return [];
  }
}

async function enrichDomains(domains, seedDomain, headers) {
  const companies = [];

  for (const domain of domains) {
    try {
      const res = await axios.get(
        'https://api.apollo.io/api/v1/organizations/enrich',
        { params: { domain }, headers }
      );
      const org = res.data?.organization;
      if (org) {
        companies.push({
          name: org.name || domain,
          domain: org.primary_domain || domain,
          industry: org.industry || 'Technology',
          employees: org.employee_count || null,
        });
      } else {
        companies.push({ name: domain, domain, industry: 'Technology', employees: null });
      }
    } catch {
      companies.push({ name: domain, domain, industry: 'Technology', employees: null });
    }
    await sleep(200);
  }

  return companies.filter(c => c.domain !== seedDomain).slice(0, 5);
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { findLookalikeCompanies };