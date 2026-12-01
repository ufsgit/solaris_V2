-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: localhost    Database: solarisnew
-- ------------------------------------------------------
-- Server version	8.0.45

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!50503 SET NAMES utf8 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Table structure for table `branches`
--

DROP TABLE IF EXISTS `branches`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `branches` (
  `branch_id` int NOT NULL AUTO_INCREMENT,
  `branch_name` varchar(255) NOT NULL,
  `company_id` int NOT NULL,
  `company_name` varchar(150) NOT NULL,
  `address` text,
  `phone` varchar(20) DEFAULT NULL,
  `pincode` varchar(10) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `contact_person` varchar(255) DEFAULT NULL,
  `gst_no` varchar(50) DEFAULT NULL,
  `pan_card_no` varchar(50) DEFAULT NULL,
  `bank_name` varchar(255) DEFAULT NULL,
  `bank_holder_name` varchar(255) DEFAULT NULL,
  `bank_account_no` varchar(50) DEFAULT NULL,
  `ifsc_code` varchar(20) DEFAULT NULL,
  `bank_branch` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`branch_id`),
  KEY `idx_branches_company_id` (`company_id`),
  CONSTRAINT `fk_branches_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `branches`
--

LOCK TABLES `branches` WRITE;
/*!40000 ALTER TABLE `branches` DISABLE KEYS */;
/*!40000 ALTER TABLE `branches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `companies`
--

DROP TABLE IF EXISTS `companies`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `companies` (
  `company_id` int NOT NULL AUTO_INCREMENT,
  `company_name` varchar(150) NOT NULL,
  `company_code` varchar(50) NOT NULL,
  `legal_name` varchar(200) DEFAULT NULL,
  `email` varchar(150) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `address` text,
  `gst_number` varchar(20) DEFAULT NULL,
  `logo` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`company_id`),
  UNIQUE KEY `company_code` (`company_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `companies`
--

LOCK TABLES `companies` WRITE;
/*!40000 ALTER TABLE `companies` DISABLE KEYS */;
/*!40000 ALTER TABLE `companies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `companyurl`
--

DROP TABLE IF EXISTS `companyurl`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `companyurl` (
  `companyurl_id` int NOT NULL AUTO_INCREMENT,
  `company_code` varchar(100) NOT NULL,
  `company_url` varchar(500) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`companyurl_id`),
  UNIQUE KEY `uq_companyurl_code` (`company_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `companyurl`
--

LOCK TABLES `companyurl` WRITE;
/*!40000 ALTER TABLE `companyurl` DISABLE KEYS */;
/*!40000 ALTER TABLE `companyurl` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `countries`
--

DROP TABLE IF EXISTS `countries`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `countries` (
  `country_id` int NOT NULL AUTO_INCREMENT,
  `country_name` varchar(150) NOT NULL,
  `country_code` varchar(10) NOT NULL,
  `phone_code` varchar(10) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`country_id`),
  UNIQUE KEY `uq_country_code` (`country_code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `countries`
--

LOCK TABLES `countries` WRITE;
/*!40000 ALTER TABLE `countries` DISABLE KEYS */;
/*!40000 ALTER TABLE `countries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `custom_field_sections`
--

DROP TABLE IF EXISTS `custom_field_sections`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `custom_field_sections` (
  `section_id` int NOT NULL AUTO_INCREMENT,
  `section_name` varchar(150) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`section_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_field_sections`
--

LOCK TABLES `custom_field_sections` WRITE;
/*!40000 ALTER TABLE `custom_field_sections` DISABLE KEYS */;
/*!40000 ALTER TABLE `custom_field_sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `custom_fields`
--

DROP TABLE IF EXISTS `custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `custom_fields` (
  `field_id` int NOT NULL AUTO_INCREMENT,
  `field_name` varchar(150) NOT NULL,
  `field_label` varchar(150) NOT NULL,
  `field_type` varchar(50) NOT NULL,
  `field_options` json DEFAULT NULL,
  `section_id` int NOT NULL,
  `is_required` tinyint(1) NOT NULL DEFAULT '0',
  `is_duplicate_check` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`field_id`),
  UNIQUE KEY `uq_custom_fields_field_name` (`field_name`),
  KEY `idx_custom_fields_section_id` (`section_id`),
  CONSTRAINT `fk_custom_fields_section` FOREIGN KEY (`section_id`) REFERENCES `custom_field_sections` (`section_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_fields`
--

LOCK TABLES `custom_fields` WRITE;
/*!40000 ALTER TABLE `custom_fields` DISABLE KEYS */;
/*!40000 ALTER TABLE `custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `departments`
--

DROP TABLE IF EXISTS `departments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `departments` (
  `department_id` int NOT NULL AUTO_INCREMENT,
  `department_name` varchar(255) NOT NULL,
  `company_id` int NOT NULL,
  `company_name` varchar(150) NOT NULL,
  `branch_id` int NOT NULL,
  `branch_name` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  KEY `idx_departments_company_id` (`company_id`),
  KEY `idx_departments_branch_id` (`branch_id`),
  CONSTRAINT `fk_departments_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_departments_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `document_types`
--

DROP TABLE IF EXISTS `document_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `document_types` (
  `document_type_id` int NOT NULL AUTO_INCREMENT,
  `document_type_name` varchar(150) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`document_type_id`),
  UNIQUE KEY `uq_document_type_name` (`document_type_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document_types`
--

LOCK TABLES `document_types` WRITE;
/*!40000 ALTER TABLE `document_types` DISABLE KEYS */;
/*!40000 ALTER TABLE `document_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `ef_custom_fields`
--

DROP TABLE IF EXISTS `ef_custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `ef_custom_fields` (
  `ef_custom_field_id` int NOT NULL AUTO_INCREMENT,
  `ef_id` int NOT NULL,
  `ef_name` varchar(500) NOT NULL,
  `field_id` int NOT NULL,
  `field_name` varchar(150) NOT NULL,
  `section_id` int NOT NULL,
  `section_name` varchar(150) NOT NULL,
  PRIMARY KEY (`ef_custom_field_id`),
  UNIQUE KEY `uq_ef_custom_field` (`ef_id`,`field_id`),
  KEY `idx_ef_custom_fields_field_id` (`field_id`),
  KEY `idx_ef_custom_fields_section_id` (`section_id`),
  CONSTRAINT `fk_ef_custom_fields_ef` FOREIGN KEY (`ef_id`) REFERENCES `enquiry_for` (`enquiry_for_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_ef_custom_fields_field` FOREIGN KEY (`field_id`) REFERENCES `custom_fields` (`field_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ef_custom_fields`
--

LOCK TABLES `ef_custom_fields` WRITE;
/*!40000 ALTER TABLE `ef_custom_fields` DISABLE KEYS */;
/*!40000 ALTER TABLE `ef_custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `enquiry_for`
--

DROP TABLE IF EXISTS `enquiry_for`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `enquiry_for` (
  `enquiry_for_id` int NOT NULL AUTO_INCREMENT,
  `enquiry_for_name` varchar(500) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`enquiry_for_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquiry_for`
--

LOCK TABLES `enquiry_for` WRITE;
/*!40000 ALTER TABLE `enquiry_for` DISABLE KEYS */;
/*!40000 ALTER TABLE `enquiry_for` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_documents`
--

DROP TABLE IF EXISTS `lead_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_documents` (
  `lead_document_id` int NOT NULL AUTO_INCREMENT,
  `lead_id` int NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `document_type_id` int NOT NULL,
  `document_type_name` varchar(150) NOT NULL,
  `document_name` varchar(255) NOT NULL,
  `document_path` varchar(500) NOT NULL,
  `uploaded_by_user_id` int NOT NULL,
  `uploaded_by_user_name` varchar(255) NOT NULL,
  `uploaded_at` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`lead_document_id`),
  KEY `idx_lead_documents_lead_id` (`lead_id`),
  KEY `idx_lead_documents_type_id` (`document_type_id`),
  KEY `idx_lead_documents_uploaded_by` (`uploaded_by_user_id`),
  CONSTRAINT `fk_lead_documents_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_documents_type` FOREIGN KEY (`document_type_id`) REFERENCES `document_types` (`document_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_documents_uploaded_by` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_documents`
--

LOCK TABLES `lead_documents` WRITE;
/*!40000 ALTER TABLE `lead_documents` DISABLE KEYS */;
/*!40000 ALTER TABLE `lead_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_followups`
--

DROP TABLE IF EXISTS `lead_followups`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_followups` (
  `follow_up_id` int NOT NULL AUTO_INCREMENT,
  `lead_id` int NOT NULL,
  `lead_name` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `entry_date_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `actual_follow_up_date` datetime DEFAULT NULL,
  `next_follow_up_date` datetime DEFAULT NULL,
  `follow_up_time` time DEFAULT NULL,
  `by_user_id` int DEFAULT NULL,
  `by_user_name` varchar(255) DEFAULT NULL,
  `to_user_id` int DEFAULT NULL,
  `to_user_name` varchar(255) DEFAULT NULL,
  `status_id` int DEFAULT NULL,
  `status_name` varchar(100) DEFAULT NULL,
  `is_follow` tinyint(1) NOT NULL DEFAULT '0',
  `color` varchar(20) DEFAULT '#000000',
  `status_type_id` int DEFAULT NULL,
  `status_type_name` varchar(100) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `remarks` text,
  `reminder_sent` tinyint(1) NOT NULL DEFAULT '0',
  `transfer_status_id` int DEFAULT NULL,
  `transfer_status_name` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`follow_up_id`),
  KEY `idx_lead_followups_lead_id` (`lead_id`),
  KEY `idx_lead_followups_by_user_id` (`by_user_id`),
  KEY `idx_lead_followups_to_user_id` (`to_user_id`),
  KEY `idx_lead_followups_status_id` (`status_id`),
  KEY `idx_lead_followups_branch_id` (`branch_id`),
  KEY `idx_lead_followups_department_id` (`department_id`),
  KEY `idx_lead_followups_entry_date` (`entry_date_time`),
  KEY `idx_lead_followups_actual_date` (`actual_follow_up_date`),
  KEY `idx_lead_followups_next_date` (`next_follow_up_date`),
  KEY `fk_lead_followups_status_type` (`status_type_id`),
  CONSTRAINT `fk_lead_followups_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_by_user` FOREIGN KEY (`by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_status` FOREIGN KEY (`status_id`) REFERENCES `status` (`status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_followups`
--

LOCK TABLES `lead_followups` WRITE;
/*!40000 ALTER TABLE `lead_followups` DISABLE KEYS */;
/*!40000 ALTER TABLE `lead_followups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `leads`
--

DROP TABLE IF EXISTS `leads`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `leads` (
  `lead_id` int NOT NULL AUTO_INCREMENT,
  `lead_name` varchar(255) NOT NULL,
  `country_code` varchar(10) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `address` text,
  `assigned_to` int DEFAULT NULL,
  `assigned_to_name` varchar(255) DEFAULT NULL,
  `user_list` text,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `enquiry_for_id` int DEFAULT NULL,
  `enquiry_for_name` varchar(500) DEFAULT NULL,
  `status_id` int DEFAULT NULL,
  `status_name` varchar(100) DEFAULT NULL,
  `is_follow` tinyint(1) NOT NULL DEFAULT '0',
  `color` varchar(20) DEFAULT '#000000',
  `status_type_id` int DEFAULT NULL,
  `status_type_name` varchar(100) DEFAULT NULL,
  `priority_id` int DEFAULT NULL,
  `priority_name` varchar(100) DEFAULT NULL,
  `follow_up_count` int NOT NULL DEFAULT '0',
  `follow_up_date` datetime DEFAULT NULL,
  `last_follow_up_date` datetime DEFAULT NULL,
  `sale_won_date` datetime DEFAULT NULL,
  `sale_won_by_id` int DEFAULT NULL,
  `sale_won_by_name` varchar(255) DEFAULT NULL,
  `sale_lost_date` datetime DEFAULT NULL,
  `sale_lost_by_id` int DEFAULT NULL,
  `sale_lost_by_name` varchar(255) DEFAULT NULL,
  `loss_reason` text,
  `created_by_user_id` int NOT NULL,
  `created_by_user_name` varchar(255) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`lead_id`),
  KEY `idx_leads_assigned_to` (`assigned_to`),
  KEY `idx_leads_company_id` (`company_id`),
  KEY `idx_leads_branch_id` (`branch_id`),
  KEY `idx_leads_department_id` (`department_id`),
  KEY `idx_leads_enquiry_for_id` (`enquiry_for_id`),
  KEY `idx_leads_status_id` (`status_id`),
  KEY `idx_leads_status_type_id` (`status_type_id`),
  KEY `idx_leads_priority_id` (`priority_id`),
  KEY `idx_leads_follow_up_date` (`follow_up_date`),
  KEY `idx_leads_created_at` (`created_at`),
  KEY `fk_leads_sale_won_by` (`sale_won_by_id`),
  KEY `fk_leads_sale_lost_by` (`sale_lost_by_id`),
  KEY `fk_leads_created_by` (`created_by_user_id`),
  CONSTRAINT `fk_leads_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_created_by` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_enquiry_for` FOREIGN KEY (`enquiry_for_id`) REFERENCES `enquiry_for` (`enquiry_for_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_priority` FOREIGN KEY (`priority_id`) REFERENCES `priorities` (`priority_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_sale_lost_by` FOREIGN KEY (`sale_lost_by_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_sale_won_by` FOREIGN KEY (`sale_won_by_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_status` FOREIGN KEY (`status_id`) REFERENCES `status` (`status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leads`
--

LOCK TABLES `leads` WRITE;
/*!40000 ALTER TABLE `leads` DISABLE KEYS */;
/*!40000 ALTER TABLE `leads` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `menus`
--

DROP TABLE IF EXISTS `menus`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `menus` (
  `menu_id` int NOT NULL,
  `menu_name` varchar(250) NOT NULL,
  `menu_order` int NOT NULL DEFAULT '0',
  `menu_order_sub` int DEFAULT NULL,
  `is_view` tinyint(1) NOT NULL DEFAULT '0',
  `is_save` tinyint(1) NOT NULL DEFAULT '0',
  `is_edit` tinyint(1) NOT NULL DEFAULT '0',
  `is_delete` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`menu_id`),
  KEY `idx_menus_display_order` (`menu_order`,`menu_order_sub`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `menus`
--

LOCK TABLES `menus` WRITE;
/*!40000 ALTER TABLE `menus` DISABLE KEYS */;
/*!40000 ALTER TABLE `menus` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `priorities`
--

DROP TABLE IF EXISTS `priorities`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `priorities` (
  `priority_id` int NOT NULL AUTO_INCREMENT,
  `priority_name` varchar(100) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`priority_id`),
  UNIQUE KEY `uq_priority_name` (`priority_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `priorities`
--

LOCK TABLES `priorities` WRITE;
/*!40000 ALTER TABLE `priorities` DISABLE KEYS */;
/*!40000 ALTER TABLE `priorities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `status`
--

DROP TABLE IF EXISTS `status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `status` (
  `status_id` int NOT NULL AUTO_INCREMENT,
  `status_name` varchar(100) NOT NULL,
  `is_follow` tinyint(1) NOT NULL DEFAULT '0',
  `color` varchar(20) DEFAULT '#000000',
  `sequence` int NOT NULL DEFAULT '0',
  `is_transfer` tinyint(1) NOT NULL DEFAULT '0',
  `trans_department_id` int DEFAULT NULL,
  `trans_department_name` varchar(255) DEFAULT NULL,
  `status_type_id` int DEFAULT NULL,
  `status_type_name` varchar(100) DEFAULT NULL,
  `view_in_id` int NOT NULL,
  `view_in_name` varchar(100) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`status_id`),
  KEY `idx_status_type_id` (`status_type_id`),
  KEY `idx_status_view_in_id` (`view_in_id`),
  KEY `idx_status_trans_department_id` (`trans_department_id`),
  CONSTRAINT `fk_status_trans_department` FOREIGN KEY (`trans_department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_status_view_type` FOREIGN KEY (`view_in_id`) REFERENCES `status_view_types` (`view_in_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `status`
--

LOCK TABLES `status` WRITE;
/*!40000 ALTER TABLE `status` DISABLE KEYS */;
/*!40000 ALTER TABLE `status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `status_types`
--

DROP TABLE IF EXISTS `status_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `status_types` (
  `status_type_id` int NOT NULL AUTO_INCREMENT,
  `status_type_name` varchar(100) NOT NULL,
  PRIMARY KEY (`status_type_id`),
  UNIQUE KEY `uq_status_type_name` (`status_type_name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `status_types`
--

LOCK TABLES `status_types` WRITE;
/*!40000 ALTER TABLE `status_types` DISABLE KEYS */;
INSERT INTO `status_types` VALUES (2,'Loss'),(1,'Won');
/*!40000 ALTER TABLE `status_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `status_view_types`
--

DROP TABLE IF EXISTS `status_view_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `status_view_types` (
  `view_in_id` int NOT NULL AUTO_INCREMENT,
  `view_in_name` varchar(100) NOT NULL,
  PRIMARY KEY (`view_in_id`),
  UNIQUE KEY `uq_status_view_name` (`view_in_name`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `status_view_types`
--

LOCK TABLES `status_view_types` WRITE;
/*!40000 ALTER TABLE `status_view_types` DISABLE KEYS */;
INSERT INTO `status_view_types` VALUES (1,'Lead'),(2,'Task');
/*!40000 ALTER TABLE `status_view_types` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_menu_selection`
--

DROP TABLE IF EXISTS `user_menu_selection`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_menu_selection` (
  `user_menu_selection_id` int NOT NULL AUTO_INCREMENT,
  `menu_id` int NOT NULL,
  `menu_name` varchar(250) NOT NULL,
  `menu_order` int NOT NULL DEFAULT '0',
  `menu_order_sub` int DEFAULT NULL,
  `user_id` int NOT NULL,
  `is_view` tinyint(1) NOT NULL DEFAULT '0',
  `is_save` tinyint(1) NOT NULL DEFAULT '0',
  `is_edit` tinyint(1) NOT NULL DEFAULT '0',
  `is_delete` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`user_menu_selection_id`),
  UNIQUE KEY `uq_user_menu` (`user_id`,`menu_id`),
  KEY `idx_user_menu_order` (`user_id`,`menu_order`,`menu_order_sub`),
  KEY `idx_user_menu_selection_menu_id` (`menu_id`),
  CONSTRAINT `fk_user_menu_selection_menu` FOREIGN KEY (`menu_id`) REFERENCES `menus` (`menu_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_user_menu_selection_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_menu_selection`
--

LOCK TABLES `user_menu_selection` WRITE;
/*!40000 ALTER TABLE `user_menu_selection` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_menu_selection` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_roles`
--

DROP TABLE IF EXISTS `user_roles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_roles` (
  `role_id` int NOT NULL AUTO_INCREMENT,
  `role_name` varchar(250) NOT NULL,
  PRIMARY KEY (`role_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_roles`
--

LOCK TABLES `user_roles` WRITE;
/*!40000 ALTER TABLE `user_roles` DISABLE KEYS */;
/*!40000 ALTER TABLE `user_roles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `user_type`
--

DROP TABLE IF EXISTS `user_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_type` (
  `user_type_id` int NOT NULL,
  `user_type_name` varchar(250) DEFAULT NULL,
  `delete_status` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`user_type_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_type`
--

LOCK TABLES `user_type` WRITE;
/*!40000 ALTER TABLE `user_type` DISABLE KEYS */;
INSERT INTO `user_type` VALUES (1,'Admin',0),(2,'Staff',0);
/*!40000 ALTER TABLE `user_type` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `users`
--

DROP TABLE IF EXISTS `users`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `user_name` varchar(255) NOT NULL,
  `username` varchar(100) NOT NULL,
  `password` varchar(255) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `company_id` int NOT NULL,
  `company_name` varchar(150) NOT NULL,
  `branch_id` int NOT NULL,
  `branch_name` varchar(255) NOT NULL,
  `department_id` int NOT NULL,
  `department_name` varchar(255) NOT NULL,
  `user_type_id` int NOT NULL DEFAULT '2',
  `user_type_name` varchar(250) NOT NULL DEFAULT 'Staff',
  `role_id` int DEFAULT NULL,
  `role_name` varchar(250) DEFAULT NULL,
  `allow_app_login` tinyint(1) NOT NULL DEFAULT '0',
  `team_members` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_username` (`username`),
  KEY `idx_users_company_id` (`company_id`),
  KEY `idx_users_branch_id` (`branch_id`),
  KEY `idx_users_department_id` (`department_id`),
  KEY `idx_users_user_type_id` (`user_type_id`),
  KEY `idx_users_role_id` (`role_id`),
  CONSTRAINT `fk_users_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `user_roles` (`role_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_user_type` FOREIGN KEY (`user_type_id`) REFERENCES `user_type` (`user_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-01 14:47:25
