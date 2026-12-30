/**
 * KROW FUNNEL - SINGLE-SOURCE CONFIG
 * ====================================
 * Change values here and they update everywhere.
 *
 * BEFORE GOING LIVE: fill in every TODO below.
 */

window.KROW = {
  // ── BRAND ─────────────────────────────────────────────────────────────────
  BRAND_NAME:  'Krow Med Spa Growth',
  BRAND_SHORT: 'Krow',
  DOMAIN:      'heykrow.com',

  // ── WEBINAR DATE / TIME ───────────────────────────────────────────────────
  // Format examples: 'Thursday, November 18' / 'Tue, Nov 18'
  WEBINAR_DATE_LONG:   'Tuesday, January 5',  // e.g. 'Thursday, November 18'
  WEBINAR_DATE_SHORT:  'Tue, Jan 5',             // e.g. 'Tue, Nov 18'
  WEBINAR_TIME:        '7:00 PM EST',
  WEBINAR_DAY:         'Tuesday',              // plain day name for sentences
  WEBINAR_DURATION:    '80 minutes',

  // Full display used in CTAs: e.g. "Tue, Nov 18 · 7:00 PM EST"
  get WEBINAR_DATETIME() {
    return this.WEBINAR_DATE_SHORT + ' \u00b7 ' + this.WEBINAR_TIME;
  },

  // Full sentence: e.g. "Thursday, November 18 at 7:00 PM EST"
  get WEBINAR_DATETIME_FULL() {
    return this.WEBINAR_DATE_LONG + ' at ' + this.WEBINAR_TIME;
  },

  // Top-bar banner text: e.g. "Free LIVE Masterclass • Tue, Jan 5 • 7:00 PM EST"
  get WEBINAR_TOPBAR() {
    return 'Free LIVE Masterclass \u2022 ' + this.WEBINAR_DATE_SHORT + ' \u2022 ' + this.WEBINAR_TIME;
  },

  // ── LINKS (fill in before launch) ─────────────────────────────────────────
  CALENDLY_URL:     'https://calendly.com/kylemicallef01/strategy-session',
  // Webinar start in UTC (Tue Jan 5, 7:00 PM EST = Jan 6 00:00 UTC). Change this with the date above.
  WEBINAR_START_UTC: '20270106T000000Z',
  WEBINAR_END_UTC:   '20270106T011500Z',  // start + 75 minutes

  // Google Calendar "add event" link, built from the date above. No need to edit.
  get ADD_TO_CAL_URL() {
    return 'https://calendar.google.com/calendar/render?action=TEMPLATE' +
      '&text=' + encodeURIComponent('Med Spa Growth Webinar: 5 Revenue Systems') +
      '&dates=' + this.WEBINAR_START_UTC + '/' + this.WEBINAR_END_UTC +
      '&details=' + encodeURIComponent('Your personal join link is in your confirmation email and your text reminders. Use that link to get in. Bring your VIP Kit Scorecard if you have it.') +
      '&location=' + encodeURIComponent('Online (your personal join link is in your email and texts)');
  },
  ZOOM_JOIN_URL:    '#',  // Not used by any page. The join link goes out by email and SMS.

  // ── PAYMENTS ──────────────────────────────────────────────────────────────
  STRIPE_SPRINT_URL:           'https://buy.stripe.com/7sY00igNt4O25iq5QC53O05',  // Strategy Sprint - $1,960 webinar price
  STRIPE_SPRINT_STANDARD_URL:  'https://buy.stripe.com/9B600i7cT4O2dOWdj453O02',  // Strategy Sprint - $2,800 standard
  STRIPE_ANALYSIS_URL:         'https://buy.stripe.com/aFa9AS8gX3JYfX492O53O04',  // Med Spa Performance Analysis - $5,950 webinar price
  STRIPE_ANALYSIS_STANDARD_URL:'https://buy.stripe.com/bJe28q0Ov4O29yG6UG53O00',  // Med Spa Performance Analysis - $8,500 standard
  STRIPE_ACCELERATOR_URL:      'https://buy.stripe.com/14A4gyfJp1BQ6mu0wi53O06',  // Scale Accelerator - $17,990 webinar / $25,700 standard
  STRIPE_VIP_KIT_URL:     'https://buy.stripe.com/28EfZggNt5S6eT092O53O03',

  // ── N8N WEBHOOK ───────────────────────────────────────────────────────────
  // Set this once and both the optin form and survey will use it automatically.
  // Format: 'https://YOUR_N8N_INSTANCE/webhook/webinar-registration'
  // n8n flow: optin-form payload → register in WebinarJam (add WJ API key in n8n)
  //                              → add to MailerLite with tags
  //                              → log to Google Sheet
  N8N_WEBHOOK_URL: 'https://n8n.srv1412039.hstgr.cloud/webhook/webinar-registration',

  // ── META PIXEL ────────────────────────────────────────────────────────────
  META_PIXEL_ID: '29018751841125672',

};

// ── ORGANIC VISITORS DON'T FIRE THE PIXEL ─────────────────────────────────
// The heykrow.com home-page button sends people to /quiz?src=site. Anyone who arrives
// that way is marked organic in this browser, and META_PIXEL_ID is blanked so every
// pixel on every funnel page stays off (PageView, ViewContent, Schedule, all of it).
// Ad traffic is never affected: it has no src=site, and a visit carrying fbclid, a
// Facebook/Instagram utm_source or ?src=ad clears the organic mark straight away.
// To test an ad link in a browser you've used organically, add ?src=ad to the URL.
(function () {
  try {
    var q = new URLSearchParams(location.search);
    var paid = q.has('fbclid') || q.get('src') === 'ad' ||
               /^(fb|facebook|meta|ig|instagram)/i.test(q.get('utm_source') || '');
    if (paid) localStorage.removeItem('krow_organic');
    else if (q.get('src') === 'site') localStorage.setItem('krow_organic', '1');
    if (!paid && localStorage.getItem('krow_organic') === '1') window.KROW.META_PIXEL_ID = '';
  } catch (e) {}
})();

/**
 * AD HEADING TAG (landing page hero variant)
 * ==========================================
 * Ads link to /masterclass?v=<tag>. The tag is saved here on the first page that loads
 * (config.js is on every funnel page) and read back by the landing page hero, the Meta pixel
 * and every n8n webhook post, so each registration and survey answer carries its heading.
 * Valid tags and their headings: docs/master-messaging.md (LANDING PAGE HERO VARIANTS BY AD).
 * A tag in the URL wins and replaces the saved one. No tag and nothing saved = 'plain'.
 */
(function () {
  var TAGS = ['plain', 'growth', 'plateau', 'lapsed', 'leakage', 'bottleneck'];
  var tag = '';
  try { tag = (new URLSearchParams(location.search).get('v') || '').toLowerCase(); } catch (e) {}
  if (tag === 'outcome') tag = 'growth'; // old tag, kept so any ad still using v=outcome lands on the growth heading
  if (TAGS.indexOf(tag) === -1) {
    tag = '';
    try { tag = localStorage.getItem('funnel_hero') || ''; } catch (e) {}
    if (TAGS.indexOf(tag) === -1) tag = 'plain';
  }
  try { localStorage.setItem('funnel_hero', tag); } catch (e) {}
  window.KROW.HERO = tag;
})();

/**
 * KROW.sendLead(payload): sends a submission through /api/lead (retries + private email alert if n8n fails),
 * falling back to the n8n webhook directly if the site function is unreachable. Returns a promise that never rejects.
 */
window.KROW.sendLead = function (payload) {
  var body = JSON.stringify(payload);
  var opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true };
  return fetch('/api/lead', opts)
    .then(function (r) { if (!r.ok) throw new Error('lead api ' + r.status); })
    .catch(function () { return fetch(window.KROW.N8N_WEBHOOK_URL, opts); })
    .catch(function () {});
};

/**
 * UTM capture: saves utm_source / utm_medium / utm_campaign / utm_content / utm_term from the landing URL
 * so the opt-in can send them with the lead. New tags in the URL replace the saved ones; no tags keeps the saved ones.
 * KROW.utm() returns the saved set as an object.
 */
(function () {
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var found = {}, any = false;
  try {
    var q = new URLSearchParams(location.search);
    KEYS.forEach(function (k) { var v = q.get(k); if (v) { found[k] = v.slice(0, 120); any = true; } });
    if (any) localStorage.setItem('funnel_utm', JSON.stringify(found));
  } catch (e) {}
  window.KROW.utm = function () {
    try { return JSON.parse(localStorage.getItem('funnel_utm') || '{}'); } catch (e) { return {}; }
  };
})();

/**
 * CLEAN ADDRESS BAR
 * =================
 * By this point the tags above are saved (funnel_hero, funnel_utm), so the long tracking
 * query (v, utm_*, fbclid, src) can be hidden. The Meta pixel reads fbclid when it starts, so
 * we wait for the page load, make sure the _fbc click cookie exists (same format the pixel writes),
 * then swap the URL without reloading. Other query params are left alone.
 * To keep the full URL while testing, add &noclean=1.
 */
(function () {
  var STRIP = ['v', 'src', 'fbclid', 'utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  function clean() {
    try {
      var u = new URL(location.href);
      if (u.searchParams.has('noclean')) return;
      var fbclid = u.searchParams.get('fbclid');
      if (fbclid && window.KROW.META_PIXEL_ID && !/(^|;\s*)_fbc=/.test(document.cookie)) {
        document.cookie = '_fbc=fb.1.' + Date.now() + '.' + encodeURIComponent(fbclid) +
          ';max-age=7776000;path=/;domain=.' + window.KROW.DOMAIN + ';SameSite=Lax';
      }
      var changed = false;
      STRIP.forEach(function (k) { if (u.searchParams.has(k)) { u.searchParams.delete(k); changed = true; } });
      if (changed) history.replaceState(null, '', u.pathname + u.search + u.hash);
    } catch (e) {}
  }
  if (document.readyState === 'complete') setTimeout(clean, 300);
  else window.addEventListener('load', function () { setTimeout(clean, 300); });
})();
