# Automated Outreach Pipeline

This project is a command-line utility that automates B2B cold outreach in four stages. It starts by taking a seed domain (e.g., `stripe.com`) and finding similar companies using Apollo.io, retrieves key decision-makers (C-suite, VPs, and founders) for each lookalike company, resolves their verified work email addresses using Prospeo's LinkedIn enrichment and email finder, and finally sends personalized, automated cold emails to the confirmed contacts using Brevo's transactional API after an interactive safety verification step.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the environment template and configure your API keys:
   ```bash
   cp .env.example .env
   ```

3. Run the pipeline:
   ```bash
   node index.js stripe.com
   ```
