/**
 * ============================================================================
 * CU60 Diamond Jubilee Portal — Main Interactive Application Controller
 * Bootstrap 5 | Responsive | SMS OTP | bKash/Nagad/Rocket/SSL | Exact A4 PDF
 * Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
 * ============================================================================
 */

(function () {
  "use strict";

  const state = {
    wizardStep: 1,
    selectedCategory: "alumni",
    selectedGateway: "bkash",
    uploadedPhotoDataUrl: "assets/images/demo/avatar-male-1.svg",
    regDraft: null,
    smsToastTimer: null,
    otpResendInterval: null,
    activeUser: null
  };

  // ---------- Utility Helpers ----------
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function formatBDT(amount) {
    return `${window.CU60_CONFIG.FEES.currency} ${Number(amount || 0).toLocaleString("en-US")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showAlert(message, type = "info") {
    const container = $("#globalAlertStack");
    if (!container) return;
    const id = "al_" + Date.now();
    const iconMap = {
      success: "bi-check-circle-fill",
      danger: "bi-exclamation-triangle-fill",
      warning: "bi-info-circle-fill",
      info: "bi-bell-fill"
    };
    const html = `
      <div id="${id}" class="alert alert-${type} alert-dismissible fade show shadow-lg border-0 d-flex align-items-center gap-2 mb-2" role="alert" style="border-radius:14px;">
        <i class="bi ${iconMap[type] || "bi-bell-fill"} fs-5"></i>
        <div class="fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>`;
    container.insertAdjacentHTML("beforeend", html);
    setTimeout(() => {
      const el = document.getElementById(id);
      if (el) el.remove();
    }, 5200);
  }

  // ---------- Simulated Mobile SMS Notification Toast (Demo Mode) ----------
  function showSmsPopup({ mobile, otp, senderId, message, onAutoFill }) {
    const existing = $("#smsToastSim");
    if (existing) existing.remove();
    clearTimeout(state.smsToastTimer);

    const toast = document.createElement("div");
    toast.id = "smsToastSim";
    toast.className = "sms-toast-sim";
    toast.innerHTML = `
      <div class="d-flex align-items-center justify-content-between mb-2">
        <div class="d-flex align-items-center gap-2">
          <span class="badge bg-success rounded-pill px-2 py-1"><i class="bi bi-chat-dots-fill me-1"></i>SMS • ${escapeHtml(senderId)}</span>
          <small class="text-white-50">এখনই</small>
        </div>
        <button type="button" class="btn-close btn-close-white btn-sm" id="closeSmsToastBtn"></button>
      </div>
      <div class="small text-white-50 mb-1">প্রাপক: <strong class="text-white">${escapeHtml(mobile)}</strong></div>
      <div class="mb-2" style="font-size:0.94rem;">${escapeHtml(message)}</div>
      <div class="d-flex align-items-center justify-content-between gap-2 bg-white bg-opacity-10 rounded-3 p-2">
        <div>
          <small class="text-warning d-block lh-1">OTP কোড</small>
          <span class="fs-4 fw-bold font-en tracking-wide text-warning">${escapeHtml(otp)}</span>
        </div>
        <button type="button" class="btn btn-cu-gold btn-sm px-3 py-2" id="autoFillOtpBtn">
          <i class="bi bi-magic me-1"></i>অটো-ফিল করুন
        </button>
      </div>
    `;
    document.body.appendChild(toast);

    $("#closeSmsToastBtn", toast).addEventListener("click", () => toast.remove());
    $("#autoFillOtpBtn", toast).addEventListener("click", () => {
      if (typeof onAutoFill === "function") onAutoFill(otp);
      toast.remove();
    });

    state.smsToastTimer = setTimeout(() => {
      if (toast.parentNode) toast.remove();
    }, 28000);
  }

  // ---------- Client-Side Photo Auto-Crop (3:4 Passport Ratio) ----------
  function processPassportPhoto(file) {
    return new Promise((resolve, reject) => {
      if (!file) return reject(new Error("কোনো ছবি নির্বাচন করা হয়নি।"));
      if (!/^image\/(jpeg|png|webp|jpg)$/i.test(file.type)) {
        return reject(new Error("শুধুমাত্র JPG, PNG অথবা WebP ফরম্যাটের ছবি আপলোড করুন।"));
      }
      if (file.size > 6 * 1024 * 1024) {
        return reject(new Error("ছবির সাইজ ৬ মেগাবাইটের কম হতে হবে।"));
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const targetW = 360;
          const targetH = 450; // 4:5 / passport ratio
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");

          // Cover-crop centered slightly upward (better for faces)
          const imgRatio = img.width / img.height;
          const targetRatio = targetW / targetH;
          let sx = 0, sy = 0, sw = img.width, sh = img.height;

          if (imgRatio > targetRatio) {
            sw = img.height * targetRatio;
            sx = (img.width - sw) / 2;
          } else {
            sh = img.width / targetRatio;
            sy = Math.max(0, (img.height - sh) * 0.25);
          }

          ctx.fillStyle = "#ffffff";
          ctx.fillRect(0, 0, targetW, targetH);
          ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
          resolve(canvas.toDataURL("image/jpeg", 0.9));
        };
        img.onerror = () => reject(new Error("ছবিটি পড়া সম্ভব হয়নি।"));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error("ফাইল লোড ব্যর্থ হয়েছে।"));
      reader.readAsDataURL(file);
    });
  }

  // ---------- Animated Hero Diamond Particles ----------
  function initDiamondCanvas() {
    const canvas = $("#diamondCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w, h, particles = [];

    function resize() {
      w = canvas.width = canvas.offsetWidth;
      h = canvas.height = canvas.offsetHeight;
    }
    resize();
    window.addEventListener("resize", resize);

    const colors = ["rgba(234,179,8,0.55)", "rgba(56,189,248,0.45)", "rgba(255,255,255,0.4)", "rgba(225,29,46,0.38)"];
    const count = Math.min(55, Math.floor(window.innerWidth / 24));
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 2.2 + Math.random() * 4.5,
        vx: (Math.random() - 0.5) * 0.45,
        vy: -0.25 - Math.random() * 0.5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI
      });
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += 0.008;
        if (p.y < -15) { p.y = h + 15; p.x = Math.random() * w; }
        if (p.x < -15) p.x = w + 15;
        if (p.x > w + 15) p.x = -15;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.r);
        ctx.lineTo(p.r * 0.85, 0);
        ctx.lineTo(0, p.r);
        ctx.lineTo(-p.r * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

  // ---------- Confetti Celebration ----------
  function launchConfetti() {
    const canvas = $("#confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    const colors = ["#eab308", "#e11d2e", "#0056a3", "#16a34a", "#a855f7", "#ffffff"];
    const pieces = Array.from({ length: 130 }, () => ({
      x: Math.random() * canvas.width,
      y: -20 - Math.random() * 240,
      w: 7 + Math.random() * 6,
      h: 10 + Math.random() * 7,
      vy: 2.5 + Math.random() * 4.2,
      vx: (Math.random() - 0.5) * 3.5,
      rot: Math.random() * 360,
      vr: (Math.random() - 0.5) * 9,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));

    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vr;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      frames++;
      if (frames < 175) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  // ---------- Live Countdown Timer ----------
  function initCountdown() {
    const cfg = window.CU60_CONFIG.EVENT;
    let targetTime = new Date(cfg.countdownTargetISO).getTime();
    if (cfg.autoKeepDemoCountdownLive && targetTime <= Date.now()) {
      // Keep live ticking countdown for client demonstration
      targetTime = Date.now() + 28 * 86400000 + 7 * 3600000 + 42 * 60000;
    }

    const toBnDigits = (n) => String(n).padStart(2, "0").replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);

    function update() {
      const diff = Math.max(0, targetTime - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);

      if ($("#cdDays")) $("#cdDays").textContent = toBnDigits(d);
      if ($("#cdHours")) $("#cdHours").textContent = toBnDigits(h);
      if ($("#cdMinutes")) $("#cdMinutes").textContent = toBnDigits(m);
      if ($("#cdSeconds")) $("#cdSeconds").textContent = toBnDigits(s);
    }
    update();
    setInterval(update, 1000);
  }

  // ---------- Populate Dropdowns & Dynamic Fee Plans ----------
  function populateDropdowns() {
    const deptSelects = [$("#regDepartment"), $("#editDepartment")];
    const hallSelects = [$("#regHall"), $("#editHall")];

    deptSelects.forEach((sel) => {
      if (!sel) return;
      sel.innerHTML = `<option value="">বিভাগ / ইনস্টিটিউট নির্বাচন করুন...</option>` +
        window.CU60_CONFIG.DEPARTMENTS.map((d) => `<option value="${escapeHtml(d)}">${escapeHtml(d)}</option>`).join("");
    });

    hallSelects.forEach((sel) => {
      if (!sel) return;
      sel.innerHTML = `<option value="">হল নির্বাচন করুন...</option>` +
        window.CU60_CONFIG.HALLS.map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join("");
    });
  }

  function calculateFees() {
    const fees = window.CU60_CONFIG.FEES;
    const cat = $("#regCategory")?.value || "alumni";
    const guests = parseInt($("#regGuestsCount")?.value || "0", 10);
    const baseFee = fees[cat]?.amount || fees.alumni.amount;
    const guestFee = guests * fees.guestPerPerson;
    const totalAmount = baseFee + guestFee;

    if ($("#feeSummaryBase")) $("#feeSummaryBase").textContent = formatBDT(baseFee);
    if ($("#feeSummaryGuests")) $("#feeSummaryGuests").textContent = `${guests} জন × ${formatBDT(fees.guestPerPerson)} = ${formatBDT(guestFee)}`;
    if ($("#feeSummaryTotal")) $("#feeSummaryTotal").textContent = formatBDT(totalAmount);

    return { baseFee, guestFee, totalAmount, guestsCount: guests, categoryLabelBn: fees[cat]?.titleBn || "প্রাক্তন শিক্ষার্থী" };
  }

  function renderGuestNameInputs() {
    const count = parseInt($("#regGuestsCount")?.value || "0", 10);
    const wrap = $("#guestNamesContainer");
    if (!wrap) return;
    if (count === 0) {
      wrap.innerHTML = "";
      return;
    }
    let html = `<div class="p-3 bg-light rounded-4 border mt-2"><div class="fw-bold small text-primary mb-2"><i class="bi bi-people-fill me-1"></i>অতিথিদের নাম লিখুন (সর্বোচ্চ ${count} জন):</div><div class="row g-2">`;
    for (let i = 1; i <= count; i++) {
      html += `
        <div class="col-md-6">
          <input type="text" class="form-control form-control-sm guest-name-input" placeholder="অতিথি ${i} এর পূর্ণ নাম" required>
        </div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;
  }

  // ---------- Registration Wizard Navigation ----------
  function setWizardStep(step) {
    state.wizardStep = step;
    $$(".wizard-pane").forEach((pane) => {
      pane.classList.toggle("d-none", Number(pane.dataset.step) !== step);
    });
    $$(".wizard-step-item").forEach((item) => {
      const s = Number(item.dataset.step);
      item.classList.toggle("active", s === step);
      item.classList.toggle("completed", s < step);
    });
  }

  function setupOtpInputBoxes(containerSelector) {
    const boxes = $$(`${containerSelector} .otp-digit`);
    boxes.forEach((box, idx) => {
      box.addEventListener("input", () => {
        box.value = box.value.replace(/\D/g, "").slice(0, 1);
        if (box.value && idx < boxes.length - 1) boxes[idx + 1].focus();
      });
      box.addEventListener("keydown", (e) => {
        if (e.key === "Backspace" && !box.value && idx > 0) boxes[idx - 1].focus();
      });
      box.addEventListener("paste", (e) => {
        e.preventDefault();
        const paste = (e.clipboardData.getData("text") || "").replace(/\D/g, "").slice(0, boxes.length);
        paste.split("").forEach((ch, i) => { if (boxes[i]) boxes[i].value = ch; });
        if (boxes[Math.min(paste.length, boxes.length - 1)]) boxes[Math.min(paste.length, boxes.length - 1)].focus();
      });
    });
  }

  function getOtpFromBoxes(containerSelector) {
    return $$(`${containerSelector} .otp-digit`).map((b) => b.value).join("");
  }

  function fillOtpBoxes(containerSelector, otp) {
    const boxes = $$(`${containerSelector} .otp-digit`);
    String(otp).split("").forEach((ch, i) => {
      if (boxes[i]) boxes[i].value = ch;
    });
  }

  function startOtpResendTimer(btnSelector, seconds = 45) {
    clearInterval(state.otpResendInterval);
    const btn = $(btnSelector);
    if (!btn) return;
    let left = seconds;
    btn.disabled = true;
    btn.textContent = `পুনরায় পাঠান (${left}s)`;
    state.otpResendInterval = setInterval(() => {
      left--;
      if (left <= 0) {
        clearInterval(state.otpResendInterval);
        btn.disabled = false;
        btn.innerHTML = `<i class="bi bi-arrow-clockwise me-1"></i>OTP আবার পাঠান`;
      } else {
        btn.textContent = `পুনরায় পাঠান (${left}s)`;
      }
    }, 1000);
  }

  // ---------- Registration Photo Upload & Demo Picker ----------
  function initPhotoUploaders() {
    const dropzone = $("#regPhotoDropzone");
    const fileInput = $("#regPhotoInput");
    const previewImg = $("#regPhotoPreview");

    async function handleFile(file) {
      try {
        const dataUrl = await processPassportPhoto(file);
        state.uploadedPhotoDataUrl = dataUrl;
        if (previewImg) previewImg.src = dataUrl;
        $$(".demo-avatar-btn").forEach((b) => b.classList.remove("selected"));
        showAlert("আপনার পাসপোর্ট ছবি সফলভাবে যুক্ত হয়েছে!", "success");
      } catch (err) {
        showAlert(err.message, "danger");
      }
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", (e) => {
        if (e.target.files[0]) handleFile(e.target.files[0]);
      });
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
      });
    }

    $$(".demo-avatar-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const src = btn.dataset.src;
        state.uploadedPhotoDataUrl = src;
        if (previewImg) previewImg.src = src;
        $$(".demo-avatar-btn").forEach((b) => b.classList.remove("selected"));
        btn.classList.add("selected");
      });
    });

    // Edit Profile Photo Uploader inside Dashboard
    const editInput = $("#editPhotoInput");
    if (editInput) {
      editInput.addEventListener("change", async (e) => {
        if (!e.target.files[0]) return;
        try {
          const dataUrl = await processPassportPhoto(e.target.files[0]);
          $("#editPhotoPreview").src = dataUrl;
          $("#editPhotoPreview").dataset.pendingUrl = dataUrl;
          showAlert("নতুন ছবি প্রিভিউ হয়েছে। সংরক্ষণ করতে 'তথ্য আপডেট করুন' বাটনে ক্লিক করুন।", "info");
        } catch (err) {
          showAlert(err.message, "danger");
        }
      });
    }

    // Gallery Custom Photo Upload (lets user/client add event photos live)
    const galleryInput = $("#galleryCustomPhotoInput");
    if (galleryInput) {
      galleryInput.addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (ev) => {
          const title = prompt("এই ছবির শিরোনাম লিখুন (যেমন: শাটল ট্রেনের স্মৃতি):", "ক্যাম্পাস স্মৃতি — হীরক জয়ন্তী ২০২৬") || "চবি ক্যাম্পাস স্মৃতি";
          const col = document.createElement("div");
          col.className = "col-md-6 col-lg-3";
          col.innerHTML = `
            <div class="gallery-card" data-gallery-src="${ev.target.result}" data-gallery-title="${escapeHtml(title)}" data-gallery-desc="ব্যবহারকারী কর্তৃক আপলোডকৃত ক্যাম্পাস স্মৃতি">
              <img src="${ev.target.result}" alt="${escapeHtml(title)}">
              <div class="gallery-overlay">
                <span class="badge bg-warning text-dark align-self-start mb-2">আপলোডকৃত</span>
                <h5 class="fw-bold mb-1">${escapeHtml(title)}</h5>
                <small class="text-white-50">বড় করে দেখতে ক্লিক করুন</small>
              </div>
            </div>`;
          $("#campusGalleryGrid").prepend(col);
          bindGalleryLightbox();
          showAlert("ক্যাম্পাস গ্যালারিতে আপনার ছবি যুক্ত হয়েছে!", "success");
        };
        reader.readAsDataURL(file);
      });
    }
  }

  // ---------- Payment Gateway UI Renderer ----------
  function renderPaymentCheckoutBox() {
    const gw = state.selectedGateway;
    const cfg = window.CU60_CONFIG.PAYMENT_GATEWAYS[gw];
    const draft = state.regDraft;
    if (!cfg || !draft) return;

    const headerClassMap = {
      bkash: "bkash-header",
      nagad: "nagad-header",
      rocket: "rocket-header",
      sslcommerz: "ssl-header"
    };

    const isCard = gw === "sslcommerz";
    const box = $("#paymentGatewayCheckoutBox");
    box.innerHTML = `
      <div class="bkash-checkout-card bg-white">
        <div class="${headerClassMap[gw]} d-flex flex-wrap align-items-center justify-content-between gap-2">
          <div>
            <div class="small opacity-75">অফিশিয়াল মার্চেন্ট চেকআউট (${cfg.mode.toUpperCase()})</div>
            <h5 class="fw-bold mb-0"><i class="bi bi-shield-lock-fill me-1"></i>${escapeHtml(cfg.label)} — ${escapeHtml(cfg.merchantName)}</h5>
          </div>
          <div class="text-end">
            <div class="small opacity-75">মোট পরিশোধযোগ্য</div>
            <div class="fs-4 fw-bold font-en">${formatBDT(draft.feeBreakdown.totalAmount)}</div>
          </div>
        </div>
        <div class="p-4">
          <div class="row g-3 align-items-end">
            <div class="col-md-6">
              <label class="form-label">${isCard ? "কার্ড নম্বর (Visa / Mastercard)" : `আপনার ${cfg.labelBn} অ্যাকাউন্ট নম্বর`}</label>
              <input type="text" id="payWalletInput" class="form-control font-en" value="${isCard ? "4532 •••• •••• 8842" : escapeHtml(draft.mobile)}" placeholder="${isCard ? "4532 1234 5678 9010" : "01XXXXXXXXX"}">
            </div>
            <div class="col-md-3">
              <label class="form-label">${isCard ? "CVV / মেয়াদ" : "ভেরিফিকেশন কোড"}</label>
              <input type="text" id="payVerifyCode" class="form-control font-en" value="${isCard ? "12/29 • 842" : "849201"}">
            </div>
            <div class="col-md-3">
              <label class="form-label">${isCard ? "OTP পিন" : "অ্যাকাউন্ট পিন (ডেমো)"}</label>
              <input type="password" id="payPinInput" class="form-control font-en" value="1234" maxlength="6" placeholder="••••">
            </div>
          </div>
          <div class="alert alert-light border mt-3 mb-3 py-2 small d-flex flex-wrap justify-content-between gap-2">
            <span><i class="bi bi-building-check text-primary me-1"></i>মার্চেন্ট নম্বর: <strong class="font-en">${escapeHtml(cfg.merchantNumber || cfg.storeId)}</strong></span>
            <span><i class="bi bi-cpu text-success me-1"></i>API: <code class="small">${escapeHtml((cfg.createPaymentUrl || cfg.initUrl).replace("https://", ""))}</code></span>
          </div>
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <button type="button" class="btn btn-outline-secondary rounded-3 px-4" id="backToStep2Btn">
              <i class="bi bi-arrow-left me-1"></i>পূর্ববর্তী ধাপ
            </button>
            <button type="button" class="btn btn-lg text-white fw-bold px-5 rounded-3 shadow" id="confirmPaymentBtn"
              style="background:${gw === "bkash" ? "#e2136e" : gw === "nagad" ? "#f6921e" : gw === "rocket" ? "#8c3494" : "#0056a3"};">
              <i class="bi bi-lock-fill me-1"></i>${formatBDT(draft.feeBreakdown.totalAmount)} পেমেন্ট নিশ্চিত করুন
            </button>
          </div>
        </div>
      </div>
    `;

    $("#backToStep2Btn").addEventListener("click", () => setWizardStep(2));
    $("#confirmPaymentBtn").addEventListener("click", handleConfirmPayment);
  }

  // ---------- Registration Step Handlers ----------
  async function handleStep1Submit(e) {
    e.preventDefault();
    const form = e.target;
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      showAlert("অনুগ্রহ করে সকল আবশ্যক তথ্য সঠিকভাবে পূরণ করুন।", "warning");
      return;
    }

    const mobile = window.CU60ApiService.normalizePhone($("#regMobile").value);
    if (!/^01[3-9]\d{8}$/.test(mobile)) {
      showAlert("সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।", "danger");
      return;
    }

    const fees = calculateFees();
    const guestNames = $$(".guest-name-input").map((inp) => inp.value.trim()).filter(Boolean);

    state.regDraft = {
      fullNameBn: $("#regNameBn").value.trim(),
      fullNameEn: $("#regNameEn").value.trim(),
      mobile,
      email: $("#regEmail").value.trim(),
      password: $("#regPassword").value.trim(),
      category: $("#regCategory").value,
      categoryLabelBn: fees.categoryLabelBn,
      department: $("#regDepartment").value,
      session: $("#regSession").value.trim(),
      hall: $("#regHall").value,
      bloodGroup: $("#regBlood").value,
      tshirtSize: $("#regTshirt").value,
      occupation: $("#regOccupation").value.trim() || "প্রাক্তন শিক্ষার্থী / সদস্য",
      guestsCount: fees.guestsCount,
      guestNames,
      photoDataUrl: state.uploadedPhotoDataUrl,
      feeBreakdown: fees
    };

    const btn = $("#step1NextBtn");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>SMS OTP পাঠানো হচ্ছে...`;

    try {
      const res = await window.CU60ApiService.sendOtp(mobile, "registration");
      $("#otpTargetPhoneLabel").textContent = mobile;
      setWizardStep(2);
      startOtpResendTimer("#resendRegOtpBtn", 45);
      if (res.demoMode) {
        showSmsPopup({
          mobile: res.mobile,
          otp: res.otp,
          senderId: res.senderId,
          message: res.message,
          onAutoFill: (code) => fillOtpBoxes("#regOtpBoxes", code)
        });
      }
      showAlert(`আপনার ${mobile} নম্বরে ৬ ডিজিটের SMS OTP পাঠানো হয়েছে।`, "success");
    } catch (err) {
      showAlert(err.message, "danger");
    } finally {
      btn.disabled = false;
      btn.innerHTML = `পরবর্তী ধাপ: SMS OTP যাচাই <i class="bi bi-arrow-right ms-1"></i>`;
    }
  }

  async function handleVerifyRegOtp() {
    const otp = getOtpFromBoxes("#regOtpBoxes");
    if (otp.length !== 6) {
      showAlert("অনুগ্রহ করে ৬ ডিজিটের সম্পূর্ণ OTP কোড বসান।", "warning");
      return;
    }
    const btn = $("#verifyRegOtpBtn");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>যাচাই হচ্ছে...`;

    try {
      await window.CU60ApiService.verifyOtp(state.regDraft.mobile, otp);
      showAlert("মোবাইল নম্বর সফলভাবে যাচাই হয়েছে! এখন পেমেন্ট সম্পন্ন করুন।", "success");
      setWizardStep(3);
      renderPaymentCheckoutBox();
    } catch (err) {
      showAlert(err.message, "danger");
    } finally {
      btn.disabled = false;
      btn.innerHTML = `OTP যাচাই করে পেমেন্টে যান <i class="bi bi-credit-card-2-front ms-1"></i>`;
    }
  }

  async function handleConfirmPayment() {
    const wallet = $("#payWalletInput")?.value.trim();
    const pin = $("#payPinInput")?.value.trim();
    if (!wallet || !pin) {
      showAlert("অ্যাকাউন্ট নম্বর ও পিন সঠিকভাবে দিন।", "warning");
      return;
    }

    const btn = $("#confirmPaymentBtn");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>পেমেন্ট গেটওয়ে যাচাই হচ্ছে...`;

    try {
      const payRes = await window.CU60ApiService.processPayment({
        gateway: state.selectedGateway,
        walletNumber: wallet,
        amount: state.regDraft.feeBreakdown.totalAmount,
        regDraft: state.regDraft
      });

      const fullUser = {
        ...state.regDraft,
        payment: payRes.payment
      };
      const regRes = await window.CU60ApiService.completeRegistration(fullUser);
      state.activeUser = regRes.user;

      // Populate Step 4 Confirmation
      $("#successRegId").textContent = regRes.user.regId;
      $("#successTrxId").textContent = regRes.user.payment.trxId;
      $("#successPaidAmount").textContent = formatBDT(regRes.user.feeBreakdown.totalAmount);
      $("#successGatewayLabel").textContent = regRes.user.payment.gatewayLabel;

      setWizardStep(4);
      launchConfetti();
      syncAuthUI();
      renderDashboard(regRes.user);
      showAlert("অভিনন্দন! আপনার রেজিস্ট্রেশন ও পেমেন্ট সফলভাবে সম্পন্ন হয়েছে।", "success");
    } catch (err) {
      showAlert(err.message, "danger");
      btn.disabled = false;
      btn.innerHTML = `পুনরায় পেমেন্ট চেষ্টা করুন`;
    }
  }

  // ---------- Render Exact A4 Admit Card & Official Money Receipt ----------
  function renderQrCode(containerId, text, size = 86) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (typeof window.QRCode !== "undefined") {
      new window.QRCode(el, {
        text,
        width: size,
        height: size,
        colorDark: "#0a1b36",
        colorLight: "#ffffff",
        correctLevel: window.QRCode.CorrectLevel.M
      });
    } else {
      el.innerHTML = `<div class="small text-muted p-2 border">QR Ready</div>`;
    }
  }

  function renderDashboard(user) {
    if (!user) return;
    const section = $("#alumniDashboardSection");
    section.classList.remove("d-none");

    // Dashboard Welcome Header
    $("#dashUserAvatar").src = user.photoDataUrl || "assets/images/demo/avatar-male-1.svg";
    $("#dashUserName").textContent = user.fullNameBn;
    $("#dashUserSub").textContent = `${user.department} • ${user.session} • ${user.regId}`;
    $("#dashTrxBadge").textContent = `${user.payment.gatewayLabel} • TrxID: ${user.payment.trxId}`;

    const guestsStr = user.guestsCount > 0
      ? `${user.guestsCount} জন (${(user.guestNames || []).join(", ")})`
      : "কোনো অতিথি নেই (শুধু অংশগ্রহণকারী)";

    // Build Exact A4 Admit Card HTML
    $("#a4AdmitSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/logo.svg" alt="" class="a4-watermark">

          <div class="a4-layer">
            <!-- Header -->
            <div class="a4-header">
              <img src="assets/images/logo.svg" alt="CU Logo" class="a4-header-logo">
              <div class="a4-header-center">
                <div class="a4-univ-bn">চট্টগ্রাম বিশ্ববিদ্যালয়</div>
                <div class="a4-univ-en font-en">UNIVERSITY OF CHITTAGONG • ESTD. 1966</div>
                <div class="a4-event-ribbon">হীরক জয়ন্তী উদযাপন ২০২৬ — ৬০ বছর পূর্তি</div>
              </div>
              <img src="assets/images/cu60-banner.png" alt="CU60" class="a4-header-banner">
            </div>

            <!-- Document Banner -->
            <div class="a4-doc-banner">
              <div>
                <div class="a4-doc-title">অফিশিয়াল অ্যাডমিট কার্ড ও প্রবেশপত্র (OFFICIAL ADMIT CARD &amp; PASS)</div>
                <div style="font-size:11.5px; color:#475569;">অনুষ্ঠানের তারিখ: ১৮ নভেম্বর ২০২৬ • ভেন্যু: কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
              </div>
              <div class="a4-status-stamp"><i class="bi bi-patch-check-fill"></i> PAID &amp; VERIFIED</div>
            </div>

            <!-- Participant Details + Photo + QR -->
            <div class="a4-profile-grid">
              <table class="a4-info-table">
                <tr>
                  <td class="lbl">রেজিস্ট্রেশন আইডি (Reg ID)</td>
                  <td class="val font-en" style="font-size:14px; color:#e11d2e; font-weight:800;">${escapeHtml(user.regId)}</td>
                </tr>
                <tr>
                  <td class="lbl">নাম (বাংলায়)</td>
                  <td class="val" style="font-size:14px;">${escapeHtml(user.fullNameBn)}</td>
                </tr>
                <tr>
                  <td class="lbl">Full Name (English)</td>
                  <td class="val font-en">${escapeHtml(user.fullNameEn)}</td>
                </tr>
                <tr>
                  <td class="lbl">ক্যাটাগরি (Category)</td>
                  <td class="val">${escapeHtml(user.categoryLabelBn)}</td>
                </tr>
                <tr>
                  <td class="lbl">বিভাগ / ইনস্টিটিউট</td>
                  <td class="val">${escapeHtml(user.department)}</td>
                </tr>
                <tr>
                  <td class="lbl">শিক্ষাবর্ষ / ব্যাচ</td>
                  <td class="val font-en">${escapeHtml(user.session)}</td>
                </tr>
                <tr>
                  <td class="lbl">আবাসিক হল</td>
                  <td class="val">${escapeHtml(user.hall)}</td>
                </tr>
                <tr>
                  <td class="lbl">মোবাইল ও ইমেইল</td>
                  <td class="val font-en">${escapeHtml(user.mobile)} &nbsp;|&nbsp; ${escapeHtml(user.email || "N/A")}</td>
                </tr>
                <tr>
                  <td class="lbl">রক্তের গ্রুপ ও টি-শার্ট সাইজ</td>
                  <td class="val"><span class="badge bg-danger me-2">${escapeHtml(user.bloodGroup)}</span> টি-শার্ট সাইজ: <strong>${escapeHtml(user.tshirtSize)}</strong></td>
                </tr>
                <tr>
                  <td class="lbl">সঙ্গী / অতিথিবৃন্দ</td>
                  <td class="val">${escapeHtml(guestsStr)}</td>
                </tr>
              </table>

              <div class="a4-media-col">
                <div class="a4-photo-frame">
                  <img src="${escapeHtml(user.photoDataUrl)}" alt="Participant Photo">
                  <span class="a4-verified-seal">CU60 PASS</span>
                </div>
                <div class="a4-qr-box">
                  <div id="admitQrCodeMount"></div>
                  <div style="font-size:9.5px; font-weight:700; color:#0a1b36; margin-top:3px;">SCAN FOR GATE ENTRY</div>
                </div>
              </div>
            </div>

            <!-- Payment Verification Box -->
            <div class="a4-box-section">
              <div class="a4-box-title">
                <span><i class="bi bi-credit-card-2-back-fill me-1"></i>পেমেন্ট যাচাইকরণ তথ্য (Payment Confirmation)</span>
                <span class="font-en text-success">STATUS: ${escapeHtml(user.payment.status)}</span>
              </div>
              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; font-size:11.8px;">
                <div><span class="text-muted d-block" style="font-size:10px;">পেমেন্ট মাধ্যম</span><strong>${escapeHtml(user.payment.gatewayLabel)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">ট্রানজেকশন আইডি (TrxID)</span><strong class="font-en text-primary">${escapeHtml(user.payment.trxId)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">পরিশোধিত টাকা</span><strong class="font-en">${formatBDT(user.feeBreakdown.totalAmount)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">তারিখ ও সময়</span><strong class="font-en">${escapeHtml(user.payment.paidAt)}</strong></div>
              </div>
            </div>

            <!-- Official Schedule Summary -->
            <div class="a4-box-section">
              <div class="a4-box-title">
                <span><i class="bi bi-calendar-event-fill me-1"></i>হীরক জয়ন্তী অনুষ্ঠানক্রম — ১৮ নভেম্বর ২০২৬</span>
                <span>ভেন্যু: চট্টগ্রাম বিশ্ববিদ্যালয় ক্যাম্পাস</span>
              </div>
              <div class="a4-schedule-mini">
                <div class="a4-sch-cell"><strong>০১. শুভ উদ্বোধন</strong><br>সকাল ১০:০০টা</div>
                <div class="a4-sch-cell"><strong>০২. আনন্দ র‍্যালি</strong><br>শহীদ মিনার – কেন্দ্রীয় মাঠ</div>
                <div class="a4-sch-cell"><strong>০৩. কেক কাটা</strong><br>সকাল ১০:৩০টা (অনুষ্ঠানস্থল)</div>
                <div class="a4-sch-cell"><strong>০৪. আলোচনা সভা</strong><br>সকাল ১১:০০টা – ১২:৩০টা</div>
                <div class="a4-sch-cell"><strong>০৫. স্মৃতিচারণ</strong><br>দুপুর ১২:৩০টা – ২:০০টা</div>
                <div class="a4-sch-cell"><strong>০৬. সাংস্কৃতিক অনুষ্ঠান</strong><br>বিকাল ৩:০০টা (কেন্দ্রীয় মাঠ)</div>
              </div>
            </div>

            <!-- Instructions -->
            <div class="a4-box-section" style="margin-bottom:6px;">
              <div class="a4-box-title"><span>অংশগ্রহণকারীদের জন্য জরুরি নির্দেশাবলি</span></div>
              <ol class="a4-instructions">
                <li>অনুষ্ঠানস্থলে প্রবেশের সময় এই <strong>A4 অ্যাডমিট কার্ডের প্রিন্ট কপি</strong> অথবা মোবাইলে সংরক্ষিত QR কোড প্রদর্শন বাধ্যতামূলক।</li>
                <li>নিচের কুপন অংশগুলো শুধুমাত্র নির্ধারিত বুথের স্বেচ্ছাসেবকের সামনে প্রদর্শন করে স্মারক কিট, টি-শার্ট ও খাবার সংগ্রহ করুন।</li>
                <li>সকাল ৯:৩০টার মধ্যে শহীদ মিনার চত্বরে উপস্থিত হয়ে আনন্দ র‍্যালিতে অংশগ্রহণের অনুরোধ করা হলো।</li>
              </ol>
            </div>
          </div>

          <div class="a4-layer">
            <!-- Authorized Signatures -->
            <div class="a4-signatures">
              <div class="a4-sig-block">
                <div class="a4-sig-script">Prof. Dr. M. A. Rahman</div>
                <div class="a4-sig-line">সদস্য সচিব, হীরক জয়ন্তী উদযাপন কমিটি<br><span class="fw-normal text-muted">চট্টগ্রাম বিশ্ববিদ্যালয়</span></div>
              </div>
              <div class="a4-sig-block">
                <div class="a4-sig-script">Prof. Dr. S. K. Chowdhury</div>
                <div class="a4-sig-line">আহ্বায়ক, হীরক জয়ন্তী উদযাপন কমিটি<br><span class="fw-normal text-muted">চট্টগ্রাম বিশ্ববিদ্যালয়</span></div>
              </div>
            </div>

            <!-- Tear-off Coupons -->
            <div class="a4-tear-divider"><span>✂ বুথে প্রদর্শনের জন্য কুপন অংশ (EVENT TOKENS) ✂</span></div>
            <div class="a4-coupons">
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-gift-fill text-primary me-1"></i>স্মারক কিট ও টি-শার্ট</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | Size: <strong>${escapeHtml(user.tshirtSize)}</strong></div>
                <div class="a4-coupon-meta">${escapeHtml(user.fullNameBn)}</div>
              </div>
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-cup-hot-fill text-danger me-1"></i>আপ্যায়ন ও লাঞ্চ কুপন</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | মোট: <strong>${1 + Number(user.guestsCount || 0)} জন</strong></div>
                <div class="a4-coupon-meta">বুথ: কেন্দ্রীয় খেলার মাঠ</div>
              </div>
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-music-note-beamed text-success me-1"></i>সাংস্কৃতিক সন্ধ্যা পাস</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | Trx: ${escapeHtml(user.payment.trxId)}</div>
                <div class="a4-coupon-meta">বিকাল ৩:০০টা • মূল মঞ্চ</div>
              </div>
            </div>

            <div class="a4-footer-credit">
              <span>University of Chittagong Diamond Jubilee Portal • cu_60@cu.ac.bd</span>
              <span>System Developed by ${escapeHtml(window.CU60_CONFIG.DEVELOPER.name)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Build Exact A4 Official Money Receipt HTML
    $("#a4ReceiptSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/logo.svg" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/logo.svg" alt="CU Logo" class="a4-header-logo">
              <div class="a4-header-center">
                <div class="a4-univ-bn">চট্টগ্রাম বিশ্ববিদ্যালয় — হীরক জয়ন্তী ২০২৬</div>
                <div class="a4-univ-en font-en">OFFICIAL PAYMENT RECEIPT &amp; INVOICE</div>
                <div class="a4-event-ribbon">অনলাইন পেমেন্ট মানি রিসিপ্ট</div>
              </div>
              <img src="assets/images/cu60-banner.png" alt="CU60" class="a4-header-banner">
            </div>

            <div class="a4-doc-banner">
              <div class="a4-doc-title font-en">INVOICE NO: INV-${escapeHtml(user.payment.trxId)}</div>
              <div class="a4-status-stamp"><i class="bi bi-check-circle-fill"></i> PAYMENT RECEIVED</div>
            </div>

            <div class="row g-3 mb-4 mt-1" style="font-size:13px;">
              <div class="col-7">
                <div class="p-3 border rounded-3 bg-light">
                  <div class="fw-bold text-primary mb-1">প্রদানকারীর তথ্য (Billed To):</div>
                  <div class="fw-bold fs-6">${escapeHtml(user.fullNameBn)} (${escapeHtml(user.fullNameEn)})</div>
                  <div>রেজিস্ট্রেশন আইডি: <strong class="font-en">${escapeHtml(user.regId)}</strong></div>
                  <div>বিভাগ: ${escapeHtml(user.department)} (${escapeHtml(user.session)})</div>
                  <div>মোবাইল: <strong class="font-en">${escapeHtml(user.mobile)}</strong></div>
                </div>
              </div>
              <div class="col-5">
                <div class="p-3 border rounded-3 bg-light h-100">
                  <div class="fw-bold text-primary mb-1">পেমেন্ট বিবরণ:</div>
                  <div>মাধ্যম: <strong>${escapeHtml(user.payment.gatewayLabel)}</strong></div>
                  <div>TrxID: <strong class="font-en text-danger">${escapeHtml(user.payment.trxId)}</strong></div>
                  <div>ওয়ালেট: <strong class="font-en">${escapeHtml(user.payment.walletNumber)}</strong></div>
                  <div>সময়: <span class="font-en">${escapeHtml(user.payment.paidAt)}</span></div>
                </div>
              </div>
            </div>

            <table class="a4-info-table mb-4" style="font-size:13.5px;">
              <tr style="background:#0a1b36; color:#fff;">
                <td style="background:#0a1b36; color:#fff; font-weight:700;">ক্রমিক</td>
                <td style="background:#0a1b36; color:#fff; font-weight:700;">বিবরণ (Description)</td>
                <td style="background:#0a1b36; color:#fff; font-weight:700; text-align:center;">সংখ্যা</td>
                <td style="background:#0a1b36; color:#fff; font-weight:700; text-align:right;">পরিমাণ (BDT)</td>
              </tr>
              <tr>
                <td>০১</td>
                <td>হীরক জয়ন্তী নিবন্ধন ফি — ${escapeHtml(user.categoryLabelBn)}</td>
                <td style="text-align:center;">১</td>
                <td class="font-en" style="text-align:right; font-weight:700;">${formatBDT(user.feeBreakdown.baseFee)}</td>
              </tr>
              <tr>
                <td>০২</td>
                <td>সঙ্গী / অতিথিবৃন্দের নিবন্ধন ফি (${escapeHtml(guestsStr)})</td>
                <td style="text-align:center;">${user.guestsCount || 0}</td>
                <td class="font-en" style="text-align:right; font-weight:700;">${formatBDT(user.feeBreakdown.guestFee)}</td>
              </tr>
              <tr>
                <td colspan="3" style="text-align:right; font-weight:800; background:#fef9c3;">সর্বমোট পরিশোধিত (Total Paid)</td>
                <td class="font-en" style="text-align:right; font-weight:800; font-size:16px; color:#15803d; background:#fef9c3;">${formatBDT(user.feeBreakdown.totalAmount)}</td>
              </tr>
            </table>

            <div class="d-flex align-items-center justify-content-between p-3 border rounded-3 bg-light">
              <div style="font-size:12px;">
                <div class="fw-bold text-success mb-1"><i class="bi bi-patch-check-fill me-1"></i>ডিজিটালভাবে যাচাইকৃত রসিদ</div>
                <div>এই মানি রিসিপ্টটি কম্পিউটার জেনারেটেড হওয়ায় কোনো হাতে লেখা স্বাক্ষরের প্রয়োজন নেই।</div>
                <div>যোগাযোগ: ${escapeHtml(window.CU60_CONFIG.EVENT.email)} | হেল্পলাইন: ${escapeHtml(window.CU60_CONFIG.EVENT.helpline)}</div>
              </div>
              <div id="receiptQrCodeMount" class="p-1 bg-white border rounded"></div>
            </div>
          </div>

          <div class="a4-layer">
            <div class="a4-footer-credit">
              <span>University of Chittagong — Hathazari, Chittagong-4331, Bangladesh</span>
              <span>Developed by ${escapeHtml(window.CU60_CONFIG.DEVELOPER.name)}</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Render Scannable QR Codes
    const qrPayload = JSON.stringify({
      id: user.regId,
      name: user.fullNameEn,
      mobile: user.mobile,
      trx: user.payment.trxId,
      guests: user.guestsCount,
      status: "PAID"
    });
    renderQrCode("admitQrCodeMount", qrPayload, 86);
    renderQrCode("receiptQrCodeMount", qrPayload, 78);

    // Populate Profile Editor Tab
    $("#editNameBn").value = user.fullNameBn || "";
    $("#editNameEn").value = user.fullNameEn || "";
    $("#editEmail").value = user.email || "";
    $("#editDepartment").value = user.department || "";
    $("#editSession").value = user.session || "";
    $("#editHall").value = user.hall || "";
    $("#editBlood").value = user.bloodGroup || "O+";
    $("#editTshirt").value = user.tshirtSize || "L";
    $("#editPhotoPreview").src = user.photoDataUrl || "assets/images/demo/avatar-male-1.svg";
    delete $("#editPhotoPreview").dataset.pendingUrl;
  }

  // ---------- Exact A4 PDF, HD PNG & Print Exporters ----------
  async function exportA4Pdf(sheetSelector, filename) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl) return;

    showAlert("হাই-রেজোলিউশন A4 PDF তৈরি হচ্ছে, অনুগ্রহ করে একটু অপেক্ষা করুন...", "info");

    // Clone off-screen at exact A4 pixel width (794px x 1123px @ 96dpi) so mobile screens still export full A4
    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.left = "-9999px";
    wrapper.style.top = "0";
    wrapper.style.width = "794px";
    wrapper.style.background = "#ffffff";
    const clone = sourceEl.cloneNode(true);
    clone.style.width = "794px";
    clone.style.minHeight = "1123px";
    clone.style.boxShadow = "none";

    // Copy rendered QR canvases from source into clone
    const srcCanvases = $$("canvas", sourceEl);
    const dstCanvases = $$("canvas", clone);
    srcCanvases.forEach((sc, i) => {
      if (dstCanvases[i]) {
        dstCanvases[i].width = sc.width;
        dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });

    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    try {
      const canvas = await window.html2canvas(clone, {
        scale: 2,
        useCORS: true,
        allowTaint: false,
        backgroundColor: "#ffffff",
        width: 794,
        windowWidth: 794
      });
      const imgData = canvas.toDataURL("image/png", 1.0);
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      const pdfW = 210;
      const pdfH = Math.min(297, (canvas.height * pdfW) / canvas.width);
      pdf.addImage(imgData, "PNG", 0, 0, pdfW, pdfH, undefined, "FAST");
      pdf.save(filename);
      showAlert("আপনার A4 PDF সফলভাবে ডাউনলোড হয়েছে!", "success");
    } catch (err) {
      console.warn("PDF canvas fallback triggered:", err);
      showAlert("লোকাল ব্রাউজার সিকিউরিটির কারণে ডাইরেক্ট প্রিন্ট (Save as PDF) চালু করা হচ্ছে।", "warning");
      printA4Sheet(sheetSelector);
    } finally {
      wrapper.remove();
    }
  }

  async function exportA4Png(sheetSelector, filename) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl) return;
    showAlert("HD PNG ইমেজ তৈরি হচ্ছে...", "info");

    const wrapper = document.createElement("div");
    wrapper.style.position = "fixed";
    wrapper.style.left = "-9999px";
    wrapper.style.top = "0";
    wrapper.style.width = "794px";
    const clone = sourceEl.cloneNode(true);
    clone.style.width = "794px";
    clone.style.minHeight = "1123px";
    clone.style.boxShadow = "none";

    const srcCanvases = $$("canvas", sourceEl);
    const dstCanvases = $$("canvas", clone);
    srcCanvases.forEach((sc, i) => {
      if (dstCanvases[i]) {
        dstCanvases[i].width = sc.width;
        dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });

    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    try {
      const canvas = await window.html2canvas(clone, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        width: 794,
        windowWidth: 794
      });
      const link = document.createElement("a");
      link.download = filename;
      link.href = canvas.toDataURL("image/png", 1.0);
      link.click();
      showAlert("HD PNG অ্যাডমিট কার্ড ডাউনলোড সম্পন্ন হয়েছে!", "success");
    } catch (err) {
      showAlert("PNG ডাউনলোডে লোকাল রেস্ট্রিকশন দেখা দিয়েছে; প্রিন্ট (Save as PDF) ব্যবহার করুন অথবা GitHub Pages-এ ওপেন করুন।", "warning");
    } finally {
      wrapper.remove();
    }
  }

  function printA4Sheet(sheetSelector) {
    const sourceEl = $(sheetSelector);
    const mount = $("#printPortalMount");
    if (!sourceEl || !mount) return;

    mount.innerHTML = "";
    const clone = sourceEl.cloneNode(true);
    const srcCanvases = $$("canvas", sourceEl);
    const dstCanvases = $$("canvas", clone);
    srcCanvases.forEach((sc, i) => {
      if (dstCanvases[i]) {
        dstCanvases[i].width = sc.width;
        dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });

    mount.appendChild(clone);
    document.body.classList.add("print-admit-mode");
    setTimeout(() => {
      window.print();
      setTimeout(() => {
        document.body.classList.remove("print-admit-mode");
        mount.innerHTML = "";
      }, 400);
    }, 150);
  }

  // ---------- Authentication & Login Modal Handlers ----------
  function syncAuthUI() {
    const user = window.CU60ApiService.getActiveSession();
    state.activeUser = user;
    const navLoginBtn = $("#navLoginBtn");
    const navDashBtn = $("#navDashboardBtn");

    if (user) {
      if (navLoginBtn) navLoginBtn.classList.add("d-none");
      if (navDashBtn) {
        navDashBtn.classList.remove("d-none");
        navDashBtn.innerHTML = `<i class="bi bi-person-badge-fill me-1"></i>${escapeHtml(user.fullNameBn.split(" ")[0])} — অ্যাডমিট কার্ড`;
      }
      renderDashboard(user);
    } else {
      if (navLoginBtn) navLoginBtn.classList.remove("d-none");
      if (navDashBtn) navDashBtn.classList.add("d-none");
      $("#alumniDashboardSection")?.classList.add("d-none");
    }
  }

  function initAuthModal() {
    const loginModalEl = $("#authModal");
    const getModal = () => bootstrap.Modal.getOrCreateInstance(loginModalEl);

    // 1-Click Instant Demo Login
    $("#instantDemoLoginBtn")?.addEventListener("click", async () => {
      try {
        const res = await window.CU60ApiService.loginWithPassword("01712345678", "123456");
        syncAuthUI();
        getModal().hide();
        showAlert(`স্বাগতম ${res.user.fullNameBn}! আপনার A4 অ্যাডমিট কার্ড প্রস্তুত।`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Password Login Form
    $("#loginPasswordForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = $("#loginPhone").value.trim();
      const pass = $("#loginPass").value.trim();
      try {
        const res = await window.CU60ApiService.loginWithPassword(phone, pass);
        syncAuthUI();
        getModal().hide();
        showAlert(`সফলভাবে লগইন হয়েছে — ${res.user.fullNameBn}`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Send OTP for Login
    $("#sendLoginOtpBtn")?.addEventListener("click", async () => {
      const phone = $("#loginOtpPhone").value.trim();
      try {
        const res = await window.CU60ApiService.sendOtp(phone, "login");
        $("#loginOtpVerifyWrap").classList.remove("d-none");
        if (res.demoMode) {
          showSmsPopup({
            mobile: res.mobile,
            otp: res.otp,
            senderId: res.senderId,
            message: res.message,
            onAutoFill: (code) => { $("#loginOtpCode").value = code; }
          });
        }
        showAlert("আপনার মোবাইলে লগইন OTP পাঠানো হয়েছে।", "success");
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Verify OTP Login
    $("#loginOtpForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const phone = $("#loginOtpPhone").value.trim();
      const code = $("#loginOtpCode").value.trim();
      try {
        const res = await window.CU60ApiService.loginWithOtp(phone, code);
        syncAuthUI();
        getModal().hide();
        showAlert(`OTP লগইন সফল! স্বাগতম ${res.user.fullNameBn}`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Mobile Password Reset — Send OTP
    $("#sendResetOtpBtn")?.addEventListener("click", async () => {
      const phone = $("#resetPhone").value.trim();
      try {
        const res = await window.CU60ApiService.sendOtp(phone, "password_reset");
        $("#resetVerifyWrap").classList.remove("d-none");
        if (res.demoMode) {
          showSmsPopup({
            mobile: res.mobile,
            otp: res.otp,
            senderId: res.senderId,
            message: res.message,
            onAutoFill: (code) => { $("#resetOtpCode").value = code; }
          });
        }
        showAlert("পাসওয়ার্ড রিসেট OTP পাঠানো হয়েছে।", "success");
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Mobile Password Reset — Submit
    $("#resetPasswordForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await window.CU60ApiService.resetPasswordByMobile(
          $("#resetPhone").value.trim(),
          $("#resetOtpCode").value.trim(),
          $("#resetNewPass").value.trim()
        );
        showAlert("পাসওয়ার্ড সফলভাবে পরিবর্তন হয়েছে! এখন নতুন পাসওয়ার্ড দিয়ে লগইন করুন।", "success");
        bootstrap.Tab.getOrCreateInstance($("#tab-login-pass")).show();
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Logout
    $("#dashLogoutBtn")?.addEventListener("click", () => {
      window.CU60ApiService.logout();
      syncAuthUI();
      showAlert("আপনি সফলভাবে লগআউট করেছেন।", "info");
    });
  }

  // ---------- Profile Edit Form inside Dashboard ----------
  function initProfileEditor() {
    $("#editProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pendingPhoto = $("#editPhotoPreview").dataset.pendingUrl;
      const updates = {
        fullNameBn: $("#editNameBn").value.trim(),
        fullNameEn: $("#editNameEn").value.trim(),
        email: $("#editEmail").value.trim(),
        department: $("#editDepartment").value,
        session: $("#editSession").value.trim(),
        hall: $("#editHall").value,
        bloodGroup: $("#editBlood").value,
        tshirtSize: $("#editTshirt").value
      };
      if (pendingPhoto) updates.photoDataUrl = pendingPhoto;

      try {
        const res = await window.CU60ApiService.updateUserProfile(updates);
        renderDashboard(res.user);
        syncAuthUI();
        showAlert("আপনার প্রোফাইল ও অ্যাডমিট কার্ডের তথ্য আপডেট হয়েছে!", "success");
        bootstrap.Tab.getOrCreateInstance($("#dash-tab-admit")).show();
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });
  }

  // ---------- Developer API Gateway Configuration Modal ----------
  function initApiConfigModal() {
    const modalEl = $("#apiConfigModal");
    if (!modalEl) return;

    function fillFields() {
      const cfg = window.CU60_CONFIG;
      $("#cfgDemoMode").checked = !!cfg.DEMO_MODE;
      $("#cfgApiBaseUrl").value = cfg.API_BASE_URL;
      $("#cfgSmsProvider").value = cfg.SMS_GATEWAY.provider;
      $("#cfgSmsEndpoint").value = cfg.SMS_GATEWAY.endpoint;
      $("#cfgSmsSenderId").value = cfg.SMS_GATEWAY.senderId;
      $("#cfgBkashMerchant").value = cfg.PAYMENT_GATEWAYS.bkash.merchantNumber;
      $("#cfgBkashEndpoint").value = cfg.PAYMENT_GATEWAYS.bkash.createPaymentUrl;
      $("#cfgNagadMerchant").value = cfg.PAYMENT_GATEWAYS.nagad.merchantNumber;
      $("#cfgSslStoreId").value = cfg.PAYMENT_GATEWAYS.sslcommerz.storeId;
    }

    modalEl.addEventListener("show.bs.modal", fillFields);

    $("#apiConfigForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cfg = window.CU60_CONFIG;
      cfg.DEMO_MODE = $("#cfgDemoMode").checked;
      cfg.API_BASE_URL = $("#cfgApiBaseUrl").value.trim();
      cfg.SMS_GATEWAY.provider = $("#cfgSmsProvider").value;
      cfg.SMS_GATEWAY.endpoint = $("#cfgSmsEndpoint").value.trim();
      cfg.SMS_GATEWAY.senderId = $("#cfgSmsSenderId").value.trim();
      cfg.PAYMENT_GATEWAYS.bkash.merchantNumber = $("#cfgBkashMerchant").value.trim();
      cfg.PAYMENT_GATEWAYS.bkash.createPaymentUrl = $("#cfgBkashEndpoint").value.trim();
      cfg.PAYMENT_GATEWAYS.nagad.merchantNumber = $("#cfgNagadMerchant").value.trim();
      cfg.PAYMENT_GATEWAYS.sslcommerz.storeId = $("#cfgSslStoreId").value.trim();

      localStorage.setItem("cu60_runtime_config_v1", JSON.stringify(cfg));
      bootstrap.Modal.getInstance(modalEl)?.hide();
      showAlert(`API গেটওয়ে সেটিংস সেভ হয়েছে (${cfg.DEMO_MODE ? "DEMO MODE" : "LIVE API MODE"})!`, "success");
    });

    $("#resetApiConfigBtn")?.addEventListener("click", () => {
      localStorage.removeItem("cu60_runtime_config_v1");
      window.CU60_CONFIG = JSON.parse(JSON.stringify(window.CU60_DEFAULT_CONFIG));
      fillFields();
      showAlert("ডিফল্ট API কনফিগারেশন রিস্টোর করা হয়েছে।", "info");
    });
  }

  // ---------- Campus Gallery Lightbox ----------
  function bindGalleryLightbox() {
    $$(".gallery-card").forEach((card) => {
      card.onclick = () => {
        $("#lightboxImg").src = card.dataset.gallerySrc;
        $("#lightboxTitle").textContent = card.dataset.galleryTitle;
        $("#lightboxDesc").textContent = card.dataset.galleryDesc;
        bootstrap.Modal.getOrCreateInstance($("#galleryLightboxModal")).show();
      };
    });
  }

  // ---------- Boot Application ----------
  document.addEventListener("DOMContentLoaded", () => {
    if (window.AOS) {
      window.AOS.init({ duration: 750, once: true, offset: 60 });
    }

    initDiamondCanvas();
    initCountdown();
    populateDropdowns();
    calculateFees();
    initPhotoUploaders();
    setupOtpInputBoxes("#regOtpBoxes");
    initAuthModal();
    initProfileEditor();
    initApiConfigModal();
    bindGalleryLightbox();
    syncAuthUI();

    // Navbar scroll elevation
    window.addEventListener("scroll", () => {
      $("#mainNavbar")?.classList.toggle("scrolled", window.scrollY > 30);
    });

    // Category & Guest Listeners
    $("#regCategory")?.addEventListener("change", calculateFees);
    $("#regGuestsCount")?.addEventListener("change", () => {
      renderGuestNameInputs();
      calculateFees();
    });

    // Plan buttons jump straight to Registration with category pre-selected
    $$("[data-select-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const plan = btn.dataset.selectPlan;
        if ($("#regCategory")) $("#regCategory").value = plan;
        calculateFees();
        $("#registerSection").scrollIntoView({ behavior: "smooth" });
      });
    });

    // Step 1 Submit
    $("#regStep1Form")?.addEventListener("submit", handleStep1Submit);

    // Step 2 Handlers
    $("#backToStep1Btn")?.addEventListener("click", () => setWizardStep(1));
    $("#verifyRegOtpBtn")?.addEventListener("click", handleVerifyRegOtp);
    $("#resendRegOtpBtn")?.addEventListener("click", async () => {
      if (!state.regDraft) return;
      try {
        const res = await window.CU60ApiService.sendOtp(state.regDraft.mobile, "registration");
        startOtpResendTimer("#resendRegOtpBtn", 45);
        if (res.demoMode) {
          showSmsPopup({
            mobile: res.mobile,
            otp: res.otp,
            senderId: res.senderId,
            message: res.message,
            onAutoFill: (code) => fillOtpBoxes("#regOtpBoxes", code)
          });
        }
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });

    // Step 3 Gateway Selector
    $$(".gw-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        state.selectedGateway = opt.dataset.gw;
        $$(".gw-option").forEach((o) => o.classList.remove("active"));
        opt.classList.add("active");
        renderPaymentCheckoutBox();
      });
    });

    // Step 4 Open Dashboard button
    $("#goToDashboardBtn")?.addEventListener("click", () => {
      $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
    });

    // Start new registration button
    $("#startNewRegBtn")?.addEventListener("click", () => {
      $("#regStep1Form")?.reset();
      $("#regStep1Form")?.classList.remove("was-validated");
      renderGuestNameInputs();
      calculateFees();
      setWizardStep(1);
    });

    // A4 Export & Print Buttons
    $("#btnDownloadAdmitPdf")?.addEventListener("click", () => {
      const regId = state.activeUser?.regId || "CU60";
      exportA4Pdf("#a4AdmitSheet", `CU60-Admit-Card-A4-${regId}.pdf`);
    });
    $("#btnDownloadAdmitPng")?.addEventListener("click", () => {
      const regId = state.activeUser?.regId || "CU60";
      exportA4Png("#a4AdmitSheet", `CU60-Admit-Card-A4-${regId}.png`);
    });
    $("#btnPrintAdmitA4")?.addEventListener("click", () => printA4Sheet("#a4AdmitSheet"));

    $("#btnDownloadReceiptPdf")?.addEventListener("click", () => {
      const regId = state.activeUser?.regId || "CU60";
      exportA4Pdf("#a4ReceiptSheet", `CU60-Money-Receipt-A4-${regId}.pdf`);
    });
    $("#btnPrintReceiptA4")?.addEventListener("click", () => printA4Sheet("#a4ReceiptSheet"));
  });
})();
