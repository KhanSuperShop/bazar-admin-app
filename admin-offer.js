(function () {
    const SUPABASE_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

    async function injectIntoShopSettings() {
        // "দোকানের সাধারণ সেটিংস" কার্ডটি খুঁজে বের করা
        const cards = Array.from(document.querySelectorAll('div, form, section'));
        const settingsCard = cards.reverse().find(el =>
            el.innerText &&
            el.innerText.includes('দোকানের সাধারণ সেটিংস') &&
            el.innerText.includes('সেটিংস আপডেট করুন') &&
            el.offsetHeight < 800
        );

        if (!settingsCard) return;

        // "সেটিংস আপডেট করুন" বাটনটি খুঁজে বের করা
        const updateBtn = Array.from(settingsCard.querySelectorAll('button')).find(btn =>
            btn.innerText && btn.innerText.includes('সেটিংস আপডেট করুন')
        );

        if (!updateBtn) return;

        // নতুন কন্ট্রোল সেকশন তৈরি (যা দেখতে দোকানের সাধারণ সেটিংসের অংশ মনে হবে)
        const offerWrapper = document.createElement('div');
        offerWrapper.style.cssText = 'margin-top: 15px; padding-top: 15px; border-top: 1px dashed #cbd5e1; margin-bottom: 15px;';
        offerWrapper.innerHTML = `
            <div style="font-weight: bold; color: #dc2626; margin-bottom: 10px; font-size: 15px;">
                ⏳ ধামাকা অফার ব্যানার ও টাইমার সেটিংস
            </div>
            <div style="margin-bottom: 10px;">
                <label style="display: flex; align-items: center; gap: 8px; cursor: pointer; font-weight: bold; font-size: 14px; color: #1e293b;">
                    <input type="checkbox" id="shop-offer-active" style="width: 17px; height: 17px;">
                    অফার ব্যানার চালু রাখুন (On/Off)
                </label>
            </div>
            <div style="margin-bottom: 10px;">
                <label style="display: block; font-size: 13px; font-weight: bold; color: #334155; margin-bottom: 4px;">
                    অফার ব্যানারের লেখা (যা লিখতে চান):
                </label>
                <textarea id="shop-offer-text" rows="2" placeholder="যেমন: 🔥 ঈদ ধামাকা অফার! সব পণ্যে ২০% ছাড়!" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; box-sizing: border-box;"></textarea>
            </div>
            <div>
                <label style="display: block; font-size: 13px; font-weight: bold; color: #334155; margin-bottom: 4px;">
                    অফার শেষ হওয়ার তারিখ ও সময়:
                </label>
                <input type="datetime-local" id="shop-offer-endtime" style="width: 100%; padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 14px; box-sizing: border-box;">
            </div>
        `;

        // "সেটিংস আপডেট করুন" বাটনের ঠিক উপরে বসিয়ে দেওয়া
        updateBtn.parentNode.insertBefore(offerWrapper, updateBtn);

        const activeInput = document.getElementById('shop-offer-active');
        const textInput = document.getElementById('shop-offer-text');
        const timeInput = document.getElementById('shop-offer-endtime');
        let rowId = null;

        // ১. Supabase থেকে বর্তমান তথ্য লোড করা
        try {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/shop_settings?select=id,offer_active,offer_end_time,offer_text&limit=1`, {
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`
                }
            });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                const current = data.shift();
                rowId = current.id;
                activeInput.checked = Boolean(current.offer_active);
                if (current.offer_text) textInput.value = current.offer_text;

                if (current.offer_end_time) {
                    const localDate = new Date(current.offer_end_time);
                    localDate.setMinutes(localDate.getMinutes() - localDate.getTimezoneOffset());
                    timeInput.value = localDate.toISOString().slice(0, 16);
                }
            }
        } catch (err) {
            console.error("Offer settings load error:", err);
        }

        // ২. "সেটিংস আপডেট করুন" বাটনে ক্লিক করলে এই তথ্যগুলোও সেভ হবে
        updateBtn.addEventListener('click', async () => {
            if (!rowId) return;
            const endTimeVal = timeInput.value ? new Date(timeInput.value).toISOString() : null;

            await fetch(`${SUPABASE_URL}/rest/v1/shop_settings?id=eq.${rowId}`, {
                method: 'PATCH',
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=minimal'
                },
                body: JSON.stringify({
                    offer_active: activeInput.checked,
                    offer_text: textInput.value,
                    offer_end_time: endTimeVal
                })
            });
        });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', injectIntoShopSettings);
    } else {
        injectIntoShopSettings();
    }
})();
