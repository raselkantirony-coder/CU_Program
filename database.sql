-- ============================================================================
-- Department of History, University of Chittagong
-- 60th Diamond Jubilee & Reunion (1966 - 2026) — Final Production Schema v4
-- PHP 8+ & MySQL (PDO) | bKash Merchant + UCB Bank + SMS Gateway + Admin Panel
-- Developed by: Rasel Kanti Rony (https://raselkantirony-coder.github.io/my-portfolio/)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `cu_history_jubilee`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `cu_history_jubilee`;

-- ----------------------------------------------------------------------------
-- 1. Admins Table (NO Public Sign-up — Backend / Database Provisioned Only)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admins` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('super_admin', 'admin') NOT NULL DEFAULT 'admin',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `last_login_at` DATETIME NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admins_email` (`email`),
  UNIQUE KEY `uq_admins_phone` (`phone`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Default Super Admin auto-seeded on first visit to admin/login.php (if empty):
--   Email:    admin@history60.cu.ac.bd
--   Phone:    01711000060
--   Password: Admin@2027

-- ----------------------------------------------------------------------------
-- 2. Event Registrations Table (Manual bKash Merchant & UCB Bank Payment)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `registrations` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `reg_id` VARCHAR(32) NOT NULL,
  `full_name_bn` VARCHAR(150) NOT NULL,
  `full_name_en` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(20) NOT NULL,
  `phone_verified` TINYINT(1) NOT NULL DEFAULT 1,
  `email` VARCHAR(160) NOT NULL,
  `category` ENUM('alumni', 'student', 'faculty') NOT NULL DEFAULT 'alumni',
  `batch` VARCHAR(60) NOT NULL,
  `hall` VARCHAR(120) NOT NULL,
  `blood_group` VARCHAR(10) NOT NULL DEFAULT 'O+',
  `tshirt_size` VARCHAR(10) NOT NULL DEFAULT 'L',
  `workplace` VARCHAR(200) NOT NULL,
  `occupation` VARCHAR(150) NULL DEFAULT NULL,
  `has_spouse` TINYINT(1) NOT NULL DEFAULT 0,
  `spouse_name` VARCHAR(150) NULL DEFAULT NULL,
  `children_count` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `children_names` TEXT NULL DEFAULT NULL,
  `base_fee` INT UNSIGNED NOT NULL DEFAULT 1000,
  `spouse_fee` INT UNSIGNED NOT NULL DEFAULT 0,
  `children_fee` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_amount` INT UNSIGNED NOT NULL DEFAULT 1000,
  `payment_method` ENUM('bKash', 'Bank') NOT NULL,
  `sender_number` VARCHAR(80) NOT NULL,
  `trx_id` VARCHAR(80) NOT NULL,
  `receipt_path` VARCHAR(255) NOT NULL,
  `photo_path` VARCHAR(255) NOT NULL,
  `cv_path` VARCHAR(255) NULL DEFAULT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `admin_note` VARCHAR(255) NULL DEFAULT NULL,
  `reviewed_by` INT UNSIGNED NULL DEFAULT NULL,
  `reviewed_at` DATETIME NULL DEFAULT NULL,
  `ip_address` VARCHAR(45) NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_reg_id` (`reg_id`),
  UNIQUE KEY `uq_trx_id` (`trx_id`),
  KEY `idx_phone` (`phone`),
  KEY `idx_status` (`status`),
  KEY `idx_payment_method` (`payment_method`),
  KEY `idx_created_at` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 3. SMS OTP Verifications Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `otp_verifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone` VARCHAR(20) NOT NULL,
  `otp_hash` VARCHAR(255) NOT NULL,
  `purpose` VARCHAR(40) NOT NULL DEFAULT 'registration',
  `attempts` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `verified_token` VARCHAR(64) NULL DEFAULT NULL,
  `expires_at` DATETIME NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_otp_phone_purpose` (`phone`, `purpose`),
  KEY `idx_otp_token` (`verified_token`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 4. SMS Delivery Logs Table (Audit Trail for OTP & Confirmation SMS)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `sms_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `phone` VARCHAR(20) NOT NULL,
  `purpose` VARCHAR(40) NOT NULL DEFAULT 'general',
  `provider` VARCHAR(40) NOT NULL DEFAULT 'demo',
  `message` TEXT NOT NULL,
  `status` ENUM('sent', 'demo', 'failed') NOT NULL DEFAULT 'demo',
  `gateway_response` TEXT NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sms_phone` (`phone`),
  KEY `idx_sms_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 5. Memory Wall Table ("১৯৬৬ থেকে ২০২৬ — আমাদের ৬০ বছরের গল্প")
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `memory_wall` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `author_name` VARCHAR(120) NOT NULL,
  `batch` VARCHAR(60) NOT NULL,
  `caption` VARCHAR(255) NOT NULL,
  `image_path` VARCHAR(255) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_memory_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ----------------------------------------------------------------------------
-- 6. Admin Login Brute-Force Protection Table
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS `login_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ip_address` VARCHAR(45) NOT NULL,
  `identifier` VARCHAR(160) NOT NULL,
  `attempted_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_ip_time` (`ip_address`, `attempted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
