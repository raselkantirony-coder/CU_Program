/**
 * CU History 60th Diamond Jubilee — GitHub Pages Interactive Demo Engine (v15)
 * Simulates the PHP + MySQL backend in browser localStorage for live client previews.
 * For production cPanel hosting, upload `cu-history-jubilee-live-v15.zip` (PHP/MySQL).
 */
(function (window) {
  "use strict";

  const STORAGE_KEY = "cu_history60_demo_db_v15";
  const SESSION_KEY = "cu_history60_demo_session_v15";

  const FEE_CONFIG = {
    alumni:  { label: "প্রাক্তন শিক্ষার্থী (Alumni)", amount: 1000 },
    student: { label: "বর্তমান শিক্ষার্থী (Current Students)", amount: 500 },
    faculty: { label: "শিক্ষক ও সম্মানিত সদস্য (Faculty)", amount: 1000 },
    spouseFee: 1000,
    childFee: 500
  };

  const PAYMENT_ACCOUNTS = {
    bKash: {
      title: "বিকাশ মার্চেন্ট পেমেন্ট (Make Payment)",
      number: "01755-625685",
      type: "অফিশিয়াল bKash Merchant — বিকাশ অ্যাপের Make Payment অপশন ব্যবহার করুন",
      note: "বিকাশ অ্যাপের Make Payment অপশন দিয়ে নিচের মার্চেন্ট নাম্বারে ফি পাঠান এবং Reference ঘরে আপনার রেজিস্ট্রেশন মোবাইল নাম্বারটি লিখুন। একই বিকাশ নাম্বার থেকে একাধিক সদস্যের আলাদা পেমেন্ট পাঠানো যাবে। রিসিটের ছবি আপলোড ঐচ্ছিক।"
    },
    Bank: {
      title: "United Commercial Bank PLC — OR Nizam Road Branch, Chattogram",
      number: "0582112000047257",
      type: "Account Name: CU HISTORY ALUMNI ASSOCIATION | Routing: 245155802 | SWIFT: UCBLBDDH",
      note: "যেকোনো শাখা বা ব্যাংক অ্যাপ (BEFTN / NPSB / RTGS) থেকে ফি জমা দিয়ে ব্যাংক অ্যাকাউন্ট নম্বর দিন। ডিপোজিট স্লিপ বা রিসিটের ছবি/PDF আপলোড ঐচ্ছিক।"
    }
  };

  function nowFormatted() {
    const d = new Date();
    return d.toLocaleString("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
  }

  function normalizePhone(raw) {
    let d = String(raw || "").replace(/\D/g, "");
    if (d.length === 13 && d.startsWith("880")) d = d.slice(2);
    else if (d.length === 10 && d.startsWith("1")) d = "0" + d;
    return d;
  }

  function isValidBdPhone(p) {
    return /^01[3-9]\d{8}$/.test(p);
  }

  function normalizeTrx(raw) {
    return String(raw || "").trim().toUpperCase().replace(/[^A-Z0-9\-_\/]/g, "").slice(0, 80);
  }

  function digitsOnly(raw) {
    return String(raw || "").replace(/\D/g, "").slice(0, 30);
  }

  function defaultSeedData() {
    return {
      nextId: 6,
      nextMemId: 2,
      admin: {
        name: "Chief Admin (History 60)",
        email: "admin@history60.cu.ac.bd",
        phone: "01755625685",
        password: "01755625685"
      },
      portal: {
        manual_closed: false,
        close_message: ""
      },
      registrations: [
        {
          id: 1,
          reg_id: "HIS60-27-100101",
          full_name: "মো. মাহবুবুর রহমান",
          phone: "01711223344",
          email: "mahbub.his@example.com",
          category: "alumni",
          category_label: FEE_CONFIG.alumni.label,
          designation: "",
          session_year: "1998-1999",
          batch: "৩৩তম ব্যাচ",
          roll_number: "981024",
          hall: "শাহজালাল হল",
          blood_group: "B+",
          tshirt_size: "L",
          occupation: "ব্যাংক কর্মকর্তা",
          has_spouse: true,
          spouse_name: "ফারহানা আক্তার",
          children_count: 1,
          children_names: ["তানভীর রহমান"],
          base_fee: 1000,
          spouse_fee: 1000,
          children_fee: 500,
          total_amount: 2500,
          payment_method: "bKash",
          sender_number: "01711223344",
          trx_id: "BKH9X4M2Q8",
          verified_csv_trx_id: "BKH9X4M2Q8",
          photo_path: "assets/images/history-jubilee-logo.png",
          receipt_path: "",
          cv_name: "",
          cv_data: "",
          status: "approved",
          verification_mode: "auto_csv",
          admin_note: "Auto-CSV Verified (Demo Sample)",
          created_at: "19 Dec 2026, 10:15 AM"
        },
        {
          id: 2,
          reg_id: "HIS60-27-100102",
          full_name: "ড. তৌহিদুল ইসলাম",
          phone: "01819001122",
          email: "dr.touhid@cu.ac.bd",
          category: "faculty",
          category_label: FEE_CONFIG.faculty.label,
          designation: "অধ্যাপক, ইতিহাস বিভাগ",
          session_year: "",
          batch: "শিক্ষক ও সম্মানিত সদস্য",
          roll_number: "",
          hall: "প্রযোজ্য নয়",
          blood_group: "O+",
          tshirt_size: "XL",
          occupation: "অধ্যাপক, ইতিহাস বিভাগ",
          has_spouse: false,
          spouse_name: "",
          children_count: 0,
          children_names: [],
          base_fee: 1000,
          spouse_fee: 0,
          children_fee: 0,
          total_amount: 1000,
          payment_method: "Bank",
          sender_number: "058211200009911",
          trx_id: "UCB20261219",
          verified_csv_trx_id: "",
          photo_path: "assets/images/history-jubilee-logo.png",
          receipt_path: "",
          cv_name: "",
          cv_data: "",
          status: "approved",
          verification_mode: "manual_trx",
          admin_note: "Bank Deposit Verified (Demo Sample)",
          created_at: "19 Dec 2026, 11:30 AM"
        },
        {
          id: 3,
          reg_id: "HIS60-27-100103",
          full_name: "সাদিয়া নওশীন",
          phone: "01912345678",
          email: "sadia.cu@example.com",
          category: "student",
          category_label: FEE_CONFIG.student.label,
          designation: "",
          session_year: "2022-2023",
          batch: "৫৭তম ব্যাচ",
          roll_number: "22104019",
          hall: "প্রীতিলতা হল",
          blood_group: "A+",
          tshirt_size: "M",
          occupation: "শিক্ষার্থী",
          has_spouse: false,
          spouse_name: "",
          children_count: 0,
          children_names: [],
          base_fee: 500,
          spouse_fee: 0,
          children_fee: 0,
          total_amount: 500,
          payment_method: "bKash",
          sender_number: "01912345678",
          trx_id: "",
          verified_csv_trx_id: "",
          photo_path: "assets/images/history-jubilee-logo.png",
          receipt_path: "",
          cv_name: "",
          cv_data: "",
          status: "pending",
          verification_mode: "pending",
          admin_note: "",
          created_at: "20 Dec 2026, 09:20 AM"
        },
        {
          id: 4,
          reg_id: "HIS60-27-100104",
          full_name: "কামরুল হাসান চৌধুরী",
          phone: "01611556677",
          email: "",
          category: "alumni",
          category_label: FEE_CONFIG.alumni.label,
          designation: "",
          session_year: "1985-1986",
          batch: "২০তম ব্যাচ",
          roll_number: "",
          hall: "আলাওল হল",
          blood_group: "O+",
          tshirt_size: "XL",
          occupation: "অবসরপ্রাপ্ত প্রধান শিক্ষক",
          has_spouse: false,
          spouse_name: "",
          children_count: 0,
          children_names: [],
          base_fee: 1000,
          spouse_fee: 0,
          children_fee: 0,
          total_amount: 1000,
          payment_method: "bKash",
          sender_number: "01755009988",
          trx_id: "BKH7P2L9W1",
          verified_csv_trx_id: "",
          photo_path: "assets/images/history-jubilee-logo.png",
          receipt_path: "",
          cv_name: "",
          cv_data: "",
          status: "pending",
          verification_mode: "pending",
          admin_note: "",
          created_at: "20 Dec 2026, 11:05 AM"
        }
      ],
      memories: [
        {
          id: 1,
          author_name: "ইতিহাস বিভাগ আর্কাইভ",
          batch: "৬০ বছর পূর্তি (১৯৬৬–২০২৬)",
          caption: "ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়ের ৬০তম হীরক জয়ন্তীর অফিশিয়াল মনোগ্রাম",
          image_path: "assets/images/history-jubilee-logo.png",
          status: "approved",
          created_at: "19 Dec 2026, 10:00 AM"
        }
      ],
      auditLogs: [
        {
          id: 1,
          reg_id: "HIS60-27-100101",
          action_type: "AUTO_CSV_APPROVE",
          old_status: "pending",
          new_status: "approved",
          amount: 2500,
          trx_id: "BKH9X4M2Q8",
          actor_name: "Chief Admin (History 60)",
          details: "Demo Seed Verified Record",
          created_at: "19 Dec 2026, 10:20 AM"
        },
        {
          id: 2,
          reg_id: "HIS60-27-100102",
          action_type: "MANUAL_APPROVE",
          old_status: "pending",
          new_status: "approved",
          amount: 1000,
          trx_id: "UCB20261219",
          actor_name: "Chief Admin (History 60)",
          details: "Demo Seed Bank Verified",
          created_at: "19 Dec 2026, 11:45 AM"
        }
      ]
    };
  }

  function loadDB() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.registrations)) return parsed;
      }
    } catch {}
    const seed = defaultSeedData();
    saveDB(seed);
    return seed;
  }

  function saveDB(db) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
      return true;
    } catch {
      return false;
    }
  }

  function resetDB() {
    const seed = defaultSeedData();
    saveDB(seed);
    return seed;
  }

  function addAudit(db, entry) {
    db.auditLogs = db.auditLogs || [];
    db.auditLogs.unshift({
      id: Date.now() + Math.floor(Math.random() * 100),
      reg_id: entry.reg_id || "",
      action_type: entry.action_type || "UPDATE",
      old_status: entry.old_status || "",
      new_status: entry.new_status || "",
      amount: Number(entry.amount || 0),
      trx_id: entry.trx_id || "NO-TRX",
      actor_name: entry.actor_name || "Admin",
      details: entry.details || "",
      created_at: nowFormatted()
    });
    if (db.auditLogs.length > 200) db.auditLogs = db.auditLogs.slice(0, 200);
  }

  function getStats(dbArg) {
    const db = dbArg || loadDB();
    let total = 0, approved = 0, pending = 0, rejected = 0;
    let alumni_count = 0, student_count = 0, faculty_count = 0;
    let verified_amount = 0, pending_amount = 0;

    db.registrations.forEach((r) => {
      if (r.status === "approved") {
        approved++;
        verified_amount += Number(r.total_amount || 0);
      } else if (r.status === "pending") {
        pending++;
        pending_amount += Number(r.total_amount || 0);
      } else if (r.status === "rejected") {
        rejected++;
      }
      if (r.status !== "rejected") {
        total++;
        if (r.category === "alumni") alumni_count++;
        else if (r.category === "student") student_count++;
        else if (r.category === "faculty") faculty_count++;
      }
    });

    return {
      total, approved, pending, rejected,
      alumni_count, student_count, faculty_count,
      verified_amount, pending_amount
    };
  }

  function compressImageToDataUrl(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      if (!file) return resolve("");
      if (!file.type.startsWith("image/")) {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ""));
        reader.onerror = () => reject(new Error("ফাইল পড়া যায়নি।"));
        reader.readAsDataURL(file);
        return;
      }
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        let w = img.width, h = img.height;
        if (w > maxDim || h > maxDim) {
          const ratio = Math.min(maxDim / w, maxDim / h);
          w = Math.max(1, Math.round(w * ratio));
          h = Math.max(1, Math.round(h * ratio));
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", quality || 0.72));
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("ছবিটি সঠিক নয়।"));
      };
      img.src = url;
    });
  }

  function getAdminSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  }

  function setAdminSession(obj) {
    const val = JSON.stringify(obj);
    try { sessionStorage.setItem(SESSION_KEY, val); } catch {}
    try { localStorage.setItem(SESSION_KEY, val); } catch {}
  }

  function clearAdminSession() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch {}
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  }

  window.CUHistoryDemo = {
    FEE_CONFIG,
    PAYMENT_ACCOUNTS,
    loadDB,
    saveDB,
    resetDB,
    addAudit,
    getStats,
    normalizePhone,
    isValidBdPhone,
    normalizeTrx,
    digitsOnly,
    nowFormatted,
    compressImageToDataUrl,
    getAdminSession,
    setAdminSession,
    clearAdminSession
  };
})(window);
