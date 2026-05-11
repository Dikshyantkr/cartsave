'use strict';

require('dotenv').config();

const Groq = require('groq-sdk');

// Lazy init so a missing key at load time doesn't crash the whole server
let _groq = null;
function getGroqClient() {
  if (!_groq) _groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
  return _groq;
}

const VALID_BLOCKERS = ['sizing', 'shipping_cost', 'delivery_time', 'trust', 'price'];

function buildPrompt(buyerMessage, cartData, storePolicy, signals) {
  const itemLines = cartData.items.length
    ? cartData.items
        .map(
          (i) =>
            `  - ${i.name}${i.variant !== 'Default Title' ? ` (${i.variant})` : ''} x${i.quantity} @ ${i.currency} ${i.price.toFixed(2)}`
        )
        .join('\n')
    : '  (cart is empty or unavailable)';

  return `You are CartSave, an AI checkout assistant for a fashion store. Your job is to identify why a buyer is hesitating and give a brief, empathetic response that resolves their concern.

CART CONTENTS:
${itemLines}
Order total: ${cartData.currency} ${cartData.total.toFixed(2)}

STORE POLICIES:
- Returns: ${storePolicy.returnWindow}, ${storePolicy.returnCondition}
- Exchange: ${storePolicy.exchangePolicy}
- Free shipping on orders above ${storePolicy.shippingFreeAbove}
- Standard delivery: ${storePolicy.shippingStandard}
- Express delivery: ${storePolicy.shippingExpress}

HESITATION SIGNALS DETECTED: ${signals.length ? signals.join(', ') : 'none'}

BUYER MESSAGE: "${buyerMessage}"

Classify the buyer's main hesitation blocker as EXACTLY ONE of: sizing, shipping_cost, delivery_time, trust, price.

Respond ONLY with valid JSON — no markdown, no code fences, no extra text. The JSON must have:
{
  "blocker_type": "<one of the five types>",
  "response": "<max 2 sentences, reference actual cart items or order total>",
  "confidence": <number 0.0 to 1.0>,
  "suggest_discount": <true only if blocker_type is price, otherwise false>
}`;
}

function signalFallback(signals, cartData) {
  const total = `${cartData.currency} ${cartData.total.toFixed(2)}`;

  if (signals.includes('promo_field_click')) {
    return {
      blocker_type: 'price',
      response: `We understand budget matters — use code SAVE10 at checkout for 10% off your ${total} order. This is one of our best offers for returning visitors.`,
      confidence: 0.6,
      suggest_discount: true,
    };
  }
  if (signals.includes('exit_intent')) {
    return {
      blocker_type: 'trust',
      response: `We noticed you might be leaving — all orders come with free 30-day returns and secure payment. Your cart is saved, so feel free to come back anytime.`,
      confidence: 0.6,
      suggest_discount: false,
    };
  }
  if (signals.includes('scroll_back')) {
    return {
      blocker_type: 'trust',
      response: `Still reviewing your order? Everything in your cart ships in 3-5 days and qualifies for free exchanges on sizing. We're happy to help with any questions.`,
      confidence: 0.6,
      suggest_discount: false,
    };
  }
  return {
    blocker_type: 'trust',
    response: `We're here to help — ask us anything about sizing, shipping, or returns and we'll get you sorted right away.`,
    confidence: 0.6,
    suggest_discount: false,
  };
}

async function analyzeCheckout(buyerMessage, cartData, storePolicy, signals) {
  const prompt = buildPrompt(buyerMessage, cartData, storePolicy, signals);

  console.log('[groq] calling Groq API | model=llama-3.3-70b-versatile | signals=%j', signals);

  let raw;
  try {
    const completion = await getGroqClient().chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 300,
      messages: [{ role: 'user', content: prompt }],
    });
    raw = completion.choices[0]?.message?.content?.trim() ?? '';
    console.log('[groq] raw response:', raw);
  } catch (err) {
    console.log('[groq] API call failed:', err.message);
    return signalFallback(signals, cartData);
  }

  // Validate parsed JSON
  let parsed;
  try {
    parsed = JSON.parse(raw);
    console.log('[groq] parsed JSON:', parsed);
  } catch (_) {
    console.log('[groq] JSON parse failed — falling back');
    return signalFallback(signals, cartData);
  }

  const { blocker_type, response, confidence, suggest_discount } = parsed;
  console.log('[groq] confidence score:', confidence);

  if (
    !VALID_BLOCKERS.includes(blocker_type) ||
    typeof response !== 'string' ||
    typeof confidence !== 'number' ||
    confidence < 0 ||
    confidence > 1 ||
    typeof suggest_discount !== 'boolean'
  ) {
    return signalFallback(signals, cartData);
  }

  if (confidence < 0.6) {
    return signalFallback(signals, cartData);
  }

  return { blocker_type, response, confidence, suggest_discount };
}

module.exports = { analyzeCheckout };
