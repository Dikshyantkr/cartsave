'use strict';

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const { getCartData, getStorePolicy } = require('./lib/shopify');
const { analyzeCheckout } = require('./lib/groq-agent');

const app = express();
app.use(cors());
app.use(express.json());

const SAFE_FALLBACK = {
  blocker_type: 'trust',
  response: "We're here to help with any questions about sizing, shipping, or returns — just ask!",
  confidence: 0.5,
  suggest_discount: false,
};

app.get('/', (_req, res) => {
  res.json({ status: 'ok', service: 'CartSave AI Checkout Recovery', version: '1.0.0' });
});

app.post('/api/analyze', async (req, res) => {
  const start = Date.now();

  const { buyer_message, cart_token, shop_domain, signals = [] } = req.body;

  if (!buyer_message) {
    return res.status(400).json({ error: 'buyer_message is required' });
  }

  const work = async () => {
    const [cartData, storePolicy] = await Promise.all([
      getCartData(cart_token),
      Promise.resolve(getStorePolicy()),
    ]);
    return analyzeCheckout(buyer_message, cartData, storePolicy, signals);
  };

  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve(SAFE_FALLBACK), 5000)
  );

  let result;
  try {
    result = await Promise.race([work(), timeout]);
  } catch (_) {
    result = SAFE_FALLBACK;
  }

  const ms = Date.now() - start;
  console.log(`[analyze] ${ms}ms | blocker=${result.blocker_type} | shop=${shop_domain ?? 'unknown'}`);

  res.json(result);
});

app.post('/api/apply-discount', (req, res) => {
  const { blocker_type } = req.body;
  if (blocker_type === 'price') {
    return res.json({ discount_code: 'SAVE10', message: '10% off applied!' });
  }
  res.json({ discount_code: null, message: 'No discount available for this blocker type.' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`CartSave server running on http://localhost:${PORT}`);
});
