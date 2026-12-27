// Lead intake with backup (Vercel serverless function, no dependencies).
//
// POST /api/lead  (JSON body from the opt-in form)
//   1. forwards the lead to the n8n webhook (2 attempts, 7s timeout each)
//   2. opt-in submissions: emails Kyle a private copy of EVERY lead (in parallel), so no lead depends on n8n or Google Sheets
//      survey / VIP submissions: no email unless n8n fails
//   3. if n8n fails both attempts, an email with subject "n8n FAILED" goes out
// Always answers 200 so the visitor continues through the funnel. Nothing is ever readable
// through this endpoint (POST only, returns {ok:true}); leads live only in the email and the private Vercel logs.
//
// Vercel environment variables:
//   RESEND_API_KEY   Resend API key (resend.com, free plan). Sign up with the alert address below.
//   ALERT_EMAIL      where backups/alerts go (default kylemicallef01@gmail.com)
//   N8N_WEBHOOK_URL  optional override of the n8n webhook
const N8N = process.env.N8N_WEBHOOK_URL || 'https://n8n.srv1412039.hstgr.cloud/webhook/webinar-registration';
const TO = process.env.ALERT_EMAIL || 'kylemicallef01@gmail.com';

async function postToN8n(body) {
  let last = '';
  for (let i = 0; i < 2; i++) {
    try {
      const r = await fetch(N8N, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(7000),
      });
      if (r.ok) return { ok: true };
      last = 'HTTP ' + r.status;
    } catch (e) {
      last = String(e && e.message || e);
    }
    await new Promise(function (res) { setTimeout(res, 800 * (i + 1)); });
  }
  return { ok: false, error: last };
}

let lastEmailStatus = 'not attempted';
async function sendEmail(subject, text) {
  const key = process.env.RESEND_API_KEY;
  if (!key) { console.error('RESEND_API_KEY not set; backup email skipped'); lastEmailStatus = 'no key'; return false; }
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: 'Krow Leads <onboarding@resend.dev>', to: [TO], subject, text }),
      signal: AbortSignal.timeout(8000),
    });
    lastEmailStatus = r.ok ? 'sent' : 'error ' + r.status;
    if (!r.ok) console.error('Resend error', r.status, await r.text());
    return r.ok;
  } catch (e) {
    lastEmailStatus = 'failed';
    console.error('Resend failed', e && e.message);
    return false;
  }
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false }); return; }

  let lead = req.body;
  if (typeof lead === 'string') { try { lead = JSON.parse(lead); } catch (e) { lead = null; } }
  if (!lead || typeof lead !== 'object') { res.status(400).json({ ok: false }); return; }

  lead.received_at = new Date().toISOString();
  console.log('LEAD', JSON.stringify(lead));

  const lines = Object.keys(lead).map(function (k) { return k + ': ' + lead[k]; }).join('\n');
  const who = (lead.name || '') + ' <' + lead.email + '>';
  const isOptin = lead.source === 'optin-form';
  // Opt-ins: backup copy of every lead, in parallel with n8n. Other submissions (survey, VIP flag): email only if n8n fails.
  const results = await Promise.all([postToN8n(lead), isOptin ? sendEmail('New lead: ' + who, 'Backup copy of every lead.\n\n' + lines) : Promise.resolve(true)]);
  const n8n = results[0];
  if (!n8n.ok) await sendEmail('n8n FAILED (' + (lead.source || 'unknown') + ') - add by hand: ' + who, 'n8n did NOT accept this submission (' + n8n.error + '). Add it to the sheet by hand.\n\n' + lines);

  res.status(200).json({ ok: true, n8n: n8n.ok, email: lastEmailStatus });
};
