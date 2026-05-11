(function () {
  'use strict';

  var BACKEND_URL = 'https://cart-save-lyart.vercel.app';
  var SCORE_THRESHOLD = 50;

  var hesitationScore = 0;
  var widgetFired = false;
  var firedSignals = [];
  var cartToken = null;
  var conversationActive = false;

  // ── Score tracking ──────────────────────────────────────────────────────────

  function addScore(points, signal) {
    if (widgetFired) return;
    if (!firedSignals.includes(signal)) {
      firedSignals.push(signal);
    }
    hesitationScore += points;
    console.log('[CartSave] score=' + hesitationScore + ' signal=' + signal);
    if (hesitationScore >= SCORE_THRESHOLD) {
      fireWidget();
    }
  }

  // ── Signal 1: Time on page ──────────────────────────────────────────────────

  setTimeout(function () { addScore(30, 'time_30s'); }, 30000);
  setTimeout(function () { addScore(20, 'time_60s'); }, 60000);

  // ── Signal 2: Empty field abandoned ────────────────────────────────────────

  document.addEventListener('focusout', function (e) {
    if (e.target.tagName === 'INPUT' && e.target.value === '') {
      addScore(25, 'field_abandoned');
    }
  });

  // ── Signal 3: Exit intent (cursor leaves top of viewport) ──────────────────

  document.addEventListener('mousemove', function (e) {
    if (e.clientY < 10) {
      addScore(20, 'exit_intent');
    }
  });

  // ── Signal 4: Scroll back up after scrolling down ──────────────────────────

  var lastScrollY = window.scrollY;
  var hasScrolledDown = false;

  window.addEventListener('scroll', function () {
    var currentY = window.scrollY;
    if (currentY > lastScrollY) {
      hasScrolledDown = true;
    } else if (hasScrolledDown && (lastScrollY - currentY) > 50) {
      addScore(15, 'scroll_back');
    }
    lastScrollY = currentY;
  });

  // ── Signal 5: Discount / promo field focus ──────────────────────────────────

  document.addEventListener('focusin', function (e) {
    if (e.target.tagName === 'INPUT') {
      var attr = (
        (e.target.name || '') + ' ' +
        (e.target.placeholder || '') + ' ' +
        (e.target.id || '')
      ).toLowerCase();
      if (attr.indexOf('discount') !== -1 || attr.indexOf('promo') !== -1) {
        addScore(20, 'promo_field_click');
      }
    }
  });

  // ── Cart token detection ────────────────────────────────────────────────────

  function detectCartToken() {
    try {
      if (window.Shopify && window.Shopify.checkout && window.Shopify.checkout.token) {
        return window.Shopify.checkout.token;
      }
    } catch (_) {}
    try {
      if (window.__st && window.__st.cid) {
        return window.__st.cid;
      }
    } catch (_) {}
    return null;
  }

  // ── Widget launch ───────────────────────────────────────────────────────────

  function fireWidget() {
    if (widgetFired) return;
    widgetFired = true;
    cartToken = detectCartToken();
    injectStyles();
    createWidget();
    bindEvents();
    setTimeout(function () {
      var w = document.getElementById('cartsave-widget');
      if (w) w.classList.add('cs-visible');
    }, 100);
  }

  // ── Styles ──────────────────────────────────────────────────────────────────

  function injectStyles() {
    var style = document.createElement('style');
    style.textContent = [
      '#cartsave-widget {',
      '  position: fixed;',
      '  bottom: 24px;',
      '  right: 24px;',
      '  width: 320px;',
      '  background: #ffffff;',
      '  border-radius: 16px;',
      '  box-shadow: 0 8px 32px rgba(0,0,0,0.18);',
      '  z-index: 999999;',
      '  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;',
      '  font-size: 14px;',
      '  transform: translateY(120%);',
      '  transition: transform 0.35s cubic-bezier(0.34,1.56,0.64,1);',
      '  overflow: hidden;',
      '}',
      '#cartsave-widget.cs-visible { transform: translateY(0); }',
      '#cs-header {',
      '  background: #534AB7;',
      '  color: #fff;',
      '  padding: 14px 16px;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 10px;',
      '}',
      '#cs-avatar { font-size: 24px; }',
      '#cs-titles { flex: 1; }',
      '#cs-title { font-weight: 700; font-size: 15px; }',
      '#cs-subtitle { font-size: 12px; opacity: 0.85; }',
      '#cs-close {',
      '  background: none;',
      '  border: none;',
      '  color: #fff;',
      '  font-size: 20px;',
      '  cursor: pointer;',
      '  line-height: 1;',
      '  padding: 0;',
      '}',
      '#cs-body { padding: 16px; }',
      '#cs-question {',
      '  color: #333;',
      '  margin-bottom: 14px;',
      '  line-height: 1.5;',
      '}',
      '#cs-input-row { display: flex; gap: 8px; }',
      '#cs-input {',
      '  flex: 1;',
      '  border: 1.5px solid #ddd;',
      '  border-radius: 8px;',
      '  padding: 8px 12px;',
      '  font-size: 14px;',
      '  outline: none;',
      '  transition: border-color 0.2s;',
      '}',
      '#cs-input:focus { border-color: #534AB7; }',
      '#cs-send {',
      '  background: #534AB7;',
      '  color: #fff;',
      '  border: none;',
      '  border-radius: 8px;',
      '  padding: 8px 14px;',
      '  cursor: pointer;',
      '  font-size: 14px;',
      '  font-weight: 600;',
      '  transition: opacity 0.2s;',
      '}',
      '#cs-send:disabled { opacity: 0.5; cursor: not-allowed; }',
      '#cs-spinner {',
      '  display: none;',
      '  color: #888;',
      '  font-size: 13px;',
      '  margin-top: 10px;',
      '}',
      '#cs-response {',
      '  display: none;',
      '  background: #f5f3ff;',
      '  border-radius: 8px;',
      '  padding: 12px;',
      '  margin-top: 12px;',
      '  color: #333;',
      '  line-height: 1.55;',
      '}',
      '#cs-discount-box {',
      '  display: none;',
      '  background: #e6f9ed;',
      '  border: 1.5px dashed #2e7d32;',
      '  border-radius: 8px;',
      '  padding: 10px 14px;',
      '  margin-top: 10px;',
      '  color: #1b5e20;',
      '  font-weight: 600;',
      '  text-align: center;',
      '}',
      '#cs-footer {',
      '  font-size: 11px;',
      '  color: #aaa;',
      '  text-align: center;',
      '  padding: 8px 16px 14px;',
      '}',
    ].join('\n');
    document.head.appendChild(style);
  }

  // ── Widget HTML ─────────────────────────────────────────────────────────────

  function createWidget() {
    var widget = document.createElement('div');
    widget.id = 'cartsave-widget';
    widget.innerHTML = [
      '<div id="cs-header">',
      '  <div id="cs-avatar">🛍️</div>',
      '  <div id="cs-titles">',
      '    <div id="cs-title">Need help?</div>',
      '    <div id="cs-subtitle">CartSave Assistant</div>',
      '  </div>',
      '  <button id="cs-close" aria-label="Close">✕</button>',
      '</div>',
      '<div id="cs-body">',
      '  <div id="cs-question">Something holding you back? I can help with sizing, shipping &amp; returns.</div>',
      '  <div id="cs-input-row">',
      '    <input id="cs-input" type="text" placeholder="Ask me anything…" autocomplete="off" />',
      '    <button id="cs-send">Send</button>',
      '  </div>',
      '  <div id="cs-spinner">Thinking…</div>',
      '  <div id="cs-response"></div>',
      '  <div id="cs-discount-box">🎉 Your discount code: <span id="cs-discount-code"></span></div>',
      '</div>',
      '<div id="cs-footer">Powered by CartSave AI</div>',
    ].join('');
    document.body.appendChild(widget);
  }

  // ── Event binding ───────────────────────────────────────────────────────────

  function bindEvents() {
    document.getElementById('cs-close').addEventListener('click', function () {
      document.getElementById('cartsave-widget').classList.remove('cs-visible');
    });

    document.getElementById('cs-send').addEventListener('click', sendMessage);

    document.getElementById('cs-input').addEventListener('keydown', function (e) {
      if (e.key === 'Enter') sendMessage();
    });
  }

  // ── Message send & API call ─────────────────────────────────────────────────

  function sendMessage() {
    var input = document.getElementById('cs-input');
    var message = input.value.trim();
    if (!message || conversationActive) return;

    conversationActive = true;
    input.value = '';
    document.getElementById('cs-send').disabled = true;
    document.getElementById('cs-spinner').style.display = 'block';
    document.getElementById('cs-response').style.display = 'none';
    document.getElementById('cs-discount-box').style.display = 'none';

    var shop = (window.Shopify && window.Shopify.shop) ? window.Shopify.shop : 'unknown';

    // Frontend 4-second timeout guard
    var frontendTimeout = setTimeout(function () {
      showResponse("We're looking into that — hang tight or feel free to contact us directly for instant help.");
      reset();
    }, 4000);

    fetch(BACKEND_URL + '/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        buyer_message: message,
        cart_token: cartToken,
        shop_domain: shop,
        signals: firedSignals.slice(),
      }),
    })
      .then(function (r) { return r.json(); })
      .then(function (data) {
        clearTimeout(frontendTimeout);
        showResponse(data.response || "We're here to help — ask us anything!");

        if (data.suggest_discount) {
          fetch(BACKEND_URL + '/api/apply-discount', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ blocker_type: data.blocker_type }),
          })
            .then(function (r) { return r.json(); })
            .then(function (d) {
              if (d.discount_code) {
                document.getElementById('cs-discount-code').textContent = d.discount_code;
                document.getElementById('cs-discount-box').style.display = 'block';
              }
            })
            .catch(function () {});
        }
        reset();
      })
      .catch(function () {
        clearTimeout(frontendTimeout);
        showResponse("We're having a moment — please try again or contact support for help.");
        reset();
      });
  }

  function showResponse(text) {
    var el = document.getElementById('cs-response');
    el.textContent = text;
    el.style.display = 'block';
    document.getElementById('cs-spinner').style.display = 'none';
  }

  function reset() {
    conversationActive = false;
    document.getElementById('cs-send').disabled = false;
  }
})();
