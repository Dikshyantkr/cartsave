# CartSave — Decision Log

> A running record of every significant decision made during the build.
> Format: we considered X, chose Y, because Z.

---

## Decision 1 — Track selection

**Considered:** All 5 tracks. Track 1 Shopping Agent, Track 2 Checkout Recovery, Track 3 Checkout Copilot, Track 4 Customer Support, Track 5 AI Representation Optimizer.

**Chose:** Track 2 — AI-Assisted Checkout Recovery.

**Because:** Sharpest problem definition. Cart abandonment equals measurable revenue loss. Clearest success metric: recovery rate. Most natural fit for real-time LLM conversation. Track 1 would have too many competing submissions. Track 4 is explicitly warned against in the brief. Track 5 is the most impressive but too risky to execute well in 10 days solo.

---

## Decision 2 — AI provider

**Considered:** Anthropic Claude API, OpenAI GPT-4, Groq with Llama 3.

**Chose:** Groq with Llama 3.3 70B.

**Because:** Only genuinely free option with no credit card required. For classifying 5 blocker types and generating 2-sentence responses, Llama 3.3 70B is fully capable. Groq inference speed is sub-1-second which is a product advantage — checkout recovery must feel instant. Claude and GPT-4 require billing setup which adds friction and cost for a hackathon demo.

---

## Decision 3 — Widget interaction model

**Considered:** Full-screen modal, slide-in popup, exit intent overlay, chat widget.

**Chose:** Small chat widget fixed bottom-right.

**Because:** Popups are dismissed reflexively. Users have been trained to close them. A chat widget implies a real conversation and signals a human-like agent. It is also non-blocking — the buyer can still see and interact with the checkout form behind it. Bottom-right is the established UX convention for support widgets, so it feels familiar rather than intrusive.

---

## Decision 4 — Hesitation trigger mechanism

**Considered:** Fixed time trigger at 30 seconds, single exit intent signal, multi-signal scoring system.

**Chose:** Multi-signal scoring system with threshold of 50 points.

**Because:** Fixed time triggers create false positives — careful readers get interrupted. Exit intent alone fires too late. A scoring system combining time, field abandonment, exit intent, scroll behaviour, and promo field interaction gives a strong signal that the buyer is genuinely stuck. False positive rate is a key metric — interrupting a buyer who was about to complete the purchase is worse than not triggering at all.

---

## Decision 5 — AI and deterministic boundary

**Considered:** Use AI for hesitation detection, use AI for everything end to end, use AI only for response generation.

**Chose:** AI only for blocker classification and response generation.

**Because:** Hesitation detection is solved with deterministic signals — using AI there adds latency and cost for zero quality gain. Discount application involves money — AI should never make financial decisions autonomously. Clean boundary means clean failure handling: if AI is down, deterministic layers still work perfectly and the buyer always sees something useful.

---

## Decision 6 — Shopify integration approach

**Considered:** Admin API, Storefront API, Checkout Extensibility API, script tags.

**Chose:** Storefront API for cart data, Theme App Extension for widget injection.

**Because:** Storefront API is the correct read-only API for cart and product data in a public-facing context. Theme App Extensions are the official 2025-2026 method to inject UI into Shopify checkout — script tags are no longer supported in the new checkout. Using the official approach signals production-grade thinking.

---

## Decision 7 — Backend hosting

**Considered:** Heroku, Railway, Render, Vercel.

**Chose:** Vercel serverless functions.

**Because:** Free tier sufficient for demo. Instant deploys from git push. HTTPS out of the box. The backend is a single API route so serverless is a perfect architectural fit. No server management, no sleep delays like Render free tier, clean deployment story for the demo video.

---

## Decision 8 — What not to build

**Considered:** Analytics dashboard, email fallback integration, multi-language support, A/B testing framework, post-purchase support scope, dynamic discount generation via Shopify Discount API.

**Chose:** None of the above for v1.

**Because:** Core product is intervention at checkout. Everything else is infrastructure around that core. A merchant needs recovery before analytics. Email fallback is the existing solution — extending it dilutes the product's point of difference. Narrow scope means excellent at one thing. Every feature not built is a documented decision, not an oversight.

---

## Decision 9 — Model correction mid-build

**Originally chose:** llama-3.1-70b-versatile

**Changed to:** llama-3.3-70b-versatile

**Because:** During testing, llama-3.1-70b-versatile had been decommissioned by Groq and was silently returning fallback responses. Discovered through console logging the raw Groq response. Switched to llama-3.3-70b-versatile which restored correct classification with confidence scores consistently above 0.9. Documented here because the git history shows the change and transparency about real build decisions is the point of this log.

---

## Decision 10 — LLM prompt design

**Considered:** Zero-shot classification, few-shot with examples, chain-of-thought reasoning, function calling with structured output.

**Chose:** Zero-shot with strict JSON output format and explicit field rules.

**Because:** Few-shot examples increase token count and cost. Chain-of-thought slows response time — sub-1-second responses are a product requirement at checkout. Zero-shot with a well-structured prompt and strict JSON format gave consistent results with confidence above 0.9 across all 5 blocker types. Key insight: grounding the prompt in real cart data prevents hallucination and makes responses specific enough to be actually useful.

---

*Last updated: May 11, 2026 · Dikshyant Routray*
