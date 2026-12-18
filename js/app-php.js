/**
 * ============================================================================
 * Department of History, CU — 60th Diamond Jubilee (Final PHP + MySQL v4)
 * SMS OTP Gateway + bKash Merchant & UCB Bank Manual Payment + Auto-Close
 * Live Animated Countdown & Counter + Founding Heritage Story + A4 Pass PDF
 * Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
 * ============================================================================
 */

(function () {
  "use strict";

  const CFG = window.CUHIS_SERVER_DATA || {};
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const state = {
    selectedMethod: "bKash",
    photoSelected: false,
    receiptSelected: false,
    otpVerifiedPhone: "",
    otpVerifiedToken: "",
    smsToastTimer: null,
    currentTotalRegistrations: Number(CFG.totalRegistrations || 0),
    isOpen: Boolean(CFG.isOpen),
    activeRecord: null,
    serverClockOffsetMs: Number(CFG.serverNowMs || Date.now()) - Date.now()
  };

  function toBnDigits(val) {
    return String(val).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  }

  function formatBDT(amount) {
    return `৳ ${Number(amount || 0).toLocaleString("en-US")}`;
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function showAlert(message, type = "info") {
    const stack = $("#globalAlertStack");
    if (!stack) return;
    const id = "al_" + Date.now() + Math.floor(Math.random() * 100);
    const icons = {
      success: "bi-check-circle-fill",
      danger: "bi-exclamation-triangle-fill",
      warning: "bi-info-circle-fill",
      info: "bi-bell-fill"
    };
    stack.insertAdjacentHTML("beforeend", `
      <div id="${id}" class="alert alert-${type} alert-dismissible fade show shadow-lg border-0 d-flex align-items-center gap-2 mb-2" role="alert" style="border-radius:14px;">
        <i class="bi ${icons[type] || "bi-bell-fill"} fs-5"></i>
        <div class="fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>`);
    setTimeout(() => { const el = document.getElementById(id); if (el) el.remove(); }, 5800);
  }
  window.showGlobalAlert = showAlert;

  // ---------- Interactive SMS Notification Toast (when SMS_DEMO_MODE = true) ----------
  function showDemoSmsToast({ phone, otp, senderId, message, onAutoFill }) {
    const old = $("#smsToastSim");
    if (old) old.remove();
    clearTimeout(state.smsToastTimer);

    const toast = document.createElement("div");
    toast.id = "smsToastSim";
    toast.className = "sms-toast-sim";
    toast.innerHTML = `
      <div class="d-flex align-items-center justify-content-between mb-2">
        <span class="badge bg-success rounded-pill px-2 py-1"><i class="bi bi-chat-dots-fill me-1"></i>SMS • ${escapeHtml(senderId || "CU-HISTORY60")}</span>
        <button type="button" class="btn-close btn-close-white btn-sm" id="closeSmsToastBtn"></button>
      </div>
      <div class="small text-white-50 mb-1">প্রাপক: <strong class="text-white font-en">${escapeHtml(phone)}</strong></div>
      <div class="mb-2" style="font-size:0.92rem;">${escapeHtml(message)}</div>
      ${otp ? `
        <div class="d-flex align-items-center justify-content-between gap-2 bg-white bg-opacity-10 rounded-3 p-2">
          <div><small class="text-warning d-block lh-1">OTP কোড (Demo Mode)</small><span class="fs-4 fw-bold font-en text-warning">${escapeHtml(otp)}</span></div>
          <button type="button" class="btn btn-his-gold btn-sm px-3 py-2" id="autoFillOtpBtn"><i class="bi bi-magic me-1"></i>অটো-ফিল</button>
        </div>` : ""}`;
    document.body.appendChild(toast);

    $("#closeSmsToastBtn", toast)?.addEventListener("click", () => toast.remove());
    $("#autoFillOtpBtn", toast)?.addEventListener("click", () => {
      if (typeof onAutoFill === "function") onAutoFill(otp);
      toast.remove();
    });
    state.smsToastTimer = setTimeout(() => { if (toast.parentNode) toast.remove(); }, 30000);
  }

  // ---------- Live Animated Total Registrations Counter ----------
  function animateCounter(targetVal) {
    const el = $("#liveTotalRegistrations");
    if (!el) return;
    const startVal = Number(el.dataset.currentVal || 0);
    const endVal = Math.max(0, Number(targetVal || 0));
    el.dataset.currentVal = String(endVal);
    if (startVal === endVal) {
      el.textContent = toBnDigits(endVal.toLocaleString("en-US"));
      return;
    }
    const duration = 900;
    const startTime = performance.now();
    function step(now) {
      const progress = Math.min(1, (now - startTime) / duration);
      const val = Math.round(startVal + (endVal - startVal) * (1 - Math.pow(1 - progress, 3)));
      el.textContent = toBnDigits(val.toLocaleString("en-US"));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  async function pollServerStats() {
    try {
      const res = await fetch("api/stats.php", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data.success) {
        state.serverClockOffsetMs = Number(data.server_now_ms) - Date.now();
        state.currentTotalRegistrations = Number(data.total_registrations || 0);
        animateCounter(state.currentTotalRegistrations);
        if (!data.is_open && state.isOpen) enforceRegistrationClosedUI();
      }
    } catch {}
  }

  // ---------- Authoritative Asia/Dhaka Countdown & Auto-Close ----------
  function enforceRegistrationClosedUI() {
    state.isOpen = false;
    $("#regOpenContainer")?.classList.add("d-none");
    $("#regClosedContainer")?.classList.remove("d-none");
    const statusBadge = $("#heroRegStatusBadge");
    if (statusBadge) {
      statusBadge.className = "badge bg-danger rounded-pill px-3 py-2";
      statusBadge.innerHTML = `<i class="bi bi-lock-fill me-1"></i>Registration Closed`;
    }
    const cdTitle = $("[data-cms-key='countdown_title']");
    if (cdTitle) cdTitle.textContent = "Registration Closed — নিবন্ধন বন্ধ";
  }

  function initServerSyncedCountdown() {
    const deadlineMs = Number(CFG.deadlineMs || 0);
    const eventMs = Number(CFG.eventMs || 0);
    let lastSec = -1;

    function tick() {
      const serverNow = Date.now() + state.serverClockOffsetMs;
      let remaining = deadlineMs - serverNow;
      if (remaining <= 0) {
        if (state.isOpen) enforceRegistrationClosedUI();
        remaining = Math.max(0, eventMs - serverNow);
      }
      const d = Math.floor(remaining / 86400000);
      const h = Math.floor((remaining % 86400000) / 3600000);
      const m = Math.floor((remaining % 3600000) / 60000);
      const s = Math.floor((remaining % 60000) / 1000);

      if ($("#cdDays")) $("#cdDays").textContent = toBnDigits(String(d).padStart(2, "0"));
      if ($("#cdHours")) $("#cdHours").textContent = toBnDigits(String(h).padStart(2, "0"));
      if ($("#cdMinutes")) $("#cdMinutes").textContent = toBnDigits(String(m).padStart(2, "0"));
      if ($("#cdSeconds")) {
        $("#cdSeconds").textContent = toBnDigits(String(s).padStart(2, "0"));
        if (s !== lastSec) {
          lastSec = s;
          const secBox = $("#cdSeconds").closest(".countdown-box");
          if (secBox) {
            secBox.classList.remove("tick-pop");
            void secBox.offsetWidth;
            secBox.classList.add("tick-pop");
          }
        }
      }
    }
    tick();
    setInterval(tick, 1000);
  }

  // ---------- Animated Hero Diamond Particles & Confetti ----------
  function initDiamondCanvas() {
    const canvas = $("#diamondCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w, h;
    function resize() { w = canvas.width = canvas.offsetWidth; h = canvas.height = canvas.offsetHeight; }
    resize();
    window.addEventListener("resize", resize);
    const colors = ["rgba(242,210,114,0.58)", "rgba(56,189,248,0.48)", "rgba(255,255,255,0.4)", "rgba(200,150,46,0.5)"];
    const particles = Array.from({ length: Math.min(50, Math.floor(window.innerWidth / 28)) }, (_, i) => ({
      x: Math.random() * w, y: Math.random() * h, r: 2 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 0.4, vy: -0.22 - Math.random() * 0.42,
      color: colors[i % colors.length], rot: Math.random() * Math.PI
    }));
    function draw() {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.rot += 0.008;
        if (p.y < -15) { p.y = h + 15; p.x = Math.random() * w; }
        if (p.x < -15) p.x = w + 15;
        if (p.x > w + 15) p.x = -15;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color;
        ctx.beginPath(); ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.85, 0); ctx.lineTo(0, p.r); ctx.lineTo(-p.r * 0.85, 0); ctx.closePath(); ctx.fill();
        ctx.restore();
      });
      requestAnimationFrame(draw);
    }
    draw();
  }

  function launchConfetti() {
    const canvas = $("#confettiCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth; canvas.height = window.innerHeight;
    const colors = ["#c8962e", "#f2d272", "#003974", "#38bdf8", "#8b1822", "#ffffff"];
    const pieces = Array.from({ length: 120 }, () => ({
      x: Math.random() * canvas.width, y: -20 - Math.random() * 200,
      w: 7 + Math.random() * 6, h: 10 + Math.random() * 7,
      vy: 2.5 + Math.random() * 4, vx: (Math.random() - 0.5) * 3.5,
      rot: Math.random() * 360, vr: (Math.random() - 0.5) * 9,
      color: colors[Math.floor(Math.random() * colors.length)]
    }));
    let frames = 0;
    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      pieces.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.rot * Math.PI) / 180);
        ctx.fillStyle = p.color; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });
      if (++frames < 165) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  // ---------- SMS OTP Verification Flow (Inline inside Registration Form) ----------
  function resetOtpState() {
    state.otpVerifiedPhone = "";
    state.otpVerifiedToken = "";
    if ($("#otpVerifiedTokenInput")) $("#otpVerifiedTokenInput").value = "";
    $("#otpVerifiedBadge")?.classList.add("d-none");
    $("#sendOtpBtn")?.classList.remove("d-none");
  }

  function initSmsOtpFlow() {
    const phoneInput = $("#regMobile");
    const sendBtn = $("#sendOtpBtn");
    const verifyWrap = $("#otpVerifyInlineWrap");
    const otpCodeInput = $("#regOtpCodeInput");
    const verifyBtn = $("#verifyOtpInlineBtn");

    phoneInput?.addEventListener("input", () => {
      const clean = phoneInput.value.replace(/\D/g, "").slice(0, 11);
      if (state.otpVerifiedPhone && clean !== state.otpVerifiedPhone) {
        resetOtpState();
      }
    });

    sendBtn?.addEventListener("click", async () => {
      const phone = (phoneInput?.value || "").replace(/\D/g, "");
      if (!/^01[3-9]\d{8}$/.test(phone)) {
        showAlert("সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নাম্বার দিন (যেমন: 01712345678)।", "danger");
        phoneInput?.focus();
        return;
      }

      sendBtn.disabled = true;
      sendBtn.innerHTML = `<span class="spinner-border spinner-border-sm"></span>`;

      try {
        const fd = new FormData();
        fd.append("csrf_token", CFG.csrfToken || "");
        fd.append("phone", phone);
        const res = await fetch("api/send_otp.php", { method: "POST", body: fd });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showAlert(data.message || "OTP পাঠানো যায়নি।", "danger");
          return;
        }

        verifyWrap?.classList.remove("d-none");
        showAlert(data.message, "success");

        if (data.demo_mode && data.demo_otp) {
          showDemoSmsToast({
            phone: data.phone,
            otp: data.demo_otp,
            senderId: data.sender_id,
            message: data.demo_sms_text,
            onAutoFill: (code) => {
              if (otpCodeInput) otpCodeInput.value = code;
              verifyBtn?.click();
            }
          });
        }
      } catch {
        showAlert("SMS সার্ভারে সংযোগ করা যায়নি। XAMPP/Apache চালু আছে কিনা দেখুন।", "danger");
      } finally {
        sendBtn.disabled = false;
        sendBtn.innerHTML = `<i class="bi bi-chat-dots-fill me-1"></i>OTP পাঠান`;
      }
    });

    verifyBtn?.addEventListener("click", async () => {
      const phone = (phoneInput?.value || "").replace(/\D/g, "");
      const otp = (otpCodeInput?.value || "").replace(/\D/g, "");
      if (!/^\d{6}$/.test(otp)) {
        showAlert("৬ ডিজিটের সম্পূর্ণ OTP কোড লিখুন।", "warning");
        return;
      }

      verifyBtn.disabled = true;
      verifyBtn.innerHTML = `<span class="spinner-border spinner-border-sm"></span>`;
      try {
        const fd = new FormData();
        fd.append("csrf_token", CFG.csrfToken || "");
        fd.append("phone", phone);
        fd.append("otp", otp);
        const res = await fetch("api/verify_otp.php", { method: "POST", body: fd });
        const data = await res.json();

        if (!res.ok || !data.success) {
          showAlert(data.message || "OTP ভুল হয়েছে।", "danger");
          return;
        }

        state.otpVerifiedPhone = data.phone;
        state.otpVerifiedToken = data.verified_token;
        if ($("#otpVerifiedTokenInput")) $("#otpVerifiedTokenInput").value = data.verified_token;
        verifyWrap?.classList.add("d-none");
        sendBtn?.classList.add("d-none");
        $("#otpVerifiedBadge")?.classList.remove("d-none");
        showAlert(data.message, "success");
      } catch {
        showAlert("OTP যাচাই করা যায়নি।", "danger");
      } finally {
        verifyBtn.disabled = false;
        verifyBtn.innerHTML = `<i class="bi bi-check2-circle me-1"></i>যাচাই করুন`;
      }
    });
  }

  // ---------- Fees & Family Inputs ----------
  function calculateFees() {
    const fees = CFG.fees || { alumni: 1000, student: 500, faculty: 1000, spouseFee: 1000, childFee: 500 };
    const cat = $("#regCategory")?.value || "alumni";
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const childrenCount = parseInt($("#regChildrenCount")?.value || "0", 10);

    const baseFee = Number(fees[cat] || 1000);
    const spouseFee = hasSpouse ? Number(fees.spouseFee || 1000) : 0;
    const childrenFee = childrenCount * Number(fees.childFee || 500);
    const total = baseFee + spouseFee + childrenFee;

    if ($("#feeSummaryBase")) $("#feeSummaryBase").textContent = formatBDT(baseFee);
    if ($("#feeSummarySpouse")) $("#feeSummarySpouse").textContent = formatBDT(spouseFee);
    if ($("#feeSummaryChildren")) $("#feeSummaryChildren").textContent = `${childrenCount} জন × ${formatBDT(fees.childFee)} = ${formatBDT(childrenFee)}`;
    if ($("#feeSummaryTotal")) $("#feeSummaryTotal").textContent = formatBDT(total);
    if ($("#manualPayAmountHint")) $("#manualPayAmountHint").textContent = formatBDT(total);
  }

  function renderFamilyInputs() {
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const spouseWrap = $("#spouseNameWrapper");
    const spouseInp = $("#regSpouseName");
    if (spouseWrap && spouseInp) {
      spouseWrap.classList.toggle("d-none", !hasSpouse);
      spouseInp.required = hasSpouse;
      if (!hasSpouse) spouseInp.value = "";
    }
    const count = parseInt($("#regChildrenCount")?.value || "0", 10);
    const wrap = $("#childrenNamesContainer");
    if (!wrap) return;
    if (count === 0) { wrap.innerHTML = ""; return; }
    let html = `<div class="p-3 bg-light rounded-4 border mt-2"><div class="fw-bold small text-primary mb-2"><i class="bi bi-people-fill me-1"></i>সন্তানদের নাম লিখুন (${toBnDigits(count)} জন):</div><div class="row g-2">`;
    for (let i = 1; i <= count; i++) {
      html += `<div class="col-md-6"><input type="text" name="children_names[]" class="form-control form-control-sm" placeholder="সন্তান ${toBnDigits(i)} এর পূর্ণ নাম" required></div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;
  }

  // ---------- Manual Payment Details (bKash Merchant & UCB Bank Account) ----------
  function renderManualPaymentDetails(method) {
    state.selectedMethod = method;
    if ($("#paymentMethodInput")) $("#paymentMethodInput").value = method;
    $$(".manual-pay-card").forEach((c) => c.classList.toggle("active", c.dataset.method === method));

    const accounts = CFG.paymentAccounts || {};
    const info = accounts[method];
    const box = $("#manualAccountDetailsBox");
    if (!box || !info) return;

    const senderLbl = $("#senderNumberLabel");
    if (senderLbl) {
      senderLbl.innerHTML = method === "Bank"
        ? `প্রেরকের ব্যাংক অ্যাকাউন্ট / জমাকারীর নাম ও ফোন <span class="text-danger">*</span>`
        : `যে bKash নাম্বার থেকে পেমেন্ট করেছেন (Sender Number) <span class="text-danger">*</span>`;
    }
    const trxLbl = $("#trxIdLabel");
    if (trxLbl) {
      trxLbl.innerHTML = method === "Bank"
        ? `ব্যাংক ডিপোজিট স্লিপ / ট্রানজেকশন রেফারেন্স নম্বর <span class="text-danger">*</span>`
        : `বিকাশ ট্রানজেকশন আইডি (bKash TrxID) <span class="text-danger">*</span>`;
    }

    box.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div class="small fw-bold text-danger"><i class="bi bi-bank2 me-1"></i>${escapeHtml(info.title)}</div>
          <div class="fs-5 fw-bold font-en text-dark my-1">${escapeHtml(info.number)}</div>
          <div class="small text-primary fw-semibold">${escapeHtml(info.type)}</div>
        </div>
        <button type="button" class="btn btn-sm btn-his-royal rounded-3 px-3" id="copyPayAccountBtn">
          <i class="bi bi-clipboard-check me-1"></i>নম্বর কপি করুন
        </button>
      </div>
      <div class="small text-secondary mt-2 pt-2 border-top">${escapeHtml(info.note)}</div>`;

    $("#copyPayAccountBtn")?.addEventListener("click", () => {
      navigator.clipboard.writeText(info.number).then(() => {
        showAlert(`${method} অ্যাকাউন্ট নম্বর (${info.number}) কপি হয়েছে!`, "success");
      }).catch(() => {});
    });
  }

  // ---------- Upload Previews ----------
  function initUploadPreviews() {
    const photoZone = $("#regPhotoDropzone"), photoInput = $("#regPhotoInput");
    photoZone?.addEventListener("click", () => photoInput?.click());
    photoInput?.addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { showAlert("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); photoInput.value = ""; return; }
      $("#regPhotoPreview").src = URL.createObjectURL(f);
      $("#regPhotoPreview").classList.remove("d-none");
      $("#regPhotoPlaceholder")?.classList.add("d-none");
      photoZone.classList.remove("is-invalid-photo");
      $("#regPhotoError")?.classList.add("d-none");
      state.photoSelected = true;
    });

    const rcptZone = $("#regReceiptDropzone"), rcptInput = $("#regReceiptInput");
    rcptZone?.addEventListener("click", () => rcptInput?.click());
    rcptInput?.addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { showAlert("রিসিট সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); rcptInput.value = ""; return; }
      state.receiptSelected = true;
      rcptZone.classList.remove("is-invalid-photo");
      $("#regReceiptError")?.classList.add("d-none");
      const preview = $("#regReceiptPreviewWrap");
      if (preview) {
        preview.classList.remove("d-none");
        preview.innerHTML = f.type.startsWith("image/")
          ? `<div class="d-flex align-items-center gap-2 p-2 bg-success-subtle rounded-3 border border-success"><img src="${URL.createObjectURL(f)}" style="width:46px;height:46px;object-fit:cover;border-radius:6px;"><div class="small fw-bold text-success text-truncate"><i class="bi bi-check-circle-fill me-1"></i>${escapeHtml(f.name)}</div></div>`
          : `<div class="p-2 bg-success-subtle rounded-3 border border-success small fw-bold text-success"><i class="bi bi-file-earmark-pdf-fill text-danger me-1"></i>${escapeHtml(f.name)}</div>`;
      }
    });

    const cvZone = $("#regCvDropzone"), cvInput = $("#regCvInput");
    cvZone?.addEventListener("click", (e) => { if (!e.target.closest("#removeCvBtn")) cvInput?.click(); });
    cvInput?.addEventListener("change", (e) => {
      const f = e.target.files[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) { showAlert("সিভি সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); cvInput.value = ""; return; }
      $("#regCvSelectedWrap")?.classList.remove("d-none");
      $("#regCvFileName").textContent = `${f.name} (${Math.round(f.size / 1024)} KB)`;
    });
    $("#removeCvBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (cvInput) cvInput.value = "";
      $("#regCvSelectedWrap")?.classList.add("d-none");
    });
  }

  // ---------- Form Submission (PHP + MySQL + SMS Confirmation) ----------
  async function handleRegistrationSubmit(e) {
    e.preventDefault();
    if (!state.isOpen) {
      enforceRegistrationClosedUI();
      showAlert("Registration Closed — নিবন্ধনের সময় শেষ হয়ে গেছে।", "danger");
      return;
    }

    const form = e.target;
    if (CFG.smsOtpRequired && !state.otpVerifiedToken) {
      showAlert("অনুগ্রহ করে আগে আপনার মোবাইল নাম্বারে 'OTP পাঠান' বাটনে ক্লিক করে SMS OTP যাচাই করুন।", "warning");
      $("#regMobile")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (!state.photoSelected || !$("#regPhotoInput")?.files?.length) {
      $("#regPhotoDropzone")?.classList.add("is-invalid-photo");
      $("#regPhotoError")?.classList.remove("d-none");
      showAlert("আপনার পাসপোর্ট ছবি আপলোড করা বাধ্যতামূলক।", "danger");
      return;
    }
    if (!state.receiptSelected || !$("#regReceiptInput")?.files?.length) {
      $("#regReceiptDropzone")?.classList.add("is-invalid-photo");
      $("#regReceiptError")?.classList.remove("d-none");
      showAlert("পেমেন্ট রিসিট / স্ক্রিনশট আপলোড করা বাধ্যতামূলক।", "danger");
      return;
    }
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      showAlert("অনুগ্রহ করে সকল আবশ্যক তথ্য সঠিকভাবে পূরণ করুন।", "warning");
      return;
    }

    const submitBtn = $("#regSubmitBtn");
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>সংরক্ষণ ও SMS পাঠানো হচ্ছে...`;

    try {
      const formData = new FormData(form);
      const res = await fetch("api/register.php", { method: "POST", body: formData });
      const data = await res.json();

      if (data.closed) { enforceRegistrationClosedUI(); showAlert(data.message, "danger"); return; }
      if (!res.ok || !data.success) { showAlert(data.message || "নিবন্ধন ব্যর্থ হয়েছে।", "danger"); return; }

      animateCounter(data.total_registrations);
      launchConfetti();
      showAlert(data.message, "success");

      if (data.sms_demo_text) {
        showDemoSmsToast({
          phone: data.registration.phone,
          senderId: "CU-HISTORY60",
          message: data.sms_demo_text
        });
      }

      form.reset();
      form.classList.remove("was-validated");
      resetOtpState();
      state.photoSelected = false;
      state.receiptSelected = false;
      $("#regPhotoPreview")?.classList.add("d-none");
      $("#regPhotoPlaceholder")?.classList.remove("d-none");
      $("#regReceiptPreviewWrap")?.classList.add("d-none");
      $("#regCvSelectedWrap")?.classList.add("d-none");
      renderFamilyInputs();
      calculateFees();
      renderManualPaymentDetails("bKash");

      renderParticipantPortal(data.registration);
      $("#alumniDashboardSection")?.scrollIntoView({ behavior: "smooth" });
    } catch {
      showAlert("সার্ভারে যোগাযোগ করা যায়নি। XAMPP/Apache ও MySQL চালু আছে কিনা দেখুন।", "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `<i class="bi bi-check-circle-fill me-2"></i>নিবন্ধন ও পেমেন্ট তথ্য জমা দিন`;
    }
  }

  // ---------- Memory Wall (ONLY Client's Approved Founding Card + User Uploaded Photos, NO 3 Removed Cards!) ----------
  function renderMemoryWallItems(dbItems) {
    const maxPhotos = Number(CFG.memoryWallMax || 10);
    const count = (dbItems || []).length;
    if ($("#memoryCountLabel")) $("#memoryCountLabel").textContent = `${toBnDigits(count)} / ${toBnDigits(maxPhotos)}টি ছবি সংযুক্ত`;
    if ($("#memoryProgressBar")) $("#memoryProgressBar").style.width = `${Math.min(100, (count / maxPhotos) * 100)}%`;

    const grid = $("#memoryWallGrid");
    if (!grid) return;

    if (!count) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="p-4 rounded-4 text-center border border-warning border-opacity-25 bg-white bg-opacity-10 text-white-50">
            <i class="bi bi-images fs-2 text-warning d-block mb-1"></i>
            এখনো কোনো পুরনো ছবি সংযুক্ত হয়নি। উপরের বক্স থেকে ইতিহাস বিভাগের স্মৃতিময় ছবি যুক্ত করে প্রথম গল্পটি শুরু করুন!
          </div>
        </div>`;
      return;
    }

    grid.innerHTML = dbItems.map((m) => `
      <div class="col-sm-6 col-lg-3">
        <div class="memory-card" data-gallery-src="${escapeHtml(m.image_path)}" data-gallery-title="${escapeHtml(m.caption)}" data-gallery-desc="সংযুক্তি: ${escapeHtml(m.author_name)} • ${escapeHtml(m.batch)}">
          <img src="${escapeHtml(m.image_path)}" alt="${escapeHtml(m.caption)}">
          <div class="memory-overlay">
            <span class="badge bg-warning text-dark align-self-start mb-1">${escapeHtml(m.batch)}</span>
            <h6 class="fw-bold mb-0">${escapeHtml(m.caption)}</h6>
            <small class="text-white-50">${escapeHtml(m.author_name)}</small>
          </div>
        </div>
      </div>`).join("");

    $$(".memory-card", grid).forEach((card) => {
      card.addEventListener("click", () => {
        $("#lightboxImg").src = card.dataset.gallerySrc;
        $("#lightboxTitle").textContent = card.dataset.galleryTitle;
        $("#lightboxDesc").textContent = card.dataset.galleryDesc;
        bootstrap.Modal.getOrCreateInstance($("#galleryLightboxModal")).show();
      });
    });
  }

  function initMemoryWall() {
    renderMemoryWallItems(CFG.initialMemories || []);
    const input = $("#memoryFilesInput");
    input?.addEventListener("change", async (e) => {
      const files = Array.from(e.target.files || []);
      if (!files.length) return;
      for (const file of files) {
        const fd = new FormData();
        fd.append("csrf_token", CFG.csrfToken || "");
        fd.append("author_name", $("#memoryAuthorInput")?.value.trim() || "ইতিহাস বিভাগ সদস্য");
        fd.append("batch", $("#memoryBatchSelect")?.value || "ইতিহাস বিভাগ");
        fd.append("caption", $("#memoryCaptionInput")?.value.trim() || "আমাদের ৬০ বছরের স্মৃতি (১৯৬৬–২০২৬)");
        fd.append("image", file);
        try {
          const res = await fetch("api/memory_wall.php", { method: "POST", body: fd });
          const data = await res.json();
          if (data.success) { renderMemoryWallItems(data.items); showAlert(data.message, "success"); }
          else { showAlert(data.message || "আপলোড ব্যর্থ।", "warning"); break; }
        } catch { showAlert("ছবি আপলোড করা যায়নি।", "danger"); break; }
      }
      if ($("#memoryCaptionInput")) $("#memoryCaptionInput").value = "";
      input.value = "";
    });
  }

  // ---------- Participant Portal & Exact A4 Pass / Money Receipt (Updated Schedule 9AM / 10AM / 4PM) ----------
  function renderQrCode(containerId, text, size = 84) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (typeof window.QRCode !== "undefined") {
      new window.QRCode(el, { text, width: size, height: size, colorDark: "#001848", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
    }
  }

  function renderParticipantPortal(r) {
    if (!r) return;
    state.activeRecord = r;
    $("#alumniDashboardSection")?.classList.remove("d-none");

    const statusBadgeHtml = r.status === "approved"
      ? `<span class="badge bg-success rounded-pill px-3 py-1"><i class="bi bi-patch-check-fill me-1"></i>APPROVED &amp; VERIFIED</span>`
      : r.status === "rejected"
        ? `<span class="badge bg-danger rounded-pill px-3 py-1"><i class="bi bi-x-circle-fill me-1"></i>REJECTED</span>`
        : `<span class="badge bg-warning text-dark rounded-pill px-3 py-1"><i class="bi bi-hourglass-split me-1"></i>PENDING ADMIN VERIFICATION</span>`;

    const a4StampStyle = r.status === "approved" ? "background:#15803d;color:#fff;" : (r.status === "rejected" ? "background:#dc2626;color:#fff;" : "background:#d97706;color:#fff;");
    const a4StampText = r.status === "approved" ? "PAID & VERIFIED" : (r.status === "rejected" ? "REJECTED" : "PENDING VERIFICATION");

    $("#dashUserAvatar").src = r.photo_path || "assets/images/history-jubilee-logo.png";
    $("#dashUserName").textContent = r.full_name_bn;
    $("#dashUserSub").textContent = `${r.department} • ${r.batch} • ${r.reg_id}`;
    $("#dashStatusBadgeWrap").innerHTML = statusBadgeHtml;
    $("#dashTrxBadge").textContent = `${r.payment_method} • TrxID: ${r.trx_id}`;

    const totalPersons = 1 + (r.has_spouse ? 1 : 0) + Number(r.children_count || 0);
    const familyParts = [];
    if (r.has_spouse) familyParts.push(`স্পাউস: ${r.spouse_name || "১ জন"}`);
    if (r.children_count > 0) familyParts.push(`সন্তান (${toBnDigits(r.children_count)} জন): ${(r.children_names || []).join(", ")}`);
    const familySummary = familyParts.length ? familyParts.join(" | ") : "শুধু অংশগ্রহণকারী";

    $("#a4AdmitSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/history-jubilee-logo.png" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
              <div class="a4-header-center">
                <div class="a4-dept-bn">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
                <div class="a4-univ-bn">৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬ — ২০২৬)</div>
                <div class="a4-univ-en font-en">DEPARTMENT OF HISTORY • UNIVERSITY OF CHITTAGONG</div>
                <div class="a4-event-ribbon">হীরক জয়ন্তী ও পুনর্মিলনী — ২৯ জানুয়ারি ২০২৭</div>
              </div>
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
            </div>

            <div class="a4-doc-banner">
              <div>
                <div class="a4-doc-title">কনফার্মেশন পাস (OFFICIAL CONFIRMATION PASS)</div>
                <div style="font-size:11.2px; color:#475569;">অনুষ্ঠান: ২৯ জানুয়ারি ২০২৭ • স্থান: কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
              </div>
              <div class="a4-status-stamp" style="${a4StampStyle}">${a4StampText}</div>
            </div>

            <div class="a4-profile-grid">
              <table class="a4-info-table">
                <tr><td class="lbl">রেজিস্ট্রেশন আইডি</td><td class="val font-en" style="font-size:14px; color:#8b1822; font-weight:800;">${escapeHtml(r.reg_id)}</td></tr>
                <tr><td class="lbl">পূর্ণ নাম (বাংলায়)</td><td class="val">${escapeHtml(r.full_name_bn)}</td></tr>
                <tr><td class="lbl">Full Name (English)</td><td class="val font-en">${escapeHtml(r.full_name_en)}</td></tr>
                <tr><td class="lbl">বিভাগ ও ব্যাচ</td><td class="val">ইতিহাস বিভাগ | <strong>${escapeHtml(r.batch)}</strong></td></tr>
                <tr><td class="lbl">ক্যাটাগরি ও হল</td><td class="val">${escapeHtml(r.category_label)} | ${escapeHtml(r.hall)}</td></tr>
                <tr><td class="lbl">বর্তমান কর্মস্থল ও পেশা</td><td class="val">${escapeHtml(r.workplace)} (${escapeHtml(r.occupation || "সদস্য")})</td></tr>
                <tr><td class="lbl">মোবাইল ও ইমেইল</td><td class="val font-en">${escapeHtml(r.phone)} | ${escapeHtml(r.email || "N/A")}</td></tr>
                <tr><td class="lbl">রক্ত ও টি-শার্ট</td><td class="val"><span class="badge bg-danger me-2">${escapeHtml(r.blood_group)}</span> টি-শার্ট: <strong>${escapeHtml(r.tshirt_size)}</strong></td></tr>
                <tr><td class="lbl">পরিবার (স্পাউস/সন্তান)</td><td class="val">${escapeHtml(familySummary)}</td></tr>
              </table>

              <div class="a4-media-col">
                <div class="a4-photo-frame"><img src="${escapeHtml(r.photo_path)}" alt="Photo"><span class="a4-verified-seal">HISTORY 60</span></div>
                <div class="a4-qr-box"><div id="admitQrCodeMount"></div><div style="font-size:9px; font-weight:700; color:#001848; margin-top:3px;">SCAN TO VERIFY</div></div>
              </div>
            </div>

            <div class="a4-box-section">
              <div class="a4-box-title"><span>পেমেন্ট বিবরণ (${escapeHtml(r.payment_method)})</span><span class="font-en">${a4StampText}</span></div>
              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; font-size:11.6px;">
                <div><span class="text-muted d-block" style="font-size:10px;">পেমেন্ট মেথড</span><strong>${escapeHtml(r.payment_method)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">Sender / Account</span><strong class="font-en">${escapeHtml(r.sender_number)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">TrxID / Ref</span><strong class="font-en text-primary">${escapeHtml(r.trx_id)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">মোট ফি</span><strong class="font-en">${formatBDT(r.total_amount)}</strong></div>
              </div>
            </div>

            <div class="a4-box-section">
              <div class="a4-box-title"><span>অনুষ্ঠানক্রম — ২৯ জানুয়ারি ২০২৭</span><span>ইতিহাস বিভাগ, চবি</span></div>
              <div class="a4-schedule-mini">
                <div class="a4-sch-cell"><strong>০১. শুভ উদ্বোধন</strong><br>সকাল ৯:০০টা</div>
                <div class="a4-sch-cell"><strong>০২. আনন্দ র‍্যালি</strong><br>শহীদ মিনার – জারুলতলা – আর্টস ফ্যাকাল্টি</div>
                <div class="a4-sch-cell"><strong>০৩. কেক কাটা</strong><br>সকাল ১০:০০টা</div>
                <div class="a4-sch-cell"><strong>০৪. আলোচনা সভা</strong><br>সকাল ১১:০০টা – ১২:৩০টা</div>
                <div class="a4-sch-cell"><strong>০৫. স্মৃতিচারণ</strong><br>দুপুর ১২:৩০টা – ২:০০টা</div>
                <div class="a4-sch-cell"><strong>০৬. সাংস্কৃতিক অনুষ্ঠান</strong><br>বিকাল ৪:০০টা</div>
              </div>
            </div>
          </div>

          <div class="a4-layer">
            <div class="a4-signatures">
              <div class="a4-sig-block"><div class="a4-sig-script">Secretary, History 60</div><div class="a4-sig-line">সদস্য সচিব, হীরক জয়ন্তী ও পুনর্মিলনী কমিটি<br><span class="fw-normal text-muted">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</span></div></div>
              <div class="a4-sig-block"><div class="a4-sig-script">Convener, History 60</div><div class="a4-sig-line">আহ্বায়ক, হীরক জয়ন্তী ও পুনর্মিলনী কমিটি<br><span class="fw-normal text-muted">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</span></div></div>
            </div>
            <div class="a4-tear-divider"><span>✂ বুথে প্রদর্শনের কুপন অংশ (EVENT TOKENS) ✂</span></div>
            <div class="a4-coupons">
              <div class="a4-coupon"><div class="a4-coupon-head">সুভ্যেনিয়র ব্যাগ কুপন</div><div class="a4-coupon-meta font-en">${escapeHtml(r.reg_id)} | Size: ${escapeHtml(r.tshirt_size)}</div></div>
              <div class="a4-coupon"><div class="a4-coupon-head">নাস্তা ও লাঞ্চ কুপন</div><div class="a4-coupon-meta font-en">${escapeHtml(r.reg_id)} | মোট: ${toBnDigits(totalPersons)} জন</div></div>
              <div class="a4-coupon"><div class="a4-coupon-head">সাংস্কৃতিক সন্ধ্যা পাস</div><div class="a4-coupon-meta font-en">${escapeHtml(r.reg_id)} | বিকাল ৪:০০টা</div></div>
            </div>
            <div class="a4-footer-credit"><span>Department of History, University of Chittagong (1966–2026)</span><span>Developed by ${escapeHtml(CFG.developerName || "Rasel Kanti Rony")}</span></div>
          </div>
        </div>
      </div>`;

    $("#a4ReceiptSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/history-jubilee-logo.png" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
              <div class="a4-header-center"><div class="a4-dept-bn">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</div><div class="a4-univ-en font-en">60TH DIAMOND JUBILEE &amp; REUNION (1966-2026)</div><div class="a4-event-ribbon">ম্যানুয়াল পেমেন্ট মানি রিসিপ্ট</div></div>
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
            </div>
            <div class="a4-doc-banner"><div class="a4-doc-title font-en">INVOICE: INV-${escapeHtml(r.trx_id)}</div><div class="a4-status-stamp" style="${a4StampStyle}">${a4StampText}</div></div>
            <div class="row g-3 mb-4 mt-1" style="font-size:13px;">
              <div class="col-7"><div class="p-3 border rounded-3 bg-light"><div class="fw-bold text-primary mb-1">প্রদানকারীর তথ্য:</div><div class="fw-bold fs-6">${escapeHtml(r.full_name_bn)} (${escapeHtml(r.full_name_en)})</div><div>আইডি: <strong class="font-en">${escapeHtml(r.reg_id)}</strong> | ব্যাচ: <strong>${escapeHtml(r.batch)}</strong></div><div>মোবাইল: <strong class="font-en">${escapeHtml(r.phone)}</strong></div></div></div>
              <div class="col-5"><div class="p-3 border rounded-3 bg-light h-100"><div class="fw-bold text-primary mb-1">পেমেন্ট বিবরণ:</div><div>মেথড: <strong>${escapeHtml(r.payment_method)}</strong></div><div>Sender: <strong class="font-en">${escapeHtml(r.sender_number)}</strong></div><div>TrxID: <strong class="font-en text-danger">${escapeHtml(r.trx_id)}</strong></div></div></div>
            </div>
            <table class="a4-info-table mb-4" style="font-size:13.4px;">
              <tr><td style="background:#001848;color:#fff;font-weight:700;">ক্রমিক</td><td style="background:#001848;color:#fff;font-weight:700;">বিবরণ</td><td style="background:#001848;color:#fff;font-weight:700;text-align:center;">সংখ্যা</td><td style="background:#001848;color:#fff;font-weight:700;text-align:right;">পরিমাণ</td></tr>
              <tr><td>০১</td><td>মূল নিবন্ধন ফি — ${escapeHtml(r.category_label)}</td><td style="text-align:center;">১</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.base_fee)}</td></tr>
              <tr><td>০২</td><td>স্পাউস ফি (${r.has_spouse ? escapeHtml(r.spouse_name) : "প্রযোজ্য নয়"})</td><td style="text-align:center;">${r.has_spouse ? "১" : "০"}</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.spouse_fee)}</td></tr>
              <tr><td>০৩</td><td>সন্তান ফি (${r.children_count > 0 ? escapeHtml((r.children_names || []).join(", ")) : "প্রযোজ্য নয়"})</td><td style="text-align:center;">${toBnDigits(r.children_count)}</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.children_fee)}</td></tr>
              <tr><td colspan="3" style="text-align:right;font-weight:800;background:#fef9c3;">সর্বমোট (Total)</td><td class="font-en" style="text-align:right;font-weight:800;font-size:16px;color:#15803d;background:#fef9c3;">${formatBDT(r.total_amount)}</td></tr>
            </table>
            <div class="d-flex align-items-center justify-content-between p-3 border rounded-3 bg-light">
              <div style="font-size:12px;"><div class="fw-bold text-primary mb-1">জমার সময়: <span class="font-en">${escapeHtml(r.created_at)}</span></div><div>অ্যাডমিন যাচাই শেষে নিশ্চিতকরণ SMS পাঠানো হবে।</div></div>
              <div id="receiptQrCodeMount" class="p-1 bg-white border rounded"></div>
            </div>
          </div>
          <div class="a4-layer"><div class="a4-footer-credit"><span>Department of History, University of Chittagong</span><span>Developed by ${escapeHtml(CFG.developerName || "Rasel Kanti Rony")}</span></div></div>
        </div>
      </div>`;

    const qrPayload = JSON.stringify({ id: r.reg_id, phone: r.phone, trx: r.trx_id, status: r.status });
    renderQrCode("admitQrCodeMount", qrPayload, 84);
    renderQrCode("receiptQrCodeMount", qrPayload, 76);
  }

  async function exportA4Pdf(sheetSelector, filename) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl) return;
    showAlert("A4 PDF তৈরি হচ্ছে...", "info");
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;background:#fff;";
    const clone = sourceEl.cloneNode(true);
    clone.style.cssText = "width:794px;min-height:1123px;box-shadow:none;";
    const srcC = $$("canvas", sourceEl), dstC = $$("canvas", clone);
    srcC.forEach((sc, i) => { if (dstC[i]) { dstC[i].width = sc.width; dstC[i].height = sc.height; dstC[i].getContext("2d").drawImage(sc, 0, 0); } });
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);
    try {
      const canvas = await window.html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: "#ffffff", width: 794, windowWidth: 794 });
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      pdf.addImage(canvas.toDataURL("image/png", 1.0), "PNG", 0, 0, 210, Math.min(297, (canvas.height * 210) / canvas.width), undefined, "FAST");
      pdf.save(filename);
      showAlert("A4 PDF ডাউনলোড হয়েছে!", "success");
    } catch { printA4Sheet(sheetSelector); } finally { wrapper.remove(); }
  }

  function printA4Sheet(sheetSelector) {
    const sourceEl = $(sheetSelector);
    const mount = $("#printPortalMount");
    if (!sourceEl || !mount) return;
    mount.innerHTML = "";
    const clone = sourceEl.cloneNode(true);
    const srcC = $$("canvas", sourceEl), dstC = $$("canvas", clone);
    srcC.forEach((sc, i) => { if (dstC[i]) { dstC[i].width = sc.width; dstC[i].height = sc.height; dstC[i].getContext("2d").drawImage(sc, 0, 0); } });
    mount.appendChild(clone);
    document.body.classList.add("print-admit-mode");
    setTimeout(() => { window.print(); setTimeout(() => { document.body.classList.remove("print-admit-mode"); mount.innerHTML = ""; }, 400); }, 150);
  }

  function initLookupModal() {
    $("#statusLookupForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await fetch("api/lookup.php", { method: "POST", body: new FormData(e.target) });
        const data = await res.json();
        if (!res.ok || !data.success) { showAlert(data.message || "কোনো তথ্য পাওয়া যায়নি।", "danger"); return; }
        bootstrap.Modal.getInstance($("#statusLookupModal"))?.hide();
        renderParticipantPortal(data.registration);
        showAlert("আপনার নিবন্ধন তথ্য পাওয়া গেছে!", "success");
        $("#alumniDashboardSection")?.scrollIntoView({ behavior: "smooth" });
      } catch { showAlert("সার্ভারে সংযোগ করা যায়নি।", "danger"); }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (window.AOS) window.AOS.init({ duration: 720, once: true, offset: 50 });
    initDiamondCanvas();
    animateCounter(state.currentTotalRegistrations);
    initServerSyncedCountdown();
    calculateFees();
    renderFamilyInputs();
    renderManualPaymentDetails("bKash");
    initSmsOtpFlow();
    initUploadPreviews();
    initMemoryWall();
    initLookupModal();

    setInterval(pollServerStats, 20000);
    window.addEventListener("scroll", () => $("#mainNavbar")?.classList.toggle("scrolled", window.scrollY > 30));

    $("#regCategory")?.addEventListener("change", calculateFees);
    $("#regSpouseSelect")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });
    $("#regChildrenCount")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });

    $$("[data-select-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if ($("#regCategory")) $("#regCategory").value = btn.dataset.selectPlan;
        calculateFees();
        $("#registerSection")?.scrollIntoView({ behavior: "smooth" });
      });
    });

    $$(".manual-pay-card").forEach((card) => {
      card.addEventListener("click", () => renderManualPaymentDetails(card.dataset.method));
    });

    $("#manualRegForm")?.addEventListener("submit", handleRegistrationSubmit);
    $("#btnDownloadAdmitPdf")?.addEventListener("click", () => exportA4Pdf("#a4AdmitSheet", `History60-Pass-A4-${state.activeRecord?.reg_id || "CU"}.pdf`));
    $("#btnPrintAdmitA4")?.addEventListener("click", () => printA4Sheet("#a4AdmitSheet"));
    $("#btnDownloadReceiptPdf")?.addEventListener("click", () => exportA4Pdf("#a4ReceiptSheet", `History60-Receipt-A4-${state.activeRecord?.reg_id || "CU"}.pdf`));
    $("#btnPrintReceiptA4")?.addEventListener("click", () => printA4Sheet("#a4ReceiptSheet"));
  });
})();
