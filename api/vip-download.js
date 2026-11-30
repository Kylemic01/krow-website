// VIP Implementation Kit download gate (Vercel serverless function, no dependencies).
//
// GET /api/vip-download?session_id=cs_...            -> { ok: true, files: [{ id, title }] } if the purchase is verified
// GET /api/vip-download?session_id=cs_...&file=01    -> the PDF, if the purchase is verified
//
// Verification: the Stripe Checkout Session must exist, be paid, and (if VIP_PAYMENT_LINK_ID is set)
// come from the VIP Kit payment link. Checked against Stripe on every request.
//
// Required Vercel environment variables:
//   STRIPE_SECRET_KEY    a restricted key with read access to Checkout Sessions (rk_live_...)
//   VIP_PAYMENT_LINK_ID  the VIP Kit payment link id (plink_...), so other purchases can't unlock the kit
const FILES = require('./_lib/vip-files.js');

async function verify(sessionId) {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return { ok: false, status: 500, error: 'Downloads are not configured yet.' };
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions/' + encodeURIComponent(sessionId), {
    headers: { Authorization: 'Bearer ' + key },
  });
  if (!r.ok) return { ok: false, status: 403, error: 'We could not find that purchase.' };
  const s = await r.json();
  if (s.payment_status !== 'paid') return { ok: false, status: 403, error: 'This purchase is not marked as paid.' };
  const linkId = process.env.VIP_PAYMENT_LINK_ID;
  if (linkId && s.payment_link !== linkId) return { ok: false, status: 403, error: 'This purchase does not include the VIP Kit.' };
  return { ok: true };
}

// GET /api/vip-download?check=1 -> setup self-test. Reports only yes/no facts about the configuration, never any data.
async function selfTest() {
  const key = process.env.STRIPE_SECRET_KEY || '';
  const linkId = process.env.VIP_PAYMENT_LINK_ID || '';
  const out = {
    keySet: !!key,
    keyMode: key.startsWith('rk_live_') || key.startsWith('sk_live_') ? 'live' : key.startsWith('rk_test_') || key.startsWith('sk_test_') ? 'test' : key ? 'unknown' : 'none',
    keyType: key.startsWith('rk_') ? 'restricted' : key.startsWith('sk_') ? 'full secret (use a restricted key instead)' : key ? 'unknown' : 'none',
    paymentLinkSet: /^plink_/.test(linkId),
  };
  if (!key) return out;
  const q = linkId ? '?limit=1&payment_link=' + encodeURIComponent(linkId) : '?limit=1';
  const r = await fetch('https://api.stripe.com/v1/checkout/sessions' + q, { headers: { Authorization: 'Bearer ' + key } });
  out.stripeStatus = r.status;
  out.canReadCheckoutSessions = r.ok;
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    out.stripeErrorType = (e.error && e.error.type) || 'unknown';
  }
  out.allGood = out.canReadCheckoutSessions && out.keyMode === 'live' && out.paymentLinkSet;
  return out;
}

module.exports = async (req, res) => {
  const { session_id: sessionId, file, check } = req.query || {};
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('X-Robots-Tag', 'noindex');

  if (check) {
    try { return res.status(200).json(await selfTest()); }
    catch (e) { return res.status(200).json({ error: 'Could not reach Stripe' }); }
  }

  if (!sessionId || !/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) {
    return res.status(400).json({ ok: false, error: 'Missing or invalid purchase reference.' });
  }
  let v;
  try { v = await verify(sessionId); } catch (e) { v = { ok: false, status: 502, error: 'Could not reach the payment provider. Please try again.' }; }
  if (!v.ok) return res.status(v.status).json({ ok: false, error: v.error });

  if (!file) {
    return res.status(200).json({ ok: true, files: Object.keys(FILES).sort().map(id => ({ id, title: FILES[id].title })) });
  }
  const f = FILES[file];
  if (!f) return res.status(404).json({ ok: false, error: 'File not found.' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="' + f.filename + '"');
  return res.status(200).send(Buffer.from(f.data, 'base64'));
};
