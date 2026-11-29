(function () {
   const SUPABASE_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
    const SUPABASE_ANON_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

    const waitCard = setInterval(() => {
        const cards = Array.from(document.querySelectorAll('div, form, section'));
        const quickCard = cards.reverse().find(el =>
            el.innerText && el.innerText.includes('দ্রুত দাম, ছাড় (%) ও স্টক আপডেট') && el.offsetHeight < 700
        );
        if (!quickCard) return;

        const selectEl = quickCard.querySelector('select');
        const saveBtn = Array.from(quickCard.querySelectorAll('button')).find(b => b.innerText.includes('দাম, ছাড় ও স্টক আপডেট করুন'));
        if (!selectEl || !saveBtn) return;

        clearInterval(waitCard); // কার্ড পাওয়া গেছে, অপেক্ষা বন্ধ

        const box = document.createElement('div');
        box.style.cssText = 'margin: 12px 0; padding: 10px; background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;';
        box.innerHTML = `
            <label style="font-size:13px; font-weight:bold; color:#dc2626;">📅 এই পণ্যের অফার শেষ হওয়ার তারিখ ও সময় (ঐচ্ছিক):</label>
            <input type="datetime-local" id="prod-offer-date" style="width:100%; padding:8px; margin-top:5px; border:1px solid #fca5a5; border-radius:5px; box-sizing:border-box;">
            <div id="prod-date-msg" style="font-size:12px; color:#16a34a; font-weight:bold; margin-top:4px;"></div>
        `;
        saveBtn.parentNode.insertBefore(box, saveBtn);

        const dateIn = document.getElementById('prod-offer-date');
        const msg = document.getElementById('prod-date-msg');

        selectEl.addEventListener('change', async () => {
            dateIn.value = ''; msg.textContent = '';
            if (!selectEl.value) return;
            const res = await fetch(`${SUPABASE_URL}/rest/v1/products?id=eq.${selectEl.value}&select=offer_end_date`, {
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` }
            });
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
                const item = data.shift();
                if (item && item.offer_end_date) {
                    const d = new Date(item.offer_end_date);
                    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
                    dateIn.value = d.toISOString().slice(0, 16);
                }
            }
        });

        saveBtn.addEventListener('mousedown', async () => {
            if (!selectEl.value) return;
            await fetch(`${SUPABASE_URL}/rest/v1/products?id=eq.${selectEl.value}`, {
                method: 'PATCH',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ offer_end_date: dateIn.value ? new Date(dateIn.value).toISOString() : null })
            });
            msg.textContent = '✅ পণ্যের অফার তারিখ সেভ হয়েছে';
        });
    }, 400);
})();
