DELIMITER $$
CREATE DEFINER=`root`@`localhost` PROCEDURE `get_company_url`(
  IN p_company_code VARCHAR(100)
)
BEGIN
  SELECT companyurl_id, company_code, company_url, company_name, company_logo
  FROM companyurl
  WHERE company_code = TRIM(p_company_code)
    AND is_active = 1
    AND is_deleted = 0
  LIMIT 1;
END$$
DELIMITER ;
SELECT * FROM solarisv2.users;