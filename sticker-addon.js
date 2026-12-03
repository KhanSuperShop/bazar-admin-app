(function() {
  const SB_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
  const SB_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

  // ১. কাস্টম CSS স্টাইল (সার্চ, কুইক বাটন, কপি, এক্সপায়ারি এবং হিস্ট্রি টেবিলের জন্য)
  const styleFix = document.createElement('style');
  styleFix.innerHTML = `
    #barcodeContainer svg { height: 6.5mm !important; }
    .bc-text { font-size: 7.5px !important; }
    #stickerLiveTime { font-size: 6px; color: #000; margin-top: 1px; font-weight: bold; line-height: 1.05; }
    #topLiveClock { text-align: center; font-size: 13px; font-weight: bold; color: #1f6391; margin-bottom: 10px; background: #eef6fc; padding: 6px; border-radius: 5px; border: 1px solid #cce3f6; }
    #prodSearchInput { width: 100%; padding: 8px 10px; margin-top: 5px; margin-bottom: 4px; border: 1px solid #2980b9; border-radius: 5px; font-size: 14px; background: #f8fbff; box-sizing: border-box; }
    .quick-weights { display: flex; gap: 5px; margin-top: 6px; flex-wrap: wrap; }
    .qw-btn { flex: 1; padding: 6px 4px; font-size: 12px; font-weight: bold; background: #ecf0f1; color: #2c3e50; border: 1px solid #bdc3c7; border-radius: 4px; cursor: pointer; margin-top: 0; }
    .qw-btn:hover { background: #2980b9; color: #fff; border-color: #2980b9; }
    .extra-options { display: flex; gap: 10px; margin-top: 10px; }
    .extra-options > div { flex: 1; }
    .extra-options label { margin-top: 0; font-size: 12px; }
    .extra-options input, .extra-options select { padding: 7px; font-size: 13px; }
    .history-panel { margin-top: 20px; border-top: 2px solid #eee; padding-top: 12px; }
    .summary-box { display: flex; justify-content: space-between; background: #e8f8f5; border: 1px solid #a3e4d7; padding: 8px 12px; border-radius: 5px; font-size: 13px; font-weight: bold; color: #0e6251; margin-bottom: 10px; }
    .hist-table { width: 100%; border-collapse: collapse; font-size: 11px; }
    .hist-table th, .hist-table td { border: 1px solid #ddd; padding: 5px; text-align: left; }
    .hist-table th { background: #f4f6f9; color: #333; }
    .btn-reprint { background: #27ae60; color: #fff; border: none; padding: 3px 6px; border-radius: 3px; font-size: 11px; cursor: pointer; width: auto; margin: 0; }
    .btn-reprint:hover { background: #1e8449; }
    @media print {
      .history-panel, #topLiveClock, #prodSearchInput, .quick-weights, .extra-options { display: none !important; }
    }
  `;
  document.head.appendChild(styleFix);

  // ২. উপরের লাইভ ঘড়ি ও পণ্যের সার্চ বক্স যুক্ত করা
  const container = document.querySelector('.container');
  const h2 = container ? container.querySelector('h2') : null;
  if (h2) {
    const topClock = document.createElement('div');
    topClock.id = 'topLiveClock';
    h2.insertAdjacentElement('afterend', topClock);
  }

  const productSelect = document.getElementById('productSelect');
  if (productSelect) {
    const searchInput = document.createElement('input');
    searchInput.type = 'text';
    searchInput.id = 'prodSearchInput';
    searchInput.placeholder = '🔍 পণ্যের নাম লিখে খুঁজুন (যেমন: আলু, চিনি, চাল)...';
    productSelect.parentNode.insertBefore(searchInput, productSelect);
  }

  // ৩. এক ক্লিকে ওজন বাটন (100g, 250g, 500g, 1kg, 2kg)
  const weightInput = document.getElementById('weightInput');
  if (weightInput) {
    const qwDiv = document.createElement('div');
    qwDiv.className = 'quick-weights';
    [
      { label: '100g', val: 100 },
      { label: '250g', val: 250 },
      { label: '500g', val: 500 },
      { label: '1kg', val: 1000 },
      { label: '2kg', val: 2000 }
    ].forEach(w => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qw-btn';
      btn.innerText = w.label;
      btn.onclick = () => {
        weightInput.value = w.val;
        if (typeof window.calculateTag === 'function') window.calculateTag();
      };
      qwDiv.appendChild(btn);
    });
    weightInput.insertAdjacentElement('afterend', qwDiv);

    // ৪. প্রিন্ট কপি সংখ্যা ও মেয়াদের তারিখ (Expiry Date) অপশন
    const extraDiv = document.createElement('div');
    extraDiv.className = 'extra-options';
    extraDiv.innerHTML = `
      <div>
        <label>৩. কপি সংখ্যা (Copies):</label>
        <input type="number" id="printCopies" value="1" min="1" max="50">
      </div>
      <div>
        <label>৪. মেয়াদ (Expiry):</label>
        <select id="expirySelect">
          <option value="none">প্রয়োজন নেই</option>
          <option value="3">+3 Days</option>
          <option value="7">+7 Days</option>
          <option value="15">+15 Days</option>
          <option value="30">+1 Month</option>
          <option value="90">+3 Months</option>
          <option value="180">+6 Months</option>
        </select>
      </div>
    `;
    qwDiv.insertAdjacentElement('afterend', extraDiv);
  }
  // ৫. স্টিকারের ভেতরে তারিখ ও মেয়াদের বক্স যুক্ত করা
  const printArea = document.getElementById('printArea');
  if (printArea) {
    const stickerTimeEl = document.createElement('div');
    stickerTimeEl.id = 'stickerLiveTime';
    printArea.appendChild(stickerTimeEl);
  }

  // ৬. পণ্যের সার্চ ফিল্টার লজিক
  const searchBox = document.getElementById('prodSearchInput');
  if (searchBox && productSelect) {
    searchBox.addEventListener('input', function() {
      const term = this.value.toLowerCase().trim();
      const options = productSelect.querySelectorAll('option');
      let firstMatch = null;
      options.forEach(opt => {
        if (!opt.value) return;
        const match = opt.text.toLowerCase().includes(term);
        opt.style.display = match ? '' : 'none';
        if (match && !firstMatch) firstMatch = opt.value;
      });
      if (term && firstMatch) {
        productSelect.value = firstMatch;
        if (typeof window.calculateTag === 'function') window.calculateTag();
      }
    });
  }

  // ৭. মেয়াদের তারিখ (Expiry Date) হিসাব করার ফাংশন
  function getExpiryString() {
    const expVal = document.getElementById('expirySelect')?.value;
    if (!expVal || expVal === 'none') return '';
    const days = parseInt(expVal, 10);
    const expDate = new Date(Date.now() + days * 86400000);
    return expDate.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: '2-digit',
      timeZone: 'Asia/Dhaka'
    });
  }

  const expirySelect = document.getElementById('expirySelect');
  if (expirySelect) {
    expirySelect.addEventListener('change', updateLiveDateTime);
  }

  // ৮. লাইভ দিন, তারিখ ও সময় আপডেট (ইংরেজি ফরম্যাট)
  function updateLiveDateTime() {
    const now = new Date();
    const formatted = now.toLocaleString('en-GB', {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Dhaka'
    }).replace(',', '');

    const topEl = document.getElementById('topLiveClock');
    if (topEl) topEl.innerText = `📅 ${formatted}`;

    const stEl = document.getElementById('stickerLiveTime');
    if (stEl) {
      const expStr = getExpiryString();
      stEl.innerText = expStr ? `${formatted} | Exp: ${expStr}` : formatted;
    }
  }

  setInterval(updateLiveDateTime, 1000);
  updateLiveDateTime();

  // ৯. প্রিন্ট ফাংশন আপগ্রেড (কপি সংখ্যা অনুযায়ী প্রিন্ট + Supabase-এ সেভ)
  const originalPrintSticker = window.printSticker;
  window.printSticker = async function() {
    const prodId = document.getElementById("productSelect")?.value;
    if (!prodId) {
      alert("আগে তালিকা থেকে একটি পণ্য নির্বাচন করুন!");
      return;
    }

    const title = document.getElementById("stTitle")?.innerText || "";
    const weight = parseInt(document.getElementById("stWeight")?.innerText) || 0;
    const rate = parseFloat(document.getElementById("stRate")?.innerText) || 0;
    const total = parseFloat(document.getElementById("stTotal")?.innerText) || 0;
    const barcode = document.querySelector(".bc-text")?.innerText || "";
    const copies = Math.max(1, parseInt(document.getElementById("printCopies")?.value) || 1);
    const expStr = getExpiryString() || null;

    // Supabase-এ প্রিন্ট হিস্ট্রি সেভ করা
    try {
      await fetch(`${SB_URL}/rest/v1/sticker_print_history`, {
        method: 'POST',
        headers: {
          'apikey': SB_KEY,
          'Authorization': 'Bearer ' + SB_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal'
        },
        body: JSON.stringify({
          product_id: String(prodId),
          product_title: title,
          weight_grams: weight,
          rate_per_kg: rate,
          total_price: total,
          barcode: barcode,
          copies: copies,
          expiry_date: expStr
        })
      });
      loadPrintHistory(); // হিস্ট্রি টেবিল রিফ্রেশ করা
    } catch (err) {
      console.error("Print history save error:", err);
    }

    // কপি সংখ্যা অনুযায়ী প্রিন্ট
    for (let i = 0; i < copies; i++) {
      window.print();
    }
  };
  // ১০. পেজের নিচে প্রিন্ট হিস্ট্রি ও আজকের হিসাবের প্যানেল তৈরি
  if (container) {
    const histPanel = document.createElement('div');
    histPanel.className = 'history-panel';
    histPanel.innerHTML = `
      <div class="summary-box">
        <span>📊 আজকের প্রিন্ট: <span id="todayCount">0</span> টি</span>
        <span>💰 মোট মূল্য: ৳<span id="todayTotal">0</span></span>
      </div>
      <div style="font-weight:bold; font-size:13px; margin-bottom:6px; color:#2c3e50;">🕒 সর্বশেষ প্রিন্ট হিস্ট্রি (Reprint):</div>
      <table class="hist-table">
        <thead>
          <tr>
            <th>পণ্য ও ওজন</th>
            <th>দাম</th>
            <th>সময়</th>
            <th>অ্যাকশন</th>
          </tr>
        </thead>
        <tbody id="histTableBody">
          <tr><td colspan="4" style="text-align:center;">লোড হচ্ছে...</td></tr>
        </tbody>
      </table>
    `;
    container.appendChild(histPanel);
  }

  // ১১. Supabase থেকে প্রিন্ট হিস্ট্রি ও আজকের হিসাব লোড করা
  async function loadPrintHistory() {
    try {
      const res = await fetch(`${SB_URL}/rest/v1/sticker_print_history?select=*&order=id.desc&limit=50`, {
        headers: {
          'apikey': SB_KEY,
          'Authorization': 'Bearer ' + SB_KEY
        }
      });
      if (!res.ok) return;
      const rows = await res.json();

      // আজকের তারিখ অনুযায়ী মোট হিসাব বের করা
      const todayStr = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
      let count = 0;
      let sum = 0;
      rows.forEach(r => {
        if (r.printed_at) {
          const rowDate = new Date(r.printed_at).toLocaleDateString('en-CA', { timeZone: 'Asia/Dhaka' });
          if (rowDate === todayStr) {
            const c = r.copies || 1;
            count += c;
            sum += (Number(r.total_price) || 0) * c;
          }
        }
      });

      const countEl = document.getElementById('todayCount');
      const totalEl = document.getElementById('todayTotal');
      if (countEl) countEl.innerText = count;
      if (totalEl) totalEl.innerText = Math.round(sum);

      // সর্বশেষ ১০টি প্রিন্ট টেবিলে দেখানো
      const tbody = document.getElementById('histTableBody');
      if (!tbody) return;
      const recent = rows.slice(0, 10);
      if (recent.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">কোনো হিস্ট্রি নেই</td></tr>';
        return;
      }

      tbody.innerHTML = recent.map(r => {
        const timeStr = r.printed_at ? new Date(r.printed_at).toLocaleTimeString('en-US', {
          hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Dhaka'
        }) : '';
        const copyBadge = (r.copies && r.copies > 1) ? ` (x${r.copies})` : '';
        return `
          <tr>
            <td><strong>${r.product_title}</strong><br><small>${r.weight_grams}g${copyBadge}</small></td>
            <td>৳${r.total_price}</td>
            <td>${timeStr}</td>
            <td><button type="button" class="btn-reprint" onclick="reprintItem('${r.product_id}', ${r.weight_grams})">🖨 Reprint</button></td>
          </tr>
        `;
      }).join('');
    } catch (e) {
      console.error("History load error:", e);
    }
  }

  // ১২. এক ক্লিকে Reprint করার গ্লোবাল ফাংশন
  window.reprintItem = function(prodId, weight) {
    const sel = document.getElementById('productSelect');
    const wInp = document.getElementById('weightInput');
    const cInp = document.getElementById('printCopies');
    if (sel && wInp) {
      sel.value = prodId;
      wInp.value = weight;
      if (cInp) cInp.value = 1;
      if (typeof window.calculateTag === 'function') window.calculateTag();
      setTimeout(() => window.printSticker(), 200);
    }
  };

  loadPrintHistory();
})();
