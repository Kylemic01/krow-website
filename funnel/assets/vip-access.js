// Shows the VIP Implementation Kit downloads on the confirmation page, only after a verified purchase.
// Stripe's VIP payment link must redirect to:  https://<your-domain>/confirmed?vip_session={CHECKOUT_SESSION_ID}
// The session id is checked against Stripe by /api/vip-download every time (see Website/api/vip-download.js).
(function () {
  var box = document.getElementById('vipDownloads');
  if (!box) return;

  var params = new URLSearchParams(window.location.search);
  var session = params.get('vip_session');
  try {
    if (session) localStorage.setItem('krow_vip_session', session);
    else session = localStorage.getItem('krow_vip_session');
  } catch (e) {}
  var list = document.getElementById('vipDownloadList');
  var msg = document.getElementById('vipDownloadMsg');
  if (!session) {
    // On the /vip-kit page, say so instead of showing nothing.
    if (box.getAttribute('data-always')) {
      box.style.display = '';
      msg.innerHTML = 'We could not find a VIP Kit purchase in this browser. If you just paid, open the link from your Stripe receipt, or <a href="/vip" style="color:#fff;text-decoration:underline;">get the VIP Kit here</a>.';
    }
    return;
  }
  box.style.display = '';
  msg.textContent = 'Confirming your purchase...';

  fetch('/api/vip-download?session_id=' + encodeURIComponent(session))
    .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
    .then(function (data) {
      if (!data.ok) {
        msg.textContent = (data.error || 'We could not confirm your purchase.') +
          ' If you just paid, refresh in a minute. Still stuck? Reply to your Stripe receipt and we will send the kit.';
        return;
      }
      msg.textContent = 'Your kit is ready. Start with the Scorecard and bring it to the masterclass.';
      flagVipPurchase(session);
      list.innerHTML = '';
      data.files.forEach(function (f) {
        var a = document.createElement('a');
        a.className = 'btn-cal';
        a.style.marginBottom = '10px';
        a.href = '/api/vip-download?session_id=' + encodeURIComponent(session) + '&file=' + encodeURIComponent(f.id);
        a.textContent = 'Download: ' + f.title;
        var sub = document.createElement('span');
        sub.className = 'sub';
        sub.textContent = 'PDF';
        a.appendChild(sub);
        list.appendChild(a);
      });
      if (window.history && window.history.replaceState && params.get('vip_session')) {
        params.delete('vip_session');
        var q = params.toString();
        window.history.replaceState(null, '', window.location.pathname + (q ? '?' + q : '') + window.location.hash);
      }
    })
    .catch(function () {
      msg.textContent = 'We could not reach the download server. Please refresh the page.';
    });

  // Tells n8n (and so the signup sheet) that this registrant is a verified VIP buyer, once per browser.
  // Kyle uses it to know who to run the Speed-to-Lead Secret Shopper Test for.
  function flagVipPurchase(sessionId) {
    try {
      if (localStorage.getItem('krow_vip_flagged') === sessionId) return;
      var url = typeof KROW !== 'undefined' && KROW.N8N_WEBHOOK_URL;
      if (!url || url === '#') return;
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          source: 'vip-purchase',
          vip_purchased: true,
          name: localStorage.getItem('funnel_name') || '',
          email: localStorage.getItem('funnel_email') || '',
          phone: localStorage.getItem('funnel_phone') || '',
          stripe_session: sessionId,
        }),
      }).then(function (r) { if (r.ok) localStorage.setItem('krow_vip_flagged', sessionId); }).catch(function () {});
    } catch (e) {}
  }
})();
