/**
 * Department of History, University of Chittagong
 * 60th Diamond Jubilee & Reunion — Live Portal & Motion Architecture (v12)
 * Developed by Rasel Kanti Rony
 */

(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE_POINTER   = window.matchMedia && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const DEADLINE_ISO = "2027-01-22T23:59:59+06:00";
  const EVENT_ISO    = "2027-01-29T09:00:00+06:00";

  const FEES = {
    alumni:  { label: "প্রাক্তন শিক্ষার্থী (Alumni)", amount: 1000 },
    student: { label: "বর্তমান শিক্ষার্থী (Current Students)", amount: 500 },
    faculty: { label: "শিক্ষক ও সম্মানিত সদস্য (Faculty)", amount: 1000 },
    spouseFee: 1000,
    childFee: 500
  };

  let PAYMENT_ACCOUNTS = {
    bKash: {
      title: "বিকাশ মার্চেন্ট পেমেন্ট (Make Payment)",
      number: "01755-625685",
      type: "অফিশিয়াল bKash Merchant — বিকাশ অ্যাপের Make Payment অপশন ব্যবহার করুন",
      note: "পেমেন্টের সময় Reference ঘরে আপনার রেজিস্ট্রেশন মোবাইল নাম্বারটি লিখুন। একই বিকাশ নাম্বার থেকে পরিবারের একাধিক সদস্যের ফি পাঠানো যাবে, তবে প্রত্যেকের রেজিস্ট্রেশন মোবাইল ও TrxID আলাদা হতে হবে।"
    },
    Bank: {
      title: "United Commercial Bank PLC — OR Nizam Road Branch, Chattogram",
      number: "0582112000047257",
      type: "Account Name: CU HISTORY ALUMNI ASSOCIATION | Routing: 245155802 | SWIFT: UCBLBDDH",
      note: "যেকোনো শাখা বা ব্যাংক অ্যাপ (BEFTN / NPSB / RTGS) থেকে ফি জমা দিয়ে ডিপোজিট স্লিপ বা অনলাইন রিসিটের ছবি/PDF এবং রেফারেন্স নম্বর দিন।"
    }
  };

  const state = {
    csrfToken: "",
    selectedMethod: "bKash",
    photoSelected: false,
    receiptSelected: false,
    isOpen: Date.now() <= new Date(DEADLINE_ISO).getTime(),
    serverClockOffsetMs: 0,
    deadlineMs: new Date(DEADLINE_ISO).getTime(),
    eventMs: new Date(EVENT_ISO).getTime(),
    activeRecord: null,
    lastFeeTotal: 1000,
    memoryMax: 10,
    paymentAccountsHash: "",
    droppedFiles: { photo: null, receipt: null, cv: null },
    previewUrls: { photo: "", receipt: "" }
  };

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
    stack.insertAdjacentHTML("beforeend", `
      <div id="${id}" class="alert alert-${type} alert-dismissible fade show shadow border-0 small mb-2" role="alert">
        <strong>${escapeHtml(message)}</strong>
        <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
      </div>`);
    setTimeout(() => { const el = document.getElementById(id); if (el) el.remove(); }, 6500);
  }

  function syncCsrfInputs() {
    if (!state.csrfToken) return;
    if ($("#csrfTokenInput")) $("#csrfTokenInput").value = state.csrfToken;
    if ($("#lookupCsrfInput")) $("#lookupCsrfInput").value = state.csrfToken;
  }

  function closeMobileNavIfOpen() {
    const navCollapse = $("#hisNavMenu");
    if (navCollapse && navCollapse.classList.contains("show") && window.bootstrap) {
      window.bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
    }
  }

  function safeScrollTo(el) {
    if (!el) return;
    closeMobileNavIfOpen();
    const top = el.getBoundingClientRect().top + window.pageYOffset - 82;
    window.scrollTo({ top: Math.max(0, top), behavior: REDUCED_MOTION ? "auto" : "smooth" });
  }

  // ---------- Motion System: Scroll Progress, Reveals, Scroll-Spy, Spotlight, 3D Tilt & Stat Counters ----------
  function initScrollProgressAndNavbar() {
    const bar = $("#scrollProgressBar");
    const navbar = $("#mainNavbar");
    let ticking = false;

    const update = () => {
      const scrollY = window.scrollY || window.pageYOffset || 0;
      navbar?.classList.toggle("scrolled", scrollY > 24);
      if (bar) {
        const docH = document.documentElement.scrollHeight - window.innerHeight;
        const pct = docH > 0 ? Math.min(1, Math.max(0, scrollY / docH)) : 0;
        bar.style.transform = `scaleX(${pct.toFixed(4)})`;
      }
      ticking = false;
    };

    window.addEventListener("scroll", () => {
      if (!ticking) {
        requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  function initScrollReveals() {
    const targets = $$("[data-reveal]");
    if (!targets.length) return;

    const revealInView = () => {
      const vh = window.innerHeight || 800;
      targets.forEach((el) => {
        if (el.classList.contains("is-visible")) return;
        const rect = el.getBoundingClientRect();
        if (rect.top <= vh * 0.94) el.classList.add("is-visible");
      });
    };

    if (typeof window.IntersectionObserver === "undefined") {
      targets.forEach((el) => el.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    }, { threshold: 0.06, rootMargin: "0px 0px -12px 0px" });

    targets.forEach((el) => observer.observe(el));
    revealInView();
    window.addEventListener("scroll", revealInView, { passive: true });
    // Safety net: ensure nothing stays hidden if a browser delays IntersectionObserver
    setTimeout(revealInView, 600);
  }

  function initMilestoneCounters() {
    const els = $$("[data-count-to]");
    if (!els.length || typeof window.IntersectionObserver === "undefined") return;

    const runCounter = (el) => {
      const target = Number(el.dataset.countTo || 0);
      const suffix = el.dataset.suffix || "";
      const start = target > 1000 ? target - 60 : 0;
      const duration = 950;
      const t0 = performance.now();
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(2, -10 * p);
        const cur = Math.round(start + (target - start) * eased);
        el.textContent = toBnDigits(cur) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };

    const obs = new IntersectionObserver((entries, io) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          runCounter(entry.target);
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.35 });

    els.forEach((el) => obs.observe(el));
  }

  function initNavbarScrollSpy() {
    const navLinks = $$("#hisNavMenu .nav-link[href^='#']");
    const sections = navLinks.map((a) => $(a.getAttribute("href"))).filter(Boolean);
    if (!sections.length || typeof window.IntersectionObserver === "undefined") return;

    const setActive = (id) => {
      navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === `#${id}`));
    };

    const spy = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    sections.forEach((sec) => spy.observe(sec));
  }

  function initHeroSpotlight() {
    if (REDUCED_MOTION || !FINE_POINTER) return;
    const hero = $("#top");
    if (!hero) return;

    let rafId = 0, tx = 76, ty = 28;
    hero.addEventListener("mousemove", (e) => {
      const rect = hero.getBoundingClientRect();
      tx = ((e.clientX - rect.left) / rect.width) * 100;
      ty = ((e.clientY - rect.top) / rect.height) * 100;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          hero.style.setProperty("--spot-x", `${tx.toFixed(1)}%`);
          hero.style.setProperty("--spot-y", `${ty.toFixed(1)}%`);
          rafId = 0;
        });
      }
    }, { passive: true });
  }

  function initSubtleTiltCards() {
    if (REDUCED_MOTION || !FINE_POINTER) return;
    $$("[data-tilt]").forEach((card) => {
      let rafId = 0;
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width - 0.5;
        const py = (e.clientY - rect.top) / rect.height - 0.5;
        const rx = (-py * 4.5).toFixed(2);
        const ry = (px * 5.0).toFixed(2);
        if (!rafId) {
          rafId = requestAnimationFrame(() => {
            card.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-4px)`;
            rafId = 0;
          });
        }
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }

  function animateNumberEl(selector, targetVal) {
    const el = $(selector);
    if (!el) return;
    const startVal = Number(el.dataset.currentVal || 0);
    const endVal = Math.max(0, Number(targetVal || 0));
    el.dataset.currentVal = String(endVal);
    if (startVal === endVal) {
      el.textContent = toBnDigits(endVal.toLocaleString("en-US"));
      return;
    }
    const duration = 900, startTime = performance.now();
    function step(now) {
      const p = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(2, -10 * p);
      el.textContent = toBnDigits(Math.round(startVal + (endVal - startVal) * eased).toLocaleString("en-US"));
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function updateAllCategoryCounters(data) {
    if (!data) return;
    if (typeof data.total_registrations !== "undefined") animateNumberEl("#liveTotalRegistrations", data.total_registrations);
    if (typeof data.alumni_count !== "undefined") {
      animateNumberEl("#liveAlumniCount", data.alumni_count);
      animateNumberEl("#cardAlumniCount", data.alumni_count);
    }
    if (typeof data.student_count !== "undefined") {
      animateNumberEl("#liveStudentCount", data.student_count);
      animateNumberEl("#cardStudentCount", data.student_count);
    }
    if (typeof data.faculty_count !== "undefined") {
      animateNumberEl("#liveFacultyCount", data.faculty_count);
      animateNumberEl("#cardFacultyCount", data.faculty_count);
    }
  }

  function updateFormCompletionBar() {
    const cat = $("#regCategory")?.value || "alumni";
    const isStudent = cat === "student";
    const isAlumni  = cat === "alumni";
    const isFaculty = cat === "faculty";
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const childCount = parseInt($("#regChildrenCount")?.value || "0", 10);
    const childInputs = $$("input[name='children_names[]']");
    const allChildrenFilled = childCount === 0 || (childInputs.length === childCount && childInputs.every((i) => i.value.trim().length > 0));
    const checks = [
      Boolean(($("#regFullName")?.value || "").trim().length >= 2),
      Boolean(getCanonical11DigitPhone()),
      isFaculty ? Boolean(($("#regDesignation")?.value || "").trim().length >= 2) : true,
      isStudent ? Boolean($("#regSession")?.value) : true,
      isStudent ? Boolean(($("#regRoll")?.value || "").trim().length >= 1) : true,
      (isStudent || isAlumni) ? Boolean($("#regBatch")?.value) : true,
      (isStudent || isAlumni) ? Boolean($("#regHall")?.value) : true,
      !hasSpouse || Boolean(($("#regSpouseName")?.value || "").trim().length >= 2),
      allChildrenFilled,
      state.photoSelected,
      Boolean(($("#regSenderNumber")?.value || "").trim().length >= 5)
    ];
    const done = checks.filter(Boolean).length;
    const pct = Math.round((done / checks.length) * 100);
    if ($("#formProgressFill")) $("#formProgressFill").style.width = `${pct}%`;
    if ($("#formProgressPct")) $("#formProgressPct").textContent = `${pct}%`;
  }

  // ---------- Dropdowns & Phone Normalization ----------
  function sanitize10DigitInput(raw) {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.startsWith("880")) d = d.slice(3);
    if (d.startsWith("0")) d = d.slice(1);
    return d.slice(0, 10);
  }

  function getCanonical11DigitPhone() {
    const raw10 = sanitize10DigitInput($("#regMobile")?.value || "");
    return raw10.length === 10 && /^1[3-9]\d{8}$/.test(raw10) ? ("0" + raw10) : "";
  }

  function updateLiveBkashReferenceBadge() {
    const canonical = getCanonical11DigitPhone();
    const refEl = $("#liveBkashRefNumber");
    const last9El = $("#liveBkashRefLast9");
    const copyBtn = $("#copyMyRefPhoneBtn");
    if (!refEl) return;
    if (canonical) {
      refEl.textContent = canonical;
      if (last9El) last9El.textContent = canonical.slice(-9);
      if (copyBtn) { copyBtn.dataset.copyText = canonical; copyBtn.classList.remove("d-none"); }
    } else {
      refEl.textContent = "আগে উপরের ঘরে আপনার মোবাইল নাম্বার লিখুন";
      if (last9El) last9El.textContent = "---------";
      copyBtn?.classList.add("d-none");
    }
  }

  function populateAcademicDropdowns() {
    const bOpts = [`<option value="">ব্যাচ নির্বাচন করুন (১ম — ৬৩তম)</option>`];
    for (let i = 1; i <= 63; i++) {
      const lbl = getBnOrdinalBatch(i);
      bOpts.push(`<option value="${lbl}">${lbl}</option>`);
    }
    const bHtml = bOpts.join("");
    if ($("#regBatch")) $("#regBatch").innerHTML = bHtml;
    if ($("#archiveBatchSelect")) $("#archiveBatchSelect").innerHTML = bHtml;

    const sessionSel = $("#regSession");
    if (sessionSel) {
      const sOpts = [`<option value="">শিক্ষাবর্ষ / সেশন নির্বাচন করুন</option>`];
      for (let yr = 2025; yr >= 1966; yr--) {
        const val = `${yr}-${yr + 1}`;
        sOpts.push(`<option value="${val}">${val}</option>`);
      }
      sessionSel.innerHTML = sOpts.join("");
    }
  }

  // ---------- 10-Photo Historical Archive (View Lightbox + Download + Upload) ----------
  function renderArchiveGallery(items) {
    const list = Array.isArray(items) ? items : [];
    const max = state.memoryMax || 10;
    const count = list.length;

    if ($("#archiveCountBadge")) $("#archiveCountBadge").textContent = `${toBnDigits(count)} / ${toBnDigits(max)}টি ছবি`;
    if ($("#archiveProgressBar")) $("#archiveProgressBar").style.width = `${Math.min(100, (count / max) * 100)}%`;

    const grid = $("#archivePhotoGrid");
    if (!grid) return;

    if (!count) {
      grid.innerHTML = `
        <div class="col-12">
          <div class="p-4 text-center rounded border border-warning border-opacity-25 bg-white bg-opacity-10 small text-white-50">
            আর্কাইভে এখনো কোনো ছবি প্রকাশিত হয়নি। উপরের বক্স থেকে আপনার ব্যাচের দুর্লভ ছবি সংযুক্ত করুন (সর্বোচ্চ ১০টি ছবি)।
          </div>
        </div>`;
      return;
    }

    grid.innerHTML = list.map((m) => {
      const dlUrl = m.image_path;
      return `
        <div class="col-sm-6 col-md-4 col-lg-3">
          <div class="archive-card">
            <img src="${escapeHtml(m.image_path)}" alt="${escapeHtml(m.caption)}" loading="lazy">
            <div class="archive-overlay">
              <div class="d-flex align-items-center justify-content-between gap-2">
                <span class="badge bg-warning text-dark">${escapeHtml(m.batch)}</span>
                <div class="archive-actions">
                  <button type="button" class="archive-icon-btn" title="বড় করে দেখুন"
                    data-lightbox-src="${escapeHtml(m.image_path)}"
                    data-lightbox-title="${escapeHtml(m.caption)}"
                    data-lightbox-meta="সংযুক্তি: ${escapeHtml(m.author_name)} • ${escapeHtml(m.batch)}"
                    data-lightbox-dl="${dlUrl}">
                    <i class="bi bi-arrows-fullscreen"></i>
                  </button>
                  <a href="${dlUrl}" download="CU_History60_Archive_${escapeHtml(m.id)}.jpg" class="archive-icon-btn" title="ছবি ডাউনলোড করুন">
                    <i class="bi bi-download"></i>
                  </a>
                </div>
              </div>
              <div>
                <div class="fw-bold text-white small lh-sm mb-1">${escapeHtml(m.caption)}</div>
                <div class="text-white-50" style="font-size:0.75rem;">${escapeHtml(m.author_name)}</div>
              </div>
            </div>
          </div>
        </div>`;
    }).join("");
  }

  function initArchiveUploader() {
    renderArchiveGallery([]);
    const zone = $("#archiveUploadZone");
    const input = $("#archiveFileInput");
    const btn = $("#archiveUploadBtn");

    btn?.addEventListener("click", () => input?.click());

    const uploadArchiveFile = async (file) => {
      if (!file) return;
      if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        showAlert("শুধুমাত্র JPG, PNG অথবা WebP ছবি আপলোড করুন।", "danger");
        return;
      }
      if (file.size > 5 * 1024 * 1024) {
        showAlert("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।", "danger");
        return;
      }

      if (!state.csrfToken) await syncWithServer();
      const author = ($("#archiveAuthorInput")?.value || "").trim() || "ইতিহাস বিভাগ সদস্য";
      const batch = $("#archiveBatchSelect")?.value || "ইতিহাস বিভাগ";
      const caption = ($("#archiveCaptionInput")?.value || "").trim() || "৬০ বছরের ঐতিহ্য আর্কাইভ";

      const origHtml = btn ? btn.innerHTML : "";
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>আপলোড হচ্ছে...`;
      }

      try {
        const Demo = window.CUHistoryDemo;
        const db = Demo.loadDB();
        const approvedCount = (db.memories || []).filter((m) => m.status === "approved").length;
        if (approvedCount >= state.memoryMax) {
          showAlert("আর্কাইভে সর্বোচ্চ ১০টি অনুমোদিত ছবি পূর্ণ হয়ে গেছে।", "warning");
          return;
        }
        const dataUrl = await Demo.compressImageToDataUrl(file, 900, 0.72);
        db.memories.unshift({
          id: db.nextMemId++,
          author_name: author,
          batch: batch,
          caption: caption,
          image_path: dataUrl,
          status: "pending",
          created_at: Demo.nowFormatted()
        });
        Demo.saveDB(db);
        if ($("#archiveCaptionInput")) $("#archiveCaptionInput").value = "";
        showAlert("ধন্যবাদ! আপনার ছবিটি আর্কাইভে জমা হয়েছে—অ্যাডমিন প্যানেল থেকে Approve করলেই এখানে দেখাবে।", "success");
      } catch {
        showAlert("ছবিটি প্রসেস করা যায়নি।", "danger");
      } finally {
        if (input) input.value = "";
        if (btn) { btn.disabled = false; btn.innerHTML = origHtml; }
      }
    };

    input?.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) uploadArchiveFile(e.target.files[0]);
    });

    if (zone) {
      ["dragenter", "dragover"].forEach((evt) => {
        zone.addEventListener(evt, (e) => { e.preventDefault(); zone.classList.add("is-dragover"); });
      });
      ["dragleave", "drop"].forEach((evt) => {
        zone.addEventListener(evt, (e) => { e.preventDefault(); zone.classList.remove("is-dragover"); });
      });
      zone.addEventListener("drop", (e) => {
        const f = e.dataTransfer?.files?.[0];
        if (f) uploadArchiveFile(f);
      });
    }
  }

  // ---------- Live Local Demo Sync (GitHub Pages Mode) ----------
  async function syncWithServer(initial = false) {
    const Demo = window.CUHistoryDemo;
    if (!Demo) return;
    const db = Demo.loadDB();
    const stats = Demo.getStats(db);
    state.csrfToken = "demo-github-token";
    syncCsrfInputs();
    PAYMENT_ACCOUNTS = Demo.PAYMENT_ACCOUNTS;
    if (initial) renderManualPaymentDetails(state.selectedMethod);

    updateAllCategoryCounters({
      total_registrations: stats.total,
      alumni_count: stats.alumni_count,
      student_count: stats.student_count,
      faculty_count: stats.faculty_count
    });

    const deadlinePassed = Date.now() > state.deadlineMs;
    const isClosed = deadlinePassed || Boolean(db.portal && db.portal.manual_closed);
    if (isClosed) {
      enforceRegistrationClosedUI((db.portal && db.portal.close_message) || "");
    }

    if (initial) {
      const approvedMems = (db.memories || []).filter((m) => m.status === "approved").slice(0, state.memoryMax);
      renderArchiveGallery(approvedMems);
    }
  }

  function enforceRegistrationClosedUI(customMessage = "") {
    state.isOpen = false;
    $("#regOpenContainer")?.classList.add("d-none");
    $("#regClosedContainer")?.classList.remove("d-none");
    if (customMessage && $("#regClosedMessageText")) {
      $("#regClosedMessageText").textContent = customMessage;
    }
    const badge = $("#heroRegStatusBadge");
    if (badge) { badge.className = "badge bg-danger"; badge.textContent = "নিবন্ধন বন্ধ"; }
    if ($("#countdownTitleText")) $("#countdownTitleText").textContent = "অনলাইন নিবন্ধন বন্ধ রয়েছে";
  }

  function setCountdownDigit(el, nextText) {
    if (!el || el.textContent === nextText) return;
    el.textContent = nextText;
    if (true) {
      el.classList.remove("cd-tick");
      void el.offsetWidth;
      el.classList.add("cd-tick");
    }
  }

  function initCountdown() {
    function tick() {
      const nowMs = Date.now() + state.serverClockOffsetMs;
      let remaining = state.deadlineMs - nowMs;
      if (remaining <= 0) {
        if (state.isOpen) enforceRegistrationClosedUI();
        remaining = Math.max(0, state.eventMs - nowMs);
      }
      const d = Math.floor(remaining / 86400000);
      const h = Math.floor((remaining % 86400000) / 3600000);
      const m = Math.floor((remaining % 3600000) / 60000);
      const s = Math.floor((remaining % 60000) / 1000);
      setCountdownDigit($("#cdDays"), toBnDigits(String(d).padStart(2, "0")));
      setCountdownDigit($("#cdHours"), toBnDigits(String(h).padStart(2, "0")));
      setCountdownDigit($("#cdMinutes"), toBnDigits(String(m).padStart(2, "0")));
      setCountdownDigit($("#cdSeconds"), toBnDigits(String(s).padStart(2, "0")));
    }
    tick();
    setInterval(tick, 1000);
  }

  function calculateFees() {
    const cat = $("#regCategory")?.value || "alumni";
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const childrenCount = parseInt($("#regChildrenCount")?.value || "0", 10);

    const baseFee = FEES[cat]?.amount || 1000;
    const spouseFee = hasSpouse ? FEES.spouseFee : 0;
    const childrenFee = childrenCount * FEES.childFee;
    const total = baseFee + spouseFee + childrenFee;

    if ($("#feeSummaryBase")) $("#feeSummaryBase").textContent = formatBDT(baseFee);
    if ($("#feeSummarySpouse")) $("#feeSummarySpouse").textContent = formatBDT(spouseFee);
    if ($("#feeSummaryChildren")) $("#feeSummaryChildren").textContent = `${childrenCount} জন × ${formatBDT(FEES.childFee)} = ${formatBDT(childrenFee)}`;

    const totalEl = $("#feeSummaryTotal");
    if (totalEl) {
      totalEl.textContent = formatBDT(total);
      if (total !== state.lastFeeTotal && !REDUCED_MOTION) {
        totalEl.classList.remove("fee-pop");
        void totalEl.offsetWidth;
        totalEl.classList.add("fee-pop");
      }
    }
    state.lastFeeTotal = total;
    if ($("#manualPayAmountHint")) $("#manualPayAmountHint").textContent = formatBDT(total);
    if ($("#shopkeeperFeeNum")) $("#shopkeeperFeeNum").textContent = formatBDT(total);

    return { baseFee, spouseFee, childrenFee, total, hasSpouse, childrenCount, categoryLabel: FEES[cat]?.label || "" };
  }

  function syncFacultyFieldRequirements() {
    const cat = $("#regCategory")?.value || "alumni";
    const isStudent = cat === "student";
    const isAlumni  = cat === "alumni";
    const isFaculty = cat === "faculty";

    // Show/hide student academic columns vs Faculty designation column
    $("#designationCol")?.classList.toggle("d-none", !isFaculty);
    $("#sessionCol")?.classList.toggle("d-none", isFaculty);
    $("#batchCol")?.classList.toggle("d-none", isFaculty);
    $("#rollCol")?.classList.toggle("d-none", isFaculty);
    $("#hallCol")?.classList.toggle("d-none", isFaculty);

    const setFieldReq = (inputSel, starSel, isReq) => {
      const el = $(inputSel), st = $(starSel);
      if (el) el.required = isReq;
      if (st) {
        if (isReq) { st.className = "text-danger"; st.textContent = "*"; }
        else { st.className = "text-muted fw-normal"; st.textContent = "(ঐচ্ছিক)"; }
      }
    };

    if ($("#regDesignation")) $("#regDesignation").required = isFaculty;
    setFieldReq("#regSession", "#sessionReqStar", isStudent);
    setFieldReq("#regRoll", "#rollReqStar", isStudent);
    setFieldReq("#regBatch", "#batchReqStar", isStudent || isAlumni);
    setFieldReq("#regHall", "#hallReqStar", isStudent || isAlumni);

    const rollEl = $("#regRoll");
    if (rollEl) {
      rollEl.placeholder = isStudent ? "আপনার বর্তমান রোল নাম্বার লিখুন (আবশ্যক)" : "মনে থাকলে লিখুন (ঐচ্ছিক)";
    }

    const hintEl = $("#categoryHintText");
    if (hintEl) {
      if (isStudent) hintEl.textContent = "বর্তমান শিক্ষার্থী: সেশন, ব্যাচ, রোল নাম্বার ও হল বাধ্যতামূলক।";
      else if (isFaculty) hintEl.textContent = "শিক্ষক ও সম্মানিত সদস্য: শুধু আপনার পদবি (Designation) লিখুন।";
      else hintEl.textContent = "প্রাক্তন শিক্ষার্থী: ব্যাচ ও হল আবশ্যক; সেশন ও রোল নাম্বার ঐচ্ছিক।";
    }

    updateFormCompletionBar();
  }

  function renderFamilyInputs() {
    const hasSpouse = $("#regSpouseSelect")?.value === "1";
    const spouseWrap = $("#spouseNameWrapper"), spouseInp = $("#regSpouseName");
    if (spouseWrap && spouseInp) {
      spouseWrap.classList.toggle("d-none", !hasSpouse);
      spouseInp.required = hasSpouse;
      if (!hasSpouse) spouseInp.value = "";
    }
    const count = parseInt($("#regChildrenCount")?.value || "0", 10);
    const wrap = $("#childrenNamesContainer");
    if (!wrap) return;
    if (count === 0) { wrap.innerHTML = ""; return; }
    let html = `<div class="p-3 bg-light rounded border mt-1"><div class="fw-semibold small mb-2">সন্তানদের পূর্ণ নাম লিখুন (${toBnDigits(count)} জন):</div><div class="row g-2">`;
    for (let i = 1; i <= count; i++) {
      html += `<div class="col-md-6"><input type="text" name="children_names[]" class="form-control form-control-sm" maxlength="120" placeholder="সন্তান ${toBnDigits(i)} এর নাম" required></div>`;
    }
    html += `</div></div>`;
    wrap.innerHTML = html;
  }

  function selectPlanAndScroll(planId) {
    const catSelect = $("#regCategory");
    if (catSelect && FEES[planId]) {
      catSelect.value = planId;
      catSelect.classList.remove("category-highlight");
      void catSelect.offsetWidth;
      catSelect.classList.add("category-highlight");
      syncFacultyFieldRequirements();
      calculateFees();
    }
    safeScrollTo($("#registerSection"));
    setTimeout(() => $("#regFullName")?.focus({ preventScroll: true }), 550);
  }

  function renderManualPaymentDetails(method) {
    state.selectedMethod = method;
    if ($("#paymentMethodInput")) $("#paymentMethodInput").value = method;
    $$(".pay-method-tab").forEach((c) => c.classList.toggle("active", c.dataset.method === method));

    const info = PAYMENT_ACCOUNTS[method];
    const box = $("#manualAccountDetailsBox");
    if (!box || !info) return;

    $("#bkashReferenceBox")?.classList.toggle("d-none", method !== "bKash");

    const senderLbl = $("#senderNumberLabel");
    const senderInp = $("#regSenderNumber");
    if (senderLbl) {
      senderLbl.innerHTML = method === "Bank"
        ? `যে ব্যাংক অ্যাকাউন্ট থেকে টাকা পাঠিয়েছেন (Account Number) <span class="text-danger">*</span>`
        : `যে বিকাশ নাম্বার থেকে টাকা পাঠিয়েছেন (bKash Number) <span class="text-danger">*</span>`;
    }
    if (senderInp) {
      senderInp.placeholder = method === "Bank" ? "ব্যাংক অ্যাকাউন্ট নম্বর লিখুন" : "01XXXXXXXXX";
    }
    const trxLbl = $("#trxIdLabel");
    if (trxLbl) {
      trxLbl.innerHTML = method === "Bank"
        ? `ব্যাংক ডিপোজিট স্লিপ / রেফারেন্স নম্বর <span class="text-muted fw-normal">(ঐচ্ছিক — না জানলে খালি রাখুন)</span>`
        : `বিকাশ ট্রানজেকশন আইডি / TrxID <span class="text-muted fw-normal">(ঐচ্ছিক — না জানলে খালি রাখুন)</span>`;
    }
    if (method === "bKash" && $("#shopkeeperMerchantNum")) {
      $("#shopkeeperMerchantNum").textContent = info.number;
    }

    box.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <div>
          <div class="small fw-bold" style="color:#7f1d26;">${escapeHtml(info.title)}</div>
          <div class="fs-5 fw-bold font-en text-dark my-1">${escapeHtml(info.number)}</div>
          <div class="small text-secondary">${escapeHtml(info.type)}</div>
        </div>
        <button type="button" class="btn btn-sm btn-his-royal px-3" data-copy-text="${escapeHtml(info.number)}">
          <i class="bi bi-clipboard me-1"></i>কপি করুন
        </button>
      </div>
      <div class="small text-muted mt-2 pt-2 border-top">${escapeHtml(info.note)}</div>`;

    updateLiveBkashReferenceBadge();
  }

  function initPhoneNormalizer() {
    const phoneInput = $("#regMobile");
    if (!phoneInput) return;
    const handleNormalize = () => {
      const cleaned10 = sanitize10DigitInput(phoneInput.value);
      if (phoneInput.value !== cleaned10) phoneInput.value = cleaned10;
      updateLiveBkashReferenceBadge();
      updateFormCompletionBar();
    };
    phoneInput.addEventListener("input", handleNormalize);
    phoneInput.addEventListener("paste", (ev) => {
      const pasted = (ev.clipboardData || window.clipboardData)?.getData("text");
      if (pasted) {
        ev.preventDefault();
        phoneInput.value = sanitize10DigitInput(pasted);
        handleNormalize();
      }
    });
  }

  function bindDropzone(zoneEl, inputEl, onFileSelected) {
    if (!zoneEl || !inputEl) return;
    zoneEl.addEventListener("click", (e) => {
      if (!e.target.closest("#removeCvBtn")) inputEl.click();
    });
    ["dragenter", "dragover"].forEach((evt) => {
      zoneEl.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); zoneEl.classList.add("is-dragover"); });
    });
    ["dragleave", "drop"].forEach((evt) => {
      zoneEl.addEventListener(evt, (e) => { e.preventDefault(); e.stopPropagation(); zoneEl.classList.remove("is-dragover"); });
    });
    zoneEl.addEventListener("drop", (e) => {
      const files = e.dataTransfer?.files;
      if (files && files.length) {
        try {
          const dt = new DataTransfer();
          dt.items.add(files[0]);
          inputEl.files = dt.files;
        } catch {}
        onFileSelected(files[0]);
      }
    });
    inputEl.addEventListener("change", (e) => {
      if (e.target.files && e.target.files[0]) onFileSelected(e.target.files[0]);
    });
  }

  function initUploadPreviews() {
    const photoZone = $("#regPhotoDropzone"), photoInput = $("#regPhotoInput");
    bindDropzone(photoZone, photoInput, (f) => {
      if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
        showAlert("শুধুমাত্র JPG, PNG অথবা WebP ছবি দিন।", "danger"); photoInput.value = ""; return;
      }
      if (f.size > 5 * 1024 * 1024) {
        showAlert("ছবির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); photoInput.value = ""; return;
      }
      if (state.previewUrls.photo) URL.revokeObjectURL(state.previewUrls.photo);
      state.previewUrls.photo = URL.createObjectURL(f);
      state.droppedFiles.photo = f;
      $("#regPhotoPreview").src = state.previewUrls.photo;
      $("#regPhotoPreview").classList.remove("d-none");
      $("#regPhotoPlaceholder")?.classList.add("d-none");
      photoZone.classList.remove("is-invalid-upload");
      $("#regPhotoError")?.classList.add("d-none");
      state.photoSelected = true;
      updateFormCompletionBar();
    });

    const rcptZone = $("#regReceiptDropzone"), rcptInput = $("#regReceiptInput");
    bindDropzone(rcptZone, rcptInput, (f) => {
      if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(f.type)) {
        showAlert("শুধুমাত্র JPG, PNG, WebP অথবা PDF রিসিট দিন।", "danger"); rcptInput.value = ""; return;
      }
      if (f.size > 5 * 1024 * 1024) {
        showAlert("রিসিট সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); rcptInput.value = ""; return;
      }
      state.droppedFiles.receipt = f;
      state.receiptSelected = true;
      rcptZone.classList.remove("is-invalid-upload");
            const preview = $("#regReceiptPreviewWrap");
      if (preview) {
        preview.classList.remove("d-none");
        const rmBtn = `<button type="button" id="removeReceiptBtn" class="btn btn-sm btn-outline-danger py-0 px-2 ms-auto">মুছুন</button>`;
        if (f.type.startsWith("image/")) {
          if (state.previewUrls.receipt) URL.revokeObjectURL(state.previewUrls.receipt);
          state.previewUrls.receipt = URL.createObjectURL(f);
          preview.innerHTML = `<div class="d-flex align-items-center gap-2 p-2 bg-light rounded border"><img src="${state.previewUrls.receipt}" style="width:46px;height:46px;object-fit:cover;border-radius:5px;"><div class="small fw-semibold text-success text-truncate">${escapeHtml(f.name)}</div>${rmBtn}</div>`;
        } else {
          preview.innerHTML = `<div class="d-flex align-items-center gap-2 p-2 bg-light rounded border small fw-semibold text-success"><i class="bi bi-file-earmark-pdf-fill text-danger"></i><span class="text-truncate">${escapeHtml(f.name)}</span>${rmBtn}</div>`;
        }
        $("#removeReceiptBtn")?.addEventListener("click", () => {
          rcptInput.value = "";
          state.droppedFiles.receipt = null;
          state.receiptSelected = false;
          preview.classList.add("d-none");
          preview.innerHTML = "";
        });
      }
      updateFormCompletionBar();
    });

    const cvZone = $("#regCvDropzone"), cvInput = $("#regCvInput");
    bindDropzone(cvZone, cvInput, (f) => {
      if (f.size > 5 * 1024 * 1024) {
        showAlert("সিভির সাইজ সর্বোচ্চ ৫ MB হতে পারবে।", "danger"); cvInput.value = ""; return;
      }
      state.droppedFiles.cv = f;
      $("#regCvSelectedWrap")?.classList.remove("d-none");
      if ($("#regCvFileName")) $("#regCvFileName").textContent = `${f.name} (${Math.round(f.size / 1024)} KB)`;
    });
    $("#removeCvBtn")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (cvInput) cvInput.value = "";
      state.droppedFiles.cv = null;
      $("#regCvSelectedWrap")?.classList.add("d-none");
    });
  }

  async function handleRegistrationSubmit(e) {
    e.preventDefault();
    if (!state.isOpen) { enforceRegistrationClosedUI(); showAlert("নিবন্ধনের সময়সীমা শেষ হয়ে গেছে।", "danger"); return; }

    const form = e.target;
    const canonicalPhone = getCanonical11DigitPhone();
    if (!canonicalPhone) {
      showAlert("০ বাদ দিয়ে সঠিক ১০ ডিজিট বাংলাদেশি মোবাইল নাম্বার দিন (যেমন: 1712345678)।", "danger");
      safeScrollTo($("#regMobile")); $("#regMobile")?.focus(); return;
    }
    const photoFile = $("#regPhotoInput")?.files?.[0] || state.droppedFiles.photo;
    if (!state.photoSelected || !photoFile) {
      $("#regPhotoDropzone")?.classList.add("is-invalid-upload");
      $("#regPhotoError")?.classList.remove("d-none");
      showAlert("আপনার পাসপোর্ট ছবি আপলোড করা বাধ্যতামূলক।", "danger");
      safeScrollTo($("#regPhotoDropzone")); return;
    }
    const receiptFile = $("#regReceiptInput")?.files?.[0] || state.droppedFiles.receipt;
    if (!form.checkValidity()) {
      form.classList.add("was-validated");
      showAlert("অনুগ্রহ করে সকল আবশ্যক ঘর সঠিকভাবে পূরণ করুন।", "warning"); return;
    }

    if (!state.csrfToken) await syncWithServer(false);
    syncCsrfInputs();

    const submitBtn = $("#regSubmitBtn");
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>জমা হচ্ছে...`;

    try {
      const Demo = window.CUHistoryDemo;
      const db = Demo.loadDB();
      if (db.portal && db.portal.manual_closed) {
        enforceRegistrationClosedUI(db.portal.close_message || "");
        showAlert("অনলাইন নিবন্ধন বর্তমানে বন্ধ রয়েছে।", "danger");
        return;
      }

      const dupPhone = db.registrations.find((r) => r.phone === canonicalPhone);
      if (dupPhone) {
        showAlert(`এই মোবাইল নাম্বার (+88${canonicalPhone}) দিয়ে ইতিমধ্যে নিবন্ধন (${dupPhone.reg_id}) রয়েছে।`, "danger");
        return;
      }

      const rawTrx = ($("#regTrxId")?.value || "").trim();
      const normTrx = rawTrx ? Demo.normalizeTrx(rawTrx) : "";
      if (normTrx && normTrx.length < 5) {
        showAlert("TrxID লিখলে কমপক্ষে ৫ অক্ষর দিন অথবা ঘরটি খালি রাখুন।", "danger");
        return;
      }
      if (normTrx) {
        const dupTrx = db.registrations.find((r) => r.trx_id === normTrx || r.verified_csv_trx_id === normTrx);
        if (dupTrx) {
          showAlert(`এই TrxID (${normTrx}) ইতিমধ্যে ${dupTrx.reg_id} নিবন্ধনে ব্যবহৃত হয়েছে।`, "danger");
          return;
        }
      }

      const photoData = await Demo.compressImageToDataUrl(photoFile, 420, 0.74);
      const receiptData = receiptFile ? await Demo.compressImageToDataUrl(receiptFile, 820, 0.7) : "";
      const cvFile = $("#regCvInput")?.files?.[0] || state.droppedFiles.cv;
      const cvData = (cvFile && cvFile.size <= 512 * 1024) ? await Demo.compressImageToDataUrl(cvFile, 900, 0.7) : "";

      const feeInfo = calculateFees();
      const cat = $("#regCategory")?.value || "alumni";
      const isFaculty = cat === "faculty";
      const childrenNames = $$("input[name='children_names[]']").map((el) => el.value.trim()).filter(Boolean);
      const regId = "HIS60-27-" + String(Math.floor(100000 + Math.random() * 899999));
      const baseUrl = window.location.origin + window.location.pathname;
      const directUrl = `${baseUrl}?reg=${encodeURIComponent(regId)}`;

      const newRec = {
        id: db.nextId++,
        reg_id: regId,
        direct_url: directUrl,
        full_name: ($("#regFullName")?.value || "").trim(),
        phone: canonicalPhone,
        email: ($("#regEmail")?.value || "").trim(),
        category: cat,
        category_label: feeInfo.categoryLabel,
        designation: isFaculty ? ($("#regDesignation")?.value || "").trim() : "",
        department: "ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়",
        session_year: isFaculty ? "" : ($("#regSession")?.value || ""),
        batch: isFaculty ? "শিক্ষক ও সম্মানিত সদস্য" : ($("#regBatch")?.value || ""),
        roll_number: isFaculty ? "" : ($("#regRoll")?.value || "").trim(),
        hall: isFaculty ? "প্রযোজ্য নয়" : ($("#regHall")?.value || ""),
        blood_group: $("#regBlood")?.value || "O+",
        tshirt_size: $("#regTshirt")?.value || "L",
        occupation: ($("#regOccupation")?.value || "").trim() || (isFaculty ? ($("#regDesignation")?.value || "").trim() : ""),
        has_spouse: feeInfo.hasSpouse,
        spouse_name: feeInfo.hasSpouse ? ($("#regSpouseName")?.value || "").trim() : "",
        children_count: feeInfo.childrenCount,
        children_names: childrenNames,
        base_fee: feeInfo.baseFee,
        spouse_fee: feeInfo.spouseFee,
        children_fee: feeInfo.childrenFee,
        total_amount: feeInfo.total,
        payment_method: state.selectedMethod,
        sender_number: ($("#regSenderNumber")?.value || "").trim(),
        trx_id: normTrx,
        verified_csv_trx_id: "",
        photo_path: photoData,
        receipt_path: receiptData,
        cv_name: cvFile ? cvFile.name : "",
        cv_data: cvData,
        has_cv: Boolean(cvFile),
        status: "pending",
        verification_mode: "pending",
        admin_note: "",
        created_at: Demo.nowFormatted()
      };

      db.registrations.unshift(newRec);
      Demo.addAudit(db, {
        reg_id: regId, action_type: "SUBMITTED", old_status: "new", new_status: "pending",
        amount: newRec.total_amount, trx_id: normTrx || "NO-TRX", actor_name: newRec.full_name,
        details: `Method: ${newRec.payment_method}, Sender: ${newRec.sender_number}`
      });
      if (!Demo.saveDB(db)) {
        showAlert("ব্রাউজার স্টোরেজ পূর্ণ হয়ে গেছে। অ্যাডমিন প্যানেল থেকে ডেমো ডাটা রিসেট করুন।", "warning");
        return;
      }

      const st = Demo.getStats(db);
      updateAllCategoryCounters({
        total_registrations: st.total,
        alumni_count: st.alumni_count,
        student_count: st.student_count,
        faculty_count: st.faculty_count
      });
      showAlert(`অভিনন্দন! নিবন্ধন জমা হয়েছে (আইডি: ${regId})। এখন অ্যাডমিন প্যানেলে (admin/login.html) ঢুকে Approve করে অ্যাডমিট কার্ড টেস্ট করতে পারবেন।`, "success");
      renderParticipantPortal(newRec);

      form.reset();
      form.classList.remove("was-validated");
      syncCsrfInputs();
      state.photoSelected = false;
      state.receiptSelected = false;
      state.droppedFiles = { photo: null, receipt: null, cv: null };
      $("#regPhotoPreview")?.classList.add("d-none");
      $("#regPhotoPlaceholder")?.classList.remove("d-none");
      $("#regReceiptPreviewWrap")?.classList.add("d-none");
      $("#regCvSelectedWrap")?.classList.add("d-none");
      renderFamilyInputs();
      syncFacultyFieldRequirements();
      calculateFees();
      renderManualPaymentDetails("bKash");
      updateLiveBkashReferenceBadge();
      updateFormCompletionBar();
      safeScrollTo($("#alumniDashboardSection"));
    } catch {
      showAlert("সার্ভারে সংযোগ করা যাচ্ছে না। লাইভ PHP/MySQL সার্ভারে চালু আছে কিনা নিশ্চিত হয়ে আবার চেষ্টা করুন।", "danger");
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = `নিবন্ধন ও পেমেন্ট তথ্য জমা দিন <i class="bi bi-check-circle ms-1"></i>`;
    }
  }

  function renderQrCode(containerId, text, size = 84) {
    const el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = "";
    if (typeof window.QRCode !== "undefined") {
      new window.QRCode(el, { text, width: size, height: size, colorDark: "#0e2442", colorLight: "#ffffff", correctLevel: window.QRCode.CorrectLevel.M });
    }
  }

  function renderParticipantPortal(r) {
    if (!r) return;
    state.activeRecord = r;
    $("#alumniDashboardSection")?.classList.remove("d-none");

    const isApproved = r.status === "approved";
    const isRejected = r.status === "rejected";

    const statusBadgeHtml = isApproved
      ? `<span class="badge bg-success">APPROVED &amp; VERIFIED</span>`
      : isRejected
        ? `<span class="badge bg-danger">REJECTED</span>`
        : `<span class="badge bg-warning text-dark">PENDING PAYMENT VERIFICATION</span>`;

    const a4StampStyle = isApproved ? "background:#15803d;color:#fff;" : (isRejected ? "background:#dc2626;color:#fff;" : "background:#d97706;color:#fff;");
    const a4StampText  = isApproved ? "PAID & VERIFIED" : (isRejected ? "REJECTED" : "PENDING VERIFICATION");

    const displayTrx = r.trx_id || "রিসিট সংযুক্ত";
    const subIdentity = r.designation ? r.designation : `${r.session_year ? "সেশন: " + r.session_year + " • " : ""}${r.batch || r.category_label}`;
    $("#dashUserAvatar").src = r.photo_path || "assets/images/history-jubilee-logo.png";
    $("#dashUserName").textContent = r.full_name;
    $("#dashUserSub").textContent = `${subIdentity} • ${r.reg_id}`;
    $("#dashStatusBadgeWrap").innerHTML = statusBadgeHtml;
    $("#dashTrxBadge").textContent = `${r.payment_method} • ${displayTrx}`;
    const hasCv = Boolean(r.has_cv || r.cv_data);
    $("#dashCvActionsWrap")?.classList.toggle("d-none", !hasCv);
    if (hasCv && r.cv_data) {
      if ($("#btnViewMyCv")) $("#btnViewMyCv").href = r.cv_data;
      if ($("#btnDownloadMyCv")) { $("#btnDownloadMyCv").href = r.cv_data; $("#btnDownloadMyCv").download = r.cv_name || `CV_${r.reg_id}`; }
    }

    // Populate Instant Save-to-WhatsApp Confirmation Card
    const directUrl = r.direct_url || `${window.location.origin}${window.location.pathname}?reg=${encodeURIComponent(r.reg_id)}`;
    if ($("#waSaveRegId")) $("#waSaveRegId").textContent = r.reg_id;
    if ($("#btnCopyDirectLink")) $("#btnCopyDirectLink").dataset.copyText = directUrl;
    if ($("#btnSaveToWhatsApp")) {
      const waText = `ইতিহাস বিভাগ (চবি) ৬০তম হীরক জয়ন্তী ও পুনর্মিলনী নিবন্ধন তথ্য:\nনাম: ${r.full_name}\nরেজিস্ট্রেশন আইডি: ${r.reg_id}\nমোবাইল: +88${r.phone}\nমোট ফি: ৳${Number(r.total_amount || 0).toLocaleString("en-US")}\n\nঅ্যাডমিট কার্ড ডাউনলোড লিংক:\n${directUrl}`;
      $("#btnSaveToWhatsApp").href = `https://wa.me/?text=${encodeURIComponent(waText)}`;
    }

    $("#admitLockedNotice")?.classList.toggle("d-none", isApproved);
    $("#admitUnlockedWrap")?.classList.toggle("d-none", !isApproved);

    if (!isApproved && $("#admitLockedText")) {
      $("#admitLockedText").innerHTML = isRejected
        ? `দুঃখিত, আপনার পেমেন্ট যাচাইয়ে গৃহীত হয়নি। ${r.admin_note ? "কারণ: <strong>" + escapeHtml(r.admin_note) + "</strong>।" : ""} অনুগ্রহ করে কমিটির সাথে যোগাযোগ করুন।`
        : `আপনার নিবন্ধন (<strong>${escapeHtml(r.reg_id)}</strong>) ও পেমেন্ট তথ্য (<strong>${escapeHtml(r.payment_method)} • ${r.trx_id ? "TrxID: " + escapeHtml(r.trx_id) : "Sender: " + escapeHtml(r.sender_number)}</strong>) সংরক্ষিত হয়েছে। অ্যাডমিন পেমেন্ট যাচাই করে <strong>Approve</strong> করলেই আপনার অফিশিয়াল A4 অ্যাডমিট কার্ড এখানে আনলক হবে।`;
    }

    const totalPersons = 1 + (r.has_spouse ? 1 : 0) + Number(r.children_count || 0);
    const familyParts = [];
    if (r.has_spouse) familyParts.push(`স্পাউস: ${r.spouse_name || "১ জন"}`);
    if (r.children_count > 0) familyParts.push(`সন্তান (${toBnDigits(r.children_count)} জন): ${(r.children_names || []).join(", ")}`);
    const familySummary = familyParts.length ? familyParts.join(" | ") : "শুধু অংশগ্রহণকারী";
    const academicLine = r.designation ? `পদবি: <strong>${escapeHtml(r.designation)}</strong>` : (`${r.session_year ? "সেশন: <strong>" + escapeHtml(r.session_year) + "</strong> | " : ""}${escapeHtml(r.batch || r.category_label)}` + (r.roll_number ? ` | রোল: <strong>${escapeHtml(r.roll_number)}</strong>` : ""));
    const qrPayload = JSON.stringify({ id: r.reg_id, phone: r.phone, trx: r.trx_id, status: r.status });

    if (isApproved) {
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
                <div><div class="a4-doc-title">অফিশিয়াল অ্যাডমিট কার্ড (OFFICIAL ADMIT CARD)</div><div style="font-size:11.2px; color:#475569;">অনুষ্ঠান: ২৯ জানুয়ারি ২০২৭ • কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়</div></div>
                <div class="a4-status-stamp" style="${a4StampStyle}">${a4StampText}</div>
              </div>
              <div class="a4-profile-grid">
                <table class="a4-info-table">
                  <tr><td class="lbl">রেজিস্ট্রেশন আইডি</td><td class="val font-en" style="font-size:14px; color:#7f1d26; font-weight:800;">${escapeHtml(r.reg_id)}</td></tr>
                  <tr><td class="lbl">অংশগ্রহণকারীর নাম</td><td class="val">${escapeHtml(r.full_name)}</td></tr>
                  <tr><td class="lbl">সেশন, ব্যাচ ও রোল</td><td class="val">${academicLine}</td></tr>
                  <tr><td class="lbl">ক্যাটাগরি ও হল</td><td class="val">${escapeHtml(r.category_label)} | ${escapeHtml(r.hall || "প্রযোজ্য নয়")}</td></tr>
                  <tr><td class="lbl">পেশা / কর্মস্থল</td><td class="val">${escapeHtml(r.occupation || "সদস্য")}</td></tr>
                  <tr><td class="lbl">রেজিস্ট্রেশন ফোন</td><td class="val font-en">+88${escapeHtml(r.phone)}${r.email ? " | " + escapeHtml(r.email) : ""}</td></tr>
                  <tr><td class="lbl">রক্ত ও টি-শার্ট</td><td class="val"><span class="badge bg-danger me-2">${escapeHtml(r.blood_group)}</span> টি-শার্ট: <strong>${escapeHtml(r.tshirt_size)}</strong></td></tr>
                  <tr><td class="lbl">পরিবার (স্পাউস/সন্তান)</td><td class="val">${escapeHtml(familySummary)}</td></tr>
                </table>
                <div class="a4-media-col">
                  <div class="a4-photo-frame"><img src="${escapeHtml(r.photo_path)}" alt="Photo"><span class="a4-verified-seal">VERIFIED</span></div>
                  <div class="a4-qr-box"><div id="admitQrCodeMount"></div><div style="font-size:9px; font-weight:700; color:#0e2442; margin-top:3px;">SCAN TO VERIFY</div></div>
                </div>
              </div>
              <div class="a4-box-section">
                <div class="a4-box-title"><span>পেমেন্ট বিবরণ (${escapeHtml(r.payment_method)})</span><span class="font-en">${a4StampText}</span></div>
                <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:8px; font-size:11.6px;">
                  <div><span class="text-muted d-block" style="font-size:10px;">পেমেন্ট মেথড</span><strong>${escapeHtml(r.payment_method)}</strong></div>
                  <div><span class="text-muted d-block" style="font-size:10px;">Sender / Account</span><strong class="font-en">${escapeHtml(r.sender_number)}</strong></div>
                  <div><span class="text-muted d-block" style="font-size:10px;">TrxID / Ref</span><strong class="font-en text-primary">${escapeHtml(r.trx_id || "Verified")}</strong></div>
                  <div><span class="text-muted d-block" style="font-size:10px;">মোট পরিশোধিত</span><strong class="font-en">${formatBDT(r.total_amount)}</strong></div>
                </div>
              </div>
              <div class="a4-box-section">
                <div class="a4-box-title"><span>অনুষ্ঠানক্রম — ২৯ জানুয়ারি ২০২৭</span><span>সময়: ${escapeHtml(r.created_at)}</span></div>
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
              <div class="a4-footer-credit"><span>Department of History, University of Chittagong (1966–2026)</span><span>Developed by Rasel Kanti Rony</span></div>
            </div>
          </div>
        </div>`;
      renderQrCode("admitQrCodeMount", qrPayload, 84);
    } else {
      $("#a4AdmitSheet").innerHTML = "";
    }

    $("#a4ReceiptSheet").innerHTML = `
      <div class="a4-outer-frame">
        <div class="a4-inner-frame">
          <img src="assets/images/history-jubilee-logo.png" alt="" class="a4-watermark">
          <div class="a4-layer">
            <div class="a4-header">
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
              <div class="a4-header-center"><div class="a4-dept-bn">ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়</div><div class="a4-univ-en font-en">60TH DIAMOND JUBILEE &amp; REUNION (1966-2026)</div><div class="a4-event-ribbon">নিবন্ধন ও পেমেন্ট রিসিপ্ট</div></div>
              <img src="assets/images/history-jubilee-logo.png" alt="Logo" class="a4-header-logo">
            </div>
            <div class="a4-doc-banner"><div class="a4-doc-title font-en">INVOICE: INV-${escapeHtml(r.trx_id || r.reg_id)}</div><div class="a4-status-stamp" style="${a4StampStyle}">${a4StampText}</div></div>
            <div class="row g-3 mb-4 mt-1" style="font-size:13px;">
              <div class="col-7"><div class="p-3 border rounded bg-light"><div class="fw-bold text-primary mb-1">প্রদানকারীর তথ্য:</div><div class="fw-bold fs-6">${escapeHtml(r.full_name)}</div><div>আইডি: <strong class="font-en">${escapeHtml(r.reg_id)}</strong>${r.session_year ? ' | সেশন: <strong class="font-en">' + escapeHtml(r.session_year) + '</strong>' : ''}</div><div>রেজিস্ট্রেশন ফোন: <strong class="font-en">+88${escapeHtml(r.phone)}</strong></div></div></div>
              <div class="col-5"><div class="p-3 border rounded bg-light h-100"><div class="fw-bold text-primary mb-1">পেমেন্ট বিবরণ:</div><div>মেথড: <strong>${escapeHtml(r.payment_method)}</strong></div><div>Sender: <strong class="font-en">${escapeHtml(r.sender_number)}</strong></div><div>TrxID: <strong class="font-en text-danger">${escapeHtml(r.trx_id || "রিসিট সংযুক্ত")}</strong></div></div></div>
            </div>
            <table class="a4-info-table mb-4" style="font-size:13.4px;">
              <tr><td style="background:#0e2442;color:#fff;font-weight:700;">ক্রমিক</td><td style="background:#0e2442;color:#fff;font-weight:700;">বিবরণ</td><td style="background:#0e2442;color:#fff;font-weight:700;text-align:center;">সংখ্যা</td><td style="background:#0e2442;color:#fff;font-weight:700;text-align:right;">পরিমাণ</td></tr>
              <tr><td>০১</td><td>মূল নিবন্ধন ফি — ${escapeHtml(r.category_label)}</td><td style="text-align:center;">১</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.base_fee)}</td></tr>
              <tr><td>০২</td><td>স্পাউস ফি (${r.has_spouse ? escapeHtml(r.spouse_name) : "প্রযোজ্য নয়"})</td><td style="text-align:center;">${r.has_spouse ? "১" : "০"}</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.spouse_fee)}</td></tr>
              <tr><td>০৩</td><td>সন্তান ফি (${r.children_count > 0 ? escapeHtml((r.children_names || []).join(", ")) : "প্রযোজ্য নয়"})</td><td style="text-align:center;">${toBnDigits(r.children_count)}</td><td class="font-en" style="text-align:right;font-weight:700;">${formatBDT(r.children_fee)}</td></tr>
              <tr><td colspan="3" style="text-align:right;font-weight:800;background:#fef9c3;">সর্বমোট (Total)</td><td class="font-en" style="text-align:right;font-weight:800;font-size:16px;color:#15803d;background:#fef9c3;">${formatBDT(r.total_amount)}</td></tr>
            </table>
            <div class="d-flex align-items-center justify-content-between p-3 border rounded bg-light">
              <div style="font-size:12px;"><div class="fw-bold text-primary mb-1">জমার সময়: <span class="font-en">${escapeHtml(r.created_at)}</span></div><div>${isApproved ? "পেমেন্ট ভেরিফায়েড — আপনার অফিশিয়াল অ্যাডমিট কার্ড প্রস্তুত।" : "অ্যাডমিন পেমেন্ট যাচাই শেষে আপনার অফিশিয়াল অ্যাডমিট কার্ড আনলক হবে।"}</div></div>
              <div id="receiptQrCodeMount" class="p-1 bg-white border rounded"></div>
            </div>
          </div>
          <div class="a4-layer"><div class="a4-footer-credit"><span>Department of History, University of Chittagong</span><span>Developed by Rasel Kanti Rony</span></div></div>
        </div>
      </div>`;
    renderQrCode("receiptQrCodeMount", qrPayload, 76);
  }

  async function exportA4Pdf(sheetSelector, filename, triggerBtn) {
    const sourceEl = $(sheetSelector);
    if (!sourceEl || !sourceEl.innerHTML.trim()) return;
    const origText = triggerBtn ? triggerBtn.textContent : "";
    if (triggerBtn) {
      triggerBtn.disabled = true;
      triggerBtn.innerHTML = `<span class="spinner-border spinner-border-sm me-1"></span>PDF হচ্ছে...`;
    }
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
      const ratio = Math.min(210 / canvas.width, 297 / canvas.height);
      const renderW = canvas.width * ratio;
      const renderH = canvas.height * ratio;
      const offsetX = (210 - renderW) / 2;
      pdf.addImage(canvas.toDataURL("image/png", 1.0), "PNG", offsetX, 0, renderW, renderH, undefined, "FAST");
      pdf.save(filename);
      showAlert("A4 PDF ডাউনলোড সম্পন্ন হয়েছে।", "success");
    } catch { printA4Sheet(sheetSelector); } finally {
      wrapper.remove();
      if (triggerBtn) { triggerBtn.disabled = false; triggerBtn.textContent = origText; }
    }
  }

  function printA4Sheet(sheetSelector) {
    const sourceEl = $(sheetSelector);
    const mount = $("#printPortalMount");
    if (!sourceEl || !mount || !sourceEl.innerHTML.trim()) return;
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
      const btn = $("#lookupSubmitBtn");
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>খোঁজা হচ্ছে...`;
      }
      if (!state.csrfToken) await syncWithServer(false);
      syncCsrfInputs();
      try {
        const Demo = window.CUHistoryDemo;
        const db = Demo.loadDB();
        const phone = Demo.normalizePhone($("#lookupPhoneInput")?.value || "");
        const rawRef = ($("#lookupRefInput")?.value || "").trim();
        const refNorm = Demo.normalizeTrx(rawRef);
        const refDigits = Demo.digitsOnly(rawRef);

        if (!Demo.isValidBdPhone(phone) || (!refNorm && refDigits.length < 4)) {
          showAlert("সঠিক মোবাইল নাম্বার এবং Reg ID / TrxID অথবা Sender-এর শেষ ৪ ডিজিট দিন।", "danger");
          return;
        }

        const row = db.registrations.find((r) => {
          if (r.phone !== phone) return false;
          const dbReg = String(r.reg_id || "").toUpperCase();
          const dbTrx = String(r.trx_id || "").toUpperCase();
          const dbCsv = String(r.verified_csv_trx_id || "").toUpperCase();
          const dbSnd = Demo.digitsOnly(r.sender_number || "");
          if (refNorm && (refNorm === dbReg || (dbTrx && refNorm === dbTrx) || (dbCsv && refNorm === dbCsv))) return true;
          if (refDigits && dbSnd) {
            if (refDigits === dbSnd) return true;
            if (refDigits.length === 4 && dbSnd.endsWith(refDigits)) return true;
            if (refDigits.length >= 9 && dbSnd.slice(-9) === refDigits.slice(-9)) return true;
          }
          return false;
        });

        if (!row) {
          showAlert("এই মোবাইল নাম্বার ও রেফারেন্স/শেষ ৪ ডিজিট দিয়ে কোনো নিবন্ধন মেলেনি।", "danger");
          return;
        }
        bootstrap.Modal.getInstance($("#statusLookupModal"))?.hide();
        renderParticipantPortal(row);
        showAlert("আপনার নিবন্ধন তথ্য পাওয়া গেছে।", "success");
        safeScrollTo($("#alumniDashboardSection"));
      } catch {
        showAlert("তথ্য খোঁজায় সমস্যা হয়েছে।", "danger");
      } finally {
        if (btn) { btn.disabled = false; btn.textContent = "লগইন করুন ও অ্যাডমিট কার্ড দেখুন"; }
      }
    });
  }

  // Delegated UI Events
  document.addEventListener("click", (e) => {
    const planBtn = e.target.closest("[data-select-plan]");
    if (planBtn) { e.preventDefault(); selectPlanAndScroll(planBtn.dataset.selectPlan); return; }

    const anchorLink = e.target.closest('a[href^="#"]');
    if (anchorLink) {
      const targetSel = anchorLink.getAttribute("href");
      if (targetSel && targetSel.length > 1) {
        const targetEl = $(targetSel);
        if (targetEl) { e.preventDefault(); safeScrollTo(targetEl); return; }
      }
    }

    const payCard = e.target.closest(".pay-method-tab");
    if (payCard && payCard.dataset.method) { renderManualPaymentDetails(payCard.dataset.method); return; }

    const copyBtn = e.target.closest("[data-copy-text]");
    if (copyBtn) {
      const txt = copyBtn.dataset.copyText;
      navigator.clipboard.writeText(txt).then(() => showAlert(`নম্বর (${txt}) কপি হয়েছে।`, "success"))
        .catch(() => prompt("নম্বরটি কপি করুন:", txt));
      return;
    }

    const lbBtn = e.target.closest("[data-lightbox-src]");
    if (lbBtn) {
      $("#lightboxImg").src = lbBtn.dataset.lightboxSrc;
      $("#lightboxTitle").textContent = lbBtn.dataset.lightboxTitle || "ঐতিহ্য আর্কাইভ";
      $("#lightboxMeta").textContent = lbBtn.dataset.lightboxMeta || "";
      if ($("#lightboxDownloadBtn")) $("#lightboxDownloadBtn").href = lbBtn.dataset.lightboxDl || lbBtn.dataset.lightboxSrc;
      bootstrap.Modal.getOrCreateInstance($("#archiveLightboxModal")).show();
    }
  });

  document.addEventListener("DOMContentLoaded", () => {
    populateAcademicDropdowns();
    initCountdown();
    syncFacultyFieldRequirements();
    calculateFees();
    renderFamilyInputs();
    renderManualPaymentDetails("bKash");
    initPhoneNormalizer();
    initUploadPreviews();
    initArchiveUploader();
    initLookupModal();

    // Motion & Interactive Systems
    initScrollProgressAndNavbar();
    initScrollReveals();
    initMilestoneCounters();
    initNavbarScrollSpy();
    initHeroSpotlight();
    initSubtleTiltCards();

    // Single cached fetch on page load (zero background polling to protect shared subdomain hosting!)
    syncWithServer(true);

    // Direct Admit Card Link auto-open (`?reg=HIS60-27-XXXXXX`)
    try {
      const regParam = new URLSearchParams(window.location.search).get("reg");
      if (regParam && regParam.trim().length >= 5) {
        if ($("#lookupRefInput")) $("#lookupRefInput").value = regParam.trim().toUpperCase();
        setTimeout(() => {
          bootstrap.Modal.getOrCreateInstance($("#statusLookupModal")).show();
          $("#lookupPhoneInput")?.focus();
        }, 450);
      }
    } catch {}

    $("#btnParticipantLogout")?.addEventListener("click", async () => {
      // Static GitHub demo mode
      state.activeRecord = null;
      $("#alumniDashboardSection")?.classList.add("d-none");
      showAlert("পোর্টাল সেশন নিরাপদে বন্ধ করা হয়েছে।", "info");
      safeScrollTo($("#top"));
    });

    $("#regCategory")?.addEventListener("change", () => { syncFacultyFieldRequirements(); calculateFees(); });
    $("#regSpouseSelect")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });
    $("#regChildrenCount")?.addEventListener("change", () => { renderFamilyInputs(); calculateFees(); });
    $("#manualRegForm")?.addEventListener("input", updateFormCompletionBar);
    $("#manualRegForm")?.addEventListener("change", updateFormCompletionBar);
    $("#manualRegForm")?.addEventListener("submit", handleRegistrationSubmit);

    $("#btnDownloadAdmitPdf")?.addEventListener("click", (e) => exportA4Pdf("#a4AdmitSheet", `History60-AdmitCard-A4-${state.activeRecord?.reg_id || "CU"}.pdf`, e.currentTarget));
    $("#btnPrintAdmitA4")?.addEventListener("click", () => printA4Sheet("#a4AdmitSheet"));
    $("#btnDownloadReceiptPdf")?.addEventListener("click", (e) => exportA4Pdf("#a4ReceiptSheet", `History60-Receipt-A4-${state.activeRecord?.reg_id || "CU"}.pdf`, e.currentTarget));
    $("#btnPrintReceiptA4")?.addEventListener("click", () => printA4Sheet("#a4ReceiptSheet"));
  });
})();
