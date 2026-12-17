/**
 * ============================================================================
 * CU60 API Service Layer — Swappable SMS OTP, Payment & Auth Gateways
 * Automatically routes to Demo Simulation OR Real Production REST Endpoints
 * based on window.CU60_CONFIG.DEMO_MODE
 * ============================================================================
 */

window.CU60ApiService = (function () {
  const STORAGE_USERS_KEY = "cu60_registered_alumni_v2";
  const SESSION_KEY = "cu60_active_session_v2";
  let pendingOtpMap = {};

  function getConfig() {
    return window.CU60_CONFIG;
  }

  function delay(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function normalizePhone(phone) {
    return String(phone || "").replace(/\D/g, "").slice(-11);
  }

  function generateRegId() {
    const rand = Math.floor(10000 + Math.random() * 90000);
    return `CU60-2026-${rand}`;
  }

  function generateTrxId(gateway) {
    const prefixMap = { bkash: "BKH", nagad: "NGD", rocket: "RKT", sslcommerz: "SSL" };
    const prefix = prefixMap[gateway] || "TXN";
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let code = "";
    for (let i = 0; i < 7; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return `${prefix}${code}`;
  }

  // Seed default demo alumni account so clients can test Login & A4 Admit Card in 1 click
  function getStoredUsers() {
    let users = [];
    try {
      users = JSON.parse(localStorage.getItem(STORAGE_USERS_KEY) || "[]");
    } catch (e) {
      users = [];
    }

    if (!users.some((u) => u.mobile === "01712345678")) {
      users.unshift({
        regId: "CU60-2026-60184",
        fullNameBn: "ড. তানভীর আহমেদ চৌধুরী",
        fullNameEn: "Dr. Tanvir Ahmed Chowdhury",
        mobile: "01712345678",
        email: "tanvir.cu@example.com",
        password: "123456",
        category: "alumni",
        categoryLabelBn: "প্রাক্তন শিক্ষার্থী (Alumni)",
        department: "কম্পিউটার সায়েন্স অ্যান্ড ইঞ্জিনিয়ারিং (CSE)",
        session: "2014-2015 (49th Batch)",
        hall: "শাহজালাল হল",
        bloodGroup: "O+",
        tshirtSize: "L",
        occupation: "Senior Software Architect",
        guestsCount: 1,
        guestNames: ["নুসরাত জাহান চৌধুরী"],
        photoDataUrl: "assets/images/demo/avatar-male-1.svg",
        feeBreakdown: { baseFee: 1500, guestFee: 800, totalAmount: 2300 },
        payment: {
          status: "PAID",
          gateway: "bkash",
          gatewayLabel: "bKash Payment",
          trxId: "BKH8M4K9Q2",
          walletNumber: "01712345678",
          paidAt: "2026-11-10 11:24 AM"
        },
        createdAt: "2026-11-10 11:20 AM"
      });
      localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
    }
    return users;
  }

  function saveStoredUsers(users) {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  }

  async function apiFetch(url, payload) {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(payload)
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(errText || `HTTP ${res.status}`);
    }
    return res.json();
  }

  // 1. Send SMS OTP
  async function sendOtp(mobile, purpose = "verification") {
    const cfg = getConfig();
    const cleanPhone = normalizePhone(mobile);
    if (!/^01[3-9]\d{8}$/.test(cleanPhone)) {
      throw new Error("সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 01712345678)");
    }

    if (!cfg.DEMO_MODE) {
      return apiFetch(cfg.SMS_GATEWAY.endpoint || (cfg.API_BASE_URL + cfg.ENDPOINTS.sendOtp), {
        mobile: cleanPhone,
        purpose,
        provider: cfg.SMS_GATEWAY.provider,
        senderId: cfg.SMS_GATEWAY.senderId
      });
    }

    await delay(650);
    const otp = String(Math.floor(100000 + Math.random() * 900000));
    pendingOtpMap[cleanPhone] = { otp, expiresAt: Date.now() + cfg.SMS_GATEWAY.otpExpirySeconds * 1000 };

    return {
      success: true,
      demoMode: true,
      mobile: cleanPhone,
      otp, // Returned only in DEMO_MODE for the interactive SMS Toast preview
      senderId: cfg.SMS_GATEWAY.senderId,
      message: `CU60 OTP: ${otp}. চট্টগ্রাম বিশ্ববিদ্যালয় হীরক জয়ন্তী ২০২৬ পোর্টালে আপনার যাচাইকরণ কোড।`
    };
  }

  // 2. Verify SMS OTP
  async function verifyOtp(mobile, enteredOtp) {
    const cfg = getConfig();
    const cleanPhone = normalizePhone(mobile);

    if (!cfg.DEMO_MODE) {
      return apiFetch(cfg.API_BASE_URL + cfg.ENDPOINTS.verifyOtp, {
        mobile: cleanPhone,
        otp: enteredOtp
      });
    }

    await delay(450);
    const rec = pendingOtpMap[cleanPhone];
    if (!rec) {
      throw new Error("প্রথমে OTP কোড পাঠান।");
    }
    if (Date.now() > rec.expiresAt) {
      throw new Error("OTP কোডের মেয়াদ শেষ হয়ে গেছে। আবার পাঠান।");
    }
    if (String(enteredOtp).trim() !== rec.otp) {
      throw new Error("ভুল OTP কোড দিয়েছেন! SMS পপআপ থেকে সঠিক ৬ ডিজিট কোড দিন।");
    }
    delete pendingOtpMap[cleanPhone];
    return { success: true, verified: true };
  }

  // 3. Process Payment Gateway (bKash / Nagad / Rocket / SSLCommerz)
  async function processPayment({ gateway, walletNumber, amount, regDraft }) {
    const cfg = getConfig();
    const gwCfg = cfg.PAYMENT_GATEWAYS[gateway];
    if (!gwCfg || !gwCfg.enabled) {
      throw new Error("নির্বাচিত পেমেন্ট গেটওয়েটি বর্তমানে সক্রিয় নয়।");
    }

    if (!cfg.DEMO_MODE) {
      const endpoint = gwCfg.createPaymentUrl || gwCfg.initUrl;
      return apiFetch(endpoint, {
        gateway,
        walletNumber,
        amount,
        merchantNumber: gwCfg.merchantNumber,
        applicantMobile: regDraft.mobile,
        applicantName: regDraft.fullNameEn
      });
    }

    await delay(1100);
    const now = new Date();
    const paidAt = now.toLocaleString("en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true
    });

    return {
      success: true,
      demoMode: true,
      payment: {
        status: "PAID",
        gateway,
        gatewayLabel: gwCfg.label,
        trxId: generateTrxId(gateway),
        walletNumber: walletNumber || regDraft.mobile,
        amount,
        paidAt
      }
    };
  }

  // 4. Complete Registration & Save User Record
  async function completeRegistration(userRecord) {
    const cfg = getConfig();
    if (!cfg.DEMO_MODE) {
      return apiFetch(cfg.API_BASE_URL + cfg.ENDPOINTS.register, userRecord);
    }

    await delay(400);
    const users = getStoredUsers();
    const cleanPhone = normalizePhone(userRecord.mobile);
    const finalRecord = {
      ...userRecord,
      mobile: cleanPhone,
      regId: userRecord.regId || generateRegId(),
      createdAt: new Date().toLocaleString("en-GB", {
        year: "numeric",
        month: "short",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true
      })
    };

    const idx = users.findIndex((u) => u.mobile === cleanPhone);
    if (idx >= 0) {
      users[idx] = finalRecord;
    } else {
      users.unshift(finalRecord);
    }
    saveStoredUsers(users);
    setActiveSession(finalRecord);
    return { success: true, user: finalRecord };
  }

  // 5. Login with Mobile + Password
  async function loginWithPassword(mobile, password) {
    const cfg = getConfig();
    const cleanPhone = normalizePhone(mobile);
    if (!cfg.DEMO_MODE) {
      return apiFetch(cfg.API_BASE_URL + cfg.ENDPOINTS.loginPassword, { mobile: cleanPhone, password });
    }

    await delay(500);
    const users = getStoredUsers();
    const found = users.find((u) => u.mobile === cleanPhone);
    if (!found) {
      throw new Error("এই মোবাইল নম্বরে কোনো নিবন্ধন পাওয়া যায়নি। নতুন রেজিস্ট্রেশন করুন অথবা ডেমো নম্বর 01712345678 ব্যবহার করুন।");
    }
    if (found.password !== password) {
      throw new Error("পাসওয়ার্ডটি সঠিক নয়! (ডেমো পাসওয়ার্ড: 123456) অথবা মোবাইল OTP দিয়ে লগইন করুন।");
    }
    setActiveSession(found);
    return { success: true, user: found };
  }

  // 6. Login via Verified OTP
  async function loginWithOtp(mobile, otp) {
    await verifyOtp(mobile, otp);
    const cleanPhone = normalizePhone(mobile);
    const users = getStoredUsers();
    const found = users.find((u) => u.mobile === cleanPhone);
    if (!found) {
      throw new Error("OTP যাচাই হয়েছে, তবে এই নম্বরে কোনো রেজিস্ট্রেশন নেই। অনুগ্রহ করে রেজিস্ট্রেশন সম্পন্ন করুন।");
    }
    setActiveSession(found);
    return { success: true, user: found };
  }

  // 7. Reset Password via Mobile OTP
  async function resetPasswordByMobile(mobile, otp, newPassword) {
    const cfg = getConfig();
    const cleanPhone = normalizePhone(mobile);
    await verifyOtp(cleanPhone, otp);

    if (!cfg.DEMO_MODE) {
      return apiFetch(cfg.API_BASE_URL + cfg.ENDPOINTS.resetPassword, {
        mobile: cleanPhone,
        newPassword
      });
    }

    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.mobile === cleanPhone);
    if (idx < 0) {
      throw new Error("এই মোবাইল নম্বরে কোনো অ্যাকাউন্ট পাওয়া যায়নি।");
    }
    users[idx].password = newPassword;
    saveStoredUsers(users);
    return { success: true };
  }

  // 8. Update Logged-in Alumni Profile & Photo
  async function updateUserProfile(updatedFields) {
    const cfg = getConfig();
    const current = getActiveSession();
    if (!current) throw new Error("অনুগ্রহ করে আগে লগইন করুন।");

    const merged = { ...current, ...updatedFields };
    if (!cfg.DEMO_MODE) {
      await apiFetch(cfg.API_BASE_URL + cfg.ENDPOINTS.updateProfile, merged);
    } else {
      await delay(350);
    }

    const users = getStoredUsers();
    const idx = users.findIndex((u) => u.mobile === merged.mobile);
    if (idx >= 0) {
      users[idx] = merged;
      saveStoredUsers(users);
    }
    setActiveSession(merged);
    return { success: true, user: merged };
  }

  function setActiveSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
  }

  function getActiveSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function logout() {
    localStorage.removeItem(SESSION_KEY);
  }

  return {
    sendOtp,
    verifyOtp,
    processPayment,
    completeRegistration,
    loginWithPassword,
    loginWithOtp,
    resetPasswordByMobile,
    updateUserProfile,
    getActiveSession,
    logout,
    getStoredUsers,
    normalizePhone
  };
})();
