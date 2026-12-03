/* admin-pro-addon.js - বাকি খাতা উপরে + অরিজিনাল প্রিন্ট ডিজাইন */
(function () {
  let allFetchedOrders = [];
  let currentOrderFilter = "ALL";
  let cachedCreds = null;

  async function getCreds() {
    if (cachedCreds) return cachedCreds;
    try {
      const res = await fetch("admin-core.js");
      const txt = await res.text();
      const urlMatch = txt.match(/https:\/\/[a-zA-Z0-9-]+\.supabase\.co/);
      const keyMatch = txt.match(/['"](eyJ[a-zA-Z0-9._-]+|sb_publishable_[a-zA-Z0-9._-]+)['"]/);
      if (urlMatch && keyMatch) {
        cachedCreds = { url: urlMatch[0], key: keyMatch[1] };
        return cachedCreds;
      }
    } catch (e) {}
    return null;
  }

  function injectAdminProUI() {
    const monthSalesEl = document.getElementById("month-sales");
    if (monthSalesEl) {
      const cardsRow = monthSalesEl.closest("div[style*='display: flex']");
      if (cardsRow && !document.getElementById("total-due-card")) {
        const dueCard = document.createElement("div");
        dueCard.id = "total-due-card";
        dueCard.style.cssText = "flex: 1; min-width: 140px; background: #dc3545; color: white; padding: 15px; border-radius: 8px; text-align: center; box-shadow: 0 2px 5px rgba(0,0,0,0.1);";
        dueCard.innerHTML = '<div style="font-size: 14px; margin-bottom: 6px; font-weight: 500;">মোট বাকি পাওনা</div><div style="font-size: 24px; font-weight: bold;">৳ <span id="admin-total-due">0</span></div>';
        cardsRow.appendChild(dueCard);
      }
    }

    // বাকি খাতা ডান কলামের একদম উপরে যুক্ত করা
    const productListEl = document.getElementById("admin-product-list");
    if (productListEl && !document.getElementById("kss-admin-due-box")) {
      const rightColumn = productListEl.closest("div[style*='flex: 1.6']");
      if (rightColumn) {
        const dueBox = document.createElement("div");
        dueBox.id = "kss-admin-due-box";
        dueBox.style.cssText = "background-color: #fff; padding: 20px; border-radius: 8px; border: 2px solid #dc3545;";
        dueBox.innerHTML = `
          <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #dc3545; padding-bottom: 10px;">
            <h2 style="margin: 0; color: #dc3545;">📒 কাস্টমার বাকি খাতা (POS ও অনলাইন)</h2>
            <button type="button" onclick="kssLoadAdminDueLedger()" style="background: #dc3545; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;">🔄 রিফ্রেশ</button>
          </div>
          <div style="overflow-x: auto; margin-top: 15px;">
            <table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;">
              <thead>
                <tr style="background-color: #dc3545; color: white;">
                  <th style="padding: 8px; border: 1px solid #ddd;">মেমো</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">ক্রেতার নাম</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">মোবাইল</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">তারিখ</th>
                  <th style="padding: 8px; border: 1px solid #ddd;">বাকি টাকা</th>
                  <th style="padding: 8px; border: 1px solid #ddd; text-align: center;">অ্যাকশন</th>
                </tr>
              </thead>
              <tbody id="admin-due-tbody">
                <tr><td colspan="6" style="padding: 12px; text-align: center; color: #666;">বাকি হিসাব লোড হচ্ছে...</td></tr>
              </tbody>
            </table>
          </div>
        `;
        rightColumn.insertBefore(dueBox, rightColumn.firstElementChild);
      }
    }

    const ordersTable = document.getElementById("orders-table");
    if (ordersTable && !document.getElementById("kss-order-filters")) {
      const filterBar = document.createElement("div");
      filterBar.id = "kss-order-filters";
      filterBar.style.cssText = "display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap;";
      filterBar.innerHTML = `
        <button type="button" onclick="kssFilterOrders('ALL', this)" class="kss-fbtn active" style="padding:6px 12px; border:none; border-radius:5px; font-weight:bold; cursor:pointer; background:#28a745; color:white;">📋 সব অর্ডার</button>
        <button type="button" onclick="kssFilterOrders('POS', this)" class="kss-fbtn" style="padding:6px 12px; border:1px solid #ccc; border-radius:5px; font-weight:bold; cursor:pointer; background:#f8f9fa; color:#333;">🏪 POS কাউন্টার বিক্রি</button>
        <button type="button" onclick="kssFilterOrders('ONLINE', this)" class="kss-fbtn" style="padding:6px 12px; border:1px solid #ccc; border-radius:5px; font-weight:bold; cursor:pointer; background:#f8f9fa; color:#333;">🌐 অনলাইন অর্ডার</button>
      `;
      ordersTable.parentNode.insertBefore(filterBar, ordersTable);
    }
  }

    // অ্যাডমিনের লগইন টোকেন বের করা
  function getAdminSessionToken(fallbackKey) {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.includes("auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed && parsed.access_token) return parsed.access_token;
        }
      }
    } catch (e) {}
    return fallbackKey;
  }

  async function fetchAndEnhanceOrders() {
    const creds = await getCreds();
    if (!creds) return;
    const token = getAdminSessionToken(creds.key);
    try {
      const res = await fetch(creds.url + "/rest/v1/orders?select=*&order=id.desc", {
        headers: { "apikey": creds.key, "Authorization": "Bearer " + token }
      });
      if (res.ok) {
        allFetchedOrders = await res.json();
        renderFilteredOrders();
      }
    } catch (e) {}
  }

  window.kssLoadAdminDueLedger = async function () {
    const tbody = document.getElementById("admin-due-tbody");
    const totalDueEl = document.getElementById("admin-total-due");
    const creds = await getCreds();
    if (!tbody || !creds) return;

    const token = getAdminSessionToken(creds.key);
    try {
      const res = await fetch(creds.url + "/rest/v1/pos_due_ledger?select=*&order=id.desc", {
        headers: { "apikey": creds.key, "Authorization": "Bearer " + token }
      });
      const data = res.ok ? await res.json() : [];
      const dues = Array.isArray(data) ? data.filter(d => d.status === "Unpaid") : [];
      const totalDue = dues.reduce((sum, d) => sum + (Number(d.due_amount) || 0), 0);
      if (totalDueEl) totalDueEl.innerText = totalDue;

      if (dues.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">কোনো বাকি হিসাব নেই।</td></tr>';
        return;
      }

      tbody.innerHTML = dues.map(d =>
        '<tr>' +
          '<td style="padding:8px; border:1px solid #ddd;">#' + (d.memo_no || "-") + '</td>' +
          '<td style="padding:8px; border:1px solid #ddd;"><strong>' + d.customer_name + '</strong></td>' +
          '<td style="padding:8px; border:1px solid #ddd;">' + (d.phone_number || "-") + '</td>' +
          '<td style="padding:8px; border:1px solid #ddd;">' + new Date(d.created_at).toLocaleDateString("bn-BD") + '</td>' +
          '<td style="padding:8px; border:1px solid #ddd; color:#dc3545; font-weight:bold;">৳' + d.due_amount + '</td>' +
          '<td style="padding:8px; border:1px solid #ddd; text-align:center;"><button type="button" onclick="kssAdminMarkDuePaid(' + d.id + ')" style="background:#28a745; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold;">✅ পরিশোধ</button></td>' +
        '</tr>'
      ).join("");
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">কোনো বাকি হিসাব নেই।</td></tr>';
    }
  };
  function renderFilteredOrders() {
    const tbody = document.getElementById("orders-tbody");
    if (!tbody) return;

    let list = allFetchedOrders;
    if (currentOrderFilter === "POS") {
      list = allFetchedOrders.filter(o => String(o.delivery_address || "").trim() === "POS Counter");
    } else if (currentOrderFilter === "ONLINE") {
      list = allFetchedOrders.filter(o => String(o.delivery_address || "").trim() !== "POS Counter");
    }

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:15px; text-align:center; color:#666;">কোনো অর্ডার পাওয়া যায়নি।</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(o => {
      const isPOS = String(o.delivery_address || "").trim() === "POS Counter";
      const itemsList = Array.isArray(o.items)
        ? o.items.map(i => (i.title || i.name) + " (" + (i.quantity || i.qty) + "টি)").join(", ")
        : "";
      const payBadge = o.payment_method ? '<br><span style="background:#e3f2fd; color:#0d47a1; font-size:11px; padding:2px 5px; border-radius:3px;">💳 ' + o.payment_method + '</span>' : "";
      const dueBadge = Number(o.due_amount) > 0 ? '<br><span style="background:#ffebee; color:#c62828; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">বাকি: ৳' + o.due_amount + '</span>' : "";
      const sourceBadge = isPOS
        ? '<span style="background:#e8f5e9; color:#2e7d32; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">🏪 POS</span>'
        : '<span style="background:#fff3e0; color:#e65100; font-size:11px; padding:2px 5px; border-radius:3px;">🌐 Online</span>';

      // মূল invoice-qr.js এর ফাংশন কল করা
      const safeOrderJson = encodeURIComponent(JSON.stringify(o));
      const completeBtn = o.status !== "Confirmed"
        ? '<button type="button" onclick="if(typeof markOrderConfirmed===\'function\') markOrderConfirmed(' + o.id + '); else if(typeof updateOrderStatus===\'function\') updateOrderStatus(' + o.id + ', \'Confirmed\');" style="background:#dc3545; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold; width:100%; margin-top:4px;">✓ সম্পন্ন</button>'
        : '<div style="color:#28a745; font-weight:bold; font-size:11px; margin-top:4px;">✅ সম্পন্ন</div>';

      return '<tr>' +
        '<td style="padding:8px; border:1px solid #ddd;"><strong>' + (o.customer_name || "সরাসরি ক্রেতা") + '</strong><br>' + sourceBadge + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd;">' + (o.phone_number || "-") + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd;">' + (o.delivery_address || "-") + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; font-size:13px;">' + itemsList + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd;"><strong>৳' + o.total_amount + '</strong>' + payBadge + dueBadge + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; text-align:center; min-width:85px;">' +
          '<button type="button" onclick="kssTriggerOriginalPrint(\'' + safeOrderJson + '\')" style="background:#007bff; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold; width:100%;">🖨️ প্রিন্ট</button>' +
          completeBtn +
        '</td>' +
      '</tr>';
    }).join("");
  }

  // মূল invoice-qr.js এর প্রিন্ট ফাংশনকে ঠিক তার ফরম্যাটে কল করা
  window.kssTriggerOriginalPrint = function (encodedOrder) {
    const o = JSON.parse(decodeURIComponent(encodedOrder));
    if (typeof window.printOrderInvoice === "function") return window.printOrderInvoice(o);
    if (typeof window.printInvoice === "function") return window.printInvoice(o);
    if (typeof window.generateInvoice === "function") return window.generateInvoice(o);
    if (typeof window.openInvoice === "function") return window.openInvoice(o);
    // ফলব্যাক: QR কোডসহ অরিজিনাল স্টাইল ইনভয়েস
    const win = window.open("", "_blank", "width=420,height=650");
    const itemsHtml = Array.isArray(o.items) ? o.items.map((i, idx) => '<tr><td style="padding:4px;border-bottom:1px solid #eee;">' + (idx+1) + '. ' + (i.title || i.name) + '</td><td style="text-align:center;padding:4px;border-bottom:1px solid #eee;">' + (i.quantity || i.qty) + '</td><td style="text-align:right;padding:4px;border-bottom:1px solid #eee;">৳' + ((i.price || 0) * (i.quantity || i.qty || 1)) + '</td></tr>').join("") : "";
    const qrUrl = "https://qrserver.com" + encodeURIComponent("Khan Super Shop | Invoice #" + o.id + " | Total: Tk." + o.total_amount);
    win.document.write('<html><body style="font-family:sans-serif;padding:15px;max-width:340px;margin:auto;border:1px solid #ddd;"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #28a745;padding-bottom:8px;"><div><h2 style="color:#28a745;margin:0;font-size:18px;">খান সুপার শপ</h2><div style="font-size:12px;color:#555;">ইনভয়েস #' + o.id + '</div><div style="font-size:11px;color:#777;">' + new Date(o.created_at).toLocaleString('bn-BD') + '</div></div><img src="' + qrUrl + '" width="65" height="65"></div><p style="font-size:13px;margin:10px 0;"><strong>গ্রাহক:</strong> ' + o.customer_name + '<br><strong>মোবাইল:</strong> ' + (o.phone_number || '-') + '<br><strong>ঠিকানা:</strong> ' + (o.delivery_address || '-') + '</p><table style="width:100%;font-size:12px;border-collapse:collapse;"><thead><tr style="background:#f8f9fa;border-bottom:1px solid #333;"><th style="text-align:left;padding:5px;">পণ্য</th><th style="padding:5px;">পরিমাণ</th><th style="text-align:right;padding:5px;">দাম</th></tr></thead><tbody>' + itemsHtml + '</tbody></table><div style="text-align:right;margin-top:10px;border-top:1px dashed #999;padding-top:8px;"><strong style="font-size:16px;color:#dc3545;">সর্বমোট বিল: ৳' + o.total_amount + '</strong></div><p style="text-align:center;font-size:12px;color:#28a745;font-weight:bold;margin-top:15px;">🙏 ধন্যবাদ, আবার আসবেন!</p><script>window.onload=function(){window.print();}<\/script></body></html>');
    win.document.close();
  };

  window.kssLoadAdminDueLedger = async function () {
    const tbody = document.getElementById("admin-due-tbody");
    const totalDueEl = document.getElementById("admin-total-due");
    const creds = await getCreds();
    if (!tbody || !creds) return;

    const client = window.supabase.createClient(creds.url, creds.key);
    const { data, error } = await client.from("pos_due_ledger").select("*");
    if (error || !Array.isArray(data)) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">কোনো বাকি হিসাব নেই।</td></tr>';
      return;
    }

    const dues = data.filter(d => d.status === "Unpaid").sort((a, b) => b.id - a.id);
    const totalDue = dues.reduce((sum, d) => sum + (Number(d.due_amount) || 0), 0);
    if (totalDueEl) totalDueEl.innerText = totalDue;

    if (dues.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">কোনো বাকি হিসাব নেই।</td></tr>';
      return;
    }

    tbody.innerHTML = dues.map(d =>
      '<tr>' +
        '<td style="padding:8px; border:1px solid #ddd;">#' + (d.memo_no || "-") + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd;"><strong>' + d.customer_name + '</strong></td>' +
        '<td style="padding:8px; border:1px solid #ddd;">' + (d.phone_number || "-") + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd;">' + new Date(d.created_at).toLocaleDateString("bn-BD") + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; color:#dc3545; font-weight:bold;">৳' + d.due_amount + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; text-align:center;"><button type="button" onclick="kssAdminMarkDuePaid(' + d.id + ')" style="background:#28a745; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold;">✅ পরিশোধ</button></td>' +
      '</tr>'
    ).join("");
  };

  window.kssAdminMarkDuePaid = async function (id) {
    if (!confirm("কাস্টমার কি সম্পূর্ণ বাকি টাকা পরিশোধ করেছেন?")) return;
    const creds = await getCreds();
    if (!creds) return;
    await fetch(creds.url + "/rest/v1/pos_due_ledger?id=eq." + id, {
      method: "PATCH",
      headers: { "apikey": creds.key, "Authorization": "Bearer " + creds.key, "Content-Type": "application/json" },
      body: JSON.stringify({ status: "Paid" })
    });
    kssLoadAdminDueLedger();
  };

  const origLoadOrders = window.loadOrders;
  window.loadOrders = function () {
    if (typeof origLoadOrders === "function") origLoadOrders();
    setTimeout(fetchAndEnhanceOrders, 600);
    kssLoadAdminDueLedger();
  };

  window.addEventListener("DOMContentLoaded", function () {
    injectAdminProUI();
    setTimeout(() => {
      fetchAndEnhanceOrders();
      kssLoadAdminDueLedger();
    }, 1500);
  });
})();
