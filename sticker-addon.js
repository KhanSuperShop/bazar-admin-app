<script>
(function() {
  const SB_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
  const SB_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

  // ১. স্টিকারের উচ্চতা ঠিক রাখতে বারকোড ও ফন্ট সামান্য অ্যাডজাস্ট করা (যাতে 30mm এর বাইরে না যায়)
  const styleFix = document.createElement('style');
  styleFix.innerHTML = `
    #barcodeContainer svg { height: 7mm !important; }
    .bc-text { font-size: 8px !important; }
    #stickerLiveTime { font-size: 6.5px; color: #000; margin-top: 1px; font-weight: bold; line-height: 1; }
    #topLiveClock { text-align: center; font-size: 13px; font-weight: bold; color: #1f6391; margin-bottom: 10px; background: #eef6fc; padding: 5px; border-radius: 5px; }
  `;
  document.head.appendChild(styleFix);

  // ২. পেজের উপরে এবং স্টিকারের ভেতরে লাইভ তারিখ-সময়ের বক্স তৈরি
  const container = document.querySelector('.container');
  const h2 = container ? container.querySelector('h2') : null;
  if (h2) {
    const topClock = document.createElement('div');
    topClock.id = 'topLiveClock';
    h2.insertAdjacentElement('afterend', topClock);
  }

  const printArea = document.getElementById('printArea');
  if (printArea) {
    const stickerTimeEl = document.createElement('div');
    stickerTimeEl.id = 'stickerLiveTime';
    printArea.appendChild(stickerTimeEl);
  }

  // ৩. ইংরেজি ফরম্যাটে লাইভ দিন, তারিখ ও সময় আপডেট ফাংশন (Asia/Dhaka)
  function updateLiveDateTime() {
    const now = new Date();
    const options = {
      weekday: 'short',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
      timeZone: 'Asia/Dhaka'
    };
    const formatted = now.toLocaleString('en-GB', options).replace(',', '');
    
    const topEl = document.getElementById('topLiveClock');
    if (topEl) topEl.innerText = `📅 ${formatted}`;

    const stEl = document.getElementById('stickerLiveTime');
    if (stEl) stEl.innerText = formatted;
  }

  setInterval(updateLiveDateTime, 1000);
  updateLiveDateTime();

  // ৪. মেইন printSticker() ফাংশনকে ওভাররাইড না করে হুক করা (Supabase-এ সেভ করার জন্য)
  const originalPrintSticker = window.printSticker;
  window.printSticker = async function() {
    const prodSelect = document.getElementById("productSelect");
    const prodId = prodSelect ? prodSelect.value : null;

    if (prodId) {
      const title = document.getElementById("stTitle")?.innerText || "";
      const weight = parseInt(document.getElementById("stWeight")?.innerText) || 0;
      const rate = parseFloat(document.getElementById("stRate")?.innerText) || 0;
      const total = parseFloat(document.getElementById("stTotal")?.innerText) || 0;
      const barcode = document.querySelector(".bc-text")?.innerText || "";

      // ব্যাকগ্রাউন্ডে Supabase-এ প্রিন্ট হিস্ট্রি সেভ করা
      fetch(`${SB_URL}/rest/v1/sticker_print_history`, {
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
          barcode: barcode
        })
      }).catch(err => console.error("Print history save error:", err));
    }

    // আসল প্রিন্ট ফাংশন কল করা
    if (typeof originalPrintSticker === 'function') {
      originalPrintSticker();
    } else {
      window.print();
    }
  };
})();
</script>
