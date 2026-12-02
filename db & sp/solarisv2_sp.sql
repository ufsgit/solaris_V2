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
