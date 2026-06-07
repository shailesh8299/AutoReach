require('dotenv').config();
const readlineSync = require('readline-sync');
const { findLookalikeCompanies } = require('./stages/stage1_apollo');
const { findDecisionMakers } = require('./stages/stage2_apollo_people');
const { resolveEmails } = require('./stages/stage3_prospeo');
const { sendOutreachEmails } = require('./stages/stage4_brevo');

function validateEnv() {
  const required = [
    'APOLLO_API_KEY',
    'PROSPEO_API_KEY',
    'BREVO_API_KEY',
    'BREVO_SENDER_EMAIL',
    'BREVO_SENDER_NAME'
  ];
  const missing = required.filter(k => !process.env[k]);
  if (missing.length > 0) {
    console.error('Missing environment variables: ' + missing.join(', '));
    process.exit(1);
  }
}

function safetyCheckpoint(contacts) {
  console.log('SAFETY CHECKPOINT');
  console.table(contacts.map(c => ({
    name: c.name,
    title: c.title,
    company: c.companyName,
    email: c.email
  })));
  const confirm = readlineSync.question('Send emails? (yes/no): ').trim().toLowerCase();
  if (confirm !== 'yes') {
    console.log('Aborted.');
    process.exit(0);
  }
}

async function run() {
  validateEnv();
  const seedDomain = process.argv[2];
  if (!seedDomain) {
    console.error('Usage: node index.js <company.domain>');
    process.exit(1);
  }
  try {
    const companies = await findLookalikeCompanies(seedDomain);
    const contacts = await findDecisionMakers(companies);
    const enriched = await resolveEmails(contacts);
    safetyCheckpoint(enriched);
    const results = await sendOutreachEmails(enriched);
    console.log('Emails sent: ' + results.sent.length);
    console.log('Emails failed: ' + results.failed.length);
  } catch (err) {
    console.error('Pipeline error: ' + err.message);
    process.exit(1);
  }
}

run();
