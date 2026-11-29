(function () {
   const SUPABASE_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

    async function initBannerSettings() {
        const cards = Array.from(document.querySelectorAll('div, form, section'));
        const settingsCard = cards.reverse().find(el =>
            el.innerText && el.innerText.includes('দোকানের সাধারণ সেটিংস') && el.innerText.includes('সেটিংস আপডেট করুন') && el.offsetHeight < 800
        );
        if (!settingsCard) return;

        const updateBtn = Array.from(settingsCard.querySelectorAll('button')).find(btn => btn.innerText.includes('সেটিংস আপডেট করুন'));
        if (!updateBtn) return;

        const box = document.createElement('div');
        box.style.cssText = 'margin: 15px 0; padding-top: 15px; border-top: 1px dashed #cbd5e1;';
        box.innerHTML = `
            <div style="display:flex; justify-content:space-between; margin-bottom:10px;">
                <b style="color:#dc2626;">⏳ ধামাকা অফার ব্যানার সেটিংস</b>
                <span id="offer-auto-status" style="font-size:12px; font-weight:bold;"></span>
            </div>
            <label style="display:flex; gap:8px; font-weight:bold; margin-bottom:10px; cursor:pointer;">
                <input type="checkbox" id="shop-offer-active"> অফার ব্যানার চালু রাখুন
            </label>
            <label style="font-size:12px; font-weight:bold; color:#b45309;">উপরের হলুদ ব্যাজের লেখা:</label>
            <input type="text" id="shop-offer-badge" style="width:100%; padding:7px; margin:4px 0 10px; border:1px solid #fcd34d; background:#fffbeb; border-radius:6px; box-sizing:border-box;">
            <label style="font-size:12px; font-weight:bold;">মূল শিরোনাম (বড় লেখা):</label>
            <input type="text" id="shop-offer-text" style="width:100%; padding:7px; margin:4px 0 10px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box;">
            <label style="font-size:12px; font-weight:bold;">নিচের বিবরণ (ছোট লেখা):</label>
            <textarea id="shop-offer-subtext" rows="2" style="width:100%; padding:7px; margin:4px 0 10px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box;"></textarea>
            <label style="font-size:12px; font-weight:bold;">ব্যানার শেষ হওয়ার তারিখ ও সময়:</label>
            <input type="datetime-local" id="shop-offer-endtime" style="width:100%; padding:7px; margin-top:4px; border:1px solid #cbd5e1; border-radius:6px; box-sizing:border-box;">
        `;
        updateBtn.parentNode.insertBefore(box, updateBtn);

        const activeIn = document.getElementById('shop-offer-active');
        const badgeIn = document.getElementById('shop-offer-badge');
        const textIn = document.getElementById('shop-offer-text');
        const subIn = document.getElementById('shop-offer-subtext');
        const timeIn = document.getElementById('shop-offer-endtime');
        const status = document.getElementById('offer-auto-status');
        let rowId = null;

        const res = await fetch(`${SUPABASE_URL}/rest/v1/shop_settings?select=id,offer_active,offer_end_time,promo_badge_text,promo_banner_text,promo_sub_text&limit=1`, {
            headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` }
        });
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
            const cur = data.shift();
            rowId = cur.id;
            activeIn.checked = Boolean(cur.offer_active);
            if (cur.promo_badge_text) badgeIn.value = cur.promo_badge_text;
            if (cur.promo_banner_text) textIn.value = cur.promo_banner_text;
            if (cur.promo_sub_text) subIn.value = cur.promo_sub_text;
            if (cur.offer_end_time) {
                const d = new Date(cur.offer_end_time);
                d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
                timeIn.value = d.toISOString().slice(0, 16);
            }
        }

        async function save() {
            if (!rowId) return;
            status.style.color = '#d97706'; status.textContent = 'সেভ হচ্ছে...';
            const ok = await fetch(`${SUPABASE_URL}/rest/v1/shop_settings?id=eq.${rowId}`, {
                method: 'PATCH',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    offer_active: activeIn.checked,
                    promo_badge_text: badgeIn.value,
                    promo_banner_text: textIn.value,
                    promo_sub_text: subIn.value,
                    offer_end_time: timeIn.value ? new Date(timeIn.value).toISOString() : null
                })
            });
            status.style.color = ok.ok ? '#16a34a' : '#dc2626';
            status.textContent = ok.ok ? '✅ সেভ হয়েছে' : '❌ ব্যর্থ';
        }

        [activeIn, badgeIn, textIn, subIn, timeIn].forEach(el => el.addEventListener('change', save));
        updateBtn.addEventListener('mousedown', save);
    }

    document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', initBannerSettings) : initBannerSettings();
})();
