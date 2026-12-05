---
title: "Parse Messy Supplier PDF Invoices Into Clean Bookkeeping CSVs With Mistral OCR"
tagline: "Convert multi-page supplier PDFs and scanned receipts into validated JSON/CSV rows ready for QuickBooks, Xero, or a bookkeeper's review."
department: "finance"
jobSlug: "automate-finance-and-contract-review"
readiness: "needs_setup"
teamSize: "small_team"
tools: ["mistral-ai", "openai"]
impactMetric: "Monthly invoice entry cut by ~75%"
estimatedMonthlyCost: "$5–$20/mo (API)"
setupTime: "1 hour"
before:
  summary: "Download 40–100 supplier PDFs from email every month and manually re-type dates, line items, tax amounts, and vendor names into spreadsheets."
  timeOrCost: "4–6 hours/month of tedious data entry"
  steps:
    - "Open each PDF invoice from email attachments one by one"
    - "Copy invoice number, date, subtotal, tax, and total into accounting sheet"
    - "Hunt down typos during month-end bank reconciliation"
after:
  summary: "Run PDFs through Mistral OCR for clean table extraction, validate arithmetic automatically (`subtotal + tax === total`), and flag any mismatch for human review."
  timeOrCost: "~45 minutes review & <$0.01 per invoice"
  steps:
    - label: "Extract layout-accurate tables"
      detail: "Convert scanned or multi-column supplier PDFs into structured Markdown preserving line-item tables."
      tool: "mistral-ai"
    - label: "Normalize to accounting schema"
      detail: "Map vendor, invoice ID, currency, tax, and expense category into strict JSON/CSV columns."
      tool: "openai"
    - label: "Run deterministic math check"
      detail: "A plain code check verifies line totals + tax match the grand total; mismatches are flagged red."
caveats:
  - "Never rely on an LLM alone to check arithmetic—always run a deterministic Python/JS assertion (`Math.abs(subtotal + tax - total) < 0.02`) to catch OCR misreads."
  - "Multi-currency invoices and credit memos (negative totals) need explicit schema fields so signs are never flipped."
  - "Keep original PDF filenames linked in the CSV row for clean tax audit trails."
promptTitle: "Strict Invoice JSON Extraction Prompt"
promptTemplate: |
  Extract accounting fields from the OCR Markdown of this supplier invoice.
  Return ONLY valid JSON matching this schema:
  {
    "vendor_name": "string",
    "invoice_number": "string",
    "invoice_date": "YYYY-MM-DD",
    "due_date": "YYYY-MM-DD | null",
    "currency": "USD | EUR | GBP | ...",
    "subtotal": number,
    "tax_amount": number,
    "total_amount": number,
    "is_credit_memo": boolean,
    "suggested_category": "[Software | Contractors | Travel | Supplies | Marketing | Other]",
    "confidence_notes": "flag any blurred digits or missing fields"
  }

  Rule: Never invent missing numbers—use null and explain in confidence_notes.
sourceName: "Mistral OCR API Documentation"
sourceUrl: "https://mistral.ai/news"
sourceType: "official_docs"
publishedAt: "2026-12-03"
featured: true
media:
  - type: "image"
    src: "/media/use-cases/extract-supplier-invoices-to-accounting-csv-mistral/pipeline-flow.svg"
    alt: "Accounting pipeline diagram showing Supplier PDFs flowing through Mistral OCR, deterministic code math verification, and into bookkeeper-ready CSV output"
    caption: "Verifiable OCR pipeline: deterministic arithmetic assertions catch OCR misreads before accounting import."
videoHook: "Stop hand-typing supplier PDFs into spreadsheets—OCR + a 10-line math check handles 90% of month-end entry."
---

## What They Built

Small agencies, e-commerce sellers, and studios receive dozens of differently formatted supplier PDFs each month. Traditional template-based OCR breaks every time a vendor tweaks their invoice layout. Combining **Mistral OCR** (which preserves multi-column tables accurately) with a structured JSON parser and a **deterministic code arithmetic check** turns a folder of messy PDFs into a clean, bookkeeper-ready CSV in minutes.

## Measured Reality

At roughly \$1 per 1,000 OCR pages plus pennies for JSON mapping, the workflow costs under \$10/month for most small businesses. The critical reliability step is the plain-code validation rule: if `subtotal + tax !== total`, the row is flagged for human inspection automatically instead of silently corrupting books.

## Implementation Checklist

1. Drop monthly supplier PDFs into one dated folder (`invoices/2026-11/`).
2. Run OCR extraction + JSON normalization, keeping the original PDF filename in column A for auditability.
3. Enforce a deterministic math assertion in code and manually review every flagged row before importing into Xero or QuickBooks.
