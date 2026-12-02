/* pos-pro-addon.js (Supabase Connected Version) */
(function () {
  let SB_URL = "https://kuecacvhadqzywvkmauo.supabase.co";
  let SB_KEY = "sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI";
  let sbHeaders = { "apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY, "Content-Type": "application/json", "Prefer": "return=representation" };

  fetch("admin-core.js").then(r => r.text()).then(txt => {
    const u = txt.match(/https:\/\/[a-zA-Z0-9-]+\.supabase\.co/);
    const k = txt.match(/['"](eyJ[a-zA-Z0-9._-]+|sb_publishable_[a-zA-Z0-9._-]+)['"]/);
    if (u && k) {
      SB_URL = u[0]; SB_KEY = k[1];
      sbHeaders = { "apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY, "Content-Type": "application/json", "Prefer": "return=representation" };
      syncSupabaseAddonData();
    }
  }).catch(() => {});

  const defaultSettings = {
    address: "মেইন রোড, বাজার সংলগ্ন",
    phone: "01700-000000",
    bin: "",
    policy: "ক্যাশ মেমো ছাড়া পণ্য ফেরত বা পরিবর্তনযোগ্য নয়।",
    paperSize: "80",
    autoPrint: false
  };
  let shopSettings = Object.assign({}, defaultSettings, JSON.parse(localStorage.getItem("kss_shop_settings") || "{}"));
  let heldCarts = JSON.parse(localStorage.getItem("kss_held_carts") || "[]");
  let dueRecords = [];
  let lastReceiptTextForWA = "";

  async function syncSupabaseAddonData() {
    if (!navigator.onLine) return;
    try {
      const resDue = await fetch(SB_URL + "/rest/v1/pos_due_ledger?status=eq.Unpaid&order=id.desc", { headers: sbHeaders });
      if (resDue.ok) {
        dueRecords = await resDue.json();
        const badge = document.getElementById("kssDueCount");
        if (badge) badge.innerText = dueRecords.length;
      }
      const resSet = await fetch(SB_URL + "/rest/v1/shop_settings?select=*&limit=1", { headers: sbHeaders });
      if (resSet.ok) {
        const sData = await resSet.json();
        if (sData && sData.length > 0 && sData[0].pos_config) {
          shopSettings = Object.assign({}, shopSettings, sData[0].pos_config);
          localStorage.setItem("kss_shop_settings", JSON.stringify(shopSettings));
        }
      }
    } catch (e) { console.log("Sync warning:", e); }
  }

  function saveSettingsLocal() {
    localStorage.setItem("kss_shop_settings", JSON.stringify(shopSettings));
  }

  function initAddonUI() {
    const billingSection = document.querySelector(".billing-section");
    const customerInfo = document.querySelector(".customer-info");
    if (!billingSection || !customerInfo) return;

    const toolbar = document.createElement("div");
    toolbar.className = "addon-toolbar";
    toolbar.innerHTML = `
      <button type="button" class="addon-btn btn-hold" onclick="kssHoldCart()">⏸ হোল্ড</button>
      <button type="button" class="addon-btn btn-recall" onclick="kssOpenHeldModal()">📂 হোল্ড তালিকা (<span id="kssHoldCount">${heldCarts.length}</span>)</button>
      <button type="button" class="addon-btn btn-due" onclick="kssOpenDueModal()">📒 বাকি খাতা (<span id="kssDueCount">0</span>)</button>
      <button type="button" class="addon-btn btn-settings" onclick="kssOpenSettings()">⚙️ সেটিংস</button>
    `;
    billingSection.insertBefore(toolbar, customerInfo);

    const paidInputRow = document.getElementById("paidInput")?.closest(".summary-row");
    if (paidInputRow) {
      const paymentBox = document.createElement("div");
      paymentBox.className = "addon-payment-box";
      paymentBox.innerHTML = `
        <div class="addon-row">
          <span>ডিসকাউন্ট (%):</span>
          <input type="number" id="kssPercentDiscount" class="addon-input" value="0" min="0" max="100" placeholder="%" oninput="kssApplyPercentDiscount()">
        </div>
        <div class="addon-row">
          <span>পেমেন্ট মাধ্যম:</span>
          <select id="kssPaymentMethod" class="addon-select">
            <option value="নগদ (Cash)">💵 নগদ (Cash)</option>
            <option value="বিকাশ (bKash)">📱 বিকাশ (bKash)</option>
            <option value="নগদ অ্যাপ (Nagad)">📲 নগদ (Nagad)</option>
            <option value="কার্ড (Card)">💳 কার্ড (Card)</option>
            <option value="বাকি (Due)">📝 বাকি (Due)</option>
          </select>
        </div>
        <div class="addon-row" style="color:#c62828; font-weight:bold;">
          <span>বাকি থাকবে (Due):</span>
          <span id="kssDueAmount">৳0</span>
        </div>
        <div class="addon-row" style="margin-top:6px; border-top:1px dashed #ddd; padding-top:6px;">
          <label class="addon-checkbox-label">
            <input type="checkbox" id="kssAutoPrintCheck" ${shopSettings.autoPrint ? "checked" : ""} onchange="kssToggleAutoPrint(this.checked)">
            🖨 সেভ করার সাথে সাথে অটো প্রিন্ট
          </label>
        </div>
      `;
      paidInputRow.parentNode.insertBefore(paymentBox, paidInputRow);
    }

    const modalContainer = document.createElement("div");
    modalContainer.innerHTML = `
      <div id="kssHoldModal" class="addon-modal">
        <div class="addon-modal-content">
          <div class="addon-modal-header">
            <h3>⏸ হোল্ড করা বিলসমূহ</h3>
            <button onclick="document.getElementById('kssHoldModal').style.display='none'" style="border:none;background:none;font-size:18px;cursor:pointer;">❌</button>
          </div>
          <div id="kssHoldList"></div>
        </div>
      </div>

      <div id="kssDueModal" class="addon-modal">
        <div class="addon-modal-content">
          <div class="addon-modal-header">
            <h3>📒 কাস্টমার বাকি খাতা (অনলাইন)</h3>
            <button onclick="document.getElementById('kssDueModal').style.display='none'" style="border:none;background:none;font-size:18px;cursor:pointer;">❌</button>
          </div>
          <div id="kssDueList"></div>
        </div>
      </div>

      <div id="kssSettingsModal" class="addon-modal">
        <div class="addon-modal-content">
          <div class="addon-modal-header">
            <h3>⚙️ মেমো ও প্রিন্টার সেটিংস</h3>
            <button onclick="document.getElementById('kssSettingsModal').style.display='none'" style="border:none;background:none;font-size:18px;cursor:pointer;">❌</button>
          </div>
          <div style="display:flex; flex-direction:column; gap:8px; font-size:13px;">
            <label>দোকানের ঠিকানা:<input type="text" id="setShopAddress" style="width:100%;padding:6px;border:1px solid #ccc;border-radius:4px;" value="${shopSettings.address}"></label>
            <label>দোকানের মোবাইল:<input type="text" id="setShopPhone" style="width:100%;padding:6px;border:1px solid #ccc;border-radius:4px;" value="${shopSettings.phone}"></label>
            <label>BIN / VAT নং (ঐচ্ছিক):<input type="text" id="setShopBin" style="width:100%;padding:6px;border:1px solid #ccc;border-radius:4px;" value="${shopSettings.bin}"></label>
            <label>রিটার্ন পলিসি মেসেজ:<input type="text" id="setShopPolicy" style="width:100%;padding:6px;border:1px solid #ccc;border-radius:4px;" value="${shopSettings.policy}"></label>
            <label>থার্মাল প্রিন্টার পেপার সাইজ:
              <select id="setPaperSize" style="width:100%;padding:6px;border:1px solid #ccc;border-radius:4px;">
                <option value="80" ${shopSettings.paperSize === "80" ? "selected" : ""}>80mm (বড় থার্মাল পেপার)</option>
                <option value="58" ${shopSettings.paperSize === "58" ? "selected" : ""}>58mm (ছোট থার্মাল পেপার)</option>
              </select>
            </label>
            <button onclick="kssSaveSettingsForm()" style="background:#2e7d32;color:white;border:none;padding:10px;border-radius:5px;font-weight:bold;cursor:pointer;margin-top:6px;">✅ সেভ করুন</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modalContainer);
  }
  const originalUpdateBill = window.updateBill;
  window.updateBill = function () {
    if (typeof originalUpdateBill === "function") originalUpdateBill();
    const grandTotal = Number((document.getElementById("grandTotal")?.innerText || "0").replace(/[^\d.-]/g, "")) || 0;
    const paid = Number(document.getElementById("paidInput")?.value) || 0;
    const due = Math.max(0, grandTotal - paid);
    const dueEl = document.getElementById("kssDueAmount");
    if (dueEl) dueEl.innerText = "৳" + due;
  };

  window.kssApplyPercentDiscount = function () {
    const pct = Number(document.getElementById("kssPercentDiscount")?.value) || 0;
    const subtotal = Number((document.getElementById("subtotal")?.innerText || "0").replace(/[^\d.-]/g, "")) || 0;
    const discountAmount = Math.round((subtotal * pct) / 100);
    const discInput = document.getElementById("discountInput");
    if (discInput) {
      discInput.value = discountAmount;
      window.updateBill();
    }
  };

  window.kssToggleAutoPrint = function (val) {
    shopSettings.autoPrint = val;
    saveSettingsLocal();
  };

  window.kssHoldCart = function () {
    const rows = document.querySelectorAll("#cart-items tr");
    if (rows.length === 0) return alert("কার্টে কোনো পণ্য নেই!");
    const items = [];
    rows.forEach(tr => {
      const tds = tr.querySelectorAll("td");
      if (tds.length >= 3) {
        const name = tds[0].innerText.trim();
        const price = Number(tds[1].innerText.replace(/[^\d.-]/g, "")) || 0;
        const qty = Number(tds[2].querySelector("input")?.value) || 1;
        items.push({ name: name, price: price, qty: qty });
      }
    });
    const cName = document.getElementById("customerName")?.value || "সরাসরি ক্রেতা";
    const cPhone = document.getElementById("customerPhone")?.value || "";
    heldCarts.push({
      id: Date.now(),
      time: new Date().toLocaleTimeString("bn-BD", { hour: "2-digit", minute: "2-digit" }),
      customerName: cName,
      customerPhone: cPhone,
      items: items,
      discount: document.getElementById("discountInput")?.value || 0
    });
    localStorage.setItem("kss_held_carts", JSON.stringify(heldCarts));
    document.getElementById("kssHoldCount").innerText = heldCarts.length;
    if (typeof window.clearCart === "function") window.clearCart();
    document.getElementById("customerName").value = "সরাসরি ক্রেতা";
    document.getElementById("customerPhone").value = "";
    alert("বিলটি হোল্ড (Hold) করা হয়েছে!");
  };

  window.kssOpenHeldModal = function () {
    const list = document.getElementById("kssHoldList");
    if (heldCarts.length === 0) {
      list.innerHTML = "<p style='text-align:center;color:#666;'>কোনো হোল্ড করা বিল নেই।</p>";
    } else {
      list.innerHTML = heldCarts.map((h, idx) => `
        <div class="addon-list-item">
          <div>
            <strong>${h.customerName}</strong> (${h.time})<br>
            <small>পণ্য: ${h.items.length}টি | মোট: ৳${h.items.reduce((s, i) => s + i.price * i.qty, 0)}</small>
          </div>
          <div style="display:flex;gap:5px;">
            <button onclick="kssRestoreHold(${idx})" style="background:#2e7d32;color:white;border:none;padding:5px 8px;border-radius:4px;cursor:pointer;">লোড</button>
            <button onclick="kssDeleteHold(${idx})" style="background:#d32f2f;color:white;border:none;padding:5px 8px;border-radius:4px;cursor:pointer;">🗑</button>
          </div>
        </div>
      `).join("");
    }
    document.getElementById("kssHoldModal").style.display = "flex";
  };

  window.kssRestoreHold = function (idx) {
    const data = heldCarts[idx];
    if (!data) return;
    if (typeof window.clearCart === "function") window.clearCart();
    document.getElementById("customerName").value = data.customerName || "সরাসরি ক্রেতা";
    document.getElementById("customerPhone").value = data.customerPhone || "";
    const savedProducts = JSON.parse(localStorage.getItem("pos_products") || "[]");
    data.items.forEach(item => {
      const itemName = String(item.name || "").trim();
      const found = savedProducts.find(p => p.title !== null && p.title !== undefined && String(p.title).trim() === itemName);
      if (found && typeof window.addToCart === "function") {
        for (let i = 0; i < item.qty; i++) window.addToCart(found.id);
      } else {
        const quickPrice = document.getElementById("quickPriceInput");
        const quickQty = document.getElementById("quickQtyInput");
        if (quickPrice && quickQty && typeof window.addQuickItem === "function") {
          quickPrice.value = item.price;
          quickQty.value = item.qty;
          window.addQuickItem();
        }
      }
    });
    document.getElementById("discountInput").value = data.discount || 0;
    if (typeof window.updateBill === "function") window.updateBill();
    heldCarts.splice(idx, 1);
    localStorage.setItem("kss_held_carts", JSON.stringify(heldCarts));
    document.getElementById("kssHoldCount").innerText = heldCarts.length;
    document.getElementById("kssHoldModal").style.display = "none";
  };

  window.kssDeleteHold = function (idx) {
    heldCarts.splice(idx, 1);
    localStorage.setItem("kss_held_carts", JSON.stringify(heldCarts));
    document.getElementById("kssHoldCount").innerText = heldCarts.length;
    window.kssOpenHeldModal();
  };

  window.kssOpenDueModal = async function () {
    const list = document.getElementById("kssDueList");
    list.innerHTML = "<p style='text-align:center;'>লোড হচ্ছে...</p>";
    document.getElementById("kssDueModal").style.display = "flex";
    await syncSupabaseAddonData();
    if (dueRecords.length === 0) {
      list.innerHTML = "<p style='text-align:center;color:#666;'>কোনো বাকি হিসাব নেই।</p>";
    } else {
      list.innerHTML = dueRecords.map((d) => `
        <div class="addon-list-item">
          <div>
            <strong>${d.customer_name}</strong> (${d.phone_number || "নম্বর নেই"})<br>
            <small>মেমো #${d.memo_no} | তারিখ: ${new Date(d.created_at).toLocaleDateString("bn-BD")}</small><br>
            <strong style="color:#d32f2f;">বাকি: ৳${d.due_amount}</strong>
          </div>
          <button onclick="kssClearDue(${d.id})" style="background:#2e7d32;color:white;border:none;padding:6px 10px;border-radius:4px;cursor:pointer;">✅ পরিশোধ</button>
        </div>
      `).join("");
    }
  };

  window.kssClearDue = async function (id) {
    if (!confirm("কাস্টমার কি সম্পূর্ণ বাকি টাকা পরিশোধ করেছেন?")) return;
    try {
      await fetch(SB_URL + "/rest/v1/pos_due_ledger?id=eq." + id, {
        method: "PATCH",
        headers: sbHeaders,
        body: JSON.stringify({ status: "Paid" })
      });
      await syncSupabaseAddonData();
      window.kssOpenDueModal();
    } catch (e) { alert("আপডেট ব্যর্থ হয়েছে: " + e.message); }
  };

  window.kssOpenSettings = function () {
    document.getElementById("kssSettingsModal").style.display = "flex";
  };

  window.kssSaveSettingsForm = function () {
    shopSettings.address = document.getElementById("setShopAddress").value;
    shopSettings.phone = document.getElementById("setShopPhone").value;
    shopSettings.bin = document.getElementById("setShopBin").value;
    shopSettings.policy = document.getElementById("setShopPolicy").value;
    shopSettings.paperSize = document.getElementById("setPaperSize").value;
    saveSettingsLocal();
    document.getElementById("kssSettingsModal").style.display = "none";
    alert("সেটিংস সেভ হয়েছে!");
  };

  function setupReceiptEnhancer() {
    const receiptContent = document.getElementById("receiptContent");
    if (!receiptContent) return;

    const observer = new MutationObserver(async () => {
      if (receiptContent.dataset.enhanced === "true") return;
      receiptContent.dataset.enhanced = "true";

      const payMethod = document.getElementById("kssPaymentMethod")?.value || "নগদ (Cash)";
      const paidVal = Number(document.getElementById("paidInput")?.value) || 0;
      const grandTotalEl = document.getElementById("grandTotal");
      const grandTotal = Number((grandTotalEl?.innerText || "0").replace(/[^\d.-]/g, "")) || 0;
      const dueVal = paidVal > 0 ? Math.max(0, grandTotal - paidVal) : (payMethod.includes("Due") ? grandTotal : 0);
      const cName = document.getElementById("customerName")?.value || "সরাসরি ক্রেতা";
      const cPhone = document.getElementById("customerPhone")?.value.trim() || "";
      const memoNo = localStorage.getItem("pos_memo_counter") || "";

      // Supabase-এ বাকি খাতা এবং সর্বশেষ অর্ডারের পেমেন্ট মেথড আপডেট
      if (navigator.onLine) {
        if (dueVal > 0) {
          fetch(SB_URL + "/rest/v1/pos_due_ledger", {
            method: "POST",
            headers: sbHeaders,
            body: JSON.stringify([{ memo_no: String(memoNo), customer_name: cName, phone_number: cPhone, due_amount: dueVal, status: "Unpaid" }])
          }).then(() => syncSupabaseAddonData());
        }
        setTimeout(async () => {
          const resLast = await fetch(SB_URL + "/rest/v1/orders?delivery_address=eq.POS%20Counter&order=id.desc&limit=1", { headers: sbHeaders });
          if (resLast.ok) {
            const lastOrder = await resLast.json();
            if (lastOrder && lastOrder[0]) {
              fetch(SB_URL + "/rest/v1/orders?id=eq." + lastOrder[0].id, {
                method: "PATCH",
                headers: sbHeaders,
                body: JSON.stringify({ payment_method: payMethod, due_amount: dueVal })
              });
            }
          }
        }, 1200);
      }

      const headerTitle = receiptContent.querySelector("h2");
      if (headerTitle) {
        const shopMeta = document.createElement("div");
        shopMeta.style.cssText = "font-size:11px; color:#333; margin-top:2px; line-height:1.3;";
        shopMeta.innerHTML = "📍 " + shopSettings.address + "<br>📞 " + shopSettings.phone + (shopSettings.bin ? "<br>🧾 BIN: " + shopSettings.bin : "");
        headerTitle.parentNode.insertBefore(shopMeta, headerTitle.nextSibling);
      extraInfoDiv.innerHTML =
        "<div><strong>পেমেন্ট মাধ্যম:</strong> " + payMethod + "</div>" +
        (paidVal > 0 ? "<div>জমা দিয়েছেন: ৳" + paidVal + "</div>" : "") +
        (dueVal > 0 ? "<div style='color:#d32f2f; font-weight:bold;'>বাকি (Due): ৳" + dueVal + "</div>" : "") +
        "<div style='text-align:center; font-size:10px; color:#555; margin-top:8px;'>⚠️ " + shopSettings.policy + "</div>";
      receiptContent.appendChild(extraInfoDiv);

      lastReceiptTextForWA = "*খান সুপার শপ*\n📍 " + shopSettings.address + "\n📞 " + shopSettings.phone + "\nমেমো নং: #" + memoNo + "\nগ্রাহক: " + cName + "\n------------------\nসর্বমোট বিল: ৳" + grandTotal + "\nপেমেন্ট: " + payMethod + "\n" + (dueVal > 0 ? "বাকি: ৳" + dueVal + "\n" : "") + "------------------\nধন্যবাদ, আবার আসবেন!";

      const receiptBox = document.getElementById("receiptBox");
      if (receiptBox && !document.getElementById("kssWaBtn")) {
        const btnContainer = receiptBox.querySelector(".no-print") || receiptBox.lastElementChild;
        if (btnContainer) {
          const waBtn = document.createElement("button");
          waBtn.id = "kssWaBtn";
          waBtn.className = "btn-whatsapp";
          waBtn.innerText = "📲 WhatsApp";
          waBtn.onclick = function () {
            const cleanPhone = cPhone.replace(/[^\d]/g, "");
            const waPhone = cleanPhone.startsWith("01") ? "88" + cleanPhone : cleanPhone;
            const encodedText = encodeURIComponent(lastReceiptTextForWA);
            const url = waPhone ? "https://wa.me" + waPhone + "?text=" + encodedText : "https://wa.me?text=" + encodedText;
            window.open(url, "_blank");
          };
          btnContainer.appendChild(waBtn);
        }
      }

      if (shopSettings.autoPrint) {
        setTimeout(() => { if (typeof window.printThermal === "function") window.printThermal(); }, 400);
      }
      setTimeout(() => { receiptContent.dataset.enhanced = "false"; }, 500);
    });

    observer.observe(receiptContent, { childList: true });
  }

  const originalPrintThermal = window.printThermal;
  window.printThermal = function () {
    const sizeClass = shopSettings.paperSize === "58" ? "thermal-58" : "thermal-80";
    document.body.classList.add(sizeClass);
    if (typeof originalPrintThermal === "function") originalPrintThermal();
    setTimeout(() => document.body.classList.remove(sizeClass), 600);
  };

  document.addEventListener("keydown", function (e) {
    if (e.key === "F2") { e.preventDefault(); document.getElementById("searchInput")?.focus(); }
    else if (e.key === "F9") { e.preventDefault(); if (typeof window.printThermal === "function") window.printThermal(); }
  });

  window.addEventListener("DOMContentLoaded", function () {
    initAddonUI();
    setupReceiptEnhancer();
    syncSupabaseAddonData();
  });
})();
