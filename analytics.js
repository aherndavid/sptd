/* SPTD: Google Analytics (G-ERRJY16GZQ), only after the visitor says yes.
   Loaded on every page (index, terms, privacy, cookies). Nothing is sent to Google and no
   cookie is set until "Accept" is tapped (UK PECR). The choice is kept in localStorage
   as sptd-analytics = granted | denied. The cookie policy's "Change your choice" link calls
   sptdAnalytics.ask(). Styles are inline so it works with Tailwind and legal.css alike. */
(function () {
    var GA_ID = 'G-ERRJY16GZQ';
    var KEY = 'sptd-analytics';
    var loaded = false;

    function getChoice() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
    function setChoice(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }

    function load() {
        if (loaded) return;
        loaded = true;
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () { dataLayer.push(arguments); };
        gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
        gtag('js', new Date());
        gtag('config', GA_ID);
        var s = document.createElement('script');
        s.async = true;
        s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID;
        document.head.appendChild(s);
    }

    // Remove Google Analytics cookies (_ga, _ga_XXXX) after someone says no
    function clearCookies() {
        var host = location.hostname.replace(/^www\./, '');
        document.cookie.split(';').forEach(function (c) {
            var name = c.split('=')[0].trim();
            if (!/^_ga/.test(name)) return;
            ['', '; domain=' + host, '; domain=.' + host].forEach(function (d) {
                document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + d;
            });
        });
    }

    function hide() { var b = document.getElementById('sptd-consent'); if (b) b.remove(); }

    function decide(v) {
        var was = getChoice();
        setChoice(v);
        hide();
        if (v === 'granted') load();
        else {
            if (window.gtag) gtag('consent', 'update', { analytics_storage: 'denied' });
            clearCookies();
            if (was === 'granted' && loaded) location.reload();   // stop the already-loaded tag
        }
    }

    function ask() {
        if (document.getElementById('sptd-consent')) return;
        var b = document.createElement('div');
        b.id = 'sptd-consent';
        b.setAttribute('role', 'dialog');
        b.setAttribute('aria-label', 'Analytics cookies');
        b.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;max-width:560px;margin:0 auto;background:#1C1C1B;border:1px solid #2E2D2B;border-radius:16px;padding:16px 18px;color:#E2DED6;font:14px/1.5 Barlow,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
        b.innerHTML =
            '<p style="margin:0 0 12px">Can we use Google Analytics cookies to see how SPTD is used? They help us make the site better. ' +
            '<a href="/cookies.html#analytics" style="color:#FF6A13">Cookie policy</a></p>' +
            '<div style="display:flex;gap:8px;justify-content:flex-end">' +
            '<button type="button" data-v="denied" style="cursor:pointer;background:transparent;color:#E2DED6;border:1px solid #3A3936;border-radius:10px;padding:9px 16px;font:700 17px/1 Barlow Condensed,sans-serif;letter-spacing:.01em;text-transform:uppercase">No thanks</button>' +
            '<button type="button" data-v="granted" style="cursor:pointer;background:#FF6A13;color:#0A0A0A;border:0;border-radius:10px;padding:9px 16px;font:700 17px/1 Barlow Condensed,sans-serif;letter-spacing:.01em;text-transform:uppercase">Accept</button>' +
            '</div>';
        b.addEventListener('click', function (e) {
            var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v');
            if (v) decide(v);
        });
        document.body.appendChild(b);
    }

    window.sptdAnalytics = { ask: ask, choice: getChoice };

    var choice = getChoice();
    if (choice === 'granted') load();
    else if (choice !== 'denied') {
        if (document.body) ask();
        else document.addEventListener('DOMContentLoaded', ask);
    }
})();
