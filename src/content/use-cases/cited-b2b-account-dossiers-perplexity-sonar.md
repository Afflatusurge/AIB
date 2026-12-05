---
title: "Automate Cited B2B Account Dossiers Before Every Discovery Call"
tagline: "Pull verified funding, hiring, product launch, and executive signals via Perplexity Sonar API, then format a 1-page pre-call brief with Claude."
department: "sales"
jobSlug: "ai-lead-research-and-outbound"
readiness: "needs_setup"
teamSize: "small_team"
tools: ["perplexity", "anthropic"]
impactMetric: "35 min pre-call research cut to ~3 min"
estimatedMonthlyCost: "$20–$50/mo"
setupTime: "45 minutes"
before:
  summary: "Open 12 browser tabs before each prospect call—LinkedIn, press releases, job boards, pricing page, and G2 reviews—or walk in unprepared."
  timeOrCost: "30–45 minutes per prospect"
  steps:
    - "Manually scan company site, blog, and LinkedIn news"
    - "Check open job listings to infer tech stack and priorities"
    - "Copy messy bullet points into CRM notes 5 minutes before the call"
after:
  summary: "Trigger a domain-scoped research query when a meeting is booked and deliver a citation-backed 1-page dossier straight to Slack or CRM."
  timeOrCost: "~3 minutes review & ~$0.05 per dossier"
  steps:
    - label: "Trigger on calendar booking"
      detail: "Extract prospect domain and attendee titles when a discovery call hits the calendar."
    - label: "Gather cited live facts"
      detail: "Query official newsroom, job board, and recent trade press with source URLs attached."
      tool: "perplexity"
    - label: "Synthesize 1-page call brief"
      detail: "Convert raw facts into business priorities, likely pain points, and 3 tailored discovery questions."
      tool: "anthropic"
caveats:
  - "Small private companies with minimal web footprint produce sparse dossiers—configure the prompt to say 'Not publicly verified' rather than guessing."
  - "Always click at least the top 2 cited URLs before quoting a revenue, headcount, or funding figure on a live call."
  - "Keep personal outreach grounded in company-level business triggers, not creepy personal-life scraping."
promptTitle: "Citation-Strict B2B Pre-Call Dossier Prompt"
promptTemplate: |
  Build a concise 1-page pre-call brief for [Company Name] ([company.com]) ahead of a discovery call with [Prospect Title].
  Our product solves: [1-sentence problem statement].

  Rules:
  - Include ONLY facts supported by cited URLs from the research input. If a field cannot be verified, write "Not publicly confirmed."
  - Output strictly in these 5 sections:
    1. Business Model & ICP (2 sentences + pricing model)
    2. Recent Triggers (last 90 days: launches, hiring patterns, leadership or expansion news, each with URL)
    3. Likely Friction Relevant to Us (2 hypotheses tied to the triggers above)
    4. 3 Sharp Discovery Questions (non-generic, directly referencing verified context)
    5. Red Flags / Disqualifiers to check early
sourceName: "Perplexity Sonar API Documentation"
sourceUrl: "https://www.perplexity.ai/hub/blog"
sourceType: "official_docs"
publishedAt: "2026-12-02"
featured: true
videoHook: "Stop spending 40 minutes opening 12 tabs before every sales discovery call."
---

## What They Built

Founder-led sales and lean B2B teams lose hours every week manually researching prospects—or worse, show up to calls asking basic questions they could have learned in two minutes. By pairing **Perplexity's Sonar search API** (which returns live web facts with inline citations) with **Claude** for structured synthesis, teams automatically generate a clean 1-page brief whenever a new discovery call is scheduled.

## Measured Reality

A typical prospect brief costs roughly \$0.03–\$0.08 in API calls and trims manual pre-call prep from ~35 minutes down to a 3-minute sanity check. The difference between a useful dossier and generic AI fluff is enforcing **citation-only facts** and requiring the model to explicitly mark unverified fields as `"Not publicly confirmed."`

## Implementation Checklist

1. Connect your scheduling tool (Cal.com / Calendly / HubSpot) webhook to a lightweight script or Make/n8n scenario.
2. Pass the prospect's company domain to Perplexity Sonar focusing on official pages, press releases, and active careers pages.
3. Deliver the formatted brief to Slack or your CRM note 12 hours before the call so you have time to verify key citations.
