/* What an account sells: 'art', 'fashion' (clothing) or 'both'.
 *
 * Chosen once in onboarding ("What do you sell?") and changeable in Settings.
 *   personal account  → vero_profile.sells (falls back to the onboarding answer)
 *   business account  → vero_seller_profile.category (the store's "What you sell")
 *
 * My Products reads it: 'both' splits the pieces into Art and Clothing;
 * a single choice shows only that kind, under "My Art Pieces" / "My Clothing".
 */
(function () {
    if (window.veroSells) return;
    function read(k) { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch (e) { return {}; } }
    function norm(v) { return v === 'art' || v === 'fashion' || v === 'both' ? v : ''; }
    function activeAcct() { try { return localStorage.getItem('vero_active_account') === 'seller' ? 'seller' : 'buyer'; } catch (e) { return 'buyer'; } }
    function onboardingAnswer() {
        var uid = (read('vero_session') || {}).userId, prefs = read('vero_user_preferences');
        var p = (uid && prefs[uid]) || {};
        return norm(p.sells);
    }
    function get(acct) {
        acct = acct || activeAcct();
        if (acct === 'seller') return norm(read('vero_seller_profile').category) || 'both';
        return norm(read('vero_profile').sells) || onboardingAnswer() || 'both';
    }
    function set(acct, v) {
        v = norm(v); if (!v) return;
        acct = acct || activeAcct();
        var key = acct === 'seller' ? 'vero_seller_profile' : 'vero_profile';
        var o = read(key);
        if (acct === 'seller') o.category = v; else o.sells = v;
        try { localStorage.setItem(key, JSON.stringify(o)); } catch (e) {}
    }
    // The products page's name for this choice.
    function title(v, short) {
        if (v === 'art') return short ? 'Art Pieces' : 'My Art Pieces';
        if (v === 'fashion') return short ? 'Clothing' : 'My Clothing';
        return short ? 'Products' : 'My Products';
    }
    // A listing's kind, as the upload flows write it.
    function kindOf(p) { return p && (p.category === 'art' || p.type === 'art') ? 'art' : 'fashion'; }
    window.veroSells = { get: get, set: set, title: title, kindOf: kindOf, activeAcct: activeAcct };
})();
