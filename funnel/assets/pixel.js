/**
 * KROW FUNNEL - META PIXEL (load after config.js on every funnel page)
 * ===================================================================
 * - PageView fires on every page.
 * - ViewContent is the conversion event the Leads campaign optimises on
 *   (see "CPL OPTIMIZATION TRICK - VIEW CONTENT PIXEL SWAP" in meta-ads-strategy.md).
 *   It fires ONCE per registration, on the first page after the opt-in form, and only when
 *   the quiz answers qualify: owner = yes, plus a revenue answer and a biggest-challenge answer.
 *   It never fires on the landing page, the quiz or the opt-in page itself.
 */
(function () {
  if (!window.KROW || !KROW.META_PIXEL_ID) return;

  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');

  fbq.disablePushState = true;   // stop Meta auto-firing a 2nd PageView when the URL is cleaned up (replaceState)
  fbq('init', KROW.META_PIXEL_ID);
  var hero = KROW.HERO || 'plain';   // ad heading tag, see config.js
  fbq('track', 'PageView', { hero_variant: hero });

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  var registeredEmail = get('funnel_registered_email');      // set by 2-optin.html on submit
  var qualifies = get('funnel_is_owner') === 'yes'            // quiz step 1
               && get('funnel_goal') !== ''                   // quiz step 2: biggest challenge
               && get('funnel_q1') !== '';                    // quiz step 3: revenue
  var alreadySent = get('funnel_vc_sent_for') === registeredEmail;

  // Enforce the header rule: never on the landing page, quiz or opt-in page, even if this browser still holds an old registration.
  var path = location.pathname.toLowerCase();
  var entryPage = /(^\/masterclass\/?$)|1-landing|2-quiz|2-optin|\/quiz|\/register|\/optin/.test(path) || path === '/';

  if (registeredEmail && qualifies && !alreadySent && !entryPage) {
    fbq('track', 'ViewContent', { content_name: 'Qualified Registration', content_category: hero, hero_variant: hero });
    try { localStorage.setItem('funnel_vc_sent_for', registeredEmail); } catch (e) {}
  }
})();
