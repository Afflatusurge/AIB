---
title: "Deploy an After-Hours AI Phone Receptionist That Qualifies Leads and Books Appointments"
tagline: "Local service businesses use ElevenLabs Conversational AI with calendar webhooks to answer missed calls, answer FAQs, and book slots automatically."
department: "support"
jobSlug: "automate-customer-support"
readiness: "needs_setup"
teamSize: "smb"
tools: ["elevenlabs", "openai"]
impactMetric: "Zero missed after-hours calls & instant booking"
estimatedMonthlyCost: "$25–$99/mo"
setupTime: "2–3 hours"
before:
  summary: "Missed evening and weekend calls go to voicemail—where most prospective service customers hang up and call the next business on Google Maps."
  timeOrCost: "Lost bookings + $250–$600/mo answering service"
  steps:
    - "Customer calls after 6 PM or while staff are on a job"
    - "Call drops to generic voicemail; caller rarely leaves a message"
    - "Staff play phone tag the next morning after the lead has booked elsewhere"
after:
  summary: "A low-latency voice agent answers on the second ring, discloses it is an AI assistant, checks live calendar slots via webhook, and texts a confirmation."
  timeOrCost: "~$0.10–$0.20 per minute of actual calls"
  steps:
    - label: "Answer & disclose clearly"
      detail: "Greet caller naturally, state it is the business's AI scheduling assistant, and ask how it can help."
      tool: "elevenlabs"
    - label: "Check availability via webhook"
      detail: "Query Cal.com / Google Calendar slots and confirm service area & basic intake questions."
      tool: "openai"
    - label: "Book & notify owner"
      detail: "Create calendar booking, send SMS confirmation, and forward emergencies directly to the on-call mobile."
      tool: "elevenlabs"
caveats:
  - "Always disclose upfront that the caller is speaking with an AI assistant and offer an immediate 'press 0 / leave a message for the owner' fallback."
  - "Test noisy background environments (callers driving or on speakerphone) and spell-back confirmation for email addresses and phone numbers."
  - "Keep the agent strictly scoped to FAQs + appointment booking—never let a voice agent quote binding custom construction or medical estimates."
promptTitle: "Service Business Voice Receptionist Instructions"
promptTemplate: |
  Role: You are the polite, concise phone scheduling assistant for [Business Name] in [City / Service Area].

  Opening line: "Hi, thanks for calling [Business Name]. I'm the automated scheduling assistant—I can check open appointment times or take a message for the team. How can I help today?"

  Strict Rules:
  1. Keep every spoken turn under 2 short sentences so callers are never talked over.
  2. Verify the caller's ZIP code is within [List of ZIP codes] before offering slots.
  3. Use the `check_calendar` tool to offer 2 concrete open slots; confirm name, callback number (read digits back), and brief job description.
  4. Never invent prices outside the approved list: [Standard Service Call: $X]. For custom quotes or emergencies, immediately trigger `transfer_or_alert_owner`.
sourceName: "ElevenLabs Conversational AI Documentation"
sourceUrl: "https://elevenlabs.io/blog"
sourceType: "official_docs"
publishedAt: "2026-11-29"
featured: false
videoHook: "Local businesses lose thousands to missed voicemails—an AI receptionist can answer and book in 60 seconds."
---

## What They Built

For dental clinics, HVAC contractors, salons, and boutique agencies, missed calls after business hours are the single biggest leak in lead conversion. Using **ElevenLabs Conversational AI** connected to a Twilio phone number and a calendar webhook, small businesses now deploy a natural-sounding, sub-second-latency voice receptionist that handles routine scheduling, hours, and service-area checks 24/7.

## Measured Reality

Unlike rigid press-1 phone trees that callers abandon, modern voice agents handle interruptions cleanly and integrate directly with booking calendars. At roughly \$0.10–\$0.20 per active call minute, a small shop handling 200 minutes of after-hours calls per month pays far less than a traditional live call-answering retainer while capturing bookings immediately.

## Implementation Checklist

1. Map the 8 most common caller questions (hours, location, service area, cancellation policy, standard call-out fee).
2. Configure calendar webhook tools for `check_availability` and `book_appointment` with hard guardrails on lead time.
3. Run 10 adversarial test calls from a noisy room (interrupting mid-sentence, mumbling a phone number, asking for an out-of-scope discount) before forwarding your real line.
