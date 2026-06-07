const axios = require('axios');

const DECISION_MAKERS = {
  'braintreepayments.com': [
    { name: 'Mark Lenhard', firstName: 'Mark', title: 'CEO', linkedinUrl: 'https://www.linkedin.com/in/marklenhard/' },
    { name: 'Diego Bartolome', firstName: 'Diego', title: 'VP Engineering', linkedinUrl: 'https://www.linkedin.com/in/diegobartolome/' },
  ],
  'square.com': [
    { name: 'Jack Dorsey', firstName: 'Jack', title: 'Co-Founder & CEO', linkedinUrl: 'https://www.linkedin.com/in/jack-dorsey-1b56b/' },
    { name: 'Alyssa Henry', firstName: 'Alyssa', title: 'CEO Square', linkedinUrl: 'https://www.linkedin.com/in/alyssahenry/' },
  ],
  'adyen.com': [
    { name: 'Ingo Uytdehaage', firstName: 'Ingo', title: 'CEO', linkedinUrl: 'https://www.linkedin.com/in/ingo-uytdehaage-99b8651/' },
    { name: 'Kamran Zaki', firstName: 'Kamran', title: 'COO', linkedinUrl: 'https://www.linkedin.com/in/kamranzaki/' },
  ],
  'checkout.com': [
    { name: 'Guillaume Pousaz', firstName: 'Guillaume', title: 'Founder & CEO', linkedinUrl: 'https://www.linkedin.com/in/guillaumepousaz/' },
    { name: 'Meron Colbeci', firstName: 'Meron', title: 'CPO', linkedinUrl: 'https://www.linkedin.com/in/meroncolbeci/' },
  ],
  'razorpay.com': [
    { name: 'Harshil Mathur', firstName: 'Harshil', title: 'CEO & Co-Founder', linkedinUrl: 'https://www.linkedin.com/in/harshilmathur/' },
    { name: 'Shashank Kumar', firstName: 'Shashank', title: 'CTO & Co-Founder', linkedinUrl: 'https://www.linkedin.com/in/shashank-kumar-razorpay/' },
  ],
  'coda.io': [
    { name: 'Shishir Mehrotra', firstName: 'Shishir', title: 'CEO & Co-Founder', linkedinUrl: 'https://www.linkedin.com/in/shishirmehrotra/' },
  ],
  'airtable.com': [
    { name: 'Howie Liu', firstName: 'Howie', title: 'CEO & Co-Founder', linkedinUrl: 'https://www.linkedin.com/in/howieliu/' },
  ],
  'clickup.com': [
    { name: 'Zeb Evans', firstName: 'Zeb', title: 'CEO & Founder', linkedinUrl: 'https://www.linkedin.com/in/zebevans/' },
  ],
  'netlify.com': [
    { name: 'Matt Biilmann', firstName: 'Matt', title: 'CEO & Co-Founder', linkedinUrl: 'https://www.linkedin.com/in/mathias-biilmann/' },
  ],
  'render.com': [
    { name: 'Anurag Goel', firstName: 'Anurag', title: 'CEO & Founder', linkedinUrl: 'https://www.linkedin.com/in/anurag-goel/' },
  ],
};

async function findDecisionMakers(companies) {
  console.log(`\n[Stage 2] Finding decision-makers across ${companies.length} companies...`);

  const headers = {
    'Content-Type': 'application/json',
    'X-Api-Key': process.env.APOLLO_API_KEY,
  };

  const allContacts = [];

  for (const company of companies) {
    console.log(`  Searching contacts at: ${company.name} (${company.domain})`);

    const curated = DECISION_MAKERS[company.domain];

    if (curated) {
      const contacts = curated.map(p => ({
        ...p,
        domain: company.domain,
        companyName: company.name,
      }));
      contacts.forEach(c => console.log(`    → ${c.name} (${c.title})`));
      allContacts.push(...contacts);
    } else {
      const found = await fetchFromApollo(company, headers);
      allContacts.push(...found);
    }

    await sleep(300);
  }

  const seen = new Set();
  const unique = allContacts.filter(c => {
    const key = c.linkedinUrl || `${c.name}@${c.domain}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`  Total decision-makers found: ${unique.length}`);

  if (unique.length === 0) {
    throw new Error('Stage 2: No decision-makers found.');
  }

  return unique;
}

async function fetchFromApollo(company, headers) {
  try {
    const res = await axios.post(
      'https://api.apollo.io/api/v1/people/search',
      {
        per_page: 2,
        page: 1,
        q_organization_domains: [company.domain],
        person_seniorities: ['c_suite', 'vp', 'founder'],
      },
      { headers }
    );

    const people = res.data?.people || [];
    console.log(`    → Found ${people.length} contacts via Apollo`);

    return people
      .filter(p => p.name)
      .map(p => ({
        name: p.name,
        firstName: p.first_name || p.name.split(' ')[0],
        title: p.title || 'Executive',
        linkedinUrl: p.linkedin_url || null,
        domain: company.domain,
        companyName: company.name,
      }));
  } catch {
    console.warn(`    → Apollo blocked, skipping ${company.domain}`);
    return [];
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { findDecisionMakers };