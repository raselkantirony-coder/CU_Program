/**
 * ============================================================================
 * CU60 Diamond Jubilee Portal — Centralized Configuration & API Gateway Hub
 * Developed by: Rasel Kanti Rony
 * Portfolio:    https://raselkantirony-coder.github.io/my-portfolio/
 * ============================================================================
 * HOW TO SWITCH TO LIVE PRODUCTION APIs:
 * 1. Set DEMO_MODE to false
 * 2. Update API_BASE_URL to your backend (Django / Laravel / Node.js)
 * 3. Configure SMS_GATEWAY & PAYMENT_GATEWAYS endpoints/keys on your server
 *    (Never expose secret keys in client JS; call your backend proxy routes).
 */

window.CU60_DEFAULT_CONFIG = {
  // Toggle true for GitHub Pages / Client Demo; false for Live Backend APIs
  DEMO_MODE: true,

  // Backend REST API Base URL (used when DEMO_MODE = false)
  API_BASE_URL: "https://api.cu60.cu.ac.bd/v1",

  // REST Endpoints (relative to API_BASE_URL)
  ENDPOINTS: {
    sendOtp: "/auth/otp/send",
    verifyOtp: "/auth/otp/verify",
    register: "/registration/submit",
    loginPassword: "/auth/login",
    loginOtp: "/auth/login-otp",
    resetPassword: "/auth/password-reset/mobile",
    updateProfile: "/alumni/profile/update",
    fetchAdmitCard: "/alumni/admit-card"
  },

  // SMS OTP Gateway Settings (Configure provider & backend relay endpoint)
  SMS_GATEWAY: {
    provider: "SSL_WIRELESS", // Options: SSL_WIRELESS | BULKSMSBD | GREENWEB | TWILIO | CUSTOM
    senderId: "CU60-JUBILEE",
    endpoint: "https://api.cu60.cu.ac.bd/v1/sms/send-otp",
    apiKeyPlaceholder: "SERVER_SIDE_SMS_API_KEY",
    otpLength: 6,
    otpExpirySeconds: 180
  },

  // Payment Gateways Configuration (bKash, Nagad, Rocket, SSLCommerz)
  PAYMENT_GATEWAYS: {
    bkash: {
      enabled: true,
      label: "bKash Payment",
      labelBn: "বিকাশ পেমেন্ট",
      mode: "sandbox", // sandbox | production
      merchantName: "University of Chittagong (CU60)",
      merchantNumber: "01711-000060",
      createPaymentUrl: "https://api.cu60.cu.ac.bd/v1/payment/bkash/create",
      executePaymentUrl: "https://api.cu60.cu.ac.bd/v1/payment/bkash/execute"
    },
    nagad: {
      enabled: true,
      label: "Nagad",
      labelBn: "নগদ পেমেন্ট",
      mode: "sandbox",
      merchantName: "University of Chittagong (CU60)",
      merchantNumber: "01811-000060",
      initUrl: "https://api.cu60.cu.ac.bd/v1/payment/nagad/init"
    },
    rocket: {
      enabled: true,
      label: "DBBL Rocket",
      labelBn: "রকেট পেমেন্ট",
      mode: "sandbox",
      merchantName: "University of Chittagong (CU60)",
      merchantNumber: "01711-0000609",
      initUrl: "https://api.cu60.cu.ac.bd/v1/payment/rocket/init"
    },
    sslcommerz: {
      enabled: true,
      label: "Cards / SSLCommerz",
      labelBn: "ভিসা / মাস্টারকার্ড",
      mode: "sandbox",
      merchantName: "University of Chittagong (CU60)",
      storeId: "cu60_univ_live",
      initUrl: "https://api.cu60.cu.ac.bd/v1/payment/sslcommerz/init"
    }
  },

  // Registration Fee Plans (BDT)
  FEES: {
    currency: "৳",
    alumni: {
      id: "alumni",
      titleBn: "প্রাক্তন শিক্ষার্থী (Alumni)",
      amount: 1500,
      badge: "সর্বাধিক জনপ্রিয়",
      perks: [
        "ডিজিটাল A4 অ্যাডমিট কার্ড ও QR পাস",
        "হীরক জয়ন্তী স্মারক কিট, টি-শার্ট ও ব্যাগ",
        "সকালের নাস্তা, দুপুরের খাবার ও স্ন্যাকস",
        "আনন্দ র‍্যালি ও মেগা সাংস্কৃতিক সন্ধ্যা এন্ট্রি"
      ]
    },
    student: {
      id: "student",
      titleBn: "বর্তমান শিক্ষার্থী (Current Student)",
      amount: 600,
      badge: "শিক্ষার্থী ছাড়",
      perks: [
        "ডিজিটাল A4 অ্যাডমিট কার্ড ও QR পাস",
        "হীরক জয়ন্তী অফিশিয়াল টি-শার্ট ও ক্যাপ",
        "সকালের নাস্তা ও দুপুরের খাবার কুপন",
        "কেন্দ্রীয় মাঠের কনসার্ট ও র‍্যালি পাস"
      ]
    },
    faculty: {
      id: "faculty",
      titleBn: "শিক্ষক ও কর্মকর্তা (Faculty / Staff)",
      amount: 1200,
      badge: "সম্মানিত সদস্য",
      perks: [
        "ভিআইপি A4 অ্যাডমিট কার্ড ও গেট পাস",
        "প্রিমিয়াম স্মারক ক্রেস্ট, কিট ও টি-শার্ট",
        "অতিথি আপ্যায়ন ও লাঞ্চ কুপন",
        "আলোচনা সভা ও সাংস্কৃতিক অনুষ্ঠান পাস"
      ]
    },
    guestPerPerson: 800,
    maxGuests: 4
  },

  // Event Details (Synced with Official CU60 Schedule)
  EVENT: {
    nameBn: "চট্টগ্রাম বিশ্ববিদ্যালয় — হীরক জয়ন্তী ২০২৬",
    nameEn: "University of Chittagong — Diamond Jubilee 2026",
    dateTextBn: "১৮ নভেম্বর ২০২৬ | শুভ উদ্বোধন: সকাল ১০:০০টা",
    venueBn: "কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়, হাটহাজারী, চট্টগ্রাম-৪৩৩১",
    email: "cu_60@cu.ac.bd",
    helpline: "+880 1711-000060",
    // Live countdown target (if date has passed in demo, auto-shifts +32 days so demo countdown stays live)
    countdownTargetISO: "2026-11-18T10:00:00+06:00",
    autoKeepDemoCountdownLive: true
  },

  // Developer Branding (Displayed in Top Ribbon & Footer)
  DEVELOPER: {
    name: "Rasel Kanti Rony",
    role: "Web Developer, Front-End & WordPress Specialist",
    portfolioUrl: "https://raselkantirony-coder.github.io/my-portfolio/"
  },

  // Official CU Departments
  DEPARTMENTS: [
    "কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং (CSE)",
    "ইলেকট্রিক্যাল অ্যান্ড ইলেকট্রনিক ইঞ্জিনিয়ারিং (EEE)",
    "বাংলা (Bangla)",
    "ইংরেজি (English)",
    "অর্থনীতি (Economics)",
    "আইন (Law)",
    "ব্যবসায় প্রশাসন (BBA / Management)",
    "অ্যাকাউন্টিং (Accounting)",
    "ফাইন্যান্স (Finance)",
    "মার্কেটিং (Marketing)",
    "পদার্থবিদ্যা (Physics)",
    "রসায়ন (Chemistry)",
    "গণিত (Mathematics)",
    "পরিসংখ্যান (Statistics)",
    "সমাজতত্ত্ব (Sociology)",
    "রাজনীতি বিজ্ঞান (Political Science)",
    "আন্তর্জাতিক সম্পর্ক (International Relations)",
    "লোকপ্রশাসন (Public Administration)",
    "যোগাযোগ ও সাংবাদিকতা (CAJ)",
    "ফার্মেসি (Pharmacy)",
    "জেনেটিক ইঞ্জিনিয়ারিং অ্যান্ড বায়োটেকনোলজি",
    "মেরিন সায়েন্সেস (Marine Sciences)",
    "বন ও পরিবেশ বিজ্ঞান (IFES)",
    "ইতিহাস (History)",
    "দর্শন (Philosophy)",
    "চারুকলা ইনস্টিটিউট (Institute of Fine Arts)"
  ],

  // Official CU Residential Halls
  HALLS: [
    "আলাওল হল",
    "এ. এফ. রহমান হল",
    "শাহজালাল হল",
    "সোহরাওয়ার্দী হল",
    "শাহ আমানত হল",
    "শহীদ আব্দুর রব হল",
    "মাস্টারদা সূর্য সেন হল",
    "শামসুন নাহার হল",
    "প্রীতিলতা হল",
    "দেশনেত্রী বেগম খালেদা জিয়া হল",
    "জননেত্রী শেখ হাসিনা হল",
    "বিজয় ২৪ হল / অতীশ দীপঙ্কর শ্রীজ্ঞান হল",
    "অনাবাসিক (Non-Resident)"
  ]
};

// Load runtime overrides from localStorage (if edited via API Config Modal)
window.CU60_CONFIG = (function loadConfig() {
  try {
    const saved = localStorage.getItem("cu60_runtime_config_v1");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...window.CU60_DEFAULT_CONFIG,
        ...parsed,
        SMS_GATEWAY: { ...window.CU60_DEFAULT_CONFIG.SMS_GATEWAY, ...(parsed.SMS_GATEWAY || {}) },
        PAYMENT_GATEWAYS: {
          ...window.CU60_DEFAULT_CONFIG.PAYMENT_GATEWAYS,
          ...(parsed.PAYMENT_GATEWAYS || {})
        }
      };
    }
  } catch (e) {
    console.warn("Config load fallback:", e);
  }
  return JSON.parse(JSON.stringify(window.CU60_DEFAULT_CONFIG));
})();
