# CartSave — Product Document

> Kasparro Agentic Commerce Hackathon 2026 · Track 2 · Dikshyant Routray · Solo Participant

## 01 — The Problem

Every Shopify merchant faces the same silent crisis: 70% of buyers who reach checkout never complete the purchase. That is not a discovery problem or a pricing problem. It is a last-mile problem.

The standard industry response is the abandoned cart email — a follow-up sent 1 to 2 hours after the buyer has already left. By then, the moment is gone.

> The real opportunity is the 90 seconds before they leave. Almost no product addresses this window. CartSave does.

In fashion ecommerce, the top five checkout blockers are:
- Sizing uncertainty — buyer unsure which size to order, fears the return process
- Shipping cost shock — the final fee is higher than expected
- Delivery time anxiety — buyer needs it by a specific date and is uncertain
- Trust hesitation — first-time buyer unsure about return policy or brand legitimacy
- Price doubt — buyer wondering if a discount code exists or if the price is fair

Each of these is resolvable in real time. None of them require an email two hours later.

## 02 — Who This Is For

**The Buyer:** A first-time visitor to a Shopify fashion store. Likely on mobile. Has reached checkout — signalling genuine purchase intent. Now hesitating. Will either complete the purchase or quietly close the tab. CartSave creates a third option.

**The Merchant:** A Shopify fashion store owner with 50–500 orders per month. No real-time visibility into why buyers abandon. Current toolkit: abandoned cart emails, discount popups, and hope.

## 03 — What We Built

CartSave is a lightweight JavaScript widget embedded into Shopify checkout via a Theme App Extension. It runs a silent hesitation detection algorithm from the moment the buyer lands. When the score crosses 50, it opens a focused chat panel with one smart question.

> Buyer reaches checkout → hesitates 30+ seconds → widget appears → buyer names concern → CartSave resolves it → purchase completes.

**Hesitation Detection — fully deterministic, zero AI cost:**
- Time on page exceeds 30 seconds · 30 points
- Input field clicked then abandoned · 25 points
- Mouse cursor moves toward top of viewport (exit intent) · 20 points
- Buyer scrolls back up to re-read the order summary · 15 points
- Buyer clicks into the discount or promo code field · 20 points

**The AI Conversation:** The LLM receives the buyer's message plus structured cart context: product names, sizes, total price, shipping estimate, and store return policy. It classifies the blocker and generates a calibrated response referencing real store data — not hallucinated specs.

## 04 — What We Chose Not To Build

- Analytics dashboard — recovery first, insights second
- Email fallback — we replace the real-time window, not extend email
- Multi-language support — adds complexity without changing core logic
- Post-purchase customer support — CartSave only activates at checkout
- A/B testing framework — out of scope for an MVP

> One problem. One window. One conversation. That focus is a feature.

## 05 — Key Decisions and Tradeoffs

| Decision | We chose | We rejected | Because |
|----------|----------|-------------|---------|
| Interaction model | Chat widget | Popup / modal | Popups are dismissed reflexively. Chat implies real conversation. |
| Trigger mechanism | Behavioural score | Time-only trigger | Single timer creates false positives. Multi-signal scoring is precise. |
| AI boundary | LLM for response only | LLM for everything | Detection is deterministic. AI only fires when human is provably stuck. |
| Product scope | Checkout only | Full support agent | Narrow scope means excellent at one thing rather than mediocre at everything. |
| Discount logic | Merchant-configured | AI decides discounts | AI should never make financial decisions autonomously. |

## 06 — What Success Looks Like

Primary metric: recovery rate — percentage of hesitating buyers who complete purchase after a CartSave conversation. Target: 15–20%.

- Recovery rate — primary metric, target 15–20% of triggered conversations
- Conversation resolution rate — how often CartSave correctly identifies the blocker
- False positive rate — how often the widget fires for non-abandoning buyers
- Checkout completion time — does CartSave add friction or reduce it

Industry baseline for abandoned cart emails: 5–10% recovery. CartSave targets 2–3x that, in real time, at zero marginal cost.

---
*CartSave · Product Document · Kasparro Agentic Commerce Hackathon 2026*
