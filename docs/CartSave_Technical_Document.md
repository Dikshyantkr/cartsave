# CartSave — Technical Document

> Kasparro Agentic Commerce Hackathon 2026 · Track 2 · Dikshyant Routray · Solo Participant

## 01 — System Architecture

CartSave is a three-layer system: a frontend widget injected into Shopify checkout, a lightweight Node.js backend that orchestrates API calls, and an LLM layer that handles conversation and blocker classification.

**Flow:** Shopify Checkout → JS Widget (hesitation detection) → Express Backend (Vercel serverless) → Groq + Llama 3.3 (blocker resolution)

**Components:**
- checkout-widget.js — Injected via Theme App Extension. Runs hesitation scoring, renders chat UI, sends buyer message and cart state to backend. Zero dependencies, vanilla JS only.
- Express Backend on Vercel — Single /api/analyze endpoint. Fetches cart context from Shopify Storefront API, builds LLM prompt, calls Groq, validates response, returns structured reply.
- Groq + Llama 3.3 70B — Classifies the buyer's blocker into one of five categories. Generates a specific, helpful response grounded in real cart data. Returns structured JSON.
- Shopify Storefront API — Read-only. Fetches product details, cart contents, shipping estimates, and store policies.

## 02 — Key Implementation Decisions

**Why Groq over OpenAI or Anthropic:** Genuinely free tier with no credit card required. Llama 3.3 70B is fast enough (under 1 second) and capable enough for this task. Sub-1-second inference is a product advantage — checkout recovery must feel instant.

**Why Theme App Extension over script tags:** Shopify's newer checkout does not allow arbitrary script tags. Theme App Extensions are the official 2025-2026 approach. This is production-grade, not a hack.

**Why Vercel:** Serverless functions on free tier are sufficient. No server management, instant deploys from GitHub, HTTPS out of the box. Single API route — serverless is a perfect fit.

**Why vanilla JS:** The widget runs inside Shopify's checkout page where we cannot assume any framework is loaded. Vanilla JS keeps the bundle under 8KB, loads instantly, zero dependency conflicts.

## 03 — The AI / Deterministic Boundary

**Deterministic (no AI):**
- Hesitation score calculation
- Widget trigger logic (score >= 50)
- Cart data fetching from Shopify
- Discount code application
- Response validation and fallback
- Widget show/hide logic

**AI (Groq + Llama 3.3):**
- Blocker classification
- Response generation
- Tone calibration
- Policy summarisation

> The AI never touches money, never applies discounts, and never modifies cart state. It only generates text. All consequential actions are handled by deterministic code with explicit merchant-configured rules.

## 04 — Data Flow

| Step | What happens | Who does it |
|------|-------------|-------------|
| 1. Page load | Widget loads silently. Hesitation scoring begins. No network calls. | JS Widget |
| 2. Score >= 50 | Widget opens chat panel with one focused question. | JS Widget (deterministic) |
| 3. Buyer sends message | Widget POSTs buyer_message, cart_token, shop_domain, signals to /api/analyze | JS Widget → Backend |
| 4. Cart context fetch | Backend calls Shopify Storefront API for cart items, totals, shipping, product details. | Backend → Shopify |
| 5. Prompt construction | Backend builds prompt: cart context + store policy + buyer message + classification task. | Backend |
| 6. LLM call | Backend sends to Groq. Returns JSON: blocker_type, response, confidence. | Backend → Groq |
| 7. Response validation | Backend validates JSON. If malformed or confidence < 0.6, returns safe fallback. | Backend (deterministic) |
| 8. Widget reply | Widget displays response. If price blocker and discounts enabled, applies code. | JS Widget |

## 05 — LLM Prompt Design

The prompt forces specific JSON output, prevents hallucination by grounding responses in cart data, and limits the LLM's role to classification and response generation only.

Key prompt rules:
- Respond ONLY with valid JSON, no markdown, no extra text
- Response must reference actual cart data, never make up specs
- Maximum 2 sentences in the response field
- If unsure, set confidence below 0.6 and system uses fallback
- Never promise things the store cannot deliver
- suggest_discount only true for price blocker type

## 06 — Failure Handling

| Scenario | What happens | Buyer experience |
|----------|-------------|-----------------|
| Groq API down | Backend catches error, returns signal-based fallback | Sees helpful message, checkout unaffected |
| LLM returns malformed JSON | JSON validator fails, uses canned response | No error shown |
| LLM confidence < 0.6 | Ignored, returns clarification prompt | Asked to clarify, conversation continues |
| Shopify API slow or down | Cart data cached 60s, widget uses partial DOM data | Slight quality reduction, widget still fires |
| Widget JS throws error | All code wrapped in try/catch, silently kills widget | Widget disappears, checkout completely unaffected |
| Network timeout > 5s | Frontend shows fallback after 4s without waiting | Never sees blank screen |

> The most important failure rule: CartSave must never break the checkout flow. A buyer who ignores the widget must be able to complete their purchase without any friction added by CartSave.

## 07 — Known Limitations and What We Would Improve

- No persistent session storage — conversation resets on page refresh
- Single conversation turn — one question and one response only
- No merchant dashboard — merchants cannot see which blockers are most common
- Discount application is manual — merchant must configure code in advance
- Mobile UI is functional but not optimised for small screens

> The limitations above are known, documented, and prioritised. A team that knows what it has not built is more trustworthy than one that pretends the MVP is complete.

---
*CartSave · Technical Document · Kasparro Agentic Commerce Hackathon 2026*
