DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `appconfig_get`()
BEGIN
  SELECT
    primary_color AS primaryColor,
    primary_hover AS primaryHover,
    primary_soft AS primarySoft,
    primary_border AS primaryBorder,
    navbar_bg AS navbarBg,
    navbar_text AS navbarText
  FROM app_config
  WHERE is_active = 1
  LIMIT 1;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `company_financial_year_insertdelete`(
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

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `company_sp_get`(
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
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `company_sp_insertdelete`(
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
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `company_sp_upsert_gst`(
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
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `company_sp_upsert_settings`(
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
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_fields_delete`(
  IN p_field_id INT
)
BEGIN
  IF EXISTS(SELECT 1 FROM custom_fields WHERE field_id = p_field_id AND is_deletable = 0 LIMIT 1) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You do not have permission to delete this system field.';
  END IF;

  UPDATE custom_fields
  SET is_deleted = 1
  WHERE field_id = p_field_id;

  SELECT ROW_COUNT() AS affectedRows;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_fields_get`(
  IN p_section_id INT,
  IN p_search VARCHAR(150),
  IN p_is_active TINYINT(1),
  IN p_page INT,
  IN p_limit INT
)
BEGIN
  DECLARE v_offset INT DEFAULT (GREATEST(1, p_page) - 1) * GREATEST(1, p_limit);

  SELECT
    cf.field_id AS fieldId,
    cf.field_name AS fieldName,
    cf.field_label AS fieldLabel,
    cf.field_type AS fieldType,
    cf.section_id AS sectionId,
    cfs.section_name AS sectionName,
    cf.sort_order AS sortOrder,
    cf.is_deletable AS isDeletable,
    cf.is_active AS isActive,
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
          JSON_OBJECT('optionId', o.option_id, 'optionLabel', o.option_label)
        )
        FROM (
          SELECT option_id, option_label
          FROM custom_field_options
          WHERE field_id = cf.field_id AND is_deleted = 0
          ORDER BY sort_order ASC, option_id ASC
        ) AS o
      ),
      JSON_ARRAY()
    ) AS options
  FROM custom_fields cf
  LEFT JOIN custom_field_sections cfs ON cfs.section_id = cf.section_id
  WHERE cf.is_deleted = 0
    AND (p_section_id IS NULL OR cf.section_id = p_section_id)
    AND (p_search IS NULL OR p_search = '' OR cf.field_label LIKE CONCAT('%', p_search, '%') OR cf.field_name LIKE CONCAT('%', p_search, '%'))
    AND (p_is_active IS NULL OR cf.is_active = p_is_active)
  ORDER BY cf.sort_order ASC, cf.field_label ASC
  LIMIT p_limit OFFSET v_offset;

  SELECT COUNT(*) AS total
  FROM custom_fields
  WHERE is_deleted = 0
    AND (p_section_id IS NULL OR section_id = p_section_id)
    AND (p_search IS NULL OR p_search = '' OR field_label LIKE CONCAT('%', p_search, '%') OR field_name LIKE CONCAT('%', p_search, '%'))
    AND (p_is_active IS NULL OR is_active = p_is_active);
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_fields_get_by_id`(
  IN p_field_id INT
)
BEGIN
  SELECT
    cf.field_id AS fieldId,
    cf.field_name AS fieldName,
    cf.field_label AS fieldLabel,
    cf.field_type AS fieldType,
    cf.section_id AS sectionId,
    cf.sort_order AS sortOrder,
    cf.is_required AS isRequired,
    cf.is_duplicate_check AS isDuplicateCheck,
    cf.is_indexed AS isIndexed,
    cf.show_in_lead AS showInLead,
    cf.show_in_process_flow AS showInProcessFlow,
	cf.update_in_task AS updateInTask,
    cf.has_multioption AS hasMultioption,
    cf.has_one_value AS hasOneValue,
    cf.is_deletable AS isDeletable,
    cf.is_active AS isActive,
    COALESCE(GROUP_CONCAT(cfo.option_label ORDER BY cfo.sort_order ASC SEPARATOR ', '), '') AS optionsCsv,
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
          JSON_OBJECT('optionId', o.option_id, 'optionLabel', o.option_label, 'sortOrder', o.sort_order)
        )
        FROM (
          SELECT option_id, option_label, sort_order
          FROM custom_field_options
          WHERE field_id = cf.field_id AND is_deleted = 0
          ORDER BY sort_order ASC, option_id ASC
        ) AS o
      ),
      JSON_ARRAY()
    ) AS options
  FROM custom_fields cf
  LEFT JOIN custom_field_options cfo
    ON cfo.field_id = cf.field_id AND cfo.is_deleted = 0
  WHERE cf.field_id = p_field_id AND cf.is_deleted = 0
  GROUP BY cf.field_id;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_fields_reset_and_seed_lead_defaults`(
  IN p_active TINYINT(1)
)
BEGIN
  DECLARE v_basic_id INT;
  DECLARE v_address_id INT;
  DECLARE v_priority_id INT;

  IF COALESCE(p_active, 0) <> 1 THEN
    SELECT 'Pass 1 to truncate and seed default lead sections & fields.' AS message;
  ELSE
    SET FOREIGN_KEY_CHECKS = 0;
    TRUNCATE TABLE `ef_custom_fields`;
    TRUNCATE TABLE `custom_field_options`;
    TRUNCATE TABLE `custom_fields`;
    TRUNCATE TABLE `custom_field_sections`;
    SET FOREIGN_KEY_CHECKS = 1;

    -- Sections (is_deletable = 0)
    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Basic Details', 1, 0, 1, 0);
    SET v_basic_id = LAST_INSERT_ID();

    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Address', 2, 0, 1, 0);
    SET v_address_id = LAST_INSERT_ID();

    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Priority', 3, 0, 1, 0);
    SET v_priority_id = LAST_INSERT_ID();

    -- Fields (is_deletable = 0)
    INSERT INTO `custom_fields` (
      `field_name`, `field_label`, `field_type`, `section_id`, `sort_order`,
      `is_required`, `is_duplicate_check`, `is_indexed`, `show_in_lead`,
      `show_in_process_flow`, `has_multioption`, `has_one_value`, `is_deletable`, `is_active`, `is_deleted`
    ) VALUES
      ('lead_name',     'Lead Name',     'text',     v_basic_id,    1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('country_code',  'Country Code',  'dropdown', v_basic_id,    2, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0),
      ('phone',         'Phone Number',  'text',     v_basic_id,    3, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0),
      ('email',         'Email Address', 'text',     v_basic_id,    4, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('source_name',   'Source',        'dropdown', v_basic_id,    5, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0),
      ('address',       'Address',       'textarea', v_address_id,  1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('priority_name', 'Priority',      'dropdown', v_priority_id, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0);

    SELECT 'Truncated and seeded default lead sections and fields successfully.' AS message;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_fields_save`(
  IN p_field_id INT,
  IN p_field_name VARCHAR(150),
  IN p_field_label VARCHAR(150),
  IN p_field_type VARCHAR(50),
  IN p_section_id INT,
  IN p_sort_order INT,
  IN p_is_required TINYINT(1),
  IN p_is_duplicate_check TINYINT(1),
  IN p_is_indexed TINYINT(1),
  IN p_show_in_lead TINYINT(1),
  IN p_show_in_process_flow TINYINT(1),
  IN p_update_in_task TINYINT(1),
  IN p_has_multioption TINYINT(1),
  IN p_has_one_value TINYINT(1),
  IN p_is_active TINYINT(1),
  IN p_options_json JSON
)
BEGIN
  DECLARE v_field_id INT;
  DECLARE v_candidate VARCHAR(150);
  DECLARE v_is_reserved INT DEFAULT 0;
  DECLARE v_exists INT DEFAULT 0;
  DECLARE v_col_type VARCHAR(50);
  DECLARE v_idx_exists INT DEFAULT 0;
  DECLARE v_is_deletable TINYINT(1) DEFAULT 1;
  DECLARE v_has_multioption TINYINT(1) DEFAULT COALESCE(p_has_multioption, 0);
  DECLARE v_err_msg TEXT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = v_err_msg;
  END;

  IF p_field_id IS NULL OR p_field_id = 0 THEN
    -- Replace spaces with underscore
    SET v_candidate = LOWER(REPLACE(TRIM(p_field_name), ' ', '_'));

    -- Append underscore if MySQL reserved keyword
    SET v_is_reserved = EXISTS(
      SELECT 1
      FROM INFORMATION_SCHEMA.KEYWORDS
      WHERE WORD = UPPER(v_candidate)
        AND RESERVED = 1
      LIMIT 1
    );

    IF v_is_reserved > 0 THEN
      SET v_candidate = CONCAT(v_candidate, '_');
    END IF;

    -- Strict duplicate check (stops on first match)
    SET v_exists = (
      EXISTS(SELECT 1 FROM custom_fields WHERE field_name = v_candidate LIMIT 1)
      OR EXISTS(
        SELECT 1
        FROM INFORMATION_SCHEMA.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'leads'
          AND COLUMN_NAME IN (v_candidate, CONCAT(v_candidate, '_option_id'))
        LIMIT 1
      )
    );

    IF v_exists > 0 THEN
      SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Field name already exists.';
    END IF;

    INSERT INTO custom_fields (
      field_name, field_label, field_type, section_id, sort_order,
      is_required, is_duplicate_check, is_indexed, show_in_lead,
      show_in_process_flow, update_in_task, has_multioption, has_one_value, is_active, is_deleted
    ) VALUES (
      v_candidate, p_field_label, p_field_type, p_section_id, COALESCE(p_sort_order, 0),
      COALESCE(p_is_required, 0), COALESCE(p_is_duplicate_check, 0), COALESCE(p_is_indexed, 0), COALESCE(p_show_in_lead, 0),
      COALESCE(p_show_in_process_flow, 0), COALESCE(p_update_in_task, 0), v_has_multioption, COALESCE(p_has_one_value, 0), COALESCE(p_is_active, 1), 0
    );
    SET v_field_id = LAST_INSERT_ID();

    SET v_col_type = CASE p_field_type
      WHEN 'number' THEN 'DECIMAL(18,2) NULL'
      WHEN 'date' THEN 'DATE NULL'
      WHEN 'textarea' THEN 'TEXT NULL'
      ELSE 'VARCHAR(255) NULL'
    END;

    SET @sql_opt = CONCAT('ALTER TABLE leads ADD COLUMN `', v_candidate, '_option_id` VARCHAR(255) NULL');
    PREPARE stmt_opt FROM @sql_opt;
    EXECUTE stmt_opt;
    DEALLOCATE PREPARE stmt_opt;

    SET @sql_val = CONCAT('ALTER TABLE leads ADD COLUMN `', v_candidate, '` ', v_col_type);
    PREPARE stmt_val FROM @sql_val;
    EXECUTE stmt_val;
    DEALLOCATE PREPARE stmt_val;

    IF COALESCE(p_is_indexed, 0) = 1 THEN
      SET @sql_idx = CONCAT('ALTER TABLE leads ADD INDEX `idx_cf_', v_candidate, '` (`', v_candidate, '`)');
      PREPARE stmt_idx FROM @sql_idx;
      EXECUTE stmt_idx;
      DEALLOCATE PREPARE stmt_idx;
    END IF;
  ELSE
    SET v_field_id = p_field_id;

    SELECT field_name, COALESCE(is_deletable, 1)
    INTO v_candidate, v_is_deletable
    FROM custom_fields
    WHERE field_id = v_field_id AND is_deleted = 0
    LIMIT 1;

    IF v_is_deletable = 0 THEN
      -- System field: only allow updating label, sort_order, and is_active
      UPDATE custom_fields
      SET field_label = p_field_label,
          sort_order = COALESCE(p_sort_order, 0),
		  update_in_task = COALESCE(p_update_in_task, 0),
          is_active = COALESCE(p_is_active, 1)
      WHERE field_id = v_field_id AND is_deleted = 0;
    ELSE
      -- User field: allow full update + index sync
      UPDATE custom_fields
      SET field_label = p_field_label,
          field_type = p_field_type,
          section_id = p_section_id,
          sort_order = COALESCE(p_sort_order, 0),
          is_required = COALESCE(p_is_required, 0),
          is_duplicate_check = COALESCE(p_is_duplicate_check, 0),
          is_indexed = COALESCE(p_is_indexed, 0),
          show_in_lead = COALESCE(p_show_in_lead, 0),
          show_in_process_flow = COALESCE(p_show_in_process_flow, 0),
          update_in_task = COALESCE(p_update_in_task, 0),
          has_multioption = v_has_multioption,
          has_one_value = COALESCE(p_has_one_value, 0),
          is_active = COALESCE(p_is_active, 1)
      WHERE field_id = v_field_id AND is_deleted = 0;

      IF v_candidate IS NOT NULL THEN
        SET v_idx_exists = EXISTS(
          SELECT 1
          FROM INFORMATION_SCHEMA.STATISTICS
          WHERE TABLE_SCHEMA = DATABASE()
            AND TABLE_NAME = 'leads'
            AND INDEX_NAME = CONCAT('idx_cf_', v_candidate)
          LIMIT 1
        );

        IF COALESCE(p_is_indexed, 0) = 1 AND v_idx_exists = 0 THEN
          SET @sql_idx = CONCAT('ALTER TABLE leads ADD INDEX `idx_cf_', v_candidate, '` (`', v_candidate, '`)');
          PREPARE stmt_idx FROM @sql_idx;
          EXECUTE stmt_idx;
          DEALLOCATE PREPARE stmt_idx;
        ELSEIF COALESCE(p_is_indexed, 0) = 0 AND v_idx_exists > 0 THEN
          SET @sql_idx = CONCAT('ALTER TABLE leads DROP INDEX `idx_cf_', v_candidate, '`');
          PREPARE stmt_idx FROM @sql_idx;
          EXECUTE stmt_idx;
          DEALLOCATE PREPARE stmt_idx;
        END IF;
      END IF;
    END IF;
  END IF;

  IF v_is_deletable = 1 THEN
    IF v_has_multioption = 1 AND p_options_json IS NOT NULL AND JSON_LENGTH(p_options_json) > 0 THEN
      UPDATE custom_field_options cfo
      LEFT JOIN JSON_TABLE(p_options_json, '$[*]' COLUMNS (optionId INT PATH '$.optionId')) AS jt
        ON jt.optionId = cfo.option_id
      SET cfo.is_deleted = 1
      WHERE cfo.field_id = v_field_id
        AND cfo.is_deleted = 0
        AND jt.optionId IS NULL;

      UPDATE custom_field_options cfo
      JOIN JSON_TABLE(
        p_options_json,
        '$[*]' COLUMNS (optionId INT PATH '$.optionId', optionLabel VARCHAR(255) PATH '$.optionLabel', sortOrder INT PATH '$.sortOrder')
      ) AS jt
        ON jt.optionId = cfo.option_id
      SET cfo.option_label = TRIM(jt.optionLabel),
          cfo.sort_order = jt.sortOrder
      WHERE cfo.field_id = v_field_id
        AND cfo.is_deleted = 0
        AND jt.optionId IS NOT NULL;

      INSERT INTO custom_field_options (field_id, option_label, sort_order, is_deleted)
      SELECT v_field_id, TRIM(jt.optionLabel), jt.sortOrder, 0
      FROM JSON_TABLE(
        p_options_json,
        '$[*]' COLUMNS (optionId INT PATH '$.optionId', optionLabel VARCHAR(255) PATH '$.optionLabel', sortOrder INT PATH '$.sortOrder')
      ) AS jt
      WHERE jt.optionId IS NULL AND TRIM(jt.optionLabel) <> '';
    ELSE
      UPDATE custom_field_options
      SET is_deleted = 1
      WHERE field_id = v_field_id AND is_deleted = 0;
    END IF;
  END IF;

  SELECT
    cf.field_id AS fieldId,
    cf.field_name AS fieldName,
    cf.field_label AS fieldLabel,
    cf.field_type AS fieldType,
    cf.section_id AS sectionId,
    cf.sort_order AS sortOrder,
    cf.is_required AS isRequired,
    cf.is_duplicate_check AS isDuplicateCheck,
    cf.is_indexed AS isIndexed,
    cf.show_in_lead AS showInLead,
    cf.show_in_process_flow AS showInProcessFlow,
    cf.update_in_task AS updateInTask,
    cf.has_multioption AS hasMultioption,
    cf.has_one_value AS hasOneValue,
    cf.is_deletable AS isDeletable,
    cf.is_active AS isActive,
    COALESCE(GROUP_CONCAT(cfo.option_label ORDER BY cfo.sort_order ASC SEPARATOR ', '), '') AS optionsCsv,
    COALESCE(
      (
        SELECT JSON_ARRAYAGG(
          JSON_OBJECT('optionId', o.option_id, 'optionLabel', o.option_label, 'sortOrder', o.sort_order)
        )
        FROM (
          SELECT option_id, option_label, sort_order
          FROM custom_field_options
          WHERE field_id = cf.field_id AND is_deleted = 0
          ORDER BY sort_order ASC, option_id ASC
        ) AS o
      ),
      JSON_ARRAY()
    ) AS options
  FROM custom_fields cf
  LEFT JOIN custom_field_options cfo
    ON cfo.field_id = cf.field_id AND cfo.is_deleted = 0
  WHERE cf.field_id = v_field_id AND cf.is_deleted = 0
  GROUP BY cf.field_id;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_field_sections_get`(
  IN p_search VARCHAR(150),
  IN p_is_active TINYINT(1),
  IN p_page INT,
  IN p_limit INT
)
BEGIN
  DECLARE v_offset INT DEFAULT (GREATEST(1, p_page) - 1) * GREATEST(1, p_limit);

  SELECT
    section_id AS sectionId,
    section_name AS sectionName,
    sort_order AS sortOrder,
    is_active AS isActive
  FROM custom_field_sections
  WHERE is_deleted = 0
    AND (p_search IS NULL OR p_search = '' OR section_name LIKE CONCAT('%', p_search, '%'))
    AND (p_is_active IS NULL OR is_active = p_is_active)
  ORDER BY sort_order ASC, section_name ASC
  LIMIT p_limit OFFSET v_offset;

  SELECT COUNT(*) AS total
  FROM custom_field_sections
  WHERE is_deleted = 0
    AND (p_search IS NULL OR p_search = '' OR section_name LIKE CONCAT('%', p_search, '%'))
    AND (p_is_active IS NULL OR is_active = p_is_active);
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_field_sections_save`(
  IN p_section_id INT,
  IN p_section_name VARCHAR(150),
  IN p_sort_order INT,
  IN p_is_active TINYINT(1)
)
BEGIN
  IF p_section_id IS NULL OR p_section_id = 0 THEN
    INSERT INTO custom_field_sections (section_name, sort_order, is_active, is_deleted)
    VALUES (p_section_name, COALESCE(p_sort_order, 0), COALESCE(p_is_active, 1), 0);

    SELECT
      section_id AS sectionId,
      section_name AS sectionName,
      sort_order AS sortOrder,
      is_active AS isActive
    FROM custom_field_sections
    WHERE section_id = LAST_INSERT_ID();
  ELSE
    UPDATE custom_field_sections
    SET section_name = p_section_name,
        sort_order = COALESCE(p_sort_order, 0),
        is_active = COALESCE(p_is_active, 1)
    WHERE section_id = p_section_id AND is_deleted = 0;

    SELECT
      section_id AS sectionId,
      section_name AS sectionName,
      sort_order AS sortOrder,
      is_active AS isActive
    FROM custom_field_sections
    WHERE section_id = p_section_id AND is_deleted = 0;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `custom_field_section_delete`(
  IN p_section_id INT
)
BEGIN
  IF EXISTS(SELECT 1 FROM custom_field_sections WHERE section_id = p_section_id AND is_deletable = 0 LIMIT 1) THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'You do not have permission to delete this system section.';
  END IF;

  UPDATE custom_field_sections
  SET is_deleted = 1
  WHERE section_id = p_section_id AND is_deleted = 0;

  SELECT ROW_COUNT() AS affectedRows;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `generic_dropdown_get`(
  IN p_type VARCHAR(50),
  IN p_parent_id INT,
  IN p_search VARCHAR(150),
  IN p_page INT,
  IN p_limit INT
)
BEGIN
  DECLARE v_limit INT DEFAULT IF(p_limit IS NULL OR p_limit <= 0, 20, LEAST(100, p_limit));
  DECLARE v_offset INT DEFAULT (GREATEST(1, COALESCE(p_page, 1)) - 1) * v_limit;
  DECLARE v_search VARCHAR(150) DEFAULT COALESCE(TRIM(p_search), '');

  IF p_type = 'enquiry_for' THEN
    SELECT enquiry_for_id AS id, enquiry_for_name AS label
    FROM enquiry_for
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR enquiry_for_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY enquiry_for_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM enquiry_for
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR enquiry_for_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'company' THEN
    SELECT company_id AS id, company_name AS label
    FROM companies
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR company_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY company_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM companies
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR company_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'branch' THEN
    SELECT branch_id AS id, branch_name AS label
    FROM branches
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR company_id = p_parent_id)
      AND (v_search = '' OR branch_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY branch_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM branches
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR company_id = p_parent_id)
      AND (v_search = '' OR branch_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'department' THEN
    SELECT department_id AS id, department_name AS label
    FROM departments
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR branch_id = p_parent_id)
      AND (v_search = '' OR department_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY department_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM departments
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR branch_id = p_parent_id)
      AND (v_search = '' OR department_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'user' THEN
    SELECT user_id AS id, user_name AS label
    FROM users
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR department_id = p_parent_id)
      AND (v_search = '' OR user_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY user_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM users
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR department_id = p_parent_id)
      AND (v_search = '' OR user_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'lead_status' THEN
    SELECT status_id AS id, status_name AS label
    FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 1
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY sequence ASC, status_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 1
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'task_status' THEN
    SELECT status_id AS id, status_name AS label
    FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 2
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY sequence ASC, status_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 2
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'country_code' THEN
    SELECT country_id AS id, COALESCE(phone_code, country_code) AS label
    FROM countries
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR country_name LIKE CONCAT('%', v_search, '%') OR phone_code LIKE CONCAT('%', v_search, '%'))
    ORDER BY country_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM countries
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR country_name LIKE CONCAT('%', v_search, '%') OR phone_code LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'source' THEN
    SELECT source_id AS id, source_name AS label
    FROM lead_source
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR source_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY source_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM lead_source
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR source_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'priority' THEN
    SELECT priority_id AS id, priority_name AS label
    FROM priorities
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR priority_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY priority_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM priorities
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR priority_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'custom_field_type' THEN
    SELECT
      type_id AS id,
      type_label AS label,
      type_key,
      has_required,
      has_duplicate_check,
      has_search_optimized,
      has_show_in_lead,
      has_show_in_process_flow,
      has_multi_options,
      has_one_value
    FROM custom_field_types
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR type_label LIKE CONCAT('%', v_search, '%'))
    ORDER BY sort_order ASC, type_label ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM custom_field_types
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR type_label LIKE CONCAT('%', v_search, '%'));
      
  ELSEIF p_type = 'work_status' THEN
    SELECT
        work_status_id AS id,
        name AS label,
        color,
        sort_order
    FROM work_status
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR name LIKE CONCAT('%', v_search, '%'))
    ORDER BY sort_order ASC, name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM work_status
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR name LIKE CONCAT('%', v_search, '%'));
      
    ELSEIF p_type = 'status_type' THEN
    SELECT status_type_id AS id, status_type_name AS label
    FROM status_types
    WHERE (v_search = '' OR status_type_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY status_type_id ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM status_types
    WHERE (v_search = '' OR status_type_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'status_view_type' THEN
    SELECT view_in_id AS id, view_in_name AS label
    FROM status_view_types
    WHERE (v_search = '' OR view_in_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY view_in_id ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM status_view_types
    WHERE (v_search = '' OR view_in_name LIKE CONCAT('%', v_search, '%'));
      
  ELSEIF p_type = 'custom_field_section' THEN
    SELECT section_id AS id, section_name AS label
    FROM custom_field_sections
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR section_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY section_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM custom_field_sections
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR section_name LIKE CONCAT('%', v_search, '%'));
      
  ELSEIF p_type = 'task_status' THEN
    SELECT status_id AS id, status_name AS label
    FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 2
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY sequence ASC, status_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM status
    WHERE is_deleted = 0 AND is_active = 1
      AND view_in_id = 2
      AND (p_parent_id IS NULL OR status_type_id = p_parent_id)
      AND (v_search = '' OR status_name LIKE CONCAT('%', v_search, '%'));
      
  ELSEIF p_type = 'campaign' THEN
    SELECT campaign_id AS id, campaign_name AS label
    FROM campaigns
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR company_id = p_parent_id)
      AND (v_search = '' OR campaign_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY campaign_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total FROM campaigns
    WHERE is_deleted = 0 AND is_active = 1
      AND (p_parent_id IS NULL OR company_id = p_parent_id)
      AND (v_search = '' OR campaign_name LIKE CONCAT('%', v_search, '%')); 
      
ELSEIF p_type = 'task_type' THEN
    SELECT
        task_type_id AS id,
        task_type_name AS label
    FROM task_type
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR task_type_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY task_type_name ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM task_type
    WHERE is_deleted = 0 AND is_active = 1
      AND (v_search = '' OR task_type_name LIKE CONCAT('%', v_search, '%'));
      
  ELSEIF p_type = 'user_type' THEN
    SELECT
        user_type_id AS id,
        user_type_name AS label
    FROM user_type
    WHERE delete_status = 0
      AND (v_search = '' OR user_type_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY user_type_id ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM user_type
    WHERE delete_status = 0
      AND (v_search = '' OR user_type_name LIKE CONCAT('%', v_search, '%'));

  ELSEIF p_type = 'role' THEN
    SELECT
        role_id AS id,
        role_name AS label
    FROM user_roles
    WHERE (v_search = '' OR role_name LIKE CONCAT('%', v_search, '%'))
    ORDER BY role_id ASC
    LIMIT v_limit OFFSET v_offset;

    SELECT COUNT(*) AS total
    FROM user_roles
    WHERE (v_search = '' OR role_name LIKE CONCAT('%', v_search, '%'));
 
  END IF;
  
  
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `import_leads_and_followups`(
  IN p_leads_json LONGTEXT,
  IN p_created_by_user_id INT,
  IN p_created_by_user_name VARCHAR(255),
  IN p_company_id INT,
  IN p_company_name VARCHAR(150)
)
BEGIN
  DECLARE v_total INT DEFAULT 0;
  DECLARE v_idx INT DEFAULT 0;
  DECLARE v_inserted_leads INT DEFAULT 0;
  DECLARE v_inserted_followups INT DEFAULT 0;

  DECLARE v_lead_id INT DEFAULT NULL;
  DECLARE v_lead_name VARCHAR(255);
  DECLARE v_country_code VARCHAR(10);
  DECLARE v_phone VARCHAR(20);
  DECLARE v_email VARCHAR(255);
  DECLARE v_source_name VARCHAR(100);
  DECLARE v_source_id INT;
  DECLARE v_address TEXT;
  DECLARE v_assigned_to_name VARCHAR(255);
  DECLARE v_assigned_to INT;
  DECLARE v_branch_name VARCHAR(255);
  DECLARE v_branch_id INT;
  DECLARE v_department_name VARCHAR(255);
  DECLARE v_department_id INT;
  DECLARE v_status_name VARCHAR(100);
  DECLARE v_status_id INT;
  DECLARE v_is_follow TINYINT(1);
  DECLARE v_color VARCHAR(20);
  DECLARE v_status_type_name VARCHAR(100);
  DECLARE v_status_type_id INT;
  DECLARE v_priority_name VARCHAR(100);
  DECLARE v_priority_id INT;
  DECLARE v_follow_up_date DATE;
  DECLARE v_next_follow_up_date DATETIME;
  DECLARE v_follow_up_time TIME;
  DECLARE v_remarks TEXT;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    RESIGNAL;
  END;

  SET v_total = COALESCE(JSON_LENGTH(p_leads_json), 0);

  START TRANSACTION;

  WHILE v_idx < v_total DO
    SET v_lead_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].lead_name')))), '');
    IF v_lead_name IS NOT NULL AND v_lead_name <> 'null' THEN
      SET v_country_code = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].country_code')))), '');
      SET v_phone = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].phone')))), '');
      SET v_email = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].email')))), '');
      SET v_source_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].source_name')))), '');
      SET v_address = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].address')))), '');
      SET v_assigned_to_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].assigned_to_name')))), '');
      SET v_branch_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].branch_name')))), '');
      SET v_department_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].department_name')))), '');
      SET v_status_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].status_name')))), '');
      SET v_status_type_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].status_type_name')))), '');
      SET v_priority_name = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].priority_name')))), '');
      SET v_remarks = NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].remarks')))), '');

      SET v_follow_up_date = STR_TO_DATE(NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].follow_up_date')))), ''), '%Y-%m-%d');
      SET v_next_follow_up_date = STR_TO_DATE(NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].next_follow_up_date')))), ''), '%Y-%m-%d %H:%i:%s');
      IF v_next_follow_up_date IS NULL THEN
        SET v_next_follow_up_date = STR_TO_DATE(NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].next_follow_up_date')))), ''), '%Y-%m-%d');
      END IF;
      SET v_follow_up_time = STR_TO_DATE(NULLIF(TRIM(JSON_UNQUOTE(JSON_EXTRACT(p_leads_json, CONCAT('$[', v_idx, '].follow_up_time')))), ''), '%H:%i:%s');

      -- Resolve foreign keys by name
      SET v_source_id = NULL;
      IF v_source_name IS NOT NULL AND v_source_name <> 'null' THEN
        SELECT source_id INTO v_source_id FROM lead_source WHERE LOWER(TRIM(source_name)) = LOWER(v_source_name) LIMIT 1;
      END IF;

      SET v_assigned_to = NULL;
      IF v_assigned_to_name IS NOT NULL AND v_assigned_to_name <> 'null' THEN
        SELECT user_id INTO v_assigned_to FROM users WHERE LOWER(TRIM(user_name)) = LOWER(v_assigned_to_name) OR LOWER(TRIM(username)) = LOWER(v_assigned_to_name) LIMIT 1;
      END IF;

      SET v_branch_id = NULL;
      IF v_branch_name IS NOT NULL AND v_branch_name <> 'null' THEN
        SELECT branch_id INTO v_branch_id FROM branches WHERE LOWER(TRIM(branch_name)) = LOWER(v_branch_name) LIMIT 1;
      END IF;

      SET v_department_id = NULL;
      IF v_department_name IS NOT NULL AND v_department_name <> 'null' THEN
        SELECT department_id INTO v_department_id FROM departments WHERE LOWER(TRIM(department_name)) = LOWER(v_department_name) LIMIT 1;
      END IF;

      SET v_status_id = NULL;
      SET v_is_follow = 0;
      SET v_color = '#000000';
      IF v_status_name IS NOT NULL AND v_status_name <> 'null' THEN
        SELECT status_id, COALESCE(is_follow, 0), COALESCE(color, '#000000')
          INTO v_status_id, v_is_follow, v_color
          FROM status WHERE LOWER(TRIM(status_name)) = LOWER(v_status_name) LIMIT 1;
      END IF;

      SET v_status_type_id = NULL;
      IF v_status_type_name IS NOT NULL AND v_status_type_name <> 'null' THEN
        SELECT status_type_id INTO v_status_type_id FROM status_types WHERE LOWER(TRIM(status_type_name)) = LOWER(v_status_type_name) LIMIT 1;
      END IF;

      SET v_priority_id = NULL;
      IF v_priority_name IS NOT NULL AND v_priority_name <> 'null' THEN
        SELECT priority_id INTO v_priority_id FROM priorities WHERE LOWER(TRIM(priority_name)) = LOWER(v_priority_name) LIMIT 1;
      END IF;

      INSERT INTO leads (
        lead_name, country_code, phone, email,
        source_id, source_name, address,
        assigned_to, assigned_to_name,
        company_id, company_name,
        branch_id, branch_name,
        department_id, department_name,
        status_id, status_name, is_follow, color,
        status_type_id, status_type_name,
        priority_id, priority_name,
        follow_up_count, follow_up_date, remarks,
        created_by_user_id, created_by_user_name
      ) VALUES (
        v_lead_name,
        IF(v_country_code = 'null', NULL, v_country_code),
        IF(v_phone = 'null', NULL, v_phone),
        IF(v_email = 'null', NULL, v_email),
        v_source_id,
        IF(v_source_name = 'null', NULL, v_source_name),
        IF(v_address = 'null', NULL, v_address),
        v_assigned_to,
        IF(v_assigned_to_name = 'null', NULL, v_assigned_to_name),
        p_company_id,
        p_company_name,
        v_branch_id,
        IF(v_branch_name = 'null', NULL, v_branch_name),
        v_department_id,
        IF(v_department_name = 'null', NULL, v_department_name),
        v_status_id,
        IF(v_status_name = 'null', NULL, v_status_name),
        v_is_follow,
        v_color,
        v_status_type_id,
        IF(v_status_type_name = 'null', NULL, v_status_type_name),
        v_priority_id,
        IF(v_priority_name = 'null', NULL, v_priority_name),
        IF(v_next_follow_up_date IS NOT NULL OR (v_remarks IS NOT NULL AND v_remarks <> 'null') OR v_is_follow = 1, 1, 0),
        COALESCE(v_follow_up_date, DATE(v_next_follow_up_date)),
        IF(v_remarks = 'null', NULL, v_remarks),
        p_created_by_user_id,
        p_created_by_user_name
      );

      SET v_lead_id = LAST_INSERT_ID();
      SET v_inserted_leads = v_inserted_leads + 1;

      -- Insert initial follow-up if follow-up data is present
      IF v_next_follow_up_date IS NOT NULL OR (v_remarks IS NOT NULL AND v_remarks <> 'null') OR v_is_follow = 1 THEN
        INSERT INTO lead_followups (
          lead_id, lead_name, phone,
          next_follow_up_date, follow_up_time,
          by_user_id, by_user_name,
          to_user_id, to_user_name,
          status_id, status_name, is_follow, color,
          status_type_id, status_type_name,
          branch_id, branch_name,
          department_id, department_name,
          remarks
        ) VALUES (
          v_lead_id,
          v_lead_name,
          IF(v_phone = 'null', NULL, v_phone),
          v_next_follow_up_date,
          v_follow_up_time,
          p_created_by_user_id,
          p_created_by_user_name,
          COALESCE(v_assigned_to, p_created_by_user_id),
          COALESCE(IF(v_assigned_to_name = 'null', NULL, v_assigned_to_name), p_created_by_user_name),
          v_status_id,
          IF(v_status_name = 'null', NULL, v_status_name),
          v_is_follow,
          v_color,
          v_status_type_id,
          IF(v_status_type_name = 'null', NULL, v_status_type_name),
          v_branch_id,
          IF(v_branch_name = 'null', NULL, v_branch_name),
          v_department_id,
          IF(v_department_name = 'null', NULL, v_department_name),
          IF(v_remarks = 'null', NULL, v_remarks)
        );
        SET v_inserted_followups = v_inserted_followups + 1;
      END IF;
    END IF;

    SET v_idx = v_idx + 1;
  END WHILE;

  COMMIT;

  SELECT
    v_total AS total_rows,
    v_inserted_leads AS inserted_leads,
    v_inserted_followups AS inserted_followups;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `leads_drop_columns_after_updated_at`(
  IN p_active TINYINT(1)
)
BEGIN
  DECLARE v_pos INT DEFAULT 0;
  DECLARE v_col_name VARCHAR(150);
  DECLARE v_idx_name VARCHAR(150);
  DECLARE v_fk_name VARCHAR(150);
  DECLARE v_done INT DEFAULT 0;

  DECLARE col_cursor CURSOR FOR
    SELECT COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'leads'
      AND ORDINAL_POSITION > v_pos
    ORDER BY ORDINAL_POSITION DESC;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  SELECT ORDINAL_POSITION INTO v_pos
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'leads'
    AND COLUMN_NAME = 'updated_at'
  LIMIT 1;

  IF COALESCE(p_active, 0) <> 1 THEN
    SELECT COLUMN_NAME AS columns_to_drop
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'leads'
      AND ORDINAL_POSITION > v_pos
    ORDER BY ORDINAL_POSITION ASC;
  ELSE
    SET FOREIGN_KEY_CHECKS = 0;

    OPEN col_cursor;
    drop_loop: LOOP
      FETCH col_cursor INTO v_col_name;
      IF v_done = 1 THEN
        LEAVE drop_loop;
      END IF;

      SELECT MAX(CONSTRAINT_NAME) INTO v_fk_name
      FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'leads'
        AND COLUMN_NAME = v_col_name
        AND REFERENCED_TABLE_NAME IS NOT NULL;

      IF v_fk_name IS NOT NULL THEN
        SET @sql_fk = CONCAT('ALTER TABLE `leads` DROP FOREIGN KEY `', v_fk_name, '`');
        PREPARE stmt_fk FROM @sql_fk;
        EXECUTE stmt_fk;
        DEALLOCATE PREPARE stmt_fk;
      END IF;

      SELECT MAX(INDEX_NAME) INTO v_idx_name
      FROM INFORMATION_SCHEMA.STATISTICS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'leads'
        AND COLUMN_NAME = v_col_name
        AND INDEX_NAME <> 'PRIMARY';

      IF v_idx_name IS NOT NULL THEN
        SET @sql_idx = CONCAT('ALTER TABLE `leads` DROP INDEX `', v_idx_name, '`');
        PREPARE stmt_idx FROM @sql_idx;
        EXECUTE stmt_idx;
        DEALLOCATE PREPARE stmt_idx;
      END IF;

      SET @sql_col = CONCAT('ALTER TABLE `leads` DROP COLUMN `', v_col_name, '`');
      PREPARE stmt_col FROM @sql_col;
      EXECUTE stmt_col;
      DEALLOCATE PREPARE stmt_col;
    END LOOP;
    CLOSE col_cursor;

    SET FOREIGN_KEY_CHECKS = 1;
    SELECT 'All columns after updated_at dropped successfully.' AS message;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `lead_custom_fields_by_enquiries_get`(
  IN p_ef_ids TEXT,
  IN p_is_create TINYINT(1)
)
BEGIN
  SELECT
    cfs.section_id AS sectionId,
    cfs.section_name AS sectionName,
    cfs.sort_order AS sectionSortOrder,
    cf.field_id AS fieldId,
    cf.field_name AS fieldName,
    cf.field_label AS fieldLabel,
    cf.field_type AS fieldType,
    cf.sort_order AS fieldSortOrder,
    cf.is_required AS isRequired,
    cf.is_duplicate_check AS isDuplicateCheck,
    cf.is_indexed AS isIndexed,
    cf.show_in_lead AS showInLead,
    JSON_ARRAYAGG(
      IF(cfo.option_id IS NULL, NULL,
        JSON_OBJECT('optionId', cfo.option_id, 'optionLabel', cfo.option_label, 'sortOrder', cfo.sort_order)
      )
    ) AS optionsJson
  FROM custom_fields cf
  JOIN custom_field_sections cfs
    ON cfs.section_id = cf.section_id AND cfs.is_deleted = 0 AND cfs.is_active = 1
  LEFT JOIN custom_field_options cfo
    ON cfo.field_id = cf.field_id AND cfo.is_deleted = 0
  WHERE cf.is_deleted = 0
    AND cf.is_active = 1
    AND cf.field_id IN (
      SELECT DISTINCT ecf.field_id
      FROM ef_custom_fields ecf
      WHERE FIND_IN_SET(ecf.ef_id, p_ef_ids) > 0
    )
    AND (COALESCE(p_is_create, 0) = 0 OR cf.show_in_lead = 1)
  GROUP BY cf.field_id, cfs.section_id, cfs.section_name, cfs.sort_order
  ORDER BY cfs.sort_order ASC, cf.sort_order ASC, cf.field_label ASC;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `login_mobile`(
  IN p_username VARCHAR(100),
  IN p_password VARCHAR(255)
)
BEGIN
  SELECT
    u.user_id,
    u.user_name,
    u.username,
    u.email,
    u.phone,
    u.company_id,
    u.company_name,
    u.branch_id,
    u.branch_name,
    u.department_id,
    u.department_name,
    u.user_type_id,
    u.user_type_name,
    u.role_id,
    u.role_name,
    u.allow_app_login,
    u.team_members,
    u.is_active,
    u.is_deleted
  FROM `users` u
  WHERE u.username = TRIM(p_username)
    AND u.password = p_password
    AND u.allow_app_login = 1
    AND u.is_active = 1
    AND u.is_deleted = 0
  LIMIT 1;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `login_web`(
  IN p_username VARCHAR(100),
  IN p_password VARCHAR(255)
)
BEGIN
  SELECT
    u.user_id,
    u.user_name,
    u.username,
    u.email,
    u.phone,
    u.company_id,
    u.company_name,
    u.branch_id,
    u.branch_name,
    u.department_id,
    u.department_name,
    u.user_type_id,
    u.user_type_name,
    u.role_id,
    u.role_name,
    u.allow_app_login,
    u.team_members,
    u.is_active,
    u.is_deleted
  FROM `users` u
  WHERE u.username = TRIM(p_username)
    AND u.password = p_password
    AND u.is_active = 1
    AND u.is_deleted = 0
  LIMIT 1;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_appconfig_theme`(
  IN p_is_active TINYINT(1),
  IN p_color_name VARCHAR(20)
)
BEGIN
  IF LOWER(TRIM(p_color_name)) = 'orange' THEN
    UPDATE `app_config`
    SET
      `primary_color` = '#ea580c',
      `primary_hover` = '#c2410c',
      `primary_soft` = '#fff7ed',
      `primary_border` = '#fed7aa',
      `navbar_bg` = '#0f172a',
      `navbar_text` = '#f8fafc',
      `is_active` = COALESCE(p_is_active, 1)
    WHERE `config_id` = 1;
  ELSE
    UPDATE `app_config`
    SET
      `primary_color` = '#2563eb',
      `primary_hover` = '#1d4ed8',
      `primary_soft` = '#eff6ff',
      `primary_border` = '#bfdbfe',
      `navbar_bg` = '#0f172a',
      `navbar_text` = '#f8fafc',
      `is_active` = COALESCE(p_is_active, 1)
    WHERE `config_id` = 1;
  END IF;

  SELECT * FROM `app_config` WHERE `config_id` = 1;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_clear_application_data`(
  IN p_confirm INT
)
BEGIN
  DECLARE v_done INT DEFAULT 0;
  DECLARE v_col_name VARCHAR(150);
  DECLARE v_drop_list TEXT DEFAULT '';
  DECLARE v_dropped_count INT DEFAULT 0;
  DECLARE v_err_msg TEXT;

  DECLARE cur_custom_cols CURSOR FOR
    SELECT COLUMN_NAME
    FROM INFORMATION_SCHEMA.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE()
      AND TABLE_NAME = 'leads'
      AND COLUMN_NAME LIKE 'custom\\_field\\_%'
    ORDER BY ORDINAL_POSITION;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
    ROLLBACK;
    SELECT
      'ERROR' AS status,
      CONCAT('Failed to clear application data: ', v_err_msg) AS message;
  END;

  IF p_confirm <> 1 THEN
    SELECT
      'ABORTED' AS status,
      'Clearing aborted. Pass p_confirm = 1 to execute.' AS message;
  ELSE
    -- 1. Delete data in strict foreign-key dependency order (safe-update compatible)
    START TRANSACTION;

    DELETE FROM lead_documents WHERE lead_document_id > 0;
    DELETE FROM lead_followups WHERE follow_up_id > 0;
    DELETE FROM leads WHERE lead_id > 0;
    DELETE FROM user_menu_selection WHERE user_menu_selection_id > 0;
    DELETE FROM ef_custom_fields WHERE ef_custom_field_id > 0;
    DELETE FROM custom_fields WHERE field_id > 0;
    DELETE FROM custom_field_sections WHERE section_id > 0;
    DELETE FROM users WHERE user_id > 0;
    DELETE FROM status WHERE status_id > 0;
    DELETE FROM departments WHERE department_id > 0;
    DELETE FROM branches WHERE branch_id > 0;
    DELETE FROM companies WHERE company_id > 0;
    DELETE FROM enquiry_for WHERE enquiry_for_id > 0;
    DELETE FROM priorities WHERE priority_id > 0;
    DELETE FROM countries WHERE country_id > 0;
    DELETE FROM document_types WHERE document_type_id > 0;

    COMMIT;

    -- 2. Reset AUTO_INCREMENT counters on cleared tables
    ALTER TABLE lead_documents AUTO_INCREMENT = 1;
    ALTER TABLE lead_followups AUTO_INCREMENT = 1;
    ALTER TABLE leads AUTO_INCREMENT = 1;
    ALTER TABLE user_menu_selection AUTO_INCREMENT = 1;
    ALTER TABLE ef_custom_fields AUTO_INCREMENT = 1;
    ALTER TABLE custom_fields AUTO_INCREMENT = 1;
    ALTER TABLE custom_field_sections AUTO_INCREMENT = 1;
    ALTER TABLE users AUTO_INCREMENT = 1;
    ALTER TABLE status AUTO_INCREMENT = 1;
    ALTER TABLE departments AUTO_INCREMENT = 1;
    ALTER TABLE branches AUTO_INCREMENT = 1;
    ALTER TABLE companies AUTO_INCREMENT = 1;
    ALTER TABLE enquiry_for AUTO_INCREMENT = 1;
    ALTER TABLE priorities AUTO_INCREMENT = 1;
    ALTER TABLE countries AUTO_INCREMENT = 1;
    ALTER TABLE document_types AUTO_INCREMENT = 1;

    -- 3. Dynamically drop custom_field_* columns from leads
    OPEN cur_custom_cols;
    read_loop: LOOP
      FETCH cur_custom_cols INTO v_col_name;
      IF v_done = 1 THEN
        LEAVE read_loop;
      END IF;

      IF v_drop_list = '' THEN
        SET v_drop_list = CONCAT('DROP COLUMN `', v_col_name, '`');
      ELSE
        SET v_drop_list = CONCAT(v_drop_list, ', DROP COLUMN `', v_col_name, '`');
      END IF;
      SET v_dropped_count = v_dropped_count + 1;
    END LOOP;
    CLOSE cur_custom_cols;

    IF v_dropped_count > 0 THEN
      SET @v_alter_sql = CONCAT('ALTER TABLE `leads` ', v_drop_list);
      PREPARE stmt FROM @v_alter_sql;
      EXECUTE stmt;
      DEALLOCATE PREPARE stmt;
    END IF;

    SELECT
      'SUCCESS' AS status,
      v_dropped_count AS dropped_custom_columns,
      'Application data cleared and leads table restored to standard structure. Protected base tables preserved.' AS message;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_generate_test_data`(
  IN p_is_active INT,
  IN p_count INT
)
BEGIN
  DECLARE v_i INT DEFAULT 1;
  DECLARE v_done INT DEFAULT 0;
  DECLARE v_err_msg TEXT;

  -- Base / protected table references
  DECLARE v_user_type_id INT;
  DECLARE v_user_type_name VARCHAR(250);
  DECLARE v_role_id INT;
  DECLARE v_role_name VARCHAR(250);
  DECLARE v_status_type_id INT;
  DECLARE v_status_type_name VARCHAR(100);
  DECLARE v_view_in_id INT;
  DECLARE v_view_in_name VARCHAR(100);

  -- Dynamic custom-field column discovery
  DECLARE v_col_name VARCHAR(150);
  DECLARE v_data_type VARCHAR(64);
  DECLARE v_custom_cols_sql TEXT DEFAULT '';
  DECLARE v_custom_vals_sql TEXT DEFAULT '';
  DECLARE v_custom_col_count INT DEFAULT 0;

  -- Counters for final validation
  DECLARE v_cnt_companies INT DEFAULT 0;
  DECLARE v_cnt_branches INT DEFAULT 0;
  DECLARE v_cnt_departments INT DEFAULT 0;
  DECLARE v_cnt_users INT DEFAULT 0;
  DECLARE v_cnt_leads INT DEFAULT 0;
  DECLARE v_cnt_followups INT DEFAULT 0;
  DECLARE v_cnt_documents INT DEFAULT 0;

  -- Working IDs per iteration
  DECLARE v_company_id INT;
  DECLARE v_company_name VARCHAR(150);
  DECLARE v_branch_id INT;
  DECLARE v_branch_name VARCHAR(255);
  DECLARE v_dept_id INT;
  DECLARE v_dept_name VARCHAR(255);
  DECLARE v_user_id INT;
  DECLARE v_user_name VARCHAR(255);
  DECLARE v_ef_id INT;
  DECLARE v_ef_name VARCHAR(500);
  DECLARE v_priority_id INT;
  DECLARE v_priority_name VARCHAR(100);
  DECLARE v_status_id INT;
  DECLARE v_status_name VARCHAR(100);
  DECLARE v_doc_type_id INT;
  DECLARE v_doc_type_name VARCHAR(150);
  DECLARE v_section_id INT;
  DECLARE v_section_name VARCHAR(150);
  DECLARE v_field_id INT;
  DECLARE v_lead_id INT;
  DECLARE v_fu_count INT;
  DECLARE v_f INT;

  DECLARE cur_lead_custom CURSOR FOR
    SELECT c.COLUMN_NAME, c.DATA_TYPE
    FROM INFORMATION_SCHEMA.COLUMNS c
    WHERE c.TABLE_SCHEMA = DATABASE()
      AND c.TABLE_NAME = 'leads'
      AND c.COLUMN_NAME LIKE 'custom\\_field\\_%'
    ORDER BY c.ORDINAL_POSITION;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    GET DIAGNOSTICS CONDITION 1 v_err_msg = MESSAGE_TEXT;
    ROLLBACK;
    SELECT
      'ERROR' AS status,
      CONCAT('Test data generation failed: ', v_err_msg) AS message;
  END;

  IF p_is_active NOT IN (0, 1) THEN
    SELECT 'ERROR' AS status, 'p_is_active must be 0 or 1.' AS message;
  ELSEIF p_count IS NULL OR p_count <= 0 THEN
    SELECT 'ERROR' AS status, 'p_count must be greater than 0.' AS message;
  ELSE
    -- Fetch existing protected base-table references
    SELECT user_type_id, user_type_name INTO v_user_type_id, v_user_type_name
    FROM user_type WHERE delete_status = 0 LIMIT 1;

    SELECT role_id, role_name INTO v_role_id, v_role_name
    FROM user_roles LIMIT 1;

    SELECT status_type_id, status_type_name INTO v_status_type_id, v_status_type_name
    FROM status_types LIMIT 1;

    SELECT view_in_id, view_in_name INTO v_view_in_id, v_view_in_name
    FROM status_view_types LIMIT 1;

    -- Discover any existing dynamic custom_field_* columns in leads
    OPEN cur_lead_custom;
    col_loop: LOOP
      FETCH cur_lead_custom INTO v_col_name, v_data_type;
      IF v_done = 1 THEN
        LEAVE col_loop;
      END IF;

      SET v_custom_col_count = v_custom_col_count + 1;
      SET v_custom_cols_sql = CONCAT(v_custom_cols_sql, ', `', v_col_name, '`');

      IF v_data_type IN ('int', 'bigint', 'smallint', 'tinyint') THEN
        SET v_custom_vals_sql = CONCAT(v_custom_vals_sql, ', ', v_custom_col_count);
      ELSEIF v_data_type IN ('decimal', 'numeric', 'float', 'double') THEN
        SET v_custom_vals_sql = CONCAT(v_custom_vals_sql, ', 100.50');
      ELSEIF v_data_type = 'date' THEN
        SET v_custom_vals_sql = CONCAT(v_custom_vals_sql, ', CURDATE()');
      ELSEIF v_data_type IN ('datetime', 'timestamp') THEN
        SET v_custom_vals_sql = CONCAT(v_custom_vals_sql, ', NOW()');
      ELSE
        SET v_custom_vals_sql = CONCAT(v_custom_vals_sql, ', ''Sample ', v_col_name, '''');
      END IF;
    END LOOP;
    CLOSE cur_lead_custom;

    START TRANSACTION;

    -- 1. Generate Master & Dependent Records
    SET v_i = 1;
    WHILE v_i <= p_count DO
      -- Companies
      INSERT INTO companies (company_name, company_code, legal_name, email, phone, address, is_active, is_deleted)
      VALUES (
        CONCAT('Company ', v_i),
        CONCAT('COMP_', v_i),
        CONCAT('Company ', v_i, ' Pvt Ltd'),
        CONCAT('contact', v_i, '@company.com'),
        CONCAT('98', LPAD(v_i, 8, '0')),
        CONCAT(v_i, ' Business Park, City'),
        p_is_active,
        0
      );
      SET v_company_id = LAST_INSERT_ID();
      SET v_company_name = CONCAT('Company ', v_i);
      SET v_cnt_companies = v_cnt_companies + 1;

      -- Branches
      INSERT INTO branches (branch_name, company_id, company_name, address, phone, email, is_active, is_deleted)
      VALUES (
        CONCAT('Branch ', v_i),
        v_company_id,
        v_company_name,
        CONCAT(v_i, ' Main Road'),
        CONCAT('97', LPAD(v_i, 8, '0')),
        CONCAT('branch', v_i, '@company.com'),
        p_is_active,
        0
      );
      SET v_branch_id = LAST_INSERT_ID();
      SET v_branch_name = CONCAT('Branch ', v_i);
      SET v_cnt_branches = v_cnt_branches + 1;

      -- Departments
      INSERT INTO departments (department_name, company_id, company_name, branch_id, branch_name, is_active, is_deleted)
      VALUES (
        CONCAT('Department ', v_i),
        v_company_id,
        v_company_name,
        v_branch_id,
        v_branch_name,
        p_is_active,
        0
      );
      SET v_dept_id = LAST_INSERT_ID();
      SET v_dept_name = CONCAT('Department ', v_i);
      SET v_cnt_departments = v_cnt_departments + 1;

      -- Users
      INSERT INTO users (
        user_name, username, password, email, phone,
        company_id, company_name, branch_id, branch_name,
        department_id, department_name, user_type_id, user_type_name,
        role_id, role_name, allow_app_login, is_active, is_deleted
      )
      VALUES (
        CONCAT('User ', v_i),
        CONCAT('user_', v_i),
        'hashed_password',
        CONCAT('user', v_i, '@company.com'),
        CONCAT('96', LPAD(v_i, 8, '0')),
        v_company_id, v_company_name, v_branch_id, v_branch_name,
        v_dept_id, v_dept_name, v_user_type_id, v_user_type_name,
        v_role_id, v_role_name, 1, p_is_active, 0
      );
      SET v_user_id = LAST_INSERT_ID();
      SET v_user_name = CONCAT('User ', v_i);
      SET v_cnt_users = v_cnt_users + 1;

      -- Countries
      INSERT INTO countries (country_name, country_code, phone_code, is_active, is_deleted)
      VALUES (CONCAT('Country ', v_i), CONCAT('C', v_i), '+91', p_is_active, 0);

      -- Priorities
      INSERT INTO priorities (priority_name, is_active, is_deleted)
      VALUES (CONCAT('Priority ', v_i), p_is_active, 0);
      SET v_priority_id = LAST_INSERT_ID();
      SET v_priority_name = CONCAT('Priority ', v_i);

      -- Document Types
      INSERT INTO document_types (document_type_name, is_active, is_deleted)
      VALUES (CONCAT('DocType ', v_i), p_is_active, 0);
      SET v_doc_type_id = LAST_INSERT_ID();
      SET v_doc_type_name = CONCAT('DocType ', v_i);

      -- Enquiry For
      INSERT INTO enquiry_for (enquiry_for_name, is_active, is_deleted)
      VALUES (CONCAT('Enquiry ', v_i), p_is_active, 0);
      SET v_ef_id = LAST_INSERT_ID();
      SET v_ef_name = CONCAT('Enquiry ', v_i);

      -- Status
      INSERT INTO status (
        status_name, is_follow, color, sequence, is_transfer,
        status_type_id, status_type_name, view_in_id, view_in_name,
        is_active, is_deleted
      )
      VALUES (
        CONCAT('Status ', v_i), 1, '#007bff', v_i, 0,
        v_status_type_id, v_status_type_name, v_view_in_id, v_view_in_name,
        p_is_active, 0
      );
      SET v_status_id = LAST_INSERT_ID();
      SET v_status_name = CONCAT('Status ', v_i);

      -- Custom Field Sections & Custom Fields
      INSERT INTO custom_field_sections (section_name, is_active, is_deleted)
      VALUES (CONCAT('Section ', v_i), p_is_active, 0);
      SET v_section_id = LAST_INSERT_ID();
      SET v_section_name = CONCAT('Section ', v_i);

      INSERT INTO custom_fields (field_name, field_label, field_type, section_id, is_active, is_deleted)
      VALUES (CONCAT('field_', v_i), CONCAT('Field ', v_i), 'text', v_section_id, p_is_active, 0);
      SET v_field_id = LAST_INSERT_ID();

      INSERT INTO ef_custom_fields (ef_id, ef_name, field_id, field_name, section_id, section_name)
      VALUES (v_ef_id, v_ef_name, v_field_id, CONCAT('field_', v_i), v_section_id, v_section_name);

      -- Leads (Dynamic SQL to include any existing custom_field_* columns)
      SET @v_lead_sql = CONCAT(
        'INSERT INTO leads (',
        'lead_name, country_code, phone, email, address, ',
        'assigned_to, assigned_to_name, company_id, company_name, ',
        'branch_id, branch_name, department_id, department_name, ',
        'enquiry_for_id, enquiry_for_name, status_id, status_name, ',
        'is_follow, color, status_type_id, status_type_name, ',
        'priority_id, priority_name, follow_up_count, ',
        'created_by_user_id, created_by_user_name, is_deleted',
        v_custom_cols_sql,
        ') VALUES (',
        '''Lead ', v_i, ''', ''+91'', ''', CONCAT('95', LPAD(v_i, 8, '0')), ''', ',
        '''lead', v_i, '@example.com'', ''Address ', v_i, ''', ',
        v_user_id, ', ''', v_user_name, ''', ', v_company_id, ', ''', v_company_name, ''', ',
        v_branch_id, ', ''', v_branch_name, ''', ', v_dept_id, ', ''', v_dept_name, ''', ',
        v_ef_id, ', ''', v_ef_name, ''', ', v_status_id, ', ''', v_status_name, ''', ',
        '1, ''#007bff'', ', v_status_type_id, ', ''', v_status_type_name, ''', ',
        v_priority_id, ', ''', v_priority_name, ''', 1, ',
        v_user_id, ', ''', v_user_name, ''', 0',
        v_custom_vals_sql,
        ')'
      );

      PREPARE stmt_lead FROM @v_lead_sql;
      EXECUTE stmt_lead;
      DEALLOCATE PREPARE stmt_lead;

      SET v_lead_id = LAST_INSERT_ID();
      SET v_cnt_leads = v_cnt_leads + 1;

      -- Realistic distribution of follow-ups (1 to 3 per lead)
      SET v_fu_count = (v_i % 3) + 1;
      SET v_f = 1;
      WHILE v_f <= v_fu_count DO
        INSERT INTO lead_followups (
          lead_id, lead_name, phone, by_user_id, by_user_name,
          to_user_id, to_user_name, status_id, status_name,
          is_follow, color, status_type_id, status_type_name,
          branch_id, branch_name, department_id, department_name, remarks
        )
        VALUES (
          v_lead_id, CONCAT('Lead ', v_i), CONCAT('95', LPAD(v_i, 8, '0')),
          v_user_id, v_user_name, v_user_id, v_user_name,
          v_status_id, v_status_name, 1, '#007bff',
          v_status_type_id, v_status_type_name,
          v_branch_id, v_branch_name, v_dept_id, v_dept_name,
          CONCAT('Follow-up ', v_f, ' for Lead ', v_i)
        );
        SET v_cnt_followups = v_cnt_followups + 1;
        SET v_f = v_f + 1;
      END WHILE;

      -- Realistic distribution of lead_documents (every 2nd lead gets a document)
      IF (v_i % 2) = 0 THEN
        INSERT INTO lead_documents (
          lead_id, phone, document_type_id, document_type_name,
          document_name, document_path, uploaded_by_user_id, uploaded_by_user_name
        )
        VALUES (
          v_lead_id, CONCAT('95', LPAD(v_i, 8, '0')),
          v_doc_type_id, v_doc_type_name,
          CONCAT('doc_', v_i, '.pdf'), CONCAT('/uploads/doc_', v_i, '.pdf'),
          v_user_id, v_user_name
        );
        SET v_cnt_documents = v_cnt_documents + 1;
      END IF;

      SET v_i = v_i + 1;
    END WHILE;

    COMMIT;

    SELECT
      'SUCCESS' AS status,
      v_cnt_companies AS companies_inserted,
      v_cnt_branches AS branches_inserted,
      v_cnt_departments AS departments_inserted,
      v_cnt_users AS users_inserted,
      v_cnt_leads AS leads_inserted,
      v_cnt_followups AS lead_followups_inserted,
      v_cnt_documents AS lead_documents_inserted,
      v_custom_col_count AS populated_dynamic_custom_columns,
      'Test data generated successfully with valid foreign keys.' AS message;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `sp_reset_and_seed_enquiry_custom_defaults`(
  IN p_active TINYINT(1)
)
BEGIN
  DECLARE v_basic_id INT;
  DECLARE v_address_id INT;
  DECLARE v_priority_id INT;
  DECLARE v_ef_id INT;
  DECLARE v_ef_name VARCHAR(500) DEFAULT 'General Enquiry';

  IF COALESCE(p_active, 0) <> 1 THEN
    SELECT 'Pass 1 to truncate and seed enquiry_for, custom_field_sections, custom_fields, and ef_custom_fields.' AS message;
  ELSE
    SET FOREIGN_KEY_CHECKS = 0;
    TRUNCATE TABLE `ef_custom_fields`;
    TRUNCATE TABLE `custom_field_options`;
    TRUNCATE TABLE `custom_fields`;
    TRUNCATE TABLE `custom_field_sections`;
    TRUNCATE TABLE `enquiry_for`;
    SET FOREIGN_KEY_CHECKS = 1;

    -- 1. Seed default Enquiry For
    INSERT INTO `enquiry_for` (`enquiry_for_name`, `is_default`, `is_active`, `is_deleted`)
    VALUES (v_ef_name, 1, 1, 0);
    SET v_ef_id = LAST_INSERT_ID();

    -- 2. Seed default Sections (is_deletable = 0)
    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Basic Details', 1, 0, 1, 0);
    SET v_basic_id = LAST_INSERT_ID();

    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Address', 2, 0, 1, 0);
    SET v_address_id = LAST_INSERT_ID();

    INSERT INTO `custom_field_sections` (`section_name`, `sort_order`, `is_deletable`, `is_active`, `is_deleted`)
    VALUES ('Priority', 3, 0, 1, 0);
    SET v_priority_id = LAST_INSERT_ID();

    -- 3. Seed default Lead Fields (is_deletable = 0)
    INSERT INTO `custom_fields` (
      `field_name`, `field_label`, `field_type`, `section_id`, `sort_order`,
      `is_required`, `is_duplicate_check`, `is_indexed`, `show_in_lead`,
      `show_in_process_flow`, `has_multioption`, `has_one_value`, `is_deletable`, `is_active`, `is_deleted`
    ) VALUES
      ('lead_name',     'Lead Name',     'text',     v_basic_id,    1, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('country_code',  'Country Code',  'dropdown', v_basic_id,    2, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0),
      ('phone',         'Phone Number',  'text',     v_basic_id,    3, 1, 1, 1, 1, 0, 0, 0, 0, 1, 0),
      ('email',         'Email Address', 'text',     v_basic_id,    4, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('source_name',   'Source',        'dropdown', v_basic_id,    5, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0),
      ('address',       'Address',       'textarea', v_address_id,  1, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0),
      ('priority_name', 'Priority',      'dropdown', v_priority_id, 1, 0, 0, 0, 1, 0, 0, 1, 0, 1, 0);

    -- 4. Map all seeded default fields to the default Enquiry For
    INSERT INTO `ef_custom_fields` (`ef_id`, `ef_name`, `field_id`, `field_name`, `section_id`, `section_name`)
    SELECT
      v_ef_id,
      v_ef_name,
      cf.field_id,
      cf.field_name,
      cfs.section_id,
      cfs.section_name
    FROM `custom_fields` cf
    JOIN `custom_field_sections` cfs ON cfs.section_id = cf.section_id
    WHERE cf.is_deleted = 0;

    SELECT 'Truncated and seeded enquiry_for, sections, fields, and ef_custom_fields successfully.' AS message;
  END IF;
END$$
DELIMITER ;

DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `task_process_flow_get_next_task`(
  IN p_process_flow_string VARCHAR(255),
  IN p_lead_id INT,
  IN p_login_user_id INT
)
BEGIN
  DECLARE v_use_exact TINYINT(1) DEFAULT 0;
  DECLARE v_match_count INT DEFAULT 0;
  DECLARE v_flow_id INT DEFAULT NULL;

  -- 1. Check exact match count first
  SELECT COUNT(*) INTO v_match_count
  FROM process_flow
  WHERE is_deleted = 0
    AND is_active = 1
    AND process_flow_string = p_process_flow_string;

  IF v_match_count > 0 THEN
    SET v_use_exact = 1;
  ELSE
    -- 2. Fallback to prefix match count
    SELECT COUNT(*) INTO v_match_count
    FROM process_flow
    WHERE is_deleted = 0
      AND is_active = 1
      AND process_flow_string LIKE CONCAT(p_process_flow_string, '-%');
  END IF;

  -- Result set 1: Matched flow(s)
  SELECT
    pf.flow_id AS flowId,
    pf.process_flow_string AS processFlowString,
    pf.enquiry_for_id AS enquiryForId,
    pf.enquiry_for_name AS enquiryForName,
    pf.task_type_id AS taskTypeId,
    pf.task_type_name AS taskTypeName,
    pf.status_id AS statusId,
    pf.status_name AS statusName,
    pf.update_in_lead_status AS updateInLeadStatus,
    pf.lead_status_id AS leadStatusId,
    pf.lead_status_name AS leadStatusName,
    pf.template_id AS templateId,
    pf.msg_template_id AS msgTemplateId
  FROM process_flow pf
  WHERE pf.is_deleted = 0
    AND pf.is_active = 1
    AND (
      (v_use_exact = 1 AND pf.process_flow_string = p_process_flow_string)
      OR
      (v_use_exact = 0 AND pf.process_flow_string LIKE CONCAT(p_process_flow_string, '-%'))
    )
  ORDER BY pf.flow_id ASC;

  IF v_match_count = 1 THEN
    SELECT pf.flow_id INTO v_flow_id
    FROM process_flow pf
    WHERE pf.is_deleted = 0
      AND pf.is_active = 1
      AND (
        (v_use_exact = 1 AND pf.process_flow_string = p_process_flow_string)
        OR
        (v_use_exact = 0 AND pf.process_flow_string LIKE CONCAT(p_process_flow_string, '-%'))
      )
    ORDER BY pf.flow_id ASC
    LIMIT 1;

    -- Result set 2: Custom fields for the single matched flow
    SELECT
      pfcf.id,
      pfcf.flow_id AS flowId,
      pfcf.custom_field_id AS customFieldId,
      pfcf.custom_field_name AS customFieldName,
      pfcf.custom_field_type AS customFieldType,
      pfcf.option_id AS optionId,
      pfcf.option_name AS optionName,
      pfcf.is_view_only AS isViewOnly,
      pfcf.is_event AS isEvent,
      pfcf.is_flow AS isFlow,
      pfcf.is_data_entry AS isDataEntry,
      pfcf.is_mandatory AS isMandatory,
      cf.field_name AS fieldName,
      cf.update_in_task AS updateInTask,
      COALESCE(
        (
          SELECT JSON_ARRAYAGG(
            JSON_OBJECT('optionId', o.option_id, 'optionLabel', o.option_label)
          )
          FROM (
            SELECT option_id, option_label
            FROM custom_field_options
            WHERE field_id = pfcf.custom_field_id AND is_deleted = 0
            ORDER BY sort_order ASC, option_id ASC
          ) AS o
        ),
        JSON_ARRAY()
      ) AS options
    FROM process_flow_custom_fields pfcf
    LEFT JOIN custom_fields cf ON cf.field_id = pfcf.custom_field_id
    WHERE pfcf.flow_id = v_flow_id AND pfcf.is_deleted = 0
    ORDER BY pfcf.id ASC;

    -- Result set 3: Documents for the single matched flow + latest lead_documents
    SELECT
      pfd.Process_Flow_Documents_Id AS processFlowDocumentId,
      pfd.flow_id AS flowId,
      pfd.Document_Type_Id AS documentTypeId,
      pfd.Document_Name AS documentName,
      pfd.is_view AS isView,
      pfd.is_select AS isSelect,
      pfd.is_mandatory AS isMandatory,
      (
        SELECT ld.document_path
        FROM lead_documents ld
        WHERE ld.lead_id = p_lead_id
          AND ld.document_type_id = pfd.Document_Type_Id
          AND ld.is_deleted = 0
        ORDER BY ld.lead_document_id DESC
        LIMIT 1
      ) AS documentPath,
      (
        SELECT ld.document_name
        FROM lead_documents ld
        WHERE ld.lead_id = p_lead_id
          AND ld.document_type_id = pfd.Document_Type_Id
          AND ld.is_deleted = 0
        ORDER BY ld.lead_document_id DESC
        LIMIT 1
      ) AS uploadedFileName
    FROM process_flow_documents pfd
    WHERE pfd.flow_id = v_flow_id AND pfd.is_deleted = 0
    ORDER BY pfd.Process_Flow_Documents_Id ASC;

    -- Result set 4: Next tasks
    SELECT
      flow_task_id AS flowTaskId,
      flow_id AS flowId,
      company_id AS companyId,
      company_name AS companyName,
      branch_id AS branchId,
      branch_name AS branchName,
      department_id AS departmentId,
      department_name AS departmentName,
      task_type_id AS taskTypeId,
      task_name AS taskName,
      Show_User AS showUser,
      user_id AS userId,
      user_name AS userName
    FROM process_flow_task
    WHERE flow_id = v_flow_id AND is_deleted = 0
    ORDER BY flow_task_id ASC;

  ELSEIF v_match_count > 1 THEN
    -- Result set 2: Distinct is_event = 1 or is_flow = 1 custom fields across candidate flows
    SELECT
      MIN(pfcf.id) AS id,
      MIN(pfcf.flow_id) AS flowId,
      pfcf.custom_field_id AS customFieldId,
      MAX(pfcf.custom_field_name) AS customFieldName,
      MAX(pfcf.custom_field_type) AS customFieldType,
      MAX(pfcf.option_id) AS optionId,
      MAX(pfcf.option_name) AS optionName,
      MAX(pfcf.is_view_only) AS isViewOnly,
      MAX(pfcf.is_event) AS isEvent,
      MAX(pfcf.is_flow) AS isFlow,
      MAX(pfcf.is_data_entry) AS isDataEntry,
      MAX(pfcf.is_mandatory) AS isMandatory,
      MAX(cf.field_name) AS fieldName,
      MAX(cf.update_in_task) AS updateInTask,
      COALESCE(
        (
          SELECT JSON_ARRAYAGG(
            JSON_OBJECT('optionId', o.option_id, 'optionLabel', o.option_label)
          )
          FROM (
            SELECT option_id, option_label
            FROM custom_field_options
            WHERE field_id = pfcf.custom_field_id AND is_deleted = 0
            ORDER BY sort_order ASC, option_id ASC
          ) AS o
        ),
        JSON_ARRAY()
      ) AS options
    FROM process_flow_custom_fields pfcf
    INNER JOIN process_flow pf ON pf.flow_id = pfcf.flow_id
    LEFT JOIN custom_fields cf ON cf.field_id = pfcf.custom_field_id
    WHERE pf.is_deleted = 0
      AND pf.is_active = 1
      AND (
        (v_use_exact = 1 AND pf.process_flow_string = p_process_flow_string)
        OR
        (v_use_exact = 0 AND pf.process_flow_string LIKE CONCAT(p_process_flow_string, '-%'))
      )
      AND pfcf.is_deleted = 0
      AND (pfcf.is_event = 1 OR pfcf.is_flow = 1)
    GROUP BY pfcf.custom_field_id
    ORDER BY pfcf.custom_field_id ASC;

    SELECT NULL AS processFlowDocumentId WHERE 1 = 0;
    SELECT NULL AS flowTaskId WHERE 1 = 0;
  ELSE
    SELECT NULL AS id WHERE 1 = 0;
    SELECT NULL AS processFlowDocumentId WHERE 1 = 0;
    SELECT NULL AS flowTaskId WHERE 1 = 0;
  END IF;
END$$
DELIMITER ;
