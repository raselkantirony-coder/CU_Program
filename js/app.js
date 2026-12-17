/**
 * ============================================================================
 * Department of History, University of Chittagong — 60th Diamond Jubilee & Reunion
 * Main Application Controller (Bootstrap 5, SMS OTP, Payment, CV, Memory Wall, A4 PDF)
 * Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
 * ============================================================================
 */

(function () {
  "use strict";

  const MEMORY_STORAGE_KEY = "cuhis_memory_wall_uploads_v2";

  const state = {
    wizardStep: 1,
    selectedGateway: "bkash",
    uploadedPhotoDataUrl: null, // Mandatory — starts null (NO demo avatar!)
    uploadedCv: null,           // { name, sizeLabel, type, dataUrl }
    regDraft: null,
    smsToastTimer: null,
    otpResendInterval: null,
    activeUser: null,
    userMemories: []
  };

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  function formatBDT(amount) {
    return `${window.CUHIS_CONFIG.FEES.currency} ${Number(amount || 0).toLocaleString("en-US")}`;
  }

  function toBnDigits(val) {
    return String(val).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[d]);
  }

  function getBnOrdinalBatch(n) {
    const bn = toBnDigits(n);
    if (n === 1) return `${bn}ম ব্যাচ`;
    if (n === 2 || n === 3) return `${bn}য় ব্যাচ`;
    if (n === 4) return `${bn}র্থ ব্যাচ`;
    if (n === 5 || (n >= 7 && n <= 10)) return `${bn}ম ব্যাচ`;
    if (n === 6) return `${bn}ষ্ঠ ব্যাচ`;
    return `${bn}তম ব্যাচ`;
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
    const id = "al_" + Date.now() + Math.floor(Math.random() * 100);
    const iconMap = {
      success: "bi-check-circle-fill",
      danger: "bi-exclamation-triangle-fill",
      warning: "bi-info-circle-fill",
      info: "bi-bell-fill"
    };
    container.insertAdjacentHTML("beforeend", `
      <div id="${id}" class="alert alert-${type} alert-dismissible fade show shadow-lg border-0 d-flex align-items-center gap-2 mb-2" role="alert" style="border-radius:14px;">
        <i class="bi ${iconMap[type] || "bi-bell-fill"} fs-5"></i>
        <div class="fw-semibold">${escapeHtml(message)}</div>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>`);
    setTimeout(() => { const el = document.getElementById(id); if (el) el.remove(); }, 5400);
  }
  window.showGlobalAlert = showAlert;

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
      <div class="mb-2" style="font-size:0.93rem;">${escapeHtml(message)}</div>
      <div class="d-flex align-items-center justify-content-between gap-2 bg-white bg-opacity-10 rounded-3 p-2">
        <div>
          <small class="text-warning d-block lh-1">OTP কোড</small>
          <span class="fs-4 fw-bold font-en text-warning">${escapeHtml(otp)}</span>
        </div>
        <button type="button" class="btn btn-his-gold btn-sm px-3 py-2" id="autoFillOtpBtn">
          <i class="bi bi-magic me-1"></i>অটো-ফিল করুন
        </button>
      </div>`;
    document.body.appendChild(toast);

    $("#closeSmsToastBtn", toast).addEventListener("click", () => toast.remove());
    $("#autoFillOtpBtn", toast).addEventListener("click", () => {
      if (typeof onAutoFill === "function") onAutoFill(otp);
      toast.remove();
    });
    state.smsToastTimer = setTimeout(() => { if (toast.parentNode) toast.remove(); }, 28000);
  }

  // ---------- Image Processors (Passport Crop & Memory Wall Compress) ----------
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
          const targetW = 360, targetH = 450;
          const canvas = document.createElement("canvas");
          canvas.width = targetW;
          canvas.height = targetH;
          const ctx = canvas.getContext("2d");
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
          resolve(canvas.toDataURL("image/jpeg", 0.88));
        };
        img.onerror = () => reject(new Error("ছবিটি পড়া সম্ভব হয়নি।"));
        img.src = e.target.result;
      };
      reader.onerror = () => reject(new Error("ফাইল লোড ব্যর্থ হয়েছে।"));
      reader.readAsDataURL(file);
    });
  }

  function compressMemoryImage(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp|jpg)$/i.test(file.type)) {
        return reject(new Error("শুধুমাত্র JPG, PNG বা WebP ছবি আপলোড করা যাবে।"));
      }
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
          const maxW = 860;
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.onerror = () => reject(new Error("ছবি প্রসেস করা যায়নি।"));
        img.src = e.target.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ---------- Animated Hero Diamond & Gold Dust Canvas ----------
  function initDiamondCanvas() {
    const canvas = $("#diamondCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let w, h;
    function resize() { w = canvas.width = canvas.offsetWidth; h = canvas.height = canvas.offsetHeight; }
    resize();
    window.addEventListener("resize", resize);

    const colors = ["rgba(242,210,114,0.58)", "rgba(56,189,248,0.48)", "rgba(255,255,255,0.4)", "rgba(200,150,46,0.5)"];
    const particles = Array.from({ length: Math.min(52, Math.floor(window.innerWidth / 26)) }, (_, i) => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 2 + Math.random() * 4.2,
      vx: (Math.random() - 0.5) * 0.4,
      vy: -0.22 - Math.random() * 0.45,
      color: colors[i % colors.length],
      rot: Math.random() * Math.PI
    }));

    function draw() {
      ctx.clearRect(0, 0, w, h);
      particles.forEach((p) => {
        p.x += p.vx; p.y += p.vy; p.rot += 0.008;
        if (p.y < -15) { p.y = h + 15; p.x = Math.random() * w; }
        if (p.x < -15) p.x = w + 15;
        if (p.x > w + 15) p.x = -15;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.r); ctx.lineTo(p.r * 0.85, 0); ctx.lineTo(0, p.r); ctx.lineTo(-p.r * 0.85, 0);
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
    const colors = ["#c8962e", "#f2d272", "#003974", "#38bdf8", "#8b1822", "#ffffff"];
    const pieces = Array.from({ length: 125 }, () => ({
      x: Math.random() * canvas.width, y: -20 - Math.random() * 220,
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
      if (++frames < 170) requestAnimationFrame(tick);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    tick();
  }

  // ---------- Live Countdown Timer ----------
  function initCountdown() {
    const cfg = window.CUHIS_CONFIG.EVENT;
    let targetTime = new Date(cfg.countdownTargetISO).getTime();
    if (cfg.autoKeepDemoCountdownLive && targetTime <= Date.now()) {
      targetTime = Date.now() + 28 * 86400000 + 6 * 3600000 + 35 * 60000;
    }
    function update() {
      const diff = Math.max(0, targetTime - Date.now());
      const d = Math.floor(diff / 86400000);
      const h = Math.floor((diff % 86400000) / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      if ($("#cdDays")) $("#cdDays").textContent = toBnDigits(String(d).padStart(2, "0"));
      if ($("#cdHours")) $("#cdHours").textContent = toBnDigits(String(h).padStart(2, "0"));
      if ($("#cdMinutes")) $("#cdMinutes").textContent = toBnDigits(String(m).padStart(2, "0"));
      if ($("#cdSeconds")) $("#cdSeconds").textContent = toBnDigits(String(s).padStart(2, "0"));
    }
    update();
    setInterval(update, 1000);
  }

  // ---------- Populate Batch (1 to 63) & Hall Dropdowns ----------
  function populateDropdowns() {
    const batchOptions = [`<option value="">ব্যাচ নির্বাচন করুন (১ম — ৬৩তম)...</option>`];
    for (let i = 1; i <= window.CUHIS_CONFIG.TOTAL_BATCHES; i++) {
      const lbl = getBnOrdinalBatch(i);
      batchOptions.push(`<option value="${lbl}">${lbl}</option>`);
    }
    [$("#regBatch"), $("#editBatch"), $("#memoryBatchSelect")].forEach((sel) => {
      if (sel) sel.innerHTML = batchOptions.join("");
    });

    const hallOptions = `<option value="">আবাসিক হল নির্বাচন করুন...</option>` +
      window.CUHIS_CONFIG.HALLS.map((h) => `<option value="${escapeHtml(h)}">${escapeHtml(h)}</option>`).join("");
    [$("#regHall"), $("#editHall")].forEach((sel) => {
      if (sel) sel.innerHTML = hallOptions;
    });
  }

  // ---------- Fee Calculation (Alumni 1000, Student 500, Faculty 1000, Spouse 1000, Child 500) ----------
  function calculateFees() {
    const fees = window.CUHIS_CONFIG.FEES;
    const cat = $("#regCategory")?.value || "alumni";
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const childrenCount = parseInt($("#regChildrenCount")?.value || "0", 10);

    const baseFee = fees[cat]?.amount || fees.alumni.amount;
    const spouseFee = hasSpouse ? fees.spouseFee : 0;
    const childrenFee = childrenCount * fees.childFee;
    const totalAmount = baseFee + spouseFee + childrenFee;

    if ($("#feeSummaryBase")) $("#feeSummaryBase").textContent = formatBDT(baseFee);
    if ($("#feeSummarySpouse")) $("#feeSummarySpouse").textContent = hasSpouse ? formatBDT(spouseFee) : "৳ 0";
    if ($("#feeSummaryChildren")) $("#feeSummaryChildren").textContent = `${childrenCount} জন × ${formatBDT(fees.childFee)} = ${formatBDT(childrenFee)}`;
    if ($("#feeSummaryTotal")) $("#feeSummaryTotal").textContent = formatBDT(totalAmount);

    return {
      baseFee,
      spouseFee,
      childrenFee,
      totalAmount,
      hasSpouse,
      childrenCount,
      categoryLabelBn: fees[cat]?.titleBn || "প্রাক্তন শিক্ষার্থী"
    };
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
    if (count === 0) {
      wrap.innerHTML = "";
      return;
    }
    let html = `<div class="p-3 bg-light rounded-4 border mt-2"><div class="fw-bold small text-primary mb-2"><i class="bi bi-people-fill me-1"></i>সন্তানদের নাম লিখুন (${toBnDigits(count)} জন):</div><div class="row g-2">`;
    for (let i = 1; i <= count; i++) {
      html += `
        <div class="col-md-6">
          <input type="text" class="form-control form-control-sm child-name-input" placeholder="সন্তান ${toBnDigits(i)} এর পূর্ণ নাম" required>
        </div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;
  }

  // ---------- Memory Wall ("১৯৬৬ থেকে ২০২৬ — আমাদের ৬০ বছরের গল্প") — Max 10 Photos ----------
  function loadMemoryWall() {
    try {
      state.userMemories = JSON.parse(localStorage.getItem(MEMORY_STORAGE_KEY) || "[]");
    } catch {
      state.userMemories = [];
    }
    renderMemoryWall();
  }

  function saveMemoryWall() {
    try {
      localStorage.setItem(MEMORY_STORAGE_KEY, JSON.stringify(state.userMemories));
    } catch (e) {
      showAlert("ব্রাউজার স্টোরেজ সীমা পূর্ণ হয়েছে; অনুগ্রহ করে কিছু ছবি সরিয়ে পুনরায় চেষ্টা করুন।", "warning");
    }
  }

  function renderMemoryWall() {
    const maxPhotos = window.CUHIS_CONFIG.MEMORY_WALL_MAX_PHOTOS || 10;
    const count = state.userMemories.length;
    const countLbl = $("#memoryCountLabel");
    const progressBar = $("#memoryProgressBar");
    if (countLbl) countLbl.textContent = `${toBnDigits(count)} / ${toBnDigits(maxPhotos)}টি ছবি সংযুক্ত`;
    if (progressBar) progressBar.style.width = `${Math.min(100, (count / maxPhotos) * 100)}%`;

    const grid = $("#memoryWallGrid");
    if (!grid) return;

    const defaultCards = [
      {
        src: "assets/images/memory-wall/memory-1966.svg",
        badge: "১৯৬৬ — যাত্রা শুরু",
        title: "ইতিহাস বিভাগের প্রতিষ্ঠা ও ঐতিহ্য",
        desc: "১৯৬৬ সালে প্রতিষ্ঠিত চট্টগ্রাম বিশ্ববিদ্যালয়ের অন্যতম গৌরবময় বিভাগ — ইতিহাস বিভাগ।",
        isDefault: true
      },
      {
        src: "assets/images/memory-wall/memory-shuttle.svg",
        badge: "শাটল ট্রেন",
        title: "শাটল ট্রেন ও বগির গান",
        desc: "১ম থেকে ৬৩তম ব্যাচ পর্যন্ত প্রতিটি শিক্ষার্থীর ক্যাম্পাস জীবনের অবিচ্ছেদ্য স্মৃতি।",
        isDefault: true
      },
      {
        src: "assets/images/memory-wall/memory-arts-faculty.svg",
        badge: "কলা ভবন",
        title: "কলা ও মানববিদ্যা অনুষদ প্রাঙ্গণ",
        desc: "ইতিহাস বিভাগের ক্লাসরুম, সেমিনার লাইব্রেরি ও ঝুপড়ির আড্ডার চিরসবুজ গল্প।",
        isDefault: true
      },
      {
        src: "assets/images/memory-wall/memory-reunion.svg",
        badge: "হীরক জয়ন্তী ২০২৬",
        title: "৬০ বছর পূর্তি ও মহামিলনমেলা",
        desc: "৬ দশকের প্রবীণ ও নবীন শিক্ষার্থীদের একসাথে ইতিহাস রচনার দিন।",
        isDefault: true
      }
    ];

    const uploadedHtml = state.userMemories.map((m, idx) => `
      <div class="col-sm-6 col-lg-3">
        <div class="memory-card" data-gallery-src="${m.src}" data-gallery-title="${escapeHtml(m.caption)}" data-gallery-desc="${escapeHtml(m.meta)}">
          <button type="button" class="memory-delete-btn" data-delete-memory="${idx}" title="ছবি মুছুন"><i class="bi bi-trash3-fill"></i></button>
          <img src="${m.src}" alt="${escapeHtml(m.caption)}">
          <div class="memory-overlay">
            <span class="badge bg-warning text-dark align-self-start mb-1">${escapeHtml(m.batch || "স্মৃতির ছবি")}</span>
            <h6 class="fw-bold mb-0">${escapeHtml(m.caption)}</h6>
            <small class="text-white-50">${escapeHtml(m.meta)}</small>
          </div>
        </div>
      </div>`).join("");

    const defaultsHtml = defaultCards.map((c) => `
      <div class="col-sm-6 col-lg-3">
        <div class="memory-card" data-gallery-src="${c.src}" data-gallery-title="${escapeHtml(c.title)}" data-gallery-desc="${escapeHtml(c.desc)}">
          <img src="${c.src}" alt="${escapeHtml(c.title)}">
          <div class="memory-overlay">
            <span class="badge bg-info text-dark align-self-start mb-1">${escapeHtml(c.badge)}</span>
            <h6 class="fw-bold mb-0">${escapeHtml(c.title)}</h6>
            <small class="text-white-50">বড় করে দেখতে ক্লিক করুন</small>
          </div>
        </div>
      </div>`).join("");

    grid.innerHTML = uploadedHtml + defaultsHtml;

    // Bind delete buttons
    $$("[data-delete-memory]", grid).forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const idx = Number(btn.dataset.deleteMemory);
        state.userMemories.splice(idx, 1);
        saveMemoryWall();
        renderMemoryWall();
        showAlert("স্মৃতির দেয়াল থেকে ছবিটি সরানো হয়েছে।", "info");
      });
    });

    // Bind lightbox
    $$(".memory-card", grid).forEach((card) => {
      card.addEventListener("click", () => {
        $("#lightboxImg").src = card.dataset.gallerySrc;
        $("#lightboxTitle").textContent = card.dataset.galleryTitle;
        $("#lightboxDesc").textContent = card.dataset.galleryDesc;
        bootstrap.Modal.getOrCreateInstance($("#galleryLightboxModal")).show();
      });
    });
  }

  function initMemoryWallUploader() {
    const maxPhotos = window.CUHIS_CONFIG.MEMORY_WALL_MAX_PHOTOS || 10;
    const input = $("#memoryFilesInput");
    const box = $("#memoryUploadBox");

    async function handleFiles(fileList) {
      const files = Array.from(fileList || []);
      if (!files.length) return;

      const remaining = maxPhotos - state.userMemories.length;
      if (remaining <= 0) {
        showAlert(`সর্বোচ্চ ${toBnDigits(maxPhotos)}টি ছবি সংযুক্ত করা যাবে! নতুন ছবি যোগ করতে আগে একটি পুরনো ছবি মুছুন।`, "warning");
        return;
      }

      const toProcess = files.slice(0, remaining);
      if (files.length > remaining) {
        showAlert(`সর্বোচ্চ ${toBnDigits(maxPhotos)}টি ছবির সীমা থাকায় প্রথম ${toBnDigits(remaining)}টি ছবি যুক্ত করা হচ্ছে।`, "warning");
      }

      const batch = $("#memoryBatchSelect")?.value || "ইতিহাস বিভাগ";
      const captionInput = $("#memoryCaptionInput")?.value.trim();
      const uploaderName = $("#memoryAuthorInput")?.value.trim() || "ইতিহাস বিভাগ সদস্য";

      let added = 0;
      for (const file of toProcess) {
        try {
          const dataUrl = await compressMemoryImage(file);
          state.userMemories.unshift({
            src: dataUrl,
            batch,
            caption: captionInput || "আমাদের ৬০ বছরের স্মৃতি (১৯৬৬–২০২৬)",
            meta: `সংযুক্তি: ${uploaderName} • ${batch}`
          });
          added++;
        } catch (err) {
          showAlert(err.message, "danger");
        }
      }

      if (added > 0) {
        saveMemoryWall();
        renderMemoryWall();
        if ($("#memoryCaptionInput")) $("#memoryCaptionInput").value = "";
        showAlert(`স্মৃতির দেয়ালে ${toBnDigits(added)}টি পুরনো ছবি সফলভাবে সংযুক্ত হয়েছে!`, "success");
      }
      if (input) input.value = "";
    }

    input?.addEventListener("change", (e) => handleFiles(e.target.files));
    box?.addEventListener("dragover", (e) => { e.preventDefault(); box.classList.add("dragover"); });
    box?.addEventListener("dragleave", () => box.classList.remove("dragover"));
    box?.addEventListener("drop", (e) => {
      e.preventDefault();
      box.classList.remove("dragover");
      handleFiles(e.dataTransfer.files);
    });
  }

  // ---------- Registration Photo (MANDATORY) & CV Uploader ----------
  function initFormUploaders() {
    // 1. Mandatory Passport Photo
    const dropzone = $("#regPhotoDropzone");
    const fileInput = $("#regPhotoInput");
    const previewImg = $("#regPhotoPreview");
    const placeholderIcon = $("#regPhotoPlaceholder");

    async function handlePhoto(file) {
      try {
        const dataUrl = await processPassportPhoto(file);
        state.uploadedPhotoDataUrl = dataUrl;
        previewImg.src = dataUrl;
        previewImg.classList.remove("d-none");
        placeholderIcon?.classList.add("d-none");
        dropzone?.classList.remove("is-invalid-photo");
        $("#regPhotoError")?.classList.add("d-none");
        showAlert("পাসপোর্ট ছবি সফলভাবে যুক্ত হয়েছে!", "success");
      } catch (err) {
        showAlert(err.message, "danger");
      }
    }

    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", (e) => { if (e.target.files[0]) handlePhoto(e.target.files[0]); });
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        if (e.dataTransfer.files[0]) handlePhoto(e.dataTransfer.files[0]);
      });
    }

    // 2. Additional CV / Resume Uploader (PDF, DOC, DOCX, Image)
    const cvZone = $("#regCvDropzone");
    const cvInput = $("#regCvInput");
    const cvBadgeWrap = $("#regCvSelectedWrap");

    function updateCvPreview() {
      if (!cvBadgeWrap) return;
      if (!state.uploadedCv) {
        cvBadgeWrap.classList.add("d-none");
        return;
      }
      cvBadgeWrap.classList.remove("d-none");
      $("#regCvFileName").textContent = `${state.uploadedCv.name} (${state.uploadedCv.sizeLabel})`;
    }

    function handleCvFile(file) {
      if (!file) return;
      if (file.size > 5 * 1024 * 1024) {
        showAlert("সিভি ফাইলের সাইজ সর্বোচ্চ ৫ মেগাবাইট হতে পারবে।", "danger");
        return;
      }
      const allowedExt = /\.(pdf|doc|docx|jpg|jpeg|png)$/i;
      if (!allowedExt.test(file.name)) {
        showAlert("সিভির জন্য PDF, DOC, DOCX, JPG অথবা PNG ফাইল আপলোড করুন।", "danger");
        return;
      }
      const sizeKB = Math.round(file.size / 1024);
      const sizeLabel = sizeKB >= 1024 ? `${(sizeKB / 1024).toFixed(2)} MB` : `${sizeKB} KB`;

      // Read file dataUrl if <= 1.5MB for client download preview, else store metadata
      if (file.size <= 1.5 * 1024 * 1024) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          state.uploadedCv = { name: file.name, sizeLabel, type: file.type, dataUrl: ev.target.result };
          updateCvPreview();
          showAlert(`সিভি "${file.name}" সফলভাবে সংযুক্ত হয়েছে!`, "success");
        };
        reader.readAsDataURL(file);
      } else {
        state.uploadedCv = { name: file.name, sizeLabel, type: file.type, dataUrl: null };
        updateCvPreview();
        showAlert(`সিভি "${file.name}" সংযুক্ত হয়েছে!`, "success");
      }
    }

    cvZone?.addEventListener("click", (e) => {
      if (e.target.closest("#removeCvBtn")) return;
      cvInput?.click();
    });
    cvInput?.addEventListener("change", (e) => handleCvFile(e.target.files[0]));
    $("#removeCvBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      state.uploadedCv = null;
      if (cvInput) cvInput.value = "";
      updateCvPreview();
    });

    // 3. Edit Profile Photo & CV Uploader inside Dashboard
    $("#editPhotoInput")?.addEventListener("change", async (e) => {
      if (!e.target.files[0]) return;
      try {
        const dataUrl = await processPassportPhoto(e.target.files[0]);
        $("#editPhotoPreview").src = dataUrl;
        $("#editPhotoPreview").dataset.pendingUrl = dataUrl;
        showAlert("নতুন ছবি প্রিভিউ হয়েছে। সংরক্ষণ করতে 'তথ্য আপডেট করুন' চাপুন।", "info");
      } catch (err) {
        showAlert(err.message, "danger");
      }
    });
  }

  // ---------- Registration Wizard Controls ----------
  function setWizardStep(step) {
    state.wizardStep = step;
    $$(".wizard-pane").forEach((pane) => pane.classList.toggle("d-none", Number(pane.dataset.step) !== step));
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
      });
    });
  }

  const getOtpFromBoxes = (sel) => $$(`${sel} .otp-digit`).map((b) => b.value).join("");
  const fillOtpBoxes = (sel, otp) => {
    const boxes = $$(`${sel} .otp-digit`);
    String(otp).split("").forEach((ch, i) => { if (boxes[i]) boxes[i].value = ch; });
  };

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

  // ---------- Step 1 Submit ----------
  async function handleStep1Submit(e) {
    e.preventDefault();
    const form = e.target;

    // Enforce MANDATORY Photo Upload (Client: "ছবি মাস্ট, ডেমো লাগবেনা")
    if (!state.uploadedPhotoDataUrl) {
      $("#regPhotoDropzone")?.classList.add("is-invalid-photo");
      $("#regPhotoError")?.classList.remove("d-none");
      showAlert("আপনার পাসপোর্ট ছবি আপলোড করা বাধ্যতামূলক! অনুগ্রহ করে ছবি আপলোড করুন।", "danger");
      $("#regPhotoDropzone")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      showAlert("অনুগ্রহ করে সকল আবশ্যক তথ্য সঠিকভাবে পূরণ করুন।", "warning");
      return;
    }

    const mobile = window.CUHisApiService.normalizePhone($("#regMobile").value);
    if (!/^01[3-9]\d{8}$/.test(mobile)) {
      showAlert("সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)।", "danger");
      return;
    }

    const fees = calculateFees();
    const childrenNames = $$(".child-name-input").map((inp) => inp.value.trim()).filter(Boolean);

    state.regDraft = {
      fullNameBn: $("#regNameBn").value.trim(),
      fullNameEn: $("#regNameEn").value.trim(),
      mobile,
      email: $("#regEmail").value.trim(),
      password: $("#regPassword").value.trim(),
      category: $("#regCategory").value,
      categoryLabelBn: fees.categoryLabelBn,
      department: window.CUHIS_CONFIG.FIXED_DEPARTMENT,
      batch: $("#regBatch").value,
      hall: $("#regHall").value,
      bloodGroup: $("#regBlood").value,
      tshirtSize: $("#regTshirt").value,
      workplace: $("#regWorkplace").value.trim(),
      occupation: $("#regOccupation").value.trim() || "সদস্য, ইতিহাস বিভাগ",
      hasSpouse: fees.hasSpouse,
      spouseName: fees.hasSpouse ? $("#regSpouseName").value.trim() : "",
      childrenCount: fees.childrenCount,
      childrenNames,
      photoDataUrl: state.uploadedPhotoDataUrl,
      cvFile: state.uploadedCv,
      feeBreakdown: fees
    };

    const btn = $("#step1NextBtn");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>SMS OTP পাঠানো হচ্ছে...`;
    try {
      const res = await window.CUHisApiService.sendOtp(mobile, "registration");
      $("#otpTargetPhoneLabel").textContent = mobile;
      setWizardStep(2);
      startOtpResendTimer("#resendRegOtpBtn", 45);
      if (res.demoMode) {
        showSmsPopup({
          mobile: res.mobile, otp: res.otp, senderId: res.senderId, message: res.message,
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
      await window.CUHisApiService.verifyOtp(state.regDraft.mobile, otp);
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

  function renderPaymentCheckoutBox() {
    const gw = state.selectedGateway;
    const cfg = window.CUHIS_CONFIG.PAYMENT_GATEWAYS[gw];
    const draft = state.regDraft;
    if (!cfg || !draft) return;

    const headerClassMap = { bkash: "bkash-header", nagad: "nagad-header", rocket: "rocket-header", sslcommerz: "ssl-header" };
    const isCard = gw === "sslcommerz";
    $("#paymentGatewayCheckoutBox").innerHTML = `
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
              <input type="text" id="payWalletInput" class="form-control font-en" value="${isCard ? "4532 •••• •••• 8842" : escapeHtml(draft.mobile)}">
            </div>
            <div class="col-md-3">
              <label class="form-label">${isCard ? "CVV / মেয়াদ" : "ভেরিফিকেশন কোড"}</label>
              <input type="text" id="payVerifyCode" class="form-control font-en" value="${isCard ? "12/29 • 842" : "849201"}">
            </div>
            <div class="col-md-3">
              <label class="form-label">${isCard ? "OTP পিন" : "অ্যাকাউন্ট পিন (ডেমো)"}</label>
              <input type="password" id="payPinInput" class="form-control font-en" value="1234" maxlength="6">
            </div>
          </div>
          <div class="alert alert-light border mt-3 mb-3 py-2 small d-flex flex-wrap justify-content-between gap-2">
            <span><i class="bi bi-building-check text-primary me-1"></i>মার্চেন্ট: <strong class="font-en">${escapeHtml(cfg.merchantNumber || cfg.storeId)}</strong></span>
            <span><i class="bi bi-cpu text-success me-1"></i>API: <code class="small">${escapeHtml((cfg.createPaymentUrl || cfg.initUrl).replace("https://", ""))}</code></span>
          </div>
          <div class="d-flex flex-wrap justify-content-between align-items-center gap-2">
            <button type="button" class="btn btn-outline-secondary rounded-3 px-4" id="backToStep2Btn"><i class="bi bi-arrow-left me-1"></i>পূর্ববর্তী ধাপ</button>
            <button type="button" class="btn btn-lg text-white fw-bold px-5 rounded-3 shadow" id="confirmPaymentBtn"
              style="background:${gw === "bkash" ? "#e2136e" : gw === "nagad" ? "#f6921e" : gw === "rocket" ? "#8c3494" : "#003974"};">
              <i class="bi bi-lock-fill me-1"></i>${formatBDT(draft.feeBreakdown.totalAmount)} পেমেন্ট নিশ্চিত করুন
            </button>
          </div>
        </div>
      </div>`;

    $("#backToStep2Btn").addEventListener("click", () => setWizardStep(2));
    $("#confirmPaymentBtn").addEventListener("click", handleConfirmPayment);
  }

  async function handleConfirmPayment() {
    const wallet = $("#payWalletInput")?.value.trim();
    const pin = $("#payPinInput")?.value.trim();
    if (!wallet || !pin) { showAlert("অ্যাকাউন্ট নম্বর ও পিন সঠিকভাবে দিন।", "warning"); return; }

    const btn = $("#confirmPaymentBtn");
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>পেমেন্ট যাচাই হচ্ছে...`;
    try {
      const payRes = await window.CUHisApiService.processPayment({
        gateway: state.selectedGateway, walletNumber: wallet,
        amount: state.regDraft.feeBreakdown.totalAmount, regDraft: state.regDraft
      });
      const regRes = await window.CUHisApiService.completeRegistration({ ...state.regDraft, payment: payRes.payment });
      state.activeUser = regRes.user;

      $("#successRegId").textContent = regRes.user.regId;
      $("#successTrxId").textContent = regRes.user.payment.trxId;
      $("#successPaidAmount").textContent = formatBDT(regRes.user.feeBreakdown.totalAmount);
      $("#successGatewayLabel").textContent = regRes.user.payment.gatewayLabel;

      setWizardStep(4);
      launchConfetti();
      syncAuthUI();
      renderDashboard(regRes.user);
      showAlert("অভিনন্দন! আপনার নিবন্ধন ও পেমেন্ট সফলভাবে সম্পন্ন হয়েছে।", "success");
    } catch (err) {
      showAlert(err.message, "danger");
      btn.disabled = false;
      btn.innerHTML = `পুনরায় পেমেন্ট চেষ্টা করুন`;
    }
  }

  // ---------- Render Exact A4 Admit Card & A4 Money Receipt ----------
  function renderQrCode(containerId, text, size = 84) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (typeof window.QRCode !== "undefined") {
      new window.QRCode(el, { text, width: size, height: size, colorDark: "#001848", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
    }
  }

  function renderDashboard(user) {
    if (!user) return;
    $("#alumniDashboardSection").classList.remove("d-none");

    $("#dashUserAvatar").src = user.photoDataUrl || "assets/images/history-jubilee-logo.png";
    $("#dashUserName").textContent = user.fullNameBn;
    $("#dashUserSub").textContent = `${user.department} • ${user.batch} • ${user.regId}`;
    $("#dashTrxBadge").textContent = `${user.payment.gatewayLabel} • TrxID: ${user.payment.trxId}`;

    const totalPersons = 1 + (user.hasSpouse ? 1 : 0) + Number(user.childrenCount || 0);
    const familyParts = [];
    if (user.hasSpouse) familyParts.push(`স্পাউস: ${user.spouseName || "১ জন"}`);
    if (user.childrenCount > 0) familyParts.push(`সন্তান (${toBnDigits(user.childrenCount)} জন): ${(user.childrenNames || []).join(", ")}`);
    const familySummary = familyParts.length ? familyParts.join(" | ") : "শুধু অংশগ্রহণকারী";
    const cvSummary = user.cvFile ? `${user.cvFile.name} (${user.cvFile.sizeLabel})` : "সংযুক্ত করা হয়নি";

    // Exact A4 Admit Card / Confirmation Pass
    $("#a4AdmitSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/history-jubilee-logo.png" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/history-jubilee-logo.png" alt="History Dept Crest" class="a4-header-logo">
              <div class="a4-header-center">
                <div class="a4-dept-bn">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
                <div class="a4-univ-bn">৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (১৯৬৬ — ২০২৬)</div>
                <div class="a4-univ-en font-en">DEPARTMENT OF HISTORY • UNIVERSITY OF CHITTAGONG</div>
                <div class="a4-event-ribbon">হীরক জয়ন্তী ও পুনর্মিলনী — ১৮ নভেম্বর ২০২৬</div>
              </div>
              <img src="assets/images/history-jubilee-logo.png" alt="CU60" class="a4-header-logo">
            </div>

            <div class="a4-doc-banner">
              <div>
                <div class="a4-doc-title">অফিশিয়াল নিবন্ধন কার্ড ও অংশগ্রহণ পত্র (OFFICIAL REGISTRATION PASS)</div>
                <div style="font-size:11.2px; color:#475569;">তারিখ: ১৮ নভেম্বর ২০২৬ • স্থান: কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
              </div>
              <div class="a4-status-stamp"><i class="bi bi-patch-check-fill"></i> PAID &amp; VERIFIED</div>
            </div>

            <div class="a4-profile-grid">
              <table class="a4-info-table">
                <tr><td class="lbl">রেজিস্ট্রেশন আইডি (Reg ID)</td><td class="val font-en" style="font-size:14px; color:#8b1822; font-weight:800;">${escapeHtml(user.regId)}</td></tr>
                <tr><td class="lbl">পূর্ণ নাম (বাংলায়)</td><td class="val" style="font-size:13.8px;">${escapeHtml(user.fullNameBn)}</td></tr>
                <tr><td class="lbl">Full Name (English)</td><td class="val font-en">${escapeHtml(user.fullNameEn)}</td></tr>
                <tr><td class="lbl">বিভাগ ও ব্যাচ</td><td class="val">ইতিহাস বিভাগ &nbsp;|&nbsp; <strong>${escapeHtml(user.batch)}</strong></td></tr>
                <tr><td class="lbl">ক্যাটাগরি ও আবাসিক হল</td><td class="val">${escapeHtml(user.categoryLabelBn)} &nbsp;|&nbsp; ${escapeHtml(user.hall)}</td></tr>
                <tr><td class="lbl">বর্তমান কর্মস্থল ও পেশা</td><td class="val">${escapeHtml(user.workplace || "N/A")} (${escapeHtml(user.occupation || "")})</td></tr>
                <tr><td class="lbl">মোবাইল ও ইমেইল</td><td class="val font-en">${escapeHtml(user.mobile)} &nbsp;|&nbsp; ${escapeHtml(user.email || "N/A")}</td></tr>
                <tr><td class="lbl">রক্তের গ্রুপ ও টি-শার্ট</td><td class="val"><span class="badge bg-danger me-2">${escapeHtml(user.bloodGroup)}</span> টি-শার্ট সাইজ: <strong>${escapeHtml(user.tshirtSize)}</strong></td></tr>
                <tr><td class="lbl">পরিবার (স্পাউস ও সন্তান)</td><td class="val">${escapeHtml(familySummary)}</td></tr>
                <tr><td class="lbl">সিভি / জীবনবৃত্তান্ত</td><td class="val font-en" style="font-size:11.5px;">${escapeHtml(cvSummary)}</td></tr>
              </table>

              <div class="a4-media-col">
                <div class="a4-photo-frame">
                  <img src="${escapeHtml(user.photoDataUrl)}" alt="Participant Photo">
                  <span class="a4-verified-seal">HISTORY 60</span>
                </div>
                <div class="a4-qr-box">
                  <div id="admitQrCodeMount"></div>
                  <div style="font-size:9px; font-weight:700; color:#001848; margin-top:3px;">SCAN TO VERIFY</div>
                </div>
              </div>
            </div>

            <div class="a4-box-section">
              <div class="a4-box-title">
                <span><i class="bi bi-credit-card-2-back-fill me-1"></i>পেমেন্ট যাচাইকরণ তথ্য</span>
                <span class="font-en text-success">STATUS: ${escapeHtml(user.payment.status)}</span>
              </div>
              <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; font-size:11.6px;">
                <div><span class="text-muted d-block" style="font-size:10px;">পেমেন্ট মাধ্যম</span><strong>${escapeHtml(user.payment.gatewayLabel)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">ট্রানজেকশন আইডি</span><strong class="font-en text-primary">${escapeHtml(user.payment.trxId)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">মোট পরিশোধিত</span><strong class="font-en">${formatBDT(user.feeBreakdown.totalAmount)}</strong></div>
                <div><span class="text-muted d-block" style="font-size:10px;">তারিখ ও সময়</span><strong class="font-en">${escapeHtml(user.payment.paidAt)}</strong></div>
              </div>
            </div>

            <div class="a4-box-section">
              <div class="a4-box-title">
                <span><i class="bi bi-calendar-event-fill me-1"></i>অনুষ্ঠানক্রম — ১৮ নভেম্বর ২০২৬</span>
                <span>ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</span>
              </div>
              <div class="a4-schedule-mini">
                <div class="a4-sch-cell"><strong>০১. শুভ উদ্বোধন</strong><br>সকাল ১০:০০টা</div>
                <div class="a4-sch-cell"><strong>০২. আনন্দ র‍্যালি</strong><br>শহীদ মিনার – কেন্দ্রীয় মাঠ</div>
                <div class="a4-sch-cell"><strong>০৩. কেক কাটা</strong><br>সকাল ১০:৩০টা</div>
                <div class="a4-sch-cell"><strong>০৪. আলোচনা সভা</strong><br>সকাল ১১:০০টা – ১২:৩০টা</div>
                <div class="a4-sch-cell"><strong>০৫. স্মৃতিচারণ</strong><br>দুপুর ১২:৩০টা – ২:০০টা</div>
                <div class="a4-sch-cell"><strong>০৬. সাংস্কৃতিক অনুষ্ঠান</strong><br>বিকাল ৩:০০টা (কেন্দ্রীয় মাঠ)</div>
              </div>
            </div>

            <div class="a4-box-section" style="margin-bottom:5px;">
              <div class="a4-box-title"><span>জরুরি নির্দেশাবলি</span></div>
              <ol class="a4-instructions">
                <li>অনুষ্ঠানস্থলে এই <strong>A4 প্রিন্ট কপি</strong> অথবা মোবাইলে সংরক্ষিত QR কোড প্রদর্শন করুন।</li>
                <li>নিচের কুপন অংশগুলো নির্ধারিত বুথে প্রদর্শন করে সুভ্যেনিয়র ব্যাগ ও খাবার সংগ্রহ করুন।</li>
              </ol>
            </div>
          </div>

          <div class="a4-layer">
            <div class="a4-signatures">
              <div class="a4-sig-block">
                <div class="a4-sig-script">Secretary, History 60</div>
                <div class="a4-sig-line">সদস্য সচিব, হীরক জয়ন্তী ও পুনর্মিলনী কমিটি<br><span class="fw-normal text-muted">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</span></div>
              </div>
              <div class="a4-sig-block">
                <div class="a4-sig-script">Convener, History 60</div>
                <div class="a4-sig-line">আহ্বায়ক, হীরক জয়ন্তী ও পুনর্মিলনী কমিটি<br><span class="fw-normal text-muted">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</span></div>
              </div>
            </div>

            <div class="a4-tear-divider"><span>✂ বুথে প্রদর্শনের কুপন অংশ (EVENT TOKENS) ✂</span></div>
            <div class="a4-coupons">
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-bag-heart-fill text-primary me-1"></i>সুভ্যেনিয়র ব্যাগ কুপন</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | Size: <strong>${escapeHtml(user.tshirtSize)}</strong></div>
                <div class="a4-coupon-meta">${escapeHtml(user.fullNameBn)}</div>
              </div>
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-cup-hot-fill text-danger me-1"></i>নাস্তা ও লাঞ্চ কুপন</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | মোট: <strong>${toBnDigits(totalPersons)} জন</strong></div>
                <div class="a4-coupon-meta">${escapeHtml(user.batch)}</div>
              </div>
              <div class="a4-coupon">
                <div class="a4-coupon-head"><i class="bi bi-music-note-beamed text-success me-1"></i>সাংস্কৃতিক সন্ধ্যা পাস</div>
                <div class="a4-coupon-meta font-en">${escapeHtml(user.regId)} | Trx: ${escapeHtml(user.payment.trxId)}</div>
                <div class="a4-coupon-meta">বিকাল ৩:০০টা • কেন্দ্রীয় মাঠ</div>
              </div>
            </div>

            <div class="a4-footer-credit">
              <span>Department of History, University of Chittagong (1966–2026)</span>
              <span>Developed by ${escapeHtml(window.CUHIS_CONFIG.DEVELOPER.name)}</span>
            </div>
          </div>
        </div>
      </div>`;

    // Exact A4 Official Money Receipt
    $("#a4ReceiptSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/history-jubilee-logo.png" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
              <div class="a4-header-center">
                <div class="a4-dept-bn">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</div>
                <div class="a4-univ-en font-en">60TH DIAMOND JUBILEE &amp; REUNION (1966-2026)</div>
                <div class="a4-event-ribbon">অফিশিয়াল পেমেন্ট মানি রিসিপ্ট</div>
              </div>
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
            </div>

            <div class="a4-doc-banner">
              <div class="a4-doc-title font-en">INVOICE NO: INV-${escapeHtml(user.payment.trxId)}</div>
              <div class="a4-status-stamp"><i class="bi bi-check-circle-fill"></i> PAYMENT RECEIVED</div>
            </div>

            <div class="row g-3 mb-4 mt-1" style="font-size:13px;">
              <div class="col-7">
                <div class="p-3 border rounded-3 bg-light">
                  <div class="fw-bold text-primary mb-1">প্রদানকারীর তথ্য:</div>
                  <div class="fw-bold fs-6">${escapeHtml(user.fullNameBn)} (${escapeHtml(user.fullNameEn)})</div>
                  <div>আইডি: <strong class="font-en">${escapeHtml(user.regId)}</strong> | ব্যাচ: <strong>${escapeHtml(user.batch)}</strong></div>
                  <div>কর্মস্থল: ${escapeHtml(user.workplace || "N/A")}</div>
                  <div>মোবাইল: <strong class="font-en">${escapeHtml(user.mobile)}</strong></div>
                </div>
              </div>
              <div class="col-5">
                <div class="p-3 border rounded-3 bg-light h-100">
                  <div class="fw-bold text-primary mb-1">পেমেন্ট বিবরণ:</div>
                  <div>মাধ্যম: <strong>${escapeHtml(user.payment.gatewayLabel)}</strong></div>
                  <div>TrxID: <strong class="font-en text-danger">${escapeHtml(user.payment.trxId)}</strong></div>
                  <div>ওয়ালেট: <strong class="font-en">${escapeHtml(user.payment.walletNumber)}</strong></div>
                  <div>তারিখ: <span class="font-en">${escapeHtml(user.payment.paidAt)}</span></div>
                </div>
              </div>
            </div>

            <table class="a4-info-table mb-4" style="font-size:13.4px;">
              <tr>
                <td style="background:#001848; color:#fff; font-weight:700;">ক্রমিক</td>
                <td style="background:#001848; color:#fff; font-weight:700;">বিবরণ</td>
                <td style="background:#001848; color:#fff; font-weight:700; text-align:center;">সংখ্যা</td>
                <td style="background:#001848; color:#fff; font-weight:700; text-align:right;">পরিমাণ (BDT)</td>
              </tr>
              <tr>
                <td>০১</td>
                <td>নিবন্ধন ফি — ${escapeHtml(user.categoryLabelBn)}</td>
                <td style="text-align:center;">১</td>
                <td class="font-en" style="text-align:right; font-weight:700;">${formatBDT(user.feeBreakdown.baseFee)}</td>
              </tr>
              <tr>
                <td>০২</td>
                <td>স্পাউস নিবন্ধন ফি (${user.hasSpouse ? escapeHtml(user.spouseName || "স্পাউস") : "প্রযোজ্য নয়"})</td>
                <td style="text-align:center;">${user.hasSpouse ? "১" : "০"}</td>
                <td class="font-en" style="text-align:right; font-weight:700;">${formatBDT(user.feeBreakdown.spouseFee || 0)}</td>
              </tr>
              <tr>
                <td>০৩</td>
                <td>সন্তান নিবন্ধন ফি (${user.childrenCount > 0 ? escapeHtml((user.childrenNames || []).join(", ")) : "প্রযোজ্য নয়"})</td>
                <td style="text-align:center;">${toBnDigits(user.childrenCount || 0)}</td>
                <td class="font-en" style="text-align:right; font-weight:700;">${formatBDT(user.feeBreakdown.childrenFee || 0)}</td>
              </tr>
              <tr>
                <td colspan="3" style="text-align:right; font-weight:800; background:#fef9c3;">সর্বমোট পরিশোধিত (Total Paid)</td>
                <td class="font-en" style="text-align:right; font-weight:800; font-size:16px; color:#15803d; background:#fef9c3;">${formatBDT(user.feeBreakdown.totalAmount)}</td>
              </tr>
            </table>

            <div class="d-flex align-items-center justify-content-between p-3 border rounded-3 bg-light">
              <div style="font-size:12px;">
                <div class="fw-bold text-success mb-1"><i class="bi bi-patch-check-fill me-1"></i>ডিজিটালভাবে যাচাইকৃত মানি রিসিপ্ট</div>
                <div>এই রিসিপ্টটি কম্পিউটার জেনারেটেড, কোনো হাতে লেখা স্বাক্ষরের প্রয়োজন নেই।</div>
                <div>যোগাযোগ: ${escapeHtml(window.CUHIS_CONFIG.EVENT.email)}</div>
              </div>
              <div id="receiptQrCodeMount" class="p-1 bg-white border rounded"></div>
            </div>
          </div>

          <div class="a4-layer">
            <div class="a4-footer-credit">
              <span>Department of History, University of Chittagong</span>
              <span>Developed by ${escapeHtml(window.CUHIS_CONFIG.DEVELOPER.name)}</span>
            </div>
          </div>
        </div>
      </div>`;

    const qrData = JSON.stringify({ id: user.regId, name: user.fullNameEn, batch: user.batch, mobile: user.mobile, trx: user.payment.trxId, status: "PAID" });
    renderQrCode("admitQrCodeMount", qrData, 84);
    renderQrCode("receiptQrCodeMount", qrData, 76);

    // Populate Dashboard Edit Profile Tab
    $("#editNameBn").value = user.fullNameBn || "";
    $("#editNameEn").value = user.fullNameEn || "";
    $("#editEmail").value = user.email || "";
    $("#editBatch").value = user.batch || "";
    $("#editHall").value = user.hall || "";
    $("#editWorkplace").value = user.workplace || "";
    $("#editOccupation").value = user.occupation || "";
    $("#editBlood").value = user.bloodGroup || "O+";
    $("#editTshirt").value = user.tshirtSize || "L";
    $("#editPhotoPreview").src = user.photoDataUrl || "assets/images/history-jubilee-logo.png";
    delete $("#editPhotoPreview").dataset.pendingUrl;

    const dashCvEl = $("#dashCvInfo");
    if (dashCvEl) {
      if (user.cvFile) {
        dashCvEl.innerHTML = `<i class="bi bi-file-earmark-check-fill text-success me-1"></i>সংযুক্ত সিভি: <strong>${escapeHtml(user.cvFile.name)}</strong> (${escapeHtml(user.cvFile.sizeLabel)})` +
          (user.cvFile.dataUrl ? ` <a href="${user.cvFile.dataUrl}" download="${escapeHtml(user.cvFile.name)}" class="btn btn-sm btn-outline-primary ms-2">ডাউনলোড</a>` : "");
      } else {
        dashCvEl.innerHTML = `<span class="text-muted">কোনো সিভি আপলোড করা হয়নি।</span>`;
      }
    }
  }

  // ---------- Exact A4 PDF, HD PNG & Direct Print ----------
  async function exportA4Pdf(sheetSelector, filename) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl) return;
    showAlert("A4 PDF তৈরি হচ্ছে, একটু অপেক্ষা করুন...", "info");

    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;background:#fff;";
    const clone = sourceEl.cloneNode(true);
    clone.style.cssText = "width:794px;min-height:1123px;box-shadow:none;";
    const srcCanvases = $$("canvas", sourceEl);
    const dstCanvases = $$("canvas", clone);
    srcCanvases.forEach((sc, i) => {
      if (dstCanvases[i]) {
        dstCanvases[i].width = sc.width; dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);

    try {
      const canvas = await window.html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: "#ffffff", width: 794, windowWidth: 794 });
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
      pdf.addImage(canvas.toDataURL("image/png", 1.0), "PNG", 0, 0, 210, Math.min(297, (canvas.height * 210) / canvas.width), undefined, "FAST");
      pdf.save(filename);
      showAlert("A4 PDF সফলভাবে ডাউনলোড হয়েছে!", "success");
    } catch {
      showAlert("ডাইরেক্ট A4 প্রিন্ট (Save as PDF) চালু করা হচ্ছে।", "warning");
      printA4Sheet(sheetSelector);
    } finally {
      wrapper.remove();
    }
  }

  async function exportA4Png(sheetSelector, filename) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl) return;
    showAlert("HD PNG তৈরি হচ্ছে...", "info");
    const wrapper = document.createElement("div");
    wrapper.style.cssText = "position:fixed;left:-9999px;top:0;width:794px;background:#fff;";
    const clone = sourceEl.cloneNode(true);
    clone.style.cssText = "width:794px;min-height:1123px;box-shadow:none;";
    const srcCanvases = $$("canvas", sourceEl);
    const dstCanvases = $$("canvas", clone);
    srcCanvases.forEach((sc, i) => {
      if (dstCanvases[i]) {
        dstCanvases[i].width = sc.width; dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });
    wrapper.appendChild(clone);
    document.body.appendChild(wrapper);
    try {
      const canvas = await window.html2canvas(clone, { scale: 2, useCORS: true, backgroundColor: "#ffffff", width: 794, windowWidth: 794 });
      const a = document.createElement("a");
      a.download = filename; a.href = canvas.toDataURL("image/png", 1.0); a.click();
      showAlert("HD PNG ডাউনলোড সম্পন্ন হয়েছে!", "success");
    } catch {
      showAlert("প্রিন্ট (Save as PDF) ব্যবহার করুন অথবা GitHub Pages-এ ওপেন করুন।", "warning");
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
        dstCanvases[i].width = sc.width; dstCanvases[i].height = sc.height;
        dstCanvases[i].getContext("2d").drawImage(sc, 0, 0);
      }
    });
    mount.appendChild(clone);
    document.body.classList.add("print-admit-mode");
    setTimeout(() => {
      window.print();
      setTimeout(() => { document.body.classList.remove("print-admit-mode"); mount.innerHTML = ""; }, 400);
    }, 150);
  }

  // ---------- Auth & Profile Modals ----------
  function syncAuthUI() {
    const user = window.CUHisApiService.getActiveSession();
    state.activeUser = user;
    const navLoginBtn = $("#navLoginBtn");
    const navDashBtn = $("#navDashboardBtn");
    if (user) {
      navLoginBtn?.classList.add("d-none");
      if (navDashBtn) {
        navDashBtn.classList.remove("d-none");
        navDashBtn.innerHTML = `<i class="bi bi-person-badge-fill me-1"></i>${escapeHtml(user.fullNameBn.split(" ")[0])} — পোর্টাল`;
      }
      renderDashboard(user);
    } else {
      navLoginBtn?.classList.remove("d-none");
      navDashBtn?.classList.add("d-none");
      $("#alumniDashboardSection")?.classList.add("d-none");
    }
  }

  function initAuthModal() {
    const loginModalEl = $("#authModal");
    const getModal = () => bootstrap.Modal.getOrCreateInstance(loginModalEl);

    $("#instantDemoLoginBtn")?.addEventListener("click", async () => {
      try {
        const res = await window.CUHisApiService.loginWithPassword("01712345678", "123456");
        syncAuthUI(); getModal().hide();
        showAlert(`স্বাগতম ${res.user.fullNameBn}! আপনার A4 কার্ড প্রস্তুত।`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#loginPasswordForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await window.CUHisApiService.loginWithPassword($("#loginPhone").value.trim(), $("#loginPass").value.trim());
        syncAuthUI(); getModal().hide();
        showAlert(`সফলভাবে লগইন হয়েছে — ${res.user.fullNameBn}`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#sendLoginOtpBtn")?.addEventListener("click", async () => {
      try {
        const res = await window.CUHisApiService.sendOtp($("#loginOtpPhone").value.trim(), "login");
        $("#loginOtpVerifyWrap").classList.remove("d-none");
        if (res.demoMode) showSmsPopup({ mobile: res.mobile, otp: res.otp, senderId: res.senderId, message: res.message, onAutoFill: (c) => { $("#loginOtpCode").value = c; } });
        showAlert("লগইন OTP পাঠানো হয়েছে।", "success");
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#loginOtpForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        const res = await window.CUHisApiService.loginWithOtp($("#loginOtpPhone").value.trim(), $("#loginOtpCode").value.trim());
        syncAuthUI(); getModal().hide();
        showAlert(`OTP লগইন সফল! স্বাগতম ${res.user.fullNameBn}`, "success");
        $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" });
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#sendResetOtpBtn")?.addEventListener("click", async () => {
      try {
        const res = await window.CUHisApiService.sendOtp($("#resetPhone").value.trim(), "password_reset");
        $("#resetVerifyWrap").classList.remove("d-none");
        if (res.demoMode) showSmsPopup({ mobile: res.mobile, otp: res.otp, senderId: res.senderId, message: res.message, onAutoFill: (c) => { $("#resetOtpCode").value = c; } });
        showAlert("পাসওয়ার্ড রিসেট OTP পাঠানো হয়েছে।", "success");
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#resetPasswordForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      try {
        await window.CUHisApiService.resetPasswordByMobile($("#resetPhone").value.trim(), $("#resetOtpCode").value.trim(), $("#resetNewPass").value.trim());
        showAlert("পাসওয়ার্ড পরিবর্তন হয়েছে! নতুন পাসওয়ার্ড দিয়ে লগইন করুন।", "success");
        bootstrap.Tab.getOrCreateInstance($("#tab-login-pass")).show();
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $("#dashLogoutBtn")?.addEventListener("click", () => {
      window.CUHisApiService.logout();
      syncAuthUI();
      showAlert("সফলভাবে লগআউট হয়েছে।", "info");
    });
  }

  function initProfileEditor() {
    $("#editProfileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const pendingPhoto = $("#editPhotoPreview").dataset.pendingUrl;
      const updates = {
        fullNameBn: $("#editNameBn").value.trim(),
        fullNameEn: $("#editNameEn").value.trim(),
        email: $("#editEmail").value.trim(),
        batch: $("#editBatch").value,
        hall: $("#editHall").value,
        workplace: $("#editWorkplace").value.trim(),
        occupation: $("#editOccupation").value.trim(),
        bloodGroup: $("#editBlood").value,
        tshirtSize: $("#editTshirt").value
      };
      if (pendingPhoto) updates.photoDataUrl = pendingPhoto;
      try {
        const res = await window.CUHisApiService.updateUserProfile(updates);
        renderDashboard(res.user); syncAuthUI();
        showAlert("প্রোফাইল ও A4 কার্ড আপডেট হয়েছে!", "success");
        bootstrap.Tab.getOrCreateInstance($("#dash-tab-admit")).show();
      } catch (err) { showAlert(err.message, "danger"); }
    });
  }

  function initApiConfigModal() {
    const modalEl = $("#apiConfigModal");
    if (!modalEl) return;
    function fill() {
      const cfg = window.CUHIS_CONFIG;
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
    modalEl.addEventListener("show.bs.modal", fill);
    $("#apiConfigForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const cfg = window.CUHIS_CONFIG;
      cfg.DEMO_MODE = $("#cfgDemoMode").checked;
      cfg.API_BASE_URL = $("#cfgApiBaseUrl").value.trim();
      cfg.SMS_GATEWAY.provider = $("#cfgSmsProvider").value;
      cfg.SMS_GATEWAY.endpoint = $("#cfgSmsEndpoint").value.trim();
      cfg.SMS_GATEWAY.senderId = $("#cfgSmsSenderId").value.trim();
      cfg.PAYMENT_GATEWAYS.bkash.merchantNumber = $("#cfgBkashMerchant").value.trim();
      cfg.PAYMENT_GATEWAYS.bkash.createPaymentUrl = $("#cfgBkashEndpoint").value.trim();
      cfg.PAYMENT_GATEWAYS.nagad.merchantNumber = $("#cfgNagadMerchant").value.trim();
      cfg.PAYMENT_GATEWAYS.sslcommerz.storeId = $("#cfgSslStoreId").value.trim();
      localStorage.setItem("cuhis_runtime_config_v2", JSON.stringify(cfg));
      bootstrap.Modal.getInstance(modalEl)?.hide();
      showAlert(`API সেটিংস সেভ হয়েছে (${cfg.DEMO_MODE ? "DEMO MODE" : "LIVE API MODE"})!`, "success");
    });
    $("#resetApiConfigBtn")?.addEventListener("click", () => {
      localStorage.removeItem("cuhis_runtime_config_v2");
      window.CUHIS_CONFIG = JSON.parse(JSON.stringify(window.CUHIS_DEFAULT_CONFIG));
      fill();
      showAlert("ডিফল্ট API কনফিগারেশন রিস্টোর হয়েছে।", "info");
    });
  }

  // ---------- Boot ----------
  document.addEventListener("DOMContentLoaded", () => {
    if (window.AOS) window.AOS.init({ duration: 750, once: true, offset: 55 });

    initDiamondCanvas();
    initCountdown();
    populateDropdowns();
    calculateFees();
    renderFamilyInputs();
    initFormUploaders();
    loadMemoryWall();
    initMemoryWallUploader();
    setupOtpInputBoxes("#regOtpBoxes");
    initAuthModal();
    initProfileEditor();
    initApiConfigModal();
    syncAuthUI();

    if (window.CUHisCmsEditor) window.CUHisCmsEditor.init();

    window.addEventListener("scroll", () => {
      $("#mainNavbar")?.classList.toggle("scrolled", window.scrollY > 30);
    });

    $("#regCategory")?.addEventListener("change", calculateFees);
    $("#regSpouseSelect")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });
    $("#regChildrenCount")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });

    $$("[data-select-plan]").forEach((btn) => {
      btn.addEventListener("click", () => {
        if ($("#regCategory")) $("#regCategory").value = btn.dataset.selectPlan;
        calculateFees();
        $("#registerSection").scrollIntoView({ behavior: "smooth" });
      });
    });

    $("#regStep1Form")?.addEventListener("submit", handleStep1Submit);
    $("#backToStep1Btn")?.addEventListener("click", () => setWizardStep(1));
    $("#verifyRegOtpBtn")?.addEventListener("click", handleVerifyRegOtp);
    $("#resendRegOtpBtn")?.addEventListener("click", async () => {
      if (!state.regDraft) return;
      try {
        const res = await window.CUHisApiService.sendOtp(state.regDraft.mobile, "registration");
        startOtpResendTimer("#resendRegOtpBtn", 45);
        if (res.demoMode) showSmsPopup({ mobile: res.mobile, otp: res.otp, senderId: res.senderId, message: res.message, onAutoFill: (c) => fillOtpBoxes("#regOtpBoxes", c) });
      } catch (err) { showAlert(err.message, "danger"); }
    });

    $$(".gw-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        state.selectedGateway = opt.dataset.gw;
        $$(".gw-option").forEach((o) => o.classList.remove("active"));
        opt.classList.add("active");
        renderPaymentCheckoutBox();
      });
    });

    $("#goToDashboardBtn")?.addEventListener("click", () => $("#alumniDashboardSection").scrollIntoView({ behavior: "smooth" }));
    $("#startNewRegBtn")?.addEventListener("click", () => {
      $("#regStep1Form")?.reset();
      $("#regStep1Form")?.classList.remove("was-validated");
      state.uploadedPhotoDataUrl = null;
      state.uploadedCv = null;
      $("#regPhotoPreview")?.classList.add("d-none");
      $("#regPhotoPlaceholder")?.classList.remove("d-none");
      $("#regCvSelectedWrap")?.classList.add("d-none");
      renderFamilyInputs();
      calculateFees();
      setWizardStep(1);
    });

    $("#btnDownloadAdmitPdf")?.addEventListener("click", () => exportA4Pdf("#a4AdmitSheet", `History60-Pass-A4-${state.activeUser?.regId || "CU"}.pdf`));
    $("#btnDownloadAdmitPng")?.addEventListener("click", () => exportA4Png("#a4AdmitSheet", `History60-Pass-A4-${state.activeUser?.regId || "CU"}.png`));
    $("#btnPrintAdmitA4")?.addEventListener("click", () => printA4Sheet("#a4AdmitSheet"));
    $("#btnDownloadReceiptPdf")?.addEventListener("click", () => exportA4Pdf("#a4ReceiptSheet", `History60-Receipt-A4-${state.activeUser?.regId || "CU"}.pdf`));
    $("#btnPrintReceiptA4")?.addEventListener("click", () => printA4Sheet("#a4ReceiptSheet"));
  });
})();
