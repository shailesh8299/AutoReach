const axios = require('axios');

async function resolveEmails(contacts) {
  console.log(`\n[Stage 3] Resolving work emails for ${contacts.length} contacts via Prospeo...`);

  const headers = {
    'Content-Type': 'application/json',
    'X-KEY': process.env.PROSPEO_API_KEY,
  };

  const enriched = [];

  for (const contact of contacts) {
    let email = null;

    try {
      const data = {};

      if (contact.linkedinUrl) {
        data.linkedin_url = contact.linkedinUrl;
      } else {
        const nameParts = contact.name.split(' ');
        data.first_name = contact.firstName || nameParts[0];
        data.last_name = nameParts.slice(1).join(' ') || '';
        data.company_website = contact.domain;
        data.full_name = contact.name;
      }

      const res = await axios.post(
        'https://api.prospeo.io/enrich-person',
        { only_verified_email: false, data },
        { headers }
      );

      if (!res.data?.error && res.data?.person?.email?.email) {
        email = res.data.person.email.email;
      }

      if (email) {
        console.log(`  ✓ ${contact.name} (${contact.companyName}) → ${email}`);
        enriched.push({ ...contact, email });
      } else {
        console.log(`  ✗ ${contact.name} → no email found`);
      }
    } catch (err) {
      const status = err.response?.status;
      const code = err.response?.data?.error_code;
      console.log(`  ✗ ${contact.name} → ${code || status || err.message}`);
    }

    await sleep(600);
  }

  console.log(`\n  Emails resolved: ${enriched.length} / ${contacts.length}`);

  if (enriched.length === 0) {
    throw new Error('Stage 3: Could not resolve any emails. Check your Prospeo credits.');
  }

  return enriched;
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { resolveEmails };