/* admin-pro-addon.js - খান সুপার শপ এডমিন প্রো আপগ্রেড */
(function () {
  const SB_URL = "https://supabase.co";
  const SB_KEY = "sb_publishable_ijrPXf2ssOl-5usaMmSNgw_VNpkJkpI";
  const sbHeaders = {
    "apikey": SB_KEY,
    "Authorization": "Bearer " + SB_KEY,
    "Content-Type": "application/json"
  };

  let allFetchedOrders = [];
  let currentOrderFilter = "ALL"; // ALL, POS, ONLINE

  // ১. ড্যাশবোর্ডে "মোট বাকি পাওনা" কার্ড এবং অর্ডার ফিল্টার বাটন যোগ করা
  function injectAdminProUI() {
    const monthSalesEl = document.getElementById("month-sales");
    if (monthSalesEl) {
      const cardsRow = monthSalesEl.closest("div[style*='display: flex']");
      if (cardsRow && !document.getElementById("total-due-card")) {
        const dueCard = document.createElement("div");
        dueCard.id = "total-due-card";
        dueCard.style.cssText = "flex: 1; min-width: 140px; background: #dc3545; color: white; padding: 15px; border-radius: 8px; text-align: center; box-shadow: 0 2px 5px rgba(0,0,0,0.1);";
        dueCard.innerHTML = `
          <div style="font-size: 14px; margin-bottom: 6px; font-weight: 500;">মোট বাকি পাওনা</div>
          <div style="font-size: 24px; font-weight: bold;">৳ <span id="admin-total-due">0</span></div>
        `;
        cardsRow.appendChild(dueCard);
      }
    }

    // অর্ডার টেবিলের উপরে ফিল্টার ট্যাব যোগ করা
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

    // ডান কলামে "বাকি খাতা" বক্স যোগ করা
    const productListEl = document.getElementById("admin-product-list");
    if (productListEl && !document.getElementById("kss-admin-due-box")) {
      const rightColumn = productListEl.closest("div[style*='flex: 1.6']");
      if (rightColumn) {
        const dueBox = document.createElement("div");
        dueBox.id = "kss-admin-due-box";
        dueBox.style.cssText = "background-color: #fff; padding: 20px; border-radius: 8px; border: 1px solid #ddd;";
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
        rightColumn.insertBefore(dueBox, rightColumn.children[1]);
      }
    }
  }
   // ২. অর্ডারগুলো লোড ও POS/Online ফিল্টার করা (লগইন টোকেনসহ)
  function getAuthHeaders() {
    let token = SB_KEY;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.includes("auth-token")) {
          const parsed = JSON.parse(localStorage.getItem(k));
          if (parsed && parsed.access_token) token = parsed.access_token;
        }
      }
    } catch (e) {}
    return {
      "apikey": SB_KEY,
      "Authorization": "Bearer " + token,
      "Content-Type": "application/json"
    };
  }

  async function fetchAndEnhanceOrders() {
    try {
      const res = await fetch(SB_URL + "/rest/v1/orders?select=*&order=id.desc&limit=100", { headers: getAuthHeaders() });
      if (!res.ok) return;
      allFetchedOrders = await res.json();
      renderFilteredOrders();
    } catch (e) { console.log("Order load error:", e); }
  }

  window.kssFilterOrders = function (type, btn) {
    currentOrderFilter = type;
    document.querySelectorAll(".kss-fbtn").forEach(b => {
      b.style.background = "#f8f9fa";
      b.style.color = "#333";
      b.style.border = "1px solid #ccc";
    });
    if (btn) {
      btn.style.background = "#28a745";
      btn.style.color = "white";
      btn.style.border = "none";
    }
    if (allFetchedOrders.length === 0) fetchAndEnhanceOrders();
    else renderFilteredOrders();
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
        ? o.items.map(i => `${i.title || i.name} (${i.quantity || i.qty}x)`).join(", ")
        : "";
      const payBadge = o.payment_method ? `<br><span style="background:#e3f2fd; color:#0d47a1; font-size:11px; padding:2px 5px; border-radius:3px;">💳 ${o.payment_method}</span>` : "";
      const dueBadge = Number(o.due_amount) > 0 ? `<br><span style="background:#ffebee; color:#c62828; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">বাকি: ৳${o.due_amount}</span>` : "";
      const sourceBadge = isPOS
        ? '<span style="background:#e8f5e9; color:#2e7d32; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">🏪 POS</span>'
        : '<span style="background:#fff3e0; color:#e65100; font-size:11px; padding:2px 5px; border-radius:3px;">🌐 Online</span>';

      return `
        <tr>
          <td style="padding:8px; border:1px solid #ddd;"><strong>${o.customer_name || "সরাসরি ক্রেতা"}</strong><br>${sourceBadge}</td>
          <td style="padding:8px; border:1px solid #ddd;">${o.phone_number || "-"}</td>
          <td style="padding:8px; border:1px solid #ddd;">${o.delivery_address || "-"}</td>
          <td style="padding:8px; border:1px solid #ddd; font-size:13px;">${itemsList}</td>
          <td style="padding:8px; border:1px solid #ddd;"><strong>৳${o.total_amount}</strong>${payBadge}${dueBadge}</td>
          <td style="padding:8px; border:1px solid #ddd; text-align:center;">
            <span style="color:${o.status === 'Confirmed' ? '#28a745' : '#ff9800'}; font-weight:bold; font-size:12px;">${o.status || 'Pending'}</span>
          </td>
        </tr>
      `;
    }).join("");
  }

  // ৩. বাকি খাতা (Due Ledger) লোড ও পরিশোধ
  window.kssLoadAdminDueLedger = async function () {
    const tbody = document.getElementById("admin-due-tbody");
    const totalDueEl = document.getElementById("admin-total-due");
    if (!tbody) return;

    try {
      const res = await fetch(SB_URL + "/rest/v1/pos_due_ledger?status=eq.Unpaid&order=id.desc", { headers: getAuthHeaders() });
      if (!res.ok) {
        tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">বাকি হিসাব পাওয়া যায়নি।</td></tr>';
        return;
      }
      const dues = await res.json();

      const totalDue = dues.reduce((sum, d) => sum + (Number(d.due_amount) || 0), 0);
      if (totalDueEl) totalDueEl.innerText = totalDue;

      if (dues.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">কোনো বাকি হিসাব নেই।</td></tr>';
        return;
      }

      tbody.innerHTML = dues.map(d => `
        <tr>
          <td style="padding:8px; border:1px solid #ddd;">#${d.memo_no || "-"}</td>
          <td style="padding:8px; border:1px solid #ddd;"><strong>${d.customer_name}</strong></td>
          <td style="padding:8px; border:1px solid #ddd;">${d.phone_number || "-"}</td>
          <td style="padding:8px; border:1px solid #ddd;">${new Date(d.created_at).toLocaleDateString("bn-BD")}</td>
          <td style="padding:8px; border:1px solid #ddd; color:#dc3545; font-weight:bold;">৳${d.due_amount}</td>
          <td style="padding:8px; border:1px solid #ddd; text-align:center;">
            <button type="button" onclick="kssAdminMarkDuePaid(${d.id})" style="background:#28a745; color:white; border:none; padding:5px 10px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold;">✅ পরিশোধ</button>
          </td>
        </tr>
      `).join("");
    } catch (e) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:12px; text-align:center; color:#666;">লোড সমস্যা হয়েছে।</td></tr>';
    }
  };

  window.kssAdminMarkDuePaid = async function (id) {
    if (!confirm("কাস্টমার কি সম্পূর্ণ বাকি টাকা পরিশোধ করেছেন?")) return;
    await fetch(SB_URL + "/rest/v1/pos_due_ledger?id=eq." + id, {
      method: "PATCH",
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: "Paid" })
    });
    kssLoadAdminDueLedger();
  };

  // মূল loadOrders বাটনের সাথে সিঙ্ক রাখা
  const origLoadOrders = window.loadOrders;
  window.loadOrders = function () {
    if (typeof origLoadOrders === "function") origLoadOrders();
    setTimeout(fetchAndEnhanceOrders, 800);
    kssLoadAdminDueLedger();
  };

  window.addEventListener("DOMContentLoaded", function () {
    injectAdminProUI();
    setTimeout(() => {
      fetchAndEnhanceOrders();
      kssLoadAdminDueLedger();
    }, 2000);
  });
})();
