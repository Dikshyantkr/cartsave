'use strict';

require('dotenv').config();

const STOREFRONT_API_VERSION = '2024-01';

async function getCartData(cartToken) {
  if (!cartToken) return _fallback();

  const domain = process.env.SHOPIFY_STORE_DOMAIN;
  const token = process.env.SHOPIFY_STOREFRONT_TOKEN;

  // Storefront API cart query requires a GID; normalise whatever token arrives
  const cartId = cartToken.startsWith('gid://')
    ? cartToken
    : `gid://shopify/Cart/${cartToken}`;

  const query = `
    query GetCart($id: ID!) {
      cart(id: $id) {
        lines(first: 20) {
          edges {
            node {
              quantity
              merchandise {
                ... on ProductVariant {
                  title
                  price { amount currencyCode }
                  product { title productType }
                }
              }
            }
          }
        }
        cost {
          totalAmount { amount currencyCode }
          subtotalAmount { amount currencyCode }
        }
      }
    }
  `;

  try {
    const res = await fetch(
      `https://${domain}/api/${STOREFRONT_API_VERSION}/graphql.json`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Shopify-Storefront-Access-Token': token,
        },
        body: JSON.stringify({ query, variables: { id: cartId } }),
        signal: AbortSignal.timeout(4000),
      }
    );

    if (!res.ok) return _fallback();

    const json = await res.json();
    const cart = json?.data?.cart;
    if (!cart) return _fallback();

    const items = cart.lines.edges.map(({ node }) => ({
      name: node.merchandise.product.title,
      variant: node.merchandise.title,
      productType: node.merchandise.product.productType,
      price: parseFloat(node.merchandise.price.amount),
      currency: node.merchandise.price.currencyCode,
      quantity: node.quantity,
    }));

    const total = parseFloat(cart.cost.totalAmount.amount);
    const subtotal = parseFloat(cart.cost.subtotalAmount.amount);
    const currency = cart.cost.totalAmount.currencyCode;

    return { items, total, subtotal, currency, isFallback: false };
  } catch (_) {
    return _fallback();
  }
}

function _fallback() {
  return { items: [], total: 0, subtotal: 0, currency: 'INR', isFallback: true };
}

function getStorePolicy() {
  return {
    returnWindow: '30 days',
    returnCondition: 'unworn with tags',
    shippingFreeAbove: 999,
    shippingStandard: '3-5 business days',
    shippingExpress: '1-2 business days',
    exchangePolicy: 'free size exchanges within 30 days',
  };
}

module.exports = { getCartData, getStorePolicy };
