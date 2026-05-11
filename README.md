# CartSave — AI-Assisted Checkout Recovery Agent

> Kasparro Agentic Commerce Hackathon 2026 · Track 2 · Dikshyant Routray · Solo Participant

CartSave is a real-time AI widget that detects buyer hesitation at Shopify checkout and resolves it through a focused conversation — before the buyer leaves.

**Live backend:** https://cart-save-lyart.vercel.app

---

## The Problem

70% of buyers who reach checkout never complete the purchase. The industry response is an abandoned cart email sent 2 hours after the buyer has already left. CartSave intervenes in the 90 seconds that actually matter — while the buyer is still on the page.

## What It Does

1. A JS widget embeds silently into Shopify checkout via Theme App Extension
2. It tracks 5 behavioral hesitation signals and builds a score
3. When score hits 50, it opens a focused chat panel
4. The buyer types their concern
5. CartSave sends the message plus cart context to the backend
6. Groq (Llama 3.3 70B) classifies the blocker and generates a specific response
7. The buyer gets a real answer about sizing, shipping, returns, or price
8. They complete the purchase

## Hesitation Detection — fully deterministic, zero AI cost

| Signal | Points |
|--------|--------|
| Time on page > 30 seconds | 30 |
| Input field clicked then abandoned | 25 |
| Mouse moves toward top of viewport (exit intent) | 20 |
| Buyer scrolls back up to order summary | 15 |
| Buyer clicks discount or promo field | 20 |

Score >= 50 triggers the widget. AI only activates after this threshold.

## Tech Stack

- **Frontend:** Vanilla JS widget, zero dependencies, under 8KB
- **Backend:** Node.js + Express deployed on Vercel serverless
- **AI:** Groq API with Llama 3.3 70B, temperature 0.3
- **Data:** Shopify Storefront API via GraphQL
- **Hosting:** Vercel free tier

## Project Structure
cartsave/
├── server.js                         # Express backend
├── lib/
│   ├── shopify.js                    # Shopify Storefront API wrapper
│   └── groq-agent.js                 # Groq AI agent, prompt builder, validator
├── extensions/
│   └── checkout-widget.js            # Frontend hesitation detection + chat UI
├── docs/
│   ├── CartSave_Product_Document.pdf
│   └── CartSave_Technical_Document.pdf
├── decision-log.md
└── README.md

## Setup

### Prerequisites
- Node.js v18+
- Groq API key — free at console.groq.com, no credit card needed
- Shopify Partner account and dev store

### Local Development

```bash
git clone https://github.com/Dikshyantkr/cartsave.git
cd cartsave
npm install
cp .env.example .env
# Fill in your keys
node server.js
```

### Environment Variables
GROQ_API_KEY=your_groq_key
SHOPIFY_STORE_DOMAIN=your-store.myshopify.com
SHOPIFY_STOREFRONT_TOKEN=your_storefront_token
PORT=3000

### Test the API

```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/analyze" -Method POST -ContentType "application/json" -Body '{"buyer_message": "I am not sure which size to pick", "signals": ["time_30s", "field_abandoned"]}'
```

Expected response:
```json
{
  "blocker_type": "sizing",
  "response": "Since you are unsure about the size, you can take advantage of our free size exchanges within 30 days...",
  "suggest_discount": false
}
```

## API Reference

### POST /api/analyze

| Field | Type | Description |
|-------|------|-------------|
| buyer_message | string | What the buyer typed |
| cart_token | string (optional) | Shopify cart token |
| shop_domain | string | Store domain |
| signals | string[] | Fired hesitation signals |

Returns: blocker_type, response, suggest_discount

### POST /api/apply-discount

Returns discount code SAVE10 only when blocker_type is price.

## Failure Handling

| Scenario | What happens | Buyer experience |
|----------|-------------|-----------------|
| Groq API down | Signal-based fallback response | Sees helpful canned message |
| LLM returns malformed JSON | Validator catches, uses fallback | No error shown |
| Confidence below 0.6 | Falls back to signal-based response | Sees relevant message |
| Shopify API down | Empty cart fallback, widget still fires | Slight quality reduction |
| Widget JS error | Silent fail, try-catch wraps everything | Checkout unaffected |
| Backend timeout over 5s | Frontend shows fallback after 4s | Never sees blank screen |

## Documents

- [Product Document](docs/CartSave_Product_Document.pdf)
- [Technical Document](docs/CartSave_Technical_Document.pdf)
- [Decision Log](decision-log.md)

## Contribution Note

Solo submission by Dikshyant Routray. AI coding tools (Claude Code) were used for development assistance, as explicitly permitted by the hackathon rules. All product thinking, architectural decisions, and problem framing were done by the participant. Time split: 40% product thinking and documentation, 60% engineering and build.

---

*CartSave · Kasparro Agentic Commerce Hackathon 2026*
