# ইতিহাস বিভাগ, চট্টগ্রাম বিশ্ববিদ্যালয় — ৬০তম হীরক জয়ন্তী ও পুনর্মিলনী (Final Handover v4)

**Developed by [Rasel Kanti Rony](https://raselkantirony-coder.github.io/my-portfolio/)**

---

## ১. দ্রুত সেটআপ গাইড (XAMPP / cPanel)
1. ZIP ফাইল এক্সট্র্যাক্ট করে `htdocs/cu-history/` অথবা cPanel-এর `public_html/`-এ রাখুন।
2. phpMyAdmin-এ `database.sql` ফাইলটি Import করুন (এতে `admins`, `registrations`, `otp_verifications`, `sms_logs`, `memory_wall`, `login_attempts` টেবিল তৈরি হবে)।
3. `includes/config.php` ওপেন করে নিচের ৪টি বিষয় আপডেট করুন:
   - **MySQL Credentials:** `DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`
   - **bKash Merchant Number:** `BKASH_MERCHANT_NUMBER` (বর্তমানে ডেমো `01700-000060` দেওয়া আছে; ক্লায়েন্ট আসল নাম্বার দিলে বদলে `BKASH_MERCHANT_IS_DEMO = false` করুন)
   - **UCB Bank Account:** `BANK_ACCOUNT_NUMBER` (`0582112000047257` — ক্লায়েন্টের মূল ইমেইল থেকে ডিজিটগুলো একবার মিলিয়ে নেবেন; Branch: OR Nizam Road Branch, Routing: `245155802`)
   - **SMS Gateway Live:** SMS প্যাক কিনে `SMS_PROVIDER` (`bulksmsbd` / `alphasms` / `greenweb` / `sslwireless`), `SMS_API_KEY`, `SMS_SENDER_ID` বসিয়ে `SMS_DEMO_MODE = false` করে দিন। (টেস্টিংয়ের জন্য বর্তমানে `SMS_DEMO_MODE = true` চালু আছে।)

## ২. অ্যাডমিন লগইন (কোনো পাবলিক সাইন-আপ নেই)
- URL: `admin/login.php`
- প্রথমবার ভিজিটেই ডিফল্ট Super Admin তৈরি হবে (যদি `admins` টেবিল খালি থাকে):
  - **Email:** `admin@history60.cu.ac.bd`
  - **Phone:** `01711000060`
  - **Password:** `Admin@2027`
- লগইন করার পর `অ্যাডমিন সেটিংস` ট্যাব থেকে পাসওয়ার্ড পরিবর্তন করে নেবেন।
