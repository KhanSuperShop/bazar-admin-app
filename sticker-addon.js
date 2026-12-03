  (function() {
  const SB_URL = 'https://kuecacvhadqzywvkmauo.supabase.co';
  const SB_KEY = 'sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI';

  const styleFix = document.createElement('style');
  styleFix.innerHTML = `
    #barcodeContainer svg { height: 7mm !important; }
    .bc-text { font-size: 8px !important; }
    #stickerLiveTime { font-size: 6.5px; color: #000; margin-top: 1px; font-weight: bold; line-height: 1; }
    #topLiveClock { text-align: center; font-size: 13px; font-weight: bold; color: #1f6391; margin-bottom: 10px; background: #eef6fc; padding: 5px; border-radius: 5px; }
  `;
  document.head.appendChild(styleFix);

  // পেজের উপরের ঘড়ি
  const container = document.querySelector('.container');
  const h2 = container ? container.querySelector('h2') : null;
  if (h2) {
    const topClock = document.createElement('div');
    topClock.id = 'topLiveClock';
    h2.insertAdjacentElement('afterend', topClock);
  }

  // স্টিকারের ভেতরের ঘড়ি
  const printArea = document.getElementById('printArea');
  if (printArea) {
    const stickerTimeEl = document.createElement('div');
    stickerTimeEl.id = 'stickerLiveTime';
    printArea.appendChild(stickerTimeEl);
  }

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

  // প্রিন্ট বাটনে ক্লিক করলে Supabase-এ হিস্ট্রি সেভ ও প্রিন্ট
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

    if (typeof originalPrintSticker === 'function') {
      originalPrintSticker();
    } else {
      window.print();
    }
  };
})();
