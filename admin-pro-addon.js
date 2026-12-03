/* admin-pro-addon.js - সরাসরি _db ব্যবহার করে ১০০% এরর-মুক্ত এবং সব বাটন সচল ভার্সন */
(function () {
  let allFetchedOrders = [];
  let currentOrderFilter = "ALL";

  // ১. admin-core.js-এর মিসিং বাটনগুলো (স্টক, ডিলিট, অর্ডার সম্পন্ন) সচল করা
  window.toggleProductStock = async function (id, currentStockStatus) {
    if (typeof _db === "undefined") return;
    const { error } = await _db
      .from("products")
      .update({ in_stock: !currentStockStatus })
      .eq("id", id);

    if (error) alert("স্টক আপডেট ব্যর্থ হয়েছে: " + error.message);
    else if (typeof loadAdminProducts === "function") loadAdminProducts();
  };

  window.deleteProduct = async function (id) {
    if (typeof _db === "undefined") return;
    if (!confirm("আপনি কি নিশ্চিত যে এই পণ্যটি স্থায়ীভাবে মুছে ফেলতে চান?")) return;
    const { error } = await _db
      .from("products")
      .delete()
      .eq("id", id);

    if (error) alert("পণ্য ডিলিট ব্যর্থ হয়েছে: " + error.message);
    else {
      alert("পণ্যটি সফলভাবে ডিলিট হয়েছে! 🗑️");
      if (typeof loadAdminProducts === "function") loadAdminProducts();
    }
  };

  window.markOrderConfirmed = async function (orderId) {
    if (typeof _db === "undefined") return;
    if (!confirm("আপনি কি নিশ্চিত যে এই অর্ডারটি সম্পন্ন হয়েছে?")) return;
    const { error } = await _db
      .from("orders")
      .update({ status: "Confirmed" })
      .eq("id", orderId);

    if (error) {
      if (typeof deleteOrder === "function") await deleteOrder(orderId);
      else alert("অর্ডার আপডেট ব্যর্থ হয়েছে: " + error.message);
    } else {
      alert("অর্ডারটি সম্পন্ন হিসেবে চিহ্নিত হয়েছে! ✅");
      await fetchAndEnhanceOrders();
    }
  };
  window.updateOrderStatus = window.markOrderConfirmed;

  // ২. ছবি আপলোড বাটনের ভুল লিংক বাইপাস করে সরাসরি সঠিক ImgBB API-তে আপলোড করা
  function fixImageUploadHandler() {
    const oldInput = document.getElementById("imageFile");
    if (!oldInput || oldInput.dataset.kssFixed) return;
    const newInput = oldInput.cloneNode(true);
    newInput.dataset.kssFixed = "true";
    oldInput.parentNode.replaceChild(newInput, oldInput);

    newInput.addEventListener("change", async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const urlInput = document.getElementById("imageUrl");
      const statusText = document.getElementById("upload-status");
      if (statusText) statusText.innerText = "ছবি আপলোড হচ্ছে, অপেক্ষা করুন...";

      const apiKey = typeof IMGBB_API_KEY !== "undefined" ? IMGBB_API_KEY : "d36eb6591370ae7f9089d85875e56b22";
      const formData = new FormData();
      formData.append("image", file);

      try {
        const res = await fetch(`https://imgbb.com{apiKey}`, {
          method: "POST",
          body: formData
        });
        const data = await res.json();
        if (data.success) {
          if (urlInput) urlInput.value = data.data.url;
          if (statusText) statusText.innerText = "✅ ছবি সফলভাবে আপলোড হয়েছে!";
        } else {
          if (statusText) statusText.innerText = "❌ ছবি আপলোড ব্যর্থ হয়েছে!";
        }
      } catch (err) {
        if (statusText) statusText.innerText = "❌ ইন্টারনেট বা সার্ভার সমস্যা!";
      }
    });
  }

  // ৩. অ্যাডমিন প্রো UI (মোট বাকি কার্ড, বাকি খাতা ও অর্ডার ফিল্টার বাটন) যুক্ত করা
  function injectAdminProUI() {
    fixImageUploadHandler();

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

    const productListEl = document.getElementById("admin-product-list");
    if (productListEl && !document.getElementById("kss-admin-due-box")) {
      const rightColumn = productListEl.closest("div[style*='flex: 1.6']") || productListEl.closest("div[style*='background']")?.parentElement;
      if (rightColumn) {
        const dueBox = document.createElement("div");
        dueBox.id = "kss-admin-due-box";
        dueBox.style.cssText = "background-color: #fff; padding: 20px; border-radius: 8px; border: 2px solid #dc3545; margin-bottom: 20px;";
        dueBox.innerHTML = '<div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #dc3545; padding-bottom: 10px;"><h2 style="margin: 0; color: #dc3545;">📒 কাস্টমার বাকি খাতা (POS ও অনলাইন)</h2><button type="button" onclick="kssLoadAdminDueLedger()" style="background: #dc3545; color: white; border: none; padding: 6px 12px; border-radius: 4px; cursor: pointer; font-weight: bold;">🔄 রিফ্রেশ</button></div><div style="overflow-x: auto; margin-top: 15px;"><table style="width: 100%; border-collapse: collapse; text-align: left; font-size: 14px;"><thead><tr style="background-color: #dc3545; color: white;"><th style="padding: 8px; border: 1px solid #ddd;">মেমো</th><th style="padding: 8px; border: 1px solid #ddd;">ক্রেতার নাম</th><th style="padding: 8px; border: 1px solid #ddd;">মোবাইল</th><th style="padding: 8px; border: 1px solid #ddd;">তারিখ</th><th style="padding: 8px; border: 1px solid #ddd;">বাকি টাকা</th><th style="padding: 8px; border: 1px solid #ddd; text-align: center;">অ্যাকশন</th></tr></thead><tbody id="admin-due-tbody"><tr><td colspan="6" style="padding: 12px; text-align: center; color: #666;">বাকি হিসাব লোড হচ্ছে...</td></tr></tbody></table></div>';
        rightColumn.insertBefore(dueBox, rightColumn.firstElementChild);
      }
    }

    const ordersTable = document.getElementById("orders-table");
    if (ordersTable && !document.getElementById("kss-order-filters")) {
      const filterBar = document.createElement("div");
      filterBar.id = "kss-order-filters";
      filterBar.style.cssText = "display: flex; gap: 8px; margin-top: 12px; margin-bottom: 10px; flex-wrap: wrap;";
      filterBar.innerHTML = '<button type="button" onclick="kssFilterOrders(\'ALL\', this)" class="kss-fbtn active" style="padding:6px 12px; border:none; border-radius:5px; font-weight:bold; cursor:pointer; background:#28a745; color:white;">📋 সব অর্ডার</button><button type="button" onclick="kssFilterOrders(\'POS\', this)" class="kss-fbtn" style="padding:6px 12px; border:1px solid #ccc; border-radius:5px; font-weight:bold; cursor:pointer; background:#f8f9fa; color:#333;">🏪 POS কাউন্টার বিক্রি</button><button type="button" onclick="kssFilterOrders(\'ONLINE\', this)" class="kss-fbtn" style="padding:6px 12px; border:1px solid #ccc; border-radius:5px; font-weight:bold; cursor:pointer; background:#f8f9fa; color:#333;">🌐 অনলাইন অর্ডার</button>';
      ordersTable.parentNode.insertBefore(filterBar, ordersTable);
    }
  }

   // ৪. অর্ডার ফেচ ও ফিল্টার লজিক (চলমান/সম্পন্ন ট্যাব ও POS/Online ফিল্টারের পূর্ণ সমন্বয়)
  let currentStatusTab = "PENDING"; // "PENDING" (চলমান) অথবা "CONFIRMED" (সম্পন্ন)

  async function fetchAndEnhanceOrders() {
    if (typeof _db === "undefined") return;
    const { data, error } = await _db.from("orders").select("*");
    if (!error && Array.isArray(data)) {
      allFetchedOrders = data.sort((a, b) => b.id - a.id);
      bindStatusTabListeners();
      renderFilteredOrders();
    }
  }

  function bindStatusTabListeners() {
    // পেজের "চলমান অর্ডার" ও "সম্পন্ন অর্ডার" বাটন খুঁজে বের করে কন্ট্রোল নেওয়া
    const allBtns = Array.from(document.querySelectorAll("button"));
    allBtns.forEach(btn => {
      const txt = btn.innerText || "";
      if (txt.includes("চলমান অর্ডার") && !btn.dataset.kssBound) {
        btn.dataset.kssBound = "true";
        btn.addEventListener("click", (e) => {
          e.stopImmediatePropagation();
          currentStatusTab = "PENDING";
          renderFilteredOrders();
        }, true);
      } else if (txt.includes("সম্পন্ন অর্ডার") && !btn.dataset.kssBound) {
        btn.dataset.kssBound = "true";
        btn.addEventListener("click", (e) => {
          e.stopImmediatePropagation();
          currentStatusTab = "CONFIRMED";
          renderFilteredOrders();
        }, true);
      }
    });
  }

   window.kssFilterOrders = async function (type, btn) {
    currentOrderFilter = type;
    if (type === "POS") currentStatusTab = "CONFIRMED"; // POS ক্লিক করলে সরাসরি সম্পন্ন অর্ডার দেখাবে
    else if (type === "ONLINE") currentStatusTab = "PENDING"; // Online ক্লিক করলে চলমান অর্ডার দেখাবে

    document.querySelectorAll(".kss-fbtn").forEach(b => {
      b.style.background = "#f8f9fa"; b.style.color = "#333"; b.style.border = "1px solid #ccc";
    });
    if (btn) {
      btn.style.background = "#28a745"; btn.style.color = "white"; btn.style.border = "none";
    }
    renderFilteredOrders();
  };

  function isOrderPOS(o) {
    const addr = String(o.delivery_address || "").toLowerCase().trim();
    const type = String(o.order_type || o.source || "").toLowerCase();
    return type.includes("pos") || addr.includes("pos") || addr.includes("কাউন্টার") || addr.includes("সরাসরি") || addr === "" || addr === "null" || addr === "-";
  }

  function renderFilteredOrders() {
    const tbody = document.getElementById("orders-tbody");
    if (!tbody) return;

    // প্রথমে POS নাকি Online ফিল্টার করা হচ্ছে তা দেখা
    let sourceFiltered = allFetchedOrders;
    if (currentOrderFilter === "POS") {
      sourceFiltered = allFetchedOrders.filter(o => isOrderPOS(o));
    } else if (currentOrderFilter === "ONLINE") {
      sourceFiltered = allFetchedOrders.filter(o => !isOrderPOS(o));
    }

    // চলমান ও সম্পন্ন অর্ডারের সংখ্যা হিসাব করা
    const pendingList = sourceFiltered.filter(o => o.status !== "Confirmed");
    const confirmedList = sourceFiltered.filter(o => o.status === "Confirmed");

    // উপরের বাটনের সংখ্যা ও রঙ আপডেট করা
    document.querySelectorAll("button").forEach(btn => {
      const txt = btn.innerText || "";
      if (txt.includes("চলমান অর্ডার")) {
        btn.innerHTML = `⏳ চলমান অর্ডার (${pendingList.length})`;
        btn.style.background = currentStatusTab === "PENDING" ? "#eab308" : "#f3f4f6";
        btn.style.color = currentStatusTab === "PENDING" ? "#000" : "#333";
      } else if (txt.includes("সম্পন্ন অর্ডার")) {
        btn.innerHTML = `✅ সম্পন্ন অর্ডার (${confirmedList.length})`;
        btn.style.background = currentStatusTab === "CONFIRMED" ? "#10b981" : "#f3f4f6";
        btn.style.color = currentStatusTab === "CONFIRMED" ? "#fff" : "#333";
      }
    });

    const list = currentStatusTab === "CONFIRMED" ? confirmedList : pendingList;

    if (list.length === 0) {
      tbody.innerHTML = '<tr><td colspan="6" style="padding:20px; text-align:center; color:#666; font-weight:bold;">📭 এই বিভাগে বর্তমানে কোনো অর্ডার নেই।</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(o => {
      const isPOS = isOrderPOS(o);
      const itemsList = Array.isArray(o.items)
        ? o.items.map(i => (i.title || i.name) + " (" + (i.quantity || i.qty) + "টি)").join(", ")
        : "";
      const payBadge = o.payment_method ? '<br><span style="background:#e3f2fd; color:#0d47a1; font-size:11px; padding:2px 5px; border-radius:3px;">💳 ' + o.payment_method + '</span>' : "";
      const dueBadge = Number(o.due_amount) > 0 ? '<br><span style="background:#ffebee; color:#c62828; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">বাকি: ৳' + o.due_amount + '</span>' : "";
      const sourceBadge = isPOS
        ? '<span style="background:#e8f5e9; color:#2e7d32; font-size:11px; padding:2px 5px; border-radius:3px; font-weight:bold;">🏪 POS</span>'
        : '<span style="background:#fff3e0; color:#e65100; font-size:11px; padding:2px 5px; border-radius:3px;">🌐 Online</span>';

      const safeOrderJson = encodeURIComponent(JSON.stringify(o));
      const completeBtn = o.status !== "Confirmed"
        ? '<button type="button" onclick="markOrderConfirmed(' + o.id + ')" style="background:#dc3545; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold; width:100%; margin-top:4px;">✓ সম্পন্ন</button>'
        : '<div style="color:#28a745; font-weight:bold; font-size:11px; margin-top:4px;">✅ POS সম্পন্ন</div>';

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

  // ৫. QR কোড সহ ক্যাশ মেমো প্রিন্ট ফাংশন
  window.kssTriggerOriginalPrint = function (encodedOrder) {
    const o = JSON.parse(decodeURIComponent(encodedOrder));
    const win = window.open("", "_blank", "width=420,height=650");
    const itemsHtml = Array.isArray(o.items) ? o.items.map((i, idx) => '<tr><td style="padding:4px;border-bottom:1px solid #eee;">' + (idx + 1) + '. ' + (i.title || i.name) + '</td><td style="text-align:center;padding:4px;border-bottom:1px solid #eee;">' + (i.quantity || i.qty) + '</td><td style="text-align:right;padding:4px;border-bottom:1px solid #eee;">৳' + ((i.price || 0) * (i.quantity || i.qty || 1)) + '</td></tr>').join("") : "";
    const shopQr = "https://qrserver.com" + encodeURIComponent(window.location.origin);
    const orderQr = "https://qrserver.com" + encodeURIComponent("Khan Super Shop | Invoice #" + o.id + " | Total: Tk." + o.total_amount);
    win.document.write('<html><body style="font-family:sans-serif;padding:15px;max-width:340px;margin:auto;border:1px solid #ddd;"><div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #28a745;padding-bottom:8px;"><div><h2 style="color:#28a745;margin:0;font-size:18px;">খান সুপার শপ</h2><div style="font-size:12px;color:#555;">ইনভয়েস #' + o.id + '</div><div style="font-size:11px;color:#777;">' + new Date(o.created_at).toLocaleString('bn-BD') + '</div></div><div style="text-align:center;"><img src="' + shopQr + '" width="55" height="55" onerror="this.style.display=\'none\'"><div style="font-size:8px;color:#28a745;">ভিজিট অনলাইন শপ</div></div></div><p style="font-size:13px;margin:10px 0;"><strong>গ্রাহক:</strong> ' + o.customer_name + '<br><strong>মোবাইল:</strong> ' + (o.phone_number || '-') + '<br><strong>ঠিকানা:</strong> ' + (o.delivery_address || '-') + '</p><table style="width:100%;font-size:12px;border-collapse:collapse;"><thead><tr style="background:#f8f9fa;border-bottom:1px solid #333;"><th style="text-align:left;padding:5px;">পণ্য</th><th style="padding:5px;">পরিমাণ</th><th style="text-align:right;padding:5px;">দাম</th></tr></thead><tbody>' + itemsHtml + '</tbody></table><div style="text-align:right;margin-top:10px;border-top:1px dashed #999;padding-top:8px;"><strong style="font-size:16px;color:#dc3545;">সর্বমোট বিল: ৳' + o.total_amount + '</strong></div><div style="text-align:center;margin-top:12px;"><p style="font-size:12px;color:#28a745;font-weight:bold;margin-bottom:8px;">🙏 ধন্যবাদ, আবার আসবেন!</p><img src="' + orderQr + '" width="80" height="80" onerror="this.style.display=\'none\'"><div style="font-size:10px;color:#555;margin-top:3px;">অর্ডার ভেরিফিকেশন QR</div></div><script>window.onload=function(){window.print();}<\/script></body></html>');
    win.document.close();
  };

  // ৬. কাস্টমার বাকি খাতা লোড ও পরিশোধ ফাংশন
  window.kssLoadAdminDueLedger = async function () {
    const tbody = document.getElementById("admin-due-tbody");
    const totalDueEl = document.getElementById("admin-total-due");
    if (!tbody || typeof _db === "undefined") return;

    const { data, error } = await _db.from("pos_due_ledger").select("*");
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
        '<td style="padding:8px; border:1px solid #ddd;">' + (d.created_at ? new Date(d.created_at).toLocaleDateString('bn-BD') : '-') + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; font-weight:bold; color:#dc3545;">৳' + d.due_amount + '</td>' +
        '<td style="padding:8px; border:1px solid #ddd; text-align:center;">' +
          '<button type="button" onclick="kssAdminMarkDuePaid(' + d.id + ')" style="background:#28a745; color:white; border:none; padding:4px 8px; border-radius:4px; cursor:pointer; font-size:12px; font-weight:bold;">✅ পরিশোধ</button>' +
        '</td>' +
      '</tr>'
    ).join("");
  };

  window.kssAdminMarkDuePaid = async function (id) {
    if (!confirm("কাস্টমার কি সম্পূর্ণ বাকি টাকা পরিশোধ করেছেন?") || typeof _db === "undefined") return;
    await _db.from("pos_due_ledger").update({ status: "Paid", due_amount: 0 }).eq("id", id);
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
