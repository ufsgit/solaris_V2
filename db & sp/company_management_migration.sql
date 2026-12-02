-- ============================================================================
-- Company Management Tables & Stored Procedures (solarisv2)
-- Covers:
--   1. Multiple Company Registration & Management (existing `companies` table)
--   2. Company Settings & Configurations (`company_settings`)
--   3. GST Configuration (`company_gst_configs`)
--   4. Financial Year Configuration (`company_financial_years`)
-- ============================================================================

-- 1. Company Settings & Configurations
CREATE TABLE IF NOT EXISTS `company_settings` (
  `setting_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `currency_code` varchar(10) NOT NULL DEFAULT 'INR',
  `currency_symbol` varchar(10) NOT NULL DEFAULT '₹',
  `timezone` varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
  `date_format` varchar(20) NOT NULL DEFAULT 'DD/MM/YYYY',
  `decimal_places` tinyint NOT NULL DEFAULT 2,
  `invoice_prefix` varchar(20) DEFAULT 'INV-',
  `lead_prefix` varchar(20) DEFAULT 'LD-',
  `default_country_code` varchar(10) DEFAULT '+91',
  `auto_assign_leads` tinyint(1) NOT NULL DEFAULT 0,
  `enable_followup_reminders` tinyint(1) NOT NULL DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `uq_company_settings_company_id` (`company_id`),
  CONSTRAINT `fk_company_settings_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. GST Configuration
CREATE TABLE IF NOT EXISTS `company_gst_configs` (
  `gst_config_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `gst_enabled` tinyint(1) NOT NULL DEFAULT 1,
  `gstin` varchar(20) DEFAULT NULL,
  `gst_type` enum('Regular','Composition','Unregistered','SEZ') NOT NULL DEFAULT 'Regular',
  `state_name` varchar(100) DEFAULT NULL,
  `state_code` varchar(10) DEFAULT NULL,
  `default_cgst_rate` decimal(5,2) NOT NULL DEFAULT 9.00,
  `default_sgst_rate` decimal(5,2) NOT NULL DEFAULT 9.00,
  `default_igst_rate` decimal(5,2) NOT NULL DEFAULT 18.00,
  `hsn_sac_default` varchar(20) DEFAULT NULL,
  `reverse_charge_applicable` tinyint(1) NOT NULL DEFAULT 0,
  `e_invoice_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`gst_config_id`),
  UNIQUE KEY `uq_company_gst_company_id` (`company_id`),
  CONSTRAINT `fk_company_gst_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. Financial Year Configuration
CREATE TABLE IF NOT EXISTS `company_financial_years` (
  `fy_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `fy_name` varchar(50) NOT NULL,
  `fy_code` varchar(20) DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_current` tinyint(1) NOT NULL DEFAULT 0,
  `is_locked` tinyint(1) NOT NULL DEFAULT 0,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `is_deleted` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`fy_id`),
  KEY `idx_company_fy_company_id` (`company_id`),
  CONSTRAINT `fk_company_fy_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- ============================================================================
-- Stored Procedures
-- ============================================================================
DELIMITER $$

DROP PROCEDURE IF EXISTS `sp_get_companies`$$
DROP PROCEDURE IF EXISTS `sp_get_company_by_id`$$
DROP PROCEDURE IF EXISTS `company_sp_get_companies`$$
DROP PROCEDURE IF EXISTS `company_sp_get_by_id`$$
DROP PROCEDURE IF EXISTS `company_sp_get`$$
CREATE PROCEDURE `company_sp_get`(
  IN p_company_id INT,
  IN p_search VARCHAR(150),
  IN p_status VARCHAR(20)
)
BEGIN
  IF p_company_id IS NOT NULL AND p_company_id > 0 THEN
    -- 1. Company profile
    SELECT
      c.company_id,
      c.company_name,
      c.company_code,
      c.legal_name,
      c.email,
      c.phone,
      c.address,
      c.gst_number,
      c.logo,
      c.is_active,
      c.created_at,
      c.updated_at
    FROM companies c
    WHERE c.company_id = p_company_id AND c.is_deleted = 0;

    -- 2. Company settings
    SELECT * FROM company_settings WHERE company_id = p_company_id;

    -- 3. GST configuration
    SELECT * FROM company_gst_configs WHERE company_id = p_company_id;

    -- 4. Financial years
    SELECT *
    FROM company_financial_years
    WHERE company_id = p_company_id AND is_deleted = 0
    ORDER BY is_current DESC, start_date DESC;
  ELSE
    -- Fast company list with pre-aggregated financial year summary
    SELECT
      c.company_id,
      c.company_name,
      c.company_code,
      c.legal_name,
      c.email,
      c.phone,
      c.address,
      COALESCE(NULLIF(g.gstin, ''), c.gst_number) AS gst_number,
      c.logo,
      c.is_active,
      c.created_at,
      c.updated_at,
      COALESCE(s.currency_code, 'INR') AS currency_code,
      COALESCE(s.currency_symbol, '₹') AS currency_symbol,
      COALESCE(s.timezone, 'Asia/Kolkata') AS timezone,
      COALESCE(g.gst_enabled, IF(c.gst_number IS NOT NULL AND c.gst_number <> '', 1, 0)) AS gst_enabled,
      COALESCE(g.gst_type, 'Regular') AS gst_type,
      fy.current_fy_name,
      COALESCE(fy.fy_count, 0) AS fy_count
    FROM companies c
    LEFT JOIN company_settings s ON s.company_id = c.company_id
    LEFT JOIN company_gst_configs g ON g.company_id = c.company_id
    LEFT JOIN (
      SELECT
        company_id,
        MAX(CASE WHEN is_current = 1 THEN fy_name END) AS current_fy_name,
        COUNT(*) AS fy_count
      FROM company_financial_years
      WHERE is_deleted = 0
      GROUP BY company_id
    ) fy ON fy.company_id = c.company_id
    WHERE c.is_deleted = 0
      AND (
        p_search IS NULL OR p_search = '' OR
        c.company_name LIKE CONCAT('%', p_search, '%') OR
        c.company_code LIKE CONCAT('%', p_search, '%') OR
        c.legal_name LIKE CONCAT('%', p_search, '%') OR
        c.email LIKE CONCAT('%', p_search, '%') OR
        c.gst_number LIKE CONCAT('%', p_search, '%')
      )
      AND (
        p_status IS NULL OR p_status = '' OR p_status = 'all' OR
        (p_status = 'active' AND c.is_active = 1) OR
        (p_status = 'inactive' AND c.is_active = 0)
      )
    ORDER BY c.company_id DESC;
  END IF;
END$$

DROP PROCEDURE IF EXISTS `sp_upsert_company`$$
DROP PROCEDURE IF EXISTS `sp_delete_company`$$
DROP PROCEDURE IF EXISTS `company_insertdelete`$$
DROP PROCEDURE IF EXISTS `company_sp_insertdelete`$$
CREATE PROCEDURE `company_sp_insertdelete`(
  IN p_action VARCHAR(10),
  IN p_company_id INT,
  IN p_company_name VARCHAR(150),
  IN p_company_code VARCHAR(50),
  IN p_legal_name VARCHAR(200),
  IN p_email VARCHAR(150),
  IN p_phone VARCHAR(20),
  IN p_address TEXT,
  IN p_gst_number VARCHAR(20),
  IN p_logo VARCHAR(255),
  IN p_is_active TINYINT(1)
)
BEGIN
  DECLARE v_company_id INT DEFAULT 0;
  DECLARE v_affected INT DEFAULT 0;

  IF UPPER(TRIM(COALESCE(p_action, ''))) = 'DELETE' THEN
    UPDATE companies
    SET is_deleted = 1, is_active = 0
    WHERE company_id = p_company_id AND is_deleted = 0;

    SET v_affected = ROW_COUNT();
    SELECT p_company_id AS company_id, v_affected AS affected_rows;
  ELSEIF p_company_id IS NULL OR p_company_id = 0 THEN
    INSERT INTO companies (
      company_name, company_code, legal_name, email, phone, address, gst_number, logo, is_active
    ) VALUES (
      p_company_name, UPPER(TRIM(p_company_code)), p_legal_name, p_email, p_phone, p_address, p_gst_number, p_logo, COALESCE(p_is_active, 1)
    );
    SET v_company_id = LAST_INSERT_ID();
    SET v_affected = ROW_COUNT();

    -- Seed default settings & GST row for the newly registered company
    INSERT IGNORE INTO company_settings (company_id) VALUES (v_company_id);
    INSERT IGNORE INTO company_gst_configs (company_id, gstin, gst_enabled)
    VALUES (v_company_id, p_gst_number, IF(p_gst_number IS NOT NULL AND p_gst_number <> '', 1, 0));

    SELECT v_company_id AS company_id, v_affected AS affected_rows;
  ELSE
    UPDATE companies
    SET
      company_name = p_company_name,
      company_code = UPPER(TRIM(p_company_code)),
      legal_name = p_legal_name,
      email = p_email,
      phone = p_phone,
      address = p_address,
      gst_number = p_gst_number,
      logo = p_logo,
      is_active = COALESCE(p_is_active, 1)
    WHERE company_id = p_company_id AND is_deleted = 0;

    SET v_affected = ROW_COUNT();
    SELECT p_company_id AS company_id, v_affected AS affected_rows;
  END IF;
END$$

DROP PROCEDURE IF EXISTS `sp_upsert_company_settings`$$
DROP PROCEDURE IF EXISTS `company_sp_upsert_settings`$$
CREATE PROCEDURE `company_sp_upsert_settings`(
  IN p_company_id INT,
  IN p_currency_code VARCHAR(10),
  IN p_currency_symbol VARCHAR(10),
  IN p_timezone VARCHAR(64),
  IN p_date_format VARCHAR(20),
  IN p_decimal_places TINYINT,
  IN p_invoice_prefix VARCHAR(20),
  IN p_lead_prefix VARCHAR(20),
  IN p_default_country_code VARCHAR(10),
  IN p_auto_assign_leads TINYINT(1),
  IN p_enable_followup_reminders TINYINT(1)
)
BEGIN
  INSERT INTO company_settings (
    company_id, currency_code, currency_symbol, timezone, date_format,
    decimal_places, invoice_prefix, lead_prefix, default_country_code,
    auto_assign_leads, enable_followup_reminders
  ) VALUES (
    p_company_id, p_currency_code, p_currency_symbol, p_timezone, p_date_format,
    p_decimal_places, p_invoice_prefix, p_lead_prefix, p_default_country_code,
    p_auto_assign_leads, p_enable_followup_reminders
  )
  ON DUPLICATE KEY UPDATE
    currency_code = VALUES(currency_code),
    currency_symbol = VALUES(currency_symbol),
    timezone = VALUES(timezone),
    date_format = VALUES(date_format),
    decimal_places = VALUES(decimal_places),
    invoice_prefix = VALUES(invoice_prefix),
    lead_prefix = VALUES(lead_prefix),
    default_country_code = VALUES(default_country_code),
    auto_assign_leads = VALUES(auto_assign_leads),
    enable_followup_reminders = VALUES(enable_followup_reminders);

  SELECT * FROM company_settings WHERE company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_upsert_company_gst`$$
DROP PROCEDURE IF EXISTS `company_sp_upsert_gst`$$
CREATE PROCEDURE `company_sp_upsert_gst`(
  IN p_company_id INT,
  IN p_gst_enabled TINYINT(1),
  IN p_gstin VARCHAR(20),
  IN p_gst_type VARCHAR(20),
  IN p_state_name VARCHAR(100),
  IN p_state_code VARCHAR(10),
  IN p_default_cgst_rate DECIMAL(5,2),
  IN p_default_sgst_rate DECIMAL(5,2),
  IN p_default_igst_rate DECIMAL(5,2),
  IN p_hsn_sac_default VARCHAR(20),
  IN p_reverse_charge_applicable TINYINT(1),
  IN p_e_invoice_enabled TINYINT(1)
)
BEGIN
  INSERT INTO company_gst_configs (
    company_id, gst_enabled, gstin, gst_type, state_name, state_code,
    default_cgst_rate, default_sgst_rate, default_igst_rate, hsn_sac_default,
    reverse_charge_applicable, e_invoice_enabled
  ) VALUES (
    p_company_id, p_gst_enabled, UPPER(TRIM(p_gstin)), p_gst_type, p_state_name, p_state_code,
    p_default_cgst_rate, p_default_sgst_rate, p_default_igst_rate, p_hsn_sac_default,
    p_reverse_charge_applicable, p_e_invoice_enabled
  )
  ON DUPLICATE KEY UPDATE
    gst_enabled = VALUES(gst_enabled),
    gstin = VALUES(gstin),
    gst_type = VALUES(gst_type),
    state_name = VALUES(state_name),
    state_code = VALUES(state_code),
    default_cgst_rate = VALUES(default_cgst_rate),
    default_sgst_rate = VALUES(default_sgst_rate),
    default_igst_rate = VALUES(default_igst_rate),
    hsn_sac_default = VALUES(hsn_sac_default),
    reverse_charge_applicable = VALUES(reverse_charge_applicable),
    e_invoice_enabled = VALUES(e_invoice_enabled);

  -- Keep companies.gst_number in sync
  UPDATE companies SET gst_number = UPPER(TRIM(p_gstin)) WHERE company_id = p_company_id;

  SELECT * FROM company_gst_configs WHERE company_id = p_company_id;
END$$

DROP PROCEDURE IF EXISTS `sp_upsert_company_fy`$$
DROP PROCEDURE IF EXISTS `sp_delete_company_fy`$$
DROP PROCEDURE IF EXISTS `company_sp_upsert_fy`$$
DROP PROCEDURE IF EXISTS `company_sp_delete_fy`$$
DROP PROCEDURE IF EXISTS `company_financial_year_insertdelete`$$
CREATE PROCEDURE `company_financial_year_insertdelete`(
  IN p_action VARCHAR(10),
  IN p_fy_id INT,
  IN p_company_id INT,
  IN p_fy_name VARCHAR(50),
  IN p_fy_code VARCHAR(20),
  IN p_start_date DATE,
  IN p_end_date DATE,
  IN p_is_current TINYINT(1),
  IN p_is_locked TINYINT(1),
  IN p_is_active TINYINT(1)
)
BEGIN
  DECLARE v_fy_id INT DEFAULT 0;

  IF UPPER(TRIM(COALESCE(p_action, ''))) = 'DELETE' THEN
    UPDATE company_financial_years
    SET is_deleted = 1, is_active = 0, is_current = 0
    WHERE fy_id = p_fy_id AND company_id = p_company_id AND is_deleted = 0;

    SELECT ROW_COUNT() AS affected_rows;
  ELSE
    IF COALESCE(p_is_current, 0) = 1 THEN
      UPDATE company_financial_years
      SET is_current = 0
      WHERE company_id = p_company_id AND is_deleted = 0;
    END IF;

    IF p_fy_id IS NULL OR p_fy_id = 0 THEN
      INSERT INTO company_financial_years (
        company_id, fy_name, fy_code, start_date, end_date, is_current, is_locked, is_active
      ) VALUES (
        p_company_id, p_fy_name, p_fy_code, p_start_date, p_end_date,
        COALESCE(p_is_current, 0), COALESCE(p_is_locked, 0), COALESCE(p_is_active, 1)
      );
      SET v_fy_id = LAST_INSERT_ID();
    ELSE
      UPDATE company_financial_years
      SET
        fy_name = p_fy_name,
        fy_code = p_fy_code,
        start_date = p_start_date,
        end_date = p_end_date,
        is_current = COALESCE(p_is_current, 0),
        is_locked = COALESCE(p_is_locked, 0),
        is_active = COALESCE(p_is_active, 1)
      WHERE fy_id = p_fy_id AND company_id = p_company_id AND is_deleted = 0;
      SET v_fy_id = p_fy_id;
    END IF;

    SELECT * FROM company_financial_years WHERE fy_id = v_fy_id;
  END IF;
END$$

DELIMITER ;
