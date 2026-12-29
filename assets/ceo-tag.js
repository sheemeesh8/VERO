/* A "CEO" tag beside the owner's own name, seen by the owner only.
 *
 * The site has no server, so it cannot tell who the owner is by itself. The owner
 * opens a private link once (ceo.html#<code>); the code stays on that device and
 * only its SHA-256 fingerprint is written here. ceo.html#off removes it.
 * The tag is tied to the account that is signed in, so another account on the
 * same device does not get it. */
(function () {
    'use strict';
    var KEY = 'vero_ceo', FINGERPRINT = '0f90a12b64fe9e12be41d4a4ef85c925ce1528aa63faefe61563f517fc5ec6fd';

    function read(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
    function account() { var s = read('vero_session'); return (s && s.userId) || ''; }
    function fingerprint(text) {
        if (!window.crypto || !crypto.subtle) return Promise.resolve('');
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buf) {
            return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
        });
    }
    function apply() {
        var saved = read(KEY);
        if (!saved || !saved.code) { document.documentElement.classList.remove('is-ceo'); return; }
        fingerprint(saved.code).then(function (print) {
            var me = account();
            if (print === FINGERPRINT && !saved.user && me) {
                saved.user = me;
                localStorage.setItem(KEY, JSON.stringify(saved));
            }
            document.documentElement.classList.toggle('is-ceo', print === FINGERPRINT && (!saved.user || saved.user === me));
        });
    }

    var style = document.createElement('style');
    style.textContent = '@layer ceo-tag {' +
        'html.is-ceo :where(.pfx-name, .sf-hname, #psaName, #saName, #storeRectName)::after {' +
        'content: "CEO" !important; display: inline-block !important; flex: none !important; align-self: center !important; vertical-align: middle !important;' +
        'position: static !important; width: auto !important; height: auto !important; margin: 0 0 0 8px !important; padding: 4px 9px 3px !important;' +
        'border: 0 !important; border-radius: 999px !important; background: #131313 !important; color: #fff !important; opacity: 1 !important; transform: none !important;' +
        'font: 600 11px/1.2 Involve, GoogleSansHe, sans-serif !important; letter-spacing: .06em !important; text-shadow: none !important; }' +
        'html.is-ceo .pfx-name::after { margin-left: 1px !important; }' +
        'html.is-ceo .sf-hname::after { background: #fff !important; color: #131313 !important; }' +
        '}';
    document.head.appendChild(style);

    // ceo.html calls this with the code from the private link.
    window.veroCeo = {
        claim: function (code) {
            return fingerprint(code).then(function (print) {
                if (print !== FINGERPRINT) return false;
                localStorage.setItem(KEY, JSON.stringify({ code: code, user: account() }));
                apply();
                return true;
            });
        },
        off: function () { localStorage.removeItem(KEY); apply(); }
    };
    window.addEventListener('storage', function (e) { if (e.key === KEY || e.key === 'vero_session') apply(); });
    window.addEventListener('pageshow', apply);
    apply();
})();
