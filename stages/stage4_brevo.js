const axios = require('axios');

async function sendOutreachEmails(contacts) {
  console.log(`\n[Stage 4] Sending outreach emails via Brevo to ${contacts.length} contacts...`);

  const results = { sent: [], failed: [] };

  for (const contact of contacts) {
    const emailBody = buildEmailBody(contact);

    try {
      const res = await axios.post(
        'https://api.brevo.com/v3/smtp/email',
        {
          sender: {
            name: process.env.BREVO_SENDER_NAME,
            email: process.env.BREVO_SENDER_EMAIL,
          },
          to: [{ email: contact.email, name: contact.name }],
          subject: emailBody.subject,
          htmlContent: emailBody.html,
          textContent: emailBody.text,
        },
        {
          headers: {
            'api-key': process.env.BREVO_API_KEY,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log(`  ✓ Sent to ${contact.name} <${contact.email}>`);
      results.sent.push({ ...contact, messageId: res.data?.messageId });
    } catch (err) {
      const status = err.response?.status;
      const msg = JSON.stringify(err.response?.data);
      console.warn(`  ✗ Failed to send to ${contact.email} (${status}): ${msg}`);
      results.failed.push({ ...contact, error: msg });
    }

    await sleep(300);
  }

  return results;
}

function buildEmailBody(contact) {
  const firstName = contact.firstName || contact.name.split(' ')[0];
  const company = contact.companyName;

  const subject = `Quick idea for ${company} — worth 2 minutes?`;

  const text = `Hi ${firstName},

I noticed ${company} is doing interesting work in the payments space and wanted to reach out directly.

I'm Shailesh — a developer focused on building automation and AI-powered tools that help teams move faster with less manual work.

I have a specific idea for ${company} that I think could meaningfully reduce time spent on repetitive outreach or data tasks.

Would you be open to a quick 15-minute call this week or next?

No pitch decks, no pressure — just a focused conversation.

Best,
${process.env.BREVO_SENDER_NAME}
${process.env.BREVO_SENDER_EMAIL}`;

  const html = `<!DOCTYPE html>
<html>
<body style="font-family:Arial,sans-serif;font-size:15px;color:#333;max-width:560px;margin:0 auto;padding:24px;">
  <p>Hi ${firstName},</p>
  <p>I noticed <strong>${company}</strong> is doing interesting work in the payments space and wanted to reach out directly.</p>
  <p>I'm Shailesh — a developer focused on building automation and AI-powered tools that help teams move faster with less manual work.</p>
  <p>I have a specific idea for <strong>${company}</strong> that I think could meaningfully reduce time spent on repetitive outreach or data tasks.</p>
  <p>Would you be open to a quick <strong>15-minute call</strong> this week or next?</p>
  <p>No pitch decks, no pressure — just a focused conversation.</p>
  <br>
  <p>Best,<br>
  <strong>${process.env.BREVO_SENDER_NAME}</strong><br>
  <a href="mailto:${process.env.BREVO_SENDER_EMAIL}">${process.env.BREVO_SENDER_EMAIL}</a>
  </p>
</body>
</html>`;

  return { subject, text, html };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { sendOutreachEmails };