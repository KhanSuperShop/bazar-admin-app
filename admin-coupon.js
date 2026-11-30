(function () {
    const SUPABASE_URL = 'https://kuecacvhadqzywvkmauo.supabase.co'; 
    const SUPABASE_ANON_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

    const waitSettings = setInterval(() => {
        const cards = Array.from(document.querySelectorAll('div, form, section'));
        const targetCard = cards.reverse().find(el =>
            el.innerText && el.innerText.includes('দোকানের সাধারণ সেটিংস') && el.offsetHeight < 1200
        );
        if (!targetCard) return;

        clearInterval(waitSettings);

        const couponCard = document.createElement('div');
        couponCard.style.cssText = 'background: #ffffff; border: 2px solid #7c3aed; border-radius: 10px; padding: 16px; margin: 0 0 16px 0; max-width: 100%; box-shadow: 0 4px 10px rgba(0,0,0,0.06); font-family: Arial, sans-serif;';
        couponCard.innerHTML = `
            <h3 style="margin: 0 0 12px 0; color: #6d28d9; font-size: 16px;">🎟️ প্রোমো কোড / কুপন ম্যানেজমেন্ট</h3>
            <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; margin-bottom: 10px;">
                <input type="text" id="cp-code" placeholder="কোড (যেমন: EID100)" style="padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px; text-transform: uppercase;">
                <select id="cp-type" style="padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px;">
                    <option value="flat">নির্দিষ্ট টাকা (৳)</option>
                    <option value="percent">শতকরা ছাড় (%)</option>
                </select>
                <input type="number" id="cp-val" placeholder="ছাড়ের পরিমাণ" style="padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px;">
                <input type="number" id="cp-min" placeholder="সর্বনিম্ন অর্ডার (৳)" style="padding: 8px; border: 1px solid #cbd5e1; border-radius: 6px;">
            </div>
            <button id="cp-add-btn" style="background: #7c3aed; color: #fff; border: none; padding: 9px 16px; border-radius: 6px; font-weight: bold; cursor: pointer; width: 100%;">
                + নতুন কুপন যোগ করুন
            </button>
            <div id="cp-list" style="margin-top: 12px;"></div>
        `;

        // বাম কলামের একদম উপরে বসানো
        const leftColumn = targetCard.parentElement;
        if (leftColumn) {
            leftColumn.insertBefore(couponCard, leftColumn.firstChild);
        } else {
            targetCard.insertAdjacentElement('beforebegin', couponCard);
        }

        const listBox = document.getElementById('cp-list');
        const addBtn = document.getElementById('cp-add-btn');

        async function loadCoupons() {
            const res = await fetch(`${SUPABASE_URL}/rest/v1/coupons?select=*&order=id.desc`, {
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` }
            });
            const data = await res.json();
            if (!Array.isArray(data)) return;

            listBox.innerHTML = data.map(c => `
                <div style="display:flex; justify-content:space-between; align-items:center; background:#f5f3ff; border:1px solid #ddd6fe; padding:8px 10px; border-radius:6px; margin-top:6px; font-size:13px;">
                    <div>
                        <b style="color:#5b21b6;">${c.code}</b> — ছাড়: <b>${c.discount_value}${c.discount_type === 'percent' ? '%' : '৳'}</b> (সর্বনিম্ন: ৳${c.min_order})
                    </div>
                    <div style="display:flex; gap:6px;">
                        <button onclick="window.toggleCoupon(${c.id}, ${!c.is_active})" style="background:${c.is_active ? '#16a34a' : '#64748b'}; color:#fff; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:11px;">
                            ${c.is_active ? 'চালু' : 'বন্ধ'}
                        </button>
                        <button onclick="window.deleteCoupon(${c.id})" style="background:#dc2626; color:#fff; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:11px;">✕</button>
                    </div>
                </div>
            `).join('');
        }

        window.toggleCoupon = async (id, status) => {
            await fetch(`${SUPABASE_URL}/rest/v1/coupons?id=eq.${id}`, {
                method: 'PATCH',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ is_active: status })
            });
            loadCoupons();
        };

        window.deleteCoupon = async (id) => {
            await fetch(`${SUPABASE_URL}/rest/v1/coupons?id=eq.${id}`, {
                method: 'DELETE',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}` }
            });
            loadCoupons();
        };

        addBtn.addEventListener('click', async () => {
            const code = document.getElementById('cp-code').value.trim().toUpperCase();
            const type = document.getElementById('cp-type').value;
            const val = Number(document.getElementById('cp-val').value);
            const min = Number(document.getElementById('cp-min').value) || 0;

            if (!code || val <= 0) return alert('সঠিক কুপন কোড ও ছাড়ের পরিমাণ দিন!');

            await fetch(`${SUPABASE_URL}/rest/v1/coupons`, {
                method: 'POST',
                headers: { 'apikey': SUPABASE_ANON_KEY, 'Authorization': `Bearer ${SUPABASE_ANON_KEY}`, 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, discount_type: type, discount_value: val, min_order: min, is_active: true })
            });

            document.getElementById('cp-code').value = '';
            document.getElementById('cp-val').value = '';
            document.getElementById('cp-min').value = '';
            loadCoupons();
        });

        loadCoupons();
    }, 500);
})();
