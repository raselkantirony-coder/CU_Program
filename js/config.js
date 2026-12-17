/**
 * ============================================================================
 * Department of History, University of Chittagong — 60th Diamond Jubilee & Reunion
 * Centralized Configuration, Fees, API Gateways & GitHub Direct CMS Settings
 * Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
 * ============================================================================
 */

window.CUHIS_DEFAULT_CONFIG = {
  DEMO_MODE: true,
  API_BASE_URL: "https://api.history60.cu.ac.bd/v1",

  ENDPOINTS: {
    sendOtp: "/auth/otp/send",
    verifyOtp: "/auth/otp/verify",
    register: "/registration/submit",
    loginPassword: "/auth/login",
    loginOtp: "/auth/login-otp",
    resetPassword: "/auth/password-reset/mobile",
    updateProfile: "/alumni/profile/update"
  },

  SMS_GATEWAY: {
    provider: "SSL_WIRELESS",
    senderId: "CU-HISTORY60",
    endpoint: "https://api.history60.cu.ac.bd/v1/sms/send-otp",
    otpLength: 6,
    otpExpirySeconds: 180
  },

  PAYMENT_GATEWAYS: {
    bkash: {
      enabled: true,
      label: "bKash Payment",
      labelBn: "বিকাশ পেমেন্ট",
      mode: "sandbox",
      merchantName: "Dept. of History, CU (60th Jubilee)",
      merchantNumber: "01711-000060",
      createPaymentUrl: "https://api.history60.cu.ac.bd/v1/payment/bkash/create"
    },
    nagad: {
      enabled: true,
      label: "Nagad",
      labelBn: "নগদ পেমেন্ট",
      mode: "sandbox",
      merchantName: "Dept. of History, CU (60th Jubilee)",
      merchantNumber: "01811-000060",
      initUrl: "https://api.history60.cu.ac.bd/v1/payment/nagad/init"
    },
    rocket: {
      enabled: true,
      label: "DBBL Rocket",
      labelBn: "রকেট পেমেন্ট",
      mode: "sandbox",
      merchantName: "Dept. of History, CU (60th Jubilee)",
      merchantNumber: "01711-0000609",
      initUrl: "https://api.history60.cu.ac.bd/v1/payment/rocket/init"
    },
    sslcommerz: {
      enabled: true,
      label: "Cards / SSLCommerz",
      labelBn: "ভিসা / মাস্টারকার্ড",
      mode: "sandbox",
      merchantName: "Dept. of History, CU (60th Jubilee)",
      storeId: "cuhistory60_live",
      initUrl: "https://api.history60.cu.ac.bd/v1/payment/sslcommerz/init"
    }
  },

  // GitHub Direct Save CMS Configuration (Token is stored ONLY in browser localStorage, never hardcoded)
  GITHUB_CMS: {
    owner: "raselkantirony-coder",
    repo: "cu-history-diamond-jubilee",
    branch: "main",
    filePath: "data/site-content.json"
  },

  // Exact Client-Approved Registration Fees (BDT)
  FEES: {
    currency: "৳",
    alumni: { id: "alumni", titleBn: "প্রাক্তন শিক্ষার্থী (Alumni)", amount: 1000 },
    student: { id: "student", titleBn: "বর্তমান শিক্ষার্থী (Student)", amount: 500 },
    faculty: { id: "faculty", titleBn: "শিক্ষক ও কর্মকর্তা (Faculty)", amount: 1000 },
    spouseFee: 1000,
    childFee: 500,
    maxChildren: 5
  },

  FIXED_DEPARTMENT: "ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয়",
  TOTAL_BATCHES: 63,
  MEMORY_WALL_MAX_PHOTOS: 10,

  EVENT: {
    nameBn: "ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — ৬০তম হীরক জয়ন্তী ও পুনর্মিলনী",
    nameEn: "Department of History, University of Chittagong — 60th Diamond Jubilee & Reunion",
    years: "1966 - 2026",
    dateTextBn: "১৮ নভেম্বর ২০২৬ | শুভ উদ্বোধন: সকাল ১০:০০টা",
    venueBn: "কেন্দ্রীয় খেলার মাঠ, চট্টগ্রাম বিশ্ববিদ্যালয়, হাটহাজারী, চট্টগ্রাম-৪৩৩১",
    email: "history60@cu.ac.bd",
    helpline: "+880 1711-000060",
    countdownTargetISO: "2026-11-18T10:00:00+06:00",
    autoKeepDemoCountdownLive: true
  },

  DEVELOPER: {
    name: "Rasel Kanti Rony",
    role: "Web Developer, Front-End & WordPress Specialist",
    portfolioUrl: "https://raselkantirony-coder.github.io/my-portfolio/"
  },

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
    "অতীশ দীপঙ্কর শ্রীজ্ঞান হল",
    "অনাবাসিক (Non-Resident)"
  ]
};

window.CUHIS_CONFIG = (function loadConfig() {
  try {
    const saved = localStorage.getItem("cuhis_runtime_config_v2");
    if (saved) {
      const parsed = JSON.parse(saved);
      return {
        ...window.CUHIS_DEFAULT_CONFIG,
        ...parsed,
        SMS_GATEWAY: { ...window.CUHIS_DEFAULT_CONFIG.SMS_GATEWAY, ...(parsed.SMS_GATEWAY || {}) },
        PAYMENT_GATEWAYS: { ...window.CUHIS_DEFAULT_CONFIG.PAYMENT_GATEWAYS, ...(parsed.PAYMENT_GATEWAYS || {}) },
        GITHUB_CMS: { ...window.CUHIS_DEFAULT_CONFIG.GITHUB_CMS, ...(parsed.GITHUB_CMS || {}) }
      };
    }
  } catch (e) {
    console.warn("Config fallback:", e);
  }
  return JSON.parse(JSON.stringify(window.CUHIS_DEFAULT_CONFIG));
})();
