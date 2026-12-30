-- MySQL dump 10.13  Distrib 8.0.45, for Win64 (x86_64)
--
-- Host: 127.0.0.1    Database: solarisv2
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
-- Table structure for table `app_config`
--

DROP TABLE IF EXISTS `app_config`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `app_config` (
  `config_id` int NOT NULL AUTO_INCREMENT,
  `company_name` varchar(150) DEFAULT NULL,
  `company_logo` varchar(500) DEFAULT NULL,
  `primary_color` varchar(20) NOT NULL DEFAULT '#2563eb',
  `primary_hover` varchar(20) NOT NULL DEFAULT '#1d4ed8',
  `primary_soft` varchar(20) NOT NULL DEFAULT '#eff6ff',
  `primary_border` varchar(20) NOT NULL DEFAULT '#bfdbfe',
  `navbar_bg` varchar(20) NOT NULL DEFAULT '#0f172a',
  `navbar_text` varchar(20) NOT NULL DEFAULT '#f8fafc',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  PRIMARY KEY (`config_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `app_config`
--

LOCK TABLES `app_config` WRITE;
/*!40000 ALTER TABLE `app_config` DISABLE KEYS */;
INSERT INTO `app_config` VALUES (1,'Solaris1','/uploads/logos/companylogo/companylogo.jpg','#ea580c','#c2410c','#fff7ed','#fed7aa','#0f172a','#f8fafc',1);
/*!40000 ALTER TABLE `app_config` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `audit_logs`
--

DROP TABLE IF EXISTS `audit_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `audit_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `entity_type` varchar(100) NOT NULL,
  `entity_id` bigint unsigned NOT NULL,
  `action` varchar(50) NOT NULL,
  `old_data_json` json DEFAULT NULL,
  `new_data_json` json DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_audit_logs_company_id` (`company_id`),
  KEY `idx_audit_logs_user_id` (`user_id`),
  KEY `idx_audit_logs_entity` (`entity_type`,`entity_id`),
  KEY `idx_audit_logs_created_at` (`created_at`),
  CONSTRAINT `fk_audit_logs_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_audit_logs_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `audit_logs`
--

LOCK TABLES `audit_logs` WRITE;
/*!40000 ALTER TABLE `audit_logs` DISABLE KEYS */;
INSERT INTO `audit_logs` VALUES (1,18,'Company 18',20,'User 20','fdg',1,'delte','{\"status\": \"old\"}','{\"status\": \"new \"}',1,0,'2026-12-30 09:41:47','2026-12-30 09:44:12');
/*!40000 ALTER TABLE `audit_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bom_headers`
--

DROP TABLE IF EXISTS `bom_headers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bom_headers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `finished_item_id` bigint unsigned NOT NULL,
  `finished_item_name` varchar(255) DEFAULT NULL,
  `bom_name` varchar(255) NOT NULL,
  `version` varchar(50) NOT NULL DEFAULT '1.0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bom_headers_item_version` (`company_id`,`finished_item_id`,`version`),
  KEY `idx_bom_headers_company_id` (`company_id`),
  KEY `idx_bom_headers_finished_item_id` (`finished_item_id`),
  CONSTRAINT `fk_bom_headers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_bom_headers_finished_item` FOREIGN KEY (`finished_item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bom_headers`
--

LOCK TABLES `bom_headers` WRITE;
/*!40000 ALTER TABLE `bom_headers` DISABLE KEYS */;
INSERT INTO `bom_headers` VALUES (1,20,1,NULL,'te','1.0',1,0,'2026-12-30 08:53:52','2026-12-30 08:53:52');
/*!40000 ALTER TABLE `bom_headers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `bom_items`
--

DROP TABLE IF EXISTS `bom_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `bom_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bom_id` int NOT NULL,
  `bom_name` varchar(255) DEFAULT NULL,
  `raw_item_id` bigint unsigned NOT NULL,
  `raw_item_name` varchar(255) DEFAULT NULL,
  `qty_required` decimal(15,3) NOT NULL DEFAULT '0.000',
  `unit` varchar(50) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_bom_items_bom_raw_item` (`bom_id`,`raw_item_id`),
  KEY `idx_bom_items_bom_id` (`bom_id`),
  KEY `idx_bom_items_raw_item_id` (`raw_item_id`),
  CONSTRAINT `fk_bom_items_bom` FOREIGN KEY (`bom_id`) REFERENCES `bom_headers` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_bom_items_raw_item` FOREIGN KEY (`raw_item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `bom_items`
--

LOCK TABLES `bom_items` WRITE;
/*!40000 ALTER TABLE `bom_items` DISABLE KEYS */;
INSERT INTO `bom_items` VALUES (1,1,NULL,1,NULL,1.000,'1',1,0,'2026-12-30 08:54:13','2026-12-30 08:54:13');
/*!40000 ALTER TABLE `bom_items` ENABLE KEYS */;
UNLOCK TABLES;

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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `branches`
--

LOCK TABLES `branches` WRITE;
/*!40000 ALTER TABLE `branches` DISABLE KEYS */;
INSERT INTO `branches` VALUES (1,'Branch 1',1,'Company 1','1 Main Road','9700000001',NULL,'branch1@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(2,'Branch 2',2,'Company 2','2 Main Road','9700000002',NULL,'branch2@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(3,'Branch 3',3,'Company 3','3 Main Road','9700000003',NULL,'branch3@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(4,'Branch 4',4,'Company 4','4 Main Road','9700000004',NULL,'branch4@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(5,'Branch 5',5,'Company 5','5 Main Road','9700000005',NULL,'branch5@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(6,'Branch 6',6,'Company 6','6 Main Road','9700000006',NULL,'branch6@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(7,'Branch 7',7,'Company 7','7 Main Road','9700000007',NULL,'branch7@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(8,'Branch 8',8,'Company 8','8 Main Road','9700000008',NULL,'branch8@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(9,'Branch 9',9,'Company 9','9 Main Road','9700000009',NULL,'branch9@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(10,'Branch 10',10,'Company 10','10 Main Road','9700000010',NULL,'branch10@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(11,'Branch 11',11,'Company 11','11 Main Road','9700000011',NULL,'branch11@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(12,'Branch 12',12,'Company 12','12 Main Road','9700000012',NULL,'branch12@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(13,'Branch 13',13,'Company 13','13 Main Road','9700000013',NULL,'branch13@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(14,'Branch 14',14,'Company 14','14 Main Road','9700000014',NULL,'branch14@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(15,'Branch 15',15,'Company 15','15 Main Road','9700000015',NULL,'branch15@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(16,'Branch 16',16,'Company 16','16 Main Road','9700000016',NULL,'branch16@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(17,'Branch 17',17,'Company 17','17 Main Road','9700000017',NULL,'branch17@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(18,'Branch 18',18,'Company 18','18 Main Road','9700000018',NULL,'branch18@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(19,'Branch 19',19,'Company 19','19 Main Road','9700000019',NULL,'branch19@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(20,'Branch 20',20,'Company 20','20 Main Road','9700000020',NULL,'branch20@company.com',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25');
/*!40000 ALTER TABLE `branches` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `campaign_custom_fields`
--

DROP TABLE IF EXISTS `campaign_custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `campaign_custom_fields` (
  `campaign_custom_field_id` int NOT NULL AUTO_INCREMENT,
  `campaign_id` int NOT NULL,
  `campaign_name` varchar(150) NOT NULL,
  `field_id` int NOT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`campaign_custom_field_id`),
  KEY `idx_ccf_campaign` (`campaign_id`,`is_deleted`),
  KEY `idx_ccf_field` (`field_id`,`is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `campaign_custom_fields`
--

LOCK TABLES `campaign_custom_fields` WRITE;
/*!40000 ALTER TABLE `campaign_custom_fields` DISABLE KEYS */;
/*!40000 ALTER TABLE `campaign_custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `campaigns`
--

DROP TABLE IF EXISTS `campaigns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `campaigns` (
  `campaign_id` int NOT NULL AUTO_INCREMENT,
  `campaign_name` varchar(150) NOT NULL,
  `source_id` int DEFAULT NULL,
  `source_name` varchar(150) DEFAULT NULL,
  `status_id` int DEFAULT NULL,
  `status_name` varchar(100) DEFAULT NULL,
  `priority_id` int DEFAULT NULL,
  `priority_name` varchar(100) DEFAULT NULL,
  `enquiry_for_id` int DEFAULT NULL,
  `enquiry_for_name` varchar(255) DEFAULT NULL,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(150) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(150) DEFAULT NULL,
  `user_id` int DEFAULT NULL,
  `user_name` varchar(150) DEFAULT NULL,
  `last_assigned_user_id` int DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`campaign_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `campaigns`
--

LOCK TABLES `campaigns` WRITE;
/*!40000 ALTER TABLE `campaigns` DISABLE KEYS */;
INSERT INTO `campaigns` VALUES (2,'test',13,'test source',22,'branch',10,'Priority 10',1,'General Enquiry',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',NULL,1,0,'2026-12-22 09:33:09','2026-12-22 09:33:09');
/*!40000 ALTER TABLE `campaigns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chatbot_sessions`
--

DROP TABLE IF EXISTS `chatbot_sessions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chatbot_sessions` (
  `session_id` int NOT NULL AUTO_INCREMENT,
  `chatbot_id` int NOT NULL,
  `lead_id` int NOT NULL,
  `conversation_id` int DEFAULT NULL,
  `current_node_id` varchar(100) NOT NULL,
  `session_data` json DEFAULT NULL,
  `started_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_activity` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`session_id`),
  KEY `idx_sessions_contact` (`lead_id`,`chatbot_id`,`last_activity`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chatbot_sessions`
--

LOCK TABLES `chatbot_sessions` WRITE;
/*!40000 ALTER TABLE `chatbot_sessions` DISABLE KEYS */;
/*!40000 ALTER TABLE `chatbot_sessions` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `chatbots`
--

DROP TABLE IF EXISTS `chatbots`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `chatbots` (
  `chatbot_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `name` varchar(150) NOT NULL,
  `channel` enum('whatsapp','facebook','instagram','website') NOT NULL,
  `trigger_keywords` json DEFAULT NULL,
  `flow` json DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_welcome` tinyint(1) NOT NULL DEFAULT '0',
  `created_by_user_id` int DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`chatbot_id`),
  KEY `idx_chatbots_company` (`company_id`,`channel`,`is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `chatbots`
--

LOCK TABLES `chatbots` WRITE;
/*!40000 ALTER TABLE `chatbots` DISABLE KEYS */;
/*!40000 ALTER TABLE `chatbots` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `companies`
--

LOCK TABLES `companies` WRITE;
/*!40000 ALTER TABLE `companies` DISABLE KEYS */;
INSERT INTO `companies` VALUES (1,'Company 1','COMP_1','Company 1 Pvt Ltd','contact1@company.com','9800000001','1 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(2,'Company 2','COMP_2','Company 2 Pvt Ltd','contact2@company.com','9800000002','2 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(3,'Company 3','COMP_3','Company 3 Pvt Ltd','contact3@company.com','9800000003','3 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(4,'Company 4','COMP_4','Company 4 Pvt Ltd','contact4@company.com','9800000004','4 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(5,'Company 5','COMP_5','Company 5 Pvt Ltd','contact5@company.com','9800000005','5 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(6,'Company 6','COMP_6','Company 6 Pvt Ltd','contact6@company.com','9800000006','6 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(7,'Company 7','COMP_7','Company 7 Pvt Ltd','contact7@company.com','9800000007','7 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(8,'Company 8','COMP_8','Company 8 Pvt Ltd','contact8@company.com','9800000008','8 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(9,'Company 9','COMP_9','Company 9 Pvt Ltd','contact9@company.com','9800000009','9 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(10,'Company 10','COMP_10','Company 10 Pvt Ltd','contact10@company.com','9800000010','10 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(11,'Company 11','COMP_11','Company 11 Pvt Ltd','contact11@company.com','9800000011','11 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(12,'Company 12','COMP_12','Company 12 Pvt Ltd','contact12@company.com','9800000012','12 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(13,'Company 13','COMP_13','Company 13 Pvt Ltd','contact13@company.com','9800000013','13 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(14,'Company 14','COMP_14','Company 14 Pvt Ltd','contact14@company.com','9800000014','14 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(15,'Company 15','COMP_15','Company 15 Pvt Ltd','contact15@company.com','9800000015','15 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(16,'Company 16','COMP_16','Company 16 Pvt Ltd','contact16@company.com','9800000016','16 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(17,'Company 17','COMP_17','Company 17 Pvt Ltd','contact17@company.com','9800000017','17 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(18,'Company 18','COMP_18','Company 18 Pvt Ltd','contact18@company.com','9800000018','18 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(19,'Company 19','COMP_19','Company 19 Pvt Ltd','contact19@company.com','9800000019','19 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(20,'Company 20','COMP_20','Company 20 Pvt Ltd','contact20@company.com','9800000020','20 Business Park, City',NULL,NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25');
/*!40000 ALTER TABLE `companies` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_financial_years`
--

DROP TABLE IF EXISTS `company_financial_years`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_financial_years` (
  `fy_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `fy_name` varchar(50) NOT NULL,
  `fy_code` varchar(20) DEFAULT NULL,
  `start_date` date NOT NULL,
  `end_date` date NOT NULL,
  `is_current` tinyint(1) NOT NULL DEFAULT '0',
  `is_locked` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`fy_id`),
  KEY `idx_company_fy_company_id` (`company_id`),
  CONSTRAINT `fk_company_fy_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_financial_years`
--

LOCK TABLES `company_financial_years` WRITE;
/*!40000 ALTER TABLE `company_financial_years` DISABLE KEYS */;
/*!40000 ALTER TABLE `company_financial_years` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_gst_configs`
--

DROP TABLE IF EXISTS `company_gst_configs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_gst_configs` (
  `gst_config_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `gst_enabled` tinyint(1) NOT NULL DEFAULT '1',
  `gstin` varchar(20) DEFAULT NULL,
  `gst_type` enum('Regular','Composition','Unregistered','SEZ') NOT NULL DEFAULT 'Regular',
  `state_name` varchar(100) DEFAULT NULL,
  `state_code` varchar(10) DEFAULT NULL,
  `default_cgst_rate` decimal(5,2) NOT NULL DEFAULT '9.00',
  `default_sgst_rate` decimal(5,2) NOT NULL DEFAULT '9.00',
  `default_igst_rate` decimal(5,2) NOT NULL DEFAULT '18.00',
  `hsn_sac_default` varchar(20) DEFAULT NULL,
  `reverse_charge_applicable` tinyint(1) NOT NULL DEFAULT '0',
  `e_invoice_enabled` tinyint(1) NOT NULL DEFAULT '0',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`gst_config_id`),
  UNIQUE KEY `uq_company_gst_company_id` (`company_id`),
  CONSTRAINT `fk_company_gst_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_gst_configs`
--

LOCK TABLES `company_gst_configs` WRITE;
/*!40000 ALTER TABLE `company_gst_configs` DISABLE KEYS */;
/*!40000 ALTER TABLE `company_gst_configs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `company_settings`
--

DROP TABLE IF EXISTS `company_settings`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `company_settings` (
  `setting_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `currency_code` varchar(10) NOT NULL DEFAULT 'INR',
  `currency_symbol` varchar(10) NOT NULL DEFAULT '₹',
  `timezone` varchar(64) NOT NULL DEFAULT 'Asia/Kolkata',
  `date_format` varchar(20) NOT NULL DEFAULT 'DD/MM/YYYY',
  `decimal_places` tinyint NOT NULL DEFAULT '2',
  `invoice_prefix` varchar(20) DEFAULT 'INV-',
  `lead_prefix` varchar(20) DEFAULT 'LD-',
  `default_country_code` varchar(10) DEFAULT '+91',
  `auto_assign_leads` tinyint(1) NOT NULL DEFAULT '0',
  `enable_followup_reminders` tinyint(1) NOT NULL DEFAULT '1',
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_id`),
  UNIQUE KEY `uq_company_settings_company_id` (`company_id`),
  CONSTRAINT `fk_company_settings_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `company_settings`
--

LOCK TABLES `company_settings` WRITE;
/*!40000 ALTER TABLE `company_settings` DISABLE KEYS */;
/*!40000 ALTER TABLE `company_settings` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `conversations`
--

DROP TABLE IF EXISTS `conversations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `conversations` (
  `conversation_id` int NOT NULL AUTO_INCREMENT,
  `lead_id` int NOT NULL,
  `channel` enum('whatsapp','facebook','instagram','website') NOT NULL,
  `status` enum('open','resolved','pending') NOT NULL DEFAULT 'open',
  `assigned_to` int DEFAULT NULL,
  `social_account_id` int DEFAULT NULL,
  `widget_id` int DEFAULT NULL,
  `unread_count` int NOT NULL DEFAULT '0',
  `last_message_preview` varchar(255) DEFAULT NULL,
  `last_inbound_at` timestamp NULL DEFAULT NULL,
  `last_message_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`conversation_id`),
  KEY `idx_conv_contact` (`lead_id`,`channel`),
  KEY `idx_conv_status` (`status`,`last_message_at`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `conversations`
--

LOCK TABLES `conversations` WRITE;
/*!40000 ALTER TABLE `conversations` DISABLE KEYS */;
INSERT INTO `conversations` VALUES (1,28,'facebook','open',NULL,2,NULL,5,'Wow','2026-12-21 04:51:30','2026-12-21 04:51:30','2026-12-15 11:55:12','2026-12-21 04:51:30');
/*!40000 ALTER TABLE `conversations` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `countries`
--

LOCK TABLES `countries` WRITE;
/*!40000 ALTER TABLE `countries` DISABLE KEYS */;
INSERT INTO `countries` VALUES (1,'Country 1','C1','+91',1,0),(2,'Country 2','C2','+912',1,0),(3,'Country 3','C3','+9123',1,0),(4,'Country 4','C4','+91',1,0),(5,'Country 5','C5','+91',1,0),(6,'Country 6','C6','+91',1,0),(7,'Country 7','C7','+91',1,0),(8,'Country 8','C8','+91',1,0),(9,'Country 9','C9','+91',1,0),(10,'Country 10','C10','+91',1,0),(11,'Country 11','C11','+91',1,0),(12,'Country 12','C12','+91',1,0),(13,'Country 13','C13','+91',1,0),(14,'Country 14','C14','+91',1,0),(15,'Country 15','C15','+91',1,0),(16,'Country 16','C16','+91',1,0),(17,'Country 17','C17','+91',1,0),(18,'Country 18','C18','+91',1,0),(19,'Country 19','C19','+91',1,0),(20,'Country 20','C20','+91',1,0);
/*!40000 ALTER TABLE `countries` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `custom_field_options`
--

DROP TABLE IF EXISTS `custom_field_options`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `custom_field_options` (
  `option_id` int NOT NULL AUTO_INCREMENT,
  `field_id` int NOT NULL,
  `option_label` varchar(255) NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`option_id`),
  KEY `idx_custom_field_options_field_id` (`field_id`),
  CONSTRAINT `fk_custom_field_options_field` FOREIGN KEY (`field_id`) REFERENCES `custom_fields` (`field_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_field_options`
--

LOCK TABLES `custom_field_options` WRITE;
/*!40000 ALTER TABLE `custom_field_options` DISABLE KEYS */;
INSERT INTO `custom_field_options` VALUES (1,10,'1',1,0),(2,10,'2',2,0),(3,10,'3',3,0),(4,11,'1',1,0),(5,11,'2',2,0),(6,11,'3',3,0),(7,12,'1',1,0),(8,12,'2',2,0),(9,12,'3',3,0),(10,13,'1',1,0),(11,13,'2',2,0),(12,13,'3',3,0),(13,14,'web',1,0),(14,14,'mobile app',2,0),(16,15,'anugular',1,0),(17,15,'flutter',2,0),(19,16,'yes',1,0),(20,16,'no',2,0);
/*!40000 ALTER TABLE `custom_field_options` ENABLE KEYS */;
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
  `sort_order` int NOT NULL DEFAULT '0',
  `is_deletable` tinyint(1) NOT NULL DEFAULT '1',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`section_id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_field_sections`
--

LOCK TABLES `custom_field_sections` WRITE;
/*!40000 ALTER TABLE `custom_field_sections` DISABLE KEYS */;
INSERT INTO `custom_field_sections` VALUES (1,'Basic Details',1,0,1,0),(2,'Address',2,0,1,0),(3,'Priority',3,0,1,0),(4,'test dis',0,1,1,0),(5,'testnodis',0,1,0,0),(6,'new test',1,1,1,0),(7,'project type',0,1,1,0),(8,'testing report',1,1,1,0);
/*!40000 ALTER TABLE `custom_field_sections` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `custom_field_types`
--

DROP TABLE IF EXISTS `custom_field_types`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `custom_field_types` (
  `type_id` int NOT NULL AUTO_INCREMENT,
  `type_key` varchar(50) NOT NULL,
  `type_label` varchar(100) NOT NULL,
  `has_required` tinyint(1) NOT NULL DEFAULT '1',
  `has_duplicate_check` tinyint(1) NOT NULL DEFAULT '1',
  `has_search_optimized` tinyint(1) NOT NULL DEFAULT '1',
  `has_show_in_lead` tinyint(1) NOT NULL DEFAULT '1',
  `has_show_in_process_flow` tinyint(1) NOT NULL DEFAULT '1',
  `has_multi_options` tinyint(1) NOT NULL DEFAULT '0',
  `has_one_value` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`type_id`),
  UNIQUE KEY `uq_custom_field_types_key` (`type_key`)
) ENGINE=InnoDB AUTO_INCREMENT=10 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_field_types`
--

LOCK TABLES `custom_field_types` WRITE;
/*!40000 ALTER TABLE `custom_field_types` DISABLE KEYS */;
INSERT INTO `custom_field_types` VALUES (1,'text','Text',1,1,1,1,0,0,1,1,1,0),(2,'number','Number',1,1,1,1,0,0,1,2,1,0),(3,'date','Date',1,1,1,1,0,0,1,3,1,0),(4,'textarea','Textarea',1,0,0,1,0,0,1,4,1,0),(5,'dropdown','Dropdown',1,1,1,1,1,1,1,5,1,0),(7,'checkbox','Checkbox',1,0,1,1,0,1,0,7,1,0),(8,'radio','Radio',1,1,1,1,0,1,1,8,1,0),(9,'test','test',1,1,1,1,1,1,1,0,1,0);
/*!40000 ALTER TABLE `custom_field_types` ENABLE KEYS */;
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
  `section_id` int NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_required` tinyint(1) NOT NULL DEFAULT '0',
  `is_duplicate_check` tinyint(1) NOT NULL DEFAULT '0',
  `is_indexed` tinyint(1) NOT NULL DEFAULT '0',
  `show_in_lead` tinyint(1) NOT NULL DEFAULT '0',
  `show_in_process_flow` tinyint(1) NOT NULL DEFAULT '0',
  `update_in_task` tinyint(1) NOT NULL DEFAULT '0',
  `has_multioption` tinyint(1) NOT NULL DEFAULT '0',
  `has_one_value` tinyint(1) NOT NULL DEFAULT '0',
  `is_deletable` tinyint(1) NOT NULL DEFAULT '1',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`field_id`),
  UNIQUE KEY `uq_custom_fields_field_name` (`field_name`),
  KEY `idx_custom_fields_section_id` (`section_id`),
  CONSTRAINT `fk_custom_fields_section` FOREIGN KEY (`section_id`) REFERENCES `custom_field_sections` (`section_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=17 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `custom_fields`
--

LOCK TABLES `custom_fields` WRITE;
/*!40000 ALTER TABLE `custom_fields` DISABLE KEYS */;
INSERT INTO `custom_fields` VALUES (1,'lead_name','Lead Name','text',1,1,1,0,0,1,0,0,0,0,0,1,0),(2,'country_code','Country Code','dropdown',1,2,1,0,0,1,0,0,0,1,0,1,0),(3,'phone','Phone Number','text',1,3,1,1,1,1,0,0,0,0,0,1,0),(4,'email','Email Address','text',1,4,0,0,0,1,0,0,0,0,0,1,0),(5,'source_name','Source','dropdown',1,5,0,0,0,1,0,0,0,1,0,1,0),(6,'address','Address','textarea',2,1,0,0,0,1,0,0,0,0,0,1,0),(7,'priority_name','Priority','dropdown',3,1,0,0,0,1,0,0,0,1,0,1,0),(8,'test11','test11','text',4,123,1,0,0,1,0,0,0,1,1,1,0),(9,'test_number','test number','number',4,123,1,1,0,1,0,0,0,1,1,1,0),(10,'task_u','task u','dropdown',4,1,0,0,0,0,1,0,1,1,1,1,0),(11,'test_dropdown_value_2','test dropdown value 2','dropdown',6,0,0,0,0,0,1,0,1,1,1,1,0),(12,'test_dropdown_value_1','test dropdown value 1','dropdown',6,0,0,0,0,0,1,0,1,1,1,1,0),(13,'test_dropdown_value_3','test dropdown value 3','dropdown',6,0,0,0,0,0,1,0,1,1,1,1,0),(14,'project_type','project type','dropdown',7,1,1,0,0,1,1,0,1,1,1,1,0),(15,'language','Language','dropdown',7,2,1,0,0,1,1,0,1,1,1,1,0),(16,'critical_bug','Critical bug','dropdown',8,1,0,0,0,1,1,0,1,1,1,1,0);
/*!40000 ALTER TABLE `custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `customers`
--

DROP TABLE IF EXISTS `customers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `customers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `lead_id` int DEFAULT NULL,
  `lead_name` varchar(255) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `gst_no` varchar(50) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `address` text,
  `opening_balance` decimal(15,2) NOT NULL DEFAULT '0.00',
  `current_balance` decimal(15,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_customers_company_id` (`company_id`),
  KEY `idx_customers_lead_id` (`lead_id`),
  CONSTRAINT `fk_customers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_customers_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `customers`
--

LOCK TABLES `customers` WRITE;
/*!40000 ALTER TABLE `customers` DISABLE KEYS */;
INSERT INTO `customers` VALUES (1,18,29,NULL,'Nandan Babu','23467','08129025108','a@gmail.com',NULL,323.00,33.00,1,0,'2026-12-30 08:33:23','2026-12-30 08:33:23');
/*!40000 ALTER TABLE `customers` ENABLE KEYS */;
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
  `description` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`department_id`),
  KEY `idx_departments_company_id` (`company_id`),
  KEY `idx_departments_branch_id` (`branch_id`),
  CONSTRAINT `fk_departments_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_departments_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `departments`
--

LOCK TABLES `departments` WRITE;
/*!40000 ALTER TABLE `departments` DISABLE KEYS */;
INSERT INTO `departments` VALUES (1,'Department 1',1,'Company 1',1,'Branch 1',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(2,'Department 2',2,'Company 2',2,'Branch 2',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(3,'Department 3',3,'Company 3',3,'Branch 3',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(4,'Department 4',4,'Company 4',4,'Branch 4',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(5,'Department 5',5,'Company 5',5,'Branch 5',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(6,'Department 6',6,'Company 6',6,'Branch 6',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(7,'Department 7',7,'Company 7',7,'Branch 7',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(8,'Department 8',8,'Company 8',8,'Branch 8',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(9,'Department 9',9,'Company 9',9,'Branch 9',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(10,'Department 10',10,'Company 10',10,'Branch 10',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(11,'Department 11',11,'Company 11',11,'Branch 11',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(12,'Department 12',12,'Company 12',12,'Branch 12',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(13,'Department 13',13,'Company 13',13,'Branch 13',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(14,'Department 14',14,'Company 14',14,'Branch 14',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(15,'Department 15',15,'Company 15',15,'Branch 15',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(16,'Department 16',16,'Company 16',16,'Branch 16',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(17,'Department 17',17,'Company 17',17,'Branch 17',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(18,'Department 18',18,'Company 18',18,'Branch 18',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(19,'Department 19',19,'Company 19',19,'Branch 19',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25'),(20,'Department 20',20,'Company 20',20,'Branch 20',NULL,1,0,'2026-12-01 11:37:25','2026-12-01 11:37:25');
/*!40000 ALTER TABLE `departments` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `document_category`
--

DROP TABLE IF EXISTS `document_category`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `document_category` (
  `Document_Category_Id` int NOT NULL AUTO_INCREMENT,
  `Document_Category_Name` varchar(255) NOT NULL,
  `is_active` tinyint DEFAULT '1',
  `is_deleted` tinyint DEFAULT '0',
  PRIMARY KEY (`Document_Category_Id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document_category`
--

LOCK TABLES `document_category` WRITE;
/*!40000 ALTER TABLE `document_category` DISABLE KEYS */;
INSERT INTO `document_category` VALUES (1,'test cat1',1,0),(2,'test cat2',1,0);
/*!40000 ALTER TABLE `document_category` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `document_sequences`
--

DROP TABLE IF EXISTS `document_sequences`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `document_sequences` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `doc_type` varchar(50) NOT NULL,
  `prefix` varchar(20) NOT NULL DEFAULT '',
  `next_number` int unsigned NOT NULL DEFAULT '1',
  `fy_code` varchar(20) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_document_sequences_company_doc_fy` (`company_id`,`doc_type`,`fy_code`),
  KEY `idx_document_sequences_company_id` (`company_id`),
  CONSTRAINT `fk_document_sequences_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document_sequences`
--

LOCK TABLES `document_sequences` WRITE;
/*!40000 ALTER TABLE `document_sequences` DISABLE KEYS */;
INSERT INTO `document_sequences` VALUES (1,19,'Company 19','cv','po',1,'322-43',1,0,'2026-12-30 09:24:13','2026-12-30 09:24:13');
/*!40000 ALTER TABLE `document_sequences` ENABLE KEYS */;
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
  `document_category_id` int DEFAULT NULL,
  `document_category_name` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`document_type_id`),
  UNIQUE KEY `uq_document_type_name` (`document_type_name`)
) ENGINE=InnoDB AUTO_INCREMENT=5 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `document_types`
--

LOCK TABLES `document_types` WRITE;
/*!40000 ALTER TABLE `document_types` DISABLE KEYS */;
INSERT INTO `document_types` VALUES (1,'doc test1',1,'test cat1',1,0),(2,'doc test 2',1,'test cat1',1,0),(3,'test doc 23',2,'test cat2',1,0),(4,'cat2doctype',2,'test cat2',1,0);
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
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `ef_custom_fields`
--

LOCK TABLES `ef_custom_fields` WRITE;
/*!40000 ALTER TABLE `ef_custom_fields` DISABLE KEYS */;
INSERT INTO `ef_custom_fields` VALUES (1,1,'General Enquiry',1,'lead_name',1,'Basic Details'),(2,1,'General Enquiry',2,'country_code',1,'Basic Details'),(3,1,'General Enquiry',3,'phone',1,'Basic Details'),(4,1,'General Enquiry',4,'email',1,'Basic Details'),(5,1,'General Enquiry',5,'source_name',1,'Basic Details'),(6,1,'General Enquiry',6,'address',2,'Address'),(7,1,'General Enquiry',7,'priority_name',3,'Priority'),(8,2,'testmarkerd',9,'test_number',4,'test dis'),(10,1,'General Enquiry',16,'critical_bug',8,'testing report'),(11,1,'General Enquiry',14,'project_type',7,'project type'),(12,1,'General Enquiry',15,'language',7,'project type');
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
  `is_default` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`enquiry_for_id`)
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `enquiry_for`
--

LOCK TABLES `enquiry_for` WRITE;
/*!40000 ALTER TABLE `enquiry_for` DISABLE KEYS */;
INSERT INTO `enquiry_for` VALUES (1,'General Enquiry',1,1,0),(2,'testmarkerd',1,1,0),(3,'notdistest',0,1,0);
/*!40000 ALTER TABLE `enquiry_for` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `goods_receipts`
--

DROP TABLE IF EXISTS `goods_receipts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `goods_receipts` (
  `id` int NOT NULL AUTO_INCREMENT,
  `po_id` int NOT NULL,
  `warehouse_id` int NOT NULL,
  `grn_number` varchar(100) NOT NULL,
  `received_date` date NOT NULL,
  `received_by` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_goods_receipts_po` (`po_id`),
  KEY `idx_goods_receipts_warehouse` (`warehouse_id`),
  KEY `idx_goods_receipts_received_by` (`received_by`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `goods_receipts`
--

LOCK TABLES `goods_receipts` WRITE;
/*!40000 ALTER TABLE `goods_receipts` DISABLE KEYS */;
/*!40000 ALTER TABLE `goods_receipts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `integrations`
--

DROP TABLE IF EXISTS `integrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `integrations` (
  `integration_id` int NOT NULL AUTO_INCREMENT,
  `channel` varchar(50) NOT NULL,
  `status` enum('connected','disconnected','error') NOT NULL DEFAULT 'disconnected',
  `is_active` tinyint(1) NOT NULL DEFAULT '0',
  `campaign_id` int DEFAULT NULL,
  `campaign_name` varchar(150) DEFAULT NULL,
  `app_id` varchar(100) DEFAULT NULL,
  `app_secret` text,
  `page_id` varchar(100) DEFAULT NULL,
  `page_name` varchar(150) DEFAULT NULL,
  `page_access_token` text,
  `webhook_url` varchar(500) DEFAULT NULL,
  `verify_token` varchar(255) DEFAULT NULL,
  `auto_sync_leads` tinyint(1) NOT NULL DEFAULT '1',
  `default_department_id` int DEFAULT NULL,
  `default_enquiry_for_id` int DEFAULT NULL,
  `default_status_id` int DEFAULT NULL,
  `lead_forms` json DEFAULT NULL,
  `field_mappings` json DEFAULT NULL,
  `activity_logs` json DEFAULT NULL,
  `leads_captured` int NOT NULL DEFAULT '0',
  `last_synced_at` datetime DEFAULT NULL,
  `updated_by_user_id` int DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`integration_id`),
  UNIQUE KEY `uq_integrations_channel` (`channel`),
  KEY `idx_integrations_campaign` (`campaign_id`),
  CONSTRAINT `fk_integrations_campaign` FOREIGN KEY (`campaign_id`) REFERENCES `campaigns` (`campaign_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `integrations`
--

LOCK TABLES `integrations` WRITE;
/*!40000 ALTER TABLE `integrations` DISABLE KEYS */;
INSERT INTO `integrations` VALUES (3,'facebook','connected',1,NULL,NULL,'1847603809842392',NULL,'1496033766928204','CRM integration','enc:v1:f4e0b003bfdc9a0cb9b903eb:b970912317eae0c453e27462ea604b0d:280d7a4e4bc550825b71af54797628e80bb808292eda7931624d00be8463cd6abf16dbf7890ece5278f2b1ba09ad6e067d6240a4b6ffc680eec0aa91b2c68fb9f485a3c88ccad64c238cfbf58df413009a4d37d6291023e51a8467127b0385784b2adf98e8f875f78278005b8ae0994b5f2da902a0eb9b3ea21667d3b0abb867cd7b98dcaaac64a4e2efb240b144c7b40605223c6915dcaf77d05cabcecc1197564b8ff1563553dfbfec697923fac826d7a6ba533ce9a503b70c3cfe7acadb68d4990ccfb800a17351a9','https://tamale-village-sectional.ngrok-free.dev/api/webhooks/meta/leadgen','solaris_webhook_verify_token',1,15,2,15,'[{\"id\": \"fb_form_101\", \"name\": \"Solar Rooftop Enquiry 2026\", \"enabled\": true, \"leadsCount\": 0}, {\"id\": \"fb_form_102\", \"name\": \"Commercial Subsidy Campaign\", \"enabled\": false, \"leadsCount\": 0}]','[{\"id\": \"map_1\", \"required\": true, \"sourceField\": \"full_name\", \"targetField\": \"leadName\"}, {\"id\": \"map_2\", \"required\": true, \"sourceField\": \"phone_number\", \"targetField\": \"phone\"}, {\"id\": \"map_3\", \"sourceField\": \"email\", \"targetField\": \"email\"}, {\"id\": \"map_4\", \"sourceField\": \"city\", \"targetField\": \"branchOrCity\"}]','[{\"id\": \"log_1797845340662_3c0j\", \"title\": \"Captured lead \\\"ufs test\\\"\", \"detail\": \"Synced from Facebook Lead Ads form 2600018800524416.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"02:59 pm\"}, {\"id\": \"log_1797845238462_ky7o\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"02:57 pm\"}, {\"id\": \"log_1797845191208_sm5p\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"02:56 pm\"}, {\"id\": \"log_1797836268930_vnqd\", \"title\": \"Captured lead \\\"ufs test\\\"\", \"detail\": \"Synced from Facebook Lead Ads form 2600018800524416.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"12:27 pm\"}, {\"id\": \"log_1797835511093_61wp\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"12:15 pm\"}, {\"id\": \"log_1797576593138_72b3\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"12:19 pm\"}, {\"id\": \"log_1797576530887_e9dl\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"12:18 pm\"}, {\"id\": \"log_1797576497202_olju\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"12:18 pm\"}, {\"id\": \"log_1797573696721_4394\", \"title\": \"Connected Facebook Page \\\"CRM integration\\\"\", \"detail\": \"1 lead form(s) active for auto-sync.\", \"status\": \"success\", \"channel\": \"facebook\", \"timestamp\": \"11:31 am\"}, {\"id\": \"log_init_1\", \"title\": \"Facebook Lead Ads ready to connect\", \"detail\": \"Configure your Meta App ID, Page Token, and Instant Form routing.\", \"status\": \"info\", \"channel\": \"facebook\", \"timestamp\": \"Ready\"}]',2,'2026-12-21 14:59:00',1,'2026-12-18 06:01:36','2026-12-21 09:29:00');
/*!40000 ALTER TABLE `integrations` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `item_categories`
--

DROP TABLE IF EXISTS `item_categories`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `item_categories` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `company_id` int DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`),
  KEY `idx_item_categories_company_id` (`company_id`),
  KEY `idx_item_categories_parent_id` (`parent_id`),
  CONSTRAINT `fk_item_categories_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_item_categories_parent` FOREIGN KEY (`parent_id`) REFERENCES `item_categories` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `item_categories`
--

LOCK TABLES `item_categories` WRITE;
/*!40000 ALTER TABLE `item_categories` DISABLE KEYS */;
INSERT INTO `item_categories` VALUES (1,'test',NULL,1,1,0,'2026-12-30 06:46:53','2026-12-30 06:46:53');
/*!40000 ALTER TABLE `item_categories` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `item_media`
--

DROP TABLE IF EXISTS `item_media`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `item_media` (
  `id` int NOT NULL AUTO_INCREMENT,
  `item_id` bigint unsigned NOT NULL,
  `media_type` enum('image','doc') NOT NULL DEFAULT 'image',
  `file_url` varchar(500) NOT NULL,
  `is_primary` tinyint(1) NOT NULL DEFAULT '0',
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_item_media_item_id` (`item_id`),
  CONSTRAINT `fk_item_media_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `item_media`
--

LOCK TABLES `item_media` WRITE;
/*!40000 ALTER TABLE `item_media` DISABLE KEYS */;
/*!40000 ALTER TABLE `item_media` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `items`
--

DROP TABLE IF EXISTS `items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `items` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `category_id` int DEFAULT NULL,
  `category_name` varchar(255) DEFAULT NULL,
  `sku` varchar(100) NOT NULL,
  `name` varchar(255) NOT NULL,
  `unit` varchar(50) NOT NULL,
  `hsn_code` varchar(20) DEFAULT NULL,
  `gst_rate` decimal(5,2) NOT NULL DEFAULT '0.00',
  `purchase_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `selling_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  UNIQUE KEY `id` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `items`
--

LOCK TABLES `items` WRITE;
/*!40000 ALTER TABLE `items` DISABLE KEYS */;
INSERT INTO `items` VALUES (1,1,1,'test','2','afthab','1','234',0.03,12345.00,12121.00,1,0);
/*!40000 ALTER TABLE `items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_card_materials`
--

DROP TABLE IF EXISTS `job_card_materials`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_card_materials` (
  `id` int NOT NULL AUTO_INCREMENT,
  `job_card_id` int NOT NULL,
  `item_id` bigint unsigned NOT NULL,
  `qty_used` decimal(15,3) NOT NULL DEFAULT '0.000',
  `unit_price` decimal(12,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_job_card_materials_job_card_id` (`job_card_id`),
  KEY `idx_job_card_materials_item_id` (`item_id`),
  CONSTRAINT `fk_job_card_materials_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_job_card_materials_job_card` FOREIGN KEY (`job_card_id`) REFERENCES `job_cards` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_card_materials`
--

LOCK TABLES `job_card_materials` WRITE;
/*!40000 ALTER TABLE `job_card_materials` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_card_materials` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_card_photos`
--

DROP TABLE IF EXISTS `job_card_photos`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_card_photos` (
  `id` int NOT NULL AUTO_INCREMENT,
  `job_card_id` int NOT NULL,
  `photo_url` varchar(500) NOT NULL,
  `uploaded_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_job_card_photos_job_card_id` (`job_card_id`),
  CONSTRAINT `fk_job_card_photos_job_card` FOREIGN KEY (`job_card_id`) REFERENCES `job_cards` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_card_photos`
--

LOCK TABLES `job_card_photos` WRITE;
/*!40000 ALTER TABLE `job_card_photos` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_card_photos` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `job_cards`
--

DROP TABLE IF EXISTS `job_cards`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `job_cards` (
  `id` int NOT NULL AUTO_INCREMENT,
  `service_request_id` int NOT NULL,
  `job_card_no` varchar(50) NOT NULL,
  `technician_id` int NOT NULL,
  `started_at` timestamp NULL DEFAULT NULL,
  `completed_at` timestamp NULL DEFAULT NULL,
  `labour_charges` decimal(15,2) NOT NULL DEFAULT '0.00',
  `customer_signature_url` varchar(500) DEFAULT NULL,
  `feedback` text,
  `status` varchar(30) NOT NULL DEFAULT 'OPEN',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_job_cards_job_card_no` (`job_card_no`),
  KEY `idx_job_cards_service_request_id` (`service_request_id`),
  KEY `idx_job_cards_technician_id` (`technician_id`),
  CONSTRAINT `fk_job_cards_service_request` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_job_cards_technician` FOREIGN KEY (`technician_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `job_cards`
--

LOCK TABLES `job_cards` WRITE;
/*!40000 ALTER TABLE `job_cards` DISABLE KEYS */;
/*!40000 ALTER TABLE `job_cards` ENABLE KEYS */;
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
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`lead_document_id`),
  KEY `idx_lead_documents_lead_id` (`lead_id`),
  KEY `idx_lead_documents_type_id` (`document_type_id`),
  KEY `idx_lead_documents_uploaded_by` (`uploaded_by_user_id`),
  CONSTRAINT `fk_lead_documents_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_documents_type` FOREIGN KEY (`document_type_id`) REFERENCES `document_types` (`document_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_documents_uploaded_by` FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=12 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_documents`
--

LOCK TABLES `lead_documents` WRITE;
/*!40000 ALTER TABLE `lead_documents` DISABLE KEYS */;
INSERT INTO `lead_documents` VALUES (1,2,'9500000002',2,'DocType 2','doc_2.pdf','/uploads/doc_2.pdf',2,'User 2','2026-12-01 17:07:25',0),(2,4,'9500000004',4,'DocType 4','doc_4.pdf','/uploads/doc_4.pdf',4,'User 4','2026-12-01 17:07:25',0),(3,6,'9500000006',6,'DocType 6','doc_6.pdf','/uploads/doc_6.pdf',6,'User 6','2026-12-01 17:07:25',0),(4,8,'9500000008',8,'DocType 8','doc_8.pdf','/uploads/doc_8.pdf',8,'User 8','2026-12-01 17:07:25',0),(5,10,'9500000010',10,'DocType 10','doc_10.pdf','/uploads/doc_10.pdf',10,'User 10','2026-12-01 17:07:25',0),(6,12,'9500000012',12,'DocType 12','doc_12.pdf','/uploads/doc_12.pdf',12,'User 12','2026-12-01 17:07:25',0),(7,14,'9500000014',14,'DocType 14','doc_14.pdf','/uploads/doc_14.pdf',14,'User 14','2026-12-01 17:07:25',0),(8,16,'9500000016',16,'DocType 16','doc_16.pdf','/uploads/doc_16.pdf',16,'User 16','2026-12-01 17:07:25',0),(9,18,'9500000018',18,'DocType 18','doc_18.pdf','/uploads/doc_18.pdf',18,'User 18','2026-12-01 17:07:25',0),(10,20,'9500000020',20,'DocType 20','doc_20.pdf','/uploads/doc_20.pdf',20,'User 20','2026-12-01 17:07:25',0),(11,39,'4543523452',3,'test doc 23','123','/uploads/lead_document/1798436338570-6cc2893d13fb-JobCardStatement_All__1_.xls',1,'adm','2026-12-28 11:08:58',0);
/*!40000 ALTER TABLE `lead_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_enquire_for`
--

DROP TABLE IF EXISTS `lead_enquire_for`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_enquire_for` (
  `lead_enquire_id` int NOT NULL AUTO_INCREMENT,
  `lead_id` int NOT NULL,
  `lead_name` varchar(255) NOT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `enquiry_for_id` int NOT NULL,
  `enquiry_for_name` varchar(500) NOT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`lead_enquire_id`),
  KEY `idx_lead_enquire_lead_id` (`lead_id`),
  KEY `idx_lead_enquire_enquiry_for_id` (`enquiry_for_id`),
  CONSTRAINT `fk_lead_enquire_enquiry_for` FOREIGN KEY (`enquiry_for_id`) REFERENCES `enquiry_for` (`enquiry_for_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_enquire_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=29 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_enquire_for`
--

LOCK TABLES `lead_enquire_for` WRITE;
/*!40000 ALTER TABLE `lead_enquire_for` DISABLE KEYS */;
INSERT INTO `lead_enquire_for` VALUES (1,26,'123','1232132323',1,'General Enquiry',0),(2,26,'123','1232132323',2,'testmarkerd',0),(3,27,'26dd','1231232132',1,'General Enquiry',0),(4,27,'26dd','1231232132',2,'testmarkerd',0),(5,29,'123','123',1,'General Enquiry',0),(6,29,'123','123',2,'testmarkerd',0),(7,30,'sad','2322',1,'General Enquiry',0),(8,30,'sad','2322',2,'testmarkerd',0),(9,31,'111','1111111111',1,'General Enquiry',0),(10,31,'111','1111111111',2,'testmarkerd',0),(11,32,'11','2222222222',1,'General Enquiry',0),(12,32,'11','2222222222',2,'testmarkerd',0),(13,33,'33','3333333333',1,'General Enquiry',0),(14,33,'33','3333333333',2,'testmarkerd',0),(15,34,'44','4444444444',1,'General Enquiry',0),(16,34,'44','4444444444',2,'testmarkerd',0),(17,35,'eee','2333333333',1,'General Enquiry',0),(18,35,'eee','2333333333',2,'testmarkerd',0),(19,36,'created by','1231231232',1,'General Enquiry',0),(20,36,'created by','1231231232',2,'testmarkerd',0),(21,37,'swaa','1232312312',1,'General Enquiry',0),(22,37,'swaa','1232312312',2,'testmarkerd',0),(23,38,'general test lead','2343243234',1,'General Enquiry',1),(24,38,'general test lead','2343243234',2,'testmarkerd',1),(25,38,'general test lead','2343243234',1,'General Enquiry',1),(26,38,'general test lead','2343243234',1,'General Enquiry',0),(27,39,'test new leadd','4543523452',1,'General Enquiry',0),(28,40,'testing lead','9988777764',1,'General Enquiry',0);
/*!40000 ALTER TABLE `lead_enquire_for` ENABLE KEYS */;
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
  KEY `idx_lead_followups_next_date` (`next_follow_up_date`),
  KEY `fk_lead_followups_status_type` (`status_type_id`),
  CONSTRAINT `fk_lead_followups_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_by_user` FOREIGN KEY (`by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_status` FOREIGN KEY (`status_id`) REFERENCES `status` (`status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_followups_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=42 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_followups`
--

LOCK TABLES `lead_followups` WRITE;
/*!40000 ALTER TABLE `lead_followups` DISABLE KEYS */;
INSERT INTO `lead_followups` VALUES (1,1,'Lead 1','9500000001','2026-12-01 17:07:25',NULL,NULL,1,'User 1',1,'User 1',1,'Status 1',1,'#007bff',2,'Loss',1,'Branch 1',1,'Department 1','Follow-up 1 for Lead 1',0,NULL,NULL),(2,1,'Lead 1','9500000001','2026-12-01 17:07:25',NULL,NULL,1,'User 1',1,'User 1',1,'Status 1',1,'#007bff',2,'Loss',1,'Branch 1',1,'Department 1','Follow-up 2 for Lead 1',0,NULL,NULL),(3,2,'Lead 2','9500000002','2026-12-01 17:07:25',NULL,NULL,2,'User 2',2,'User 2',2,'Status 2',1,'#007bff',2,'Loss',2,'Branch 2',2,'Department 2','Follow-up 1 for Lead 2',0,NULL,NULL),(4,2,'Lead 2','9500000002','2026-12-01 17:07:25',NULL,NULL,2,'User 2',2,'User 2',2,'Status 2',1,'#007bff',2,'Loss',2,'Branch 2',2,'Department 2','Follow-up 2 for Lead 2',0,NULL,NULL),(5,2,'Lead 2','9500000002','2026-12-01 17:07:25',NULL,NULL,2,'User 2',2,'User 2',2,'Status 2',1,'#007bff',2,'Loss',2,'Branch 2',2,'Department 2','Follow-up 3 for Lead 2',0,NULL,NULL),(6,3,'Lead 3','9500000003','2026-12-01 17:07:25',NULL,NULL,3,'User 3',3,'User 3',3,'Status 3',1,'#007bff',2,'Loss',3,'Branch 3',3,'Department 3','Follow-up 1 for Lead 3',0,NULL,NULL),(7,4,'Lead 4','9500000004','2026-12-01 17:07:25',NULL,NULL,4,'User 4',4,'User 4',4,'Status 4',1,'#007bff',2,'Loss',4,'Branch 4',4,'Department 4','Follow-up 1 for Lead 4',0,NULL,NULL),(8,4,'Lead 4','9500000004','2026-12-01 17:07:25',NULL,NULL,4,'User 4',4,'User 4',4,'Status 4',1,'#007bff',2,'Loss',4,'Branch 4',4,'Department 4','Follow-up 2 for Lead 4',0,NULL,NULL),(9,5,'Lead 5','9500000005','2026-12-01 17:07:25',NULL,NULL,5,'User 5',5,'User 5',5,'Status 5',1,'#007bff',2,'Loss',5,'Branch 5',5,'Department 5','Follow-up 1 for Lead 5',0,NULL,NULL),(10,5,'Lead 5','9500000005','2026-12-01 17:07:25',NULL,NULL,5,'User 5',5,'User 5',5,'Status 5',1,'#007bff',2,'Loss',5,'Branch 5',5,'Department 5','Follow-up 2 for Lead 5',0,NULL,NULL),(11,5,'Lead 5','9500000005','2026-12-01 17:07:25',NULL,NULL,5,'User 5',5,'User 5',5,'Status 5',1,'#007bff',2,'Loss',5,'Branch 5',5,'Department 5','Follow-up 3 for Lead 5',0,NULL,NULL),(12,6,'Lead 6','9500000006','2026-12-01 17:07:25',NULL,NULL,6,'User 6',6,'User 6',6,'Status 6',1,'#007bff',2,'Loss',6,'Branch 6',6,'Department 6','Follow-up 1 for Lead 6',0,NULL,NULL),(13,7,'Lead 7','9500000007','2026-12-01 17:07:25',NULL,NULL,7,'User 7',7,'User 7',7,'Status 7',1,'#007bff',2,'Loss',7,'Branch 7',7,'Department 7','Follow-up 1 for Lead 7',0,NULL,NULL),(14,7,'Lead 7','9500000007','2026-12-01 17:07:25',NULL,NULL,7,'User 7',7,'User 7',7,'Status 7',1,'#007bff',2,'Loss',7,'Branch 7',7,'Department 7','Follow-up 2 for Lead 7',0,NULL,NULL),(15,8,'Lead 8','9500000008','2026-12-01 17:07:25',NULL,NULL,8,'User 8',8,'User 8',8,'Status 8',1,'#007bff',2,'Loss',8,'Branch 8',8,'Department 8','Follow-up 1 for Lead 8',0,NULL,NULL),(16,8,'Lead 8','9500000008','2026-12-01 17:07:25',NULL,NULL,8,'User 8',8,'User 8',8,'Status 8',1,'#007bff',2,'Loss',8,'Branch 8',8,'Department 8','Follow-up 2 for Lead 8',0,NULL,NULL),(17,8,'Lead 8','9500000008','2026-12-01 17:07:25',NULL,NULL,8,'User 8',8,'User 8',8,'Status 8',1,'#007bff',2,'Loss',8,'Branch 8',8,'Department 8','Follow-up 3 for Lead 8',0,NULL,NULL),(18,9,'Lead 9','9500000009','2026-12-01 17:07:25',NULL,NULL,9,'User 9',9,'User 9',9,'Status 9',1,'#007bff',2,'Loss',9,'Branch 9',9,'Department 9','Follow-up 1 for Lead 9',0,NULL,NULL),(19,10,'Lead 10','9500000010','2026-12-01 17:07:25',NULL,NULL,10,'User 10',10,'User 10',10,'Status 10',1,'#007bff',2,'Loss',10,'Branch 10',10,'Department 10','Follow-up 1 for Lead 10',0,NULL,NULL),(20,10,'Lead 10','9500000010','2026-12-01 17:07:25',NULL,NULL,10,'User 10',10,'User 10',10,'Status 10',1,'#007bff',2,'Loss',10,'Branch 10',10,'Department 10','Follow-up 2 for Lead 10',0,NULL,NULL),(21,11,'Lead 11','9500000011','2026-12-01 17:07:25',NULL,NULL,11,'User 11',11,'User 11',11,'Status 11',1,'#007bff',2,'Loss',11,'Branch 11',11,'Department 11','Follow-up 1 for Lead 11',0,NULL,NULL),(22,11,'Lead 11','9500000011','2026-12-01 17:07:25',NULL,NULL,11,'User 11',11,'User 11',11,'Status 11',1,'#007bff',2,'Loss',11,'Branch 11',11,'Department 11','Follow-up 2 for Lead 11',0,NULL,NULL),(23,11,'Lead 11','9500000011','2026-12-01 17:07:25',NULL,NULL,11,'User 11',11,'User 11',11,'Status 11',1,'#007bff',2,'Loss',11,'Branch 11',11,'Department 11','Follow-up 3 for Lead 11',0,NULL,NULL),(24,12,'Lead 12','9500000012','2026-12-01 17:07:25',NULL,NULL,12,'User 12',12,'User 12',12,'Status 12',1,'#007bff',2,'Loss',12,'Branch 12',12,'Department 12','Follow-up 1 for Lead 12',0,NULL,NULL),(25,13,'Lead 13','9500000013','2026-12-01 17:07:25',NULL,NULL,13,'User 13',13,'User 13',13,'Status 13',1,'#007bff',2,'Loss',13,'Branch 13',13,'Department 13','Follow-up 1 for Lead 13',0,NULL,NULL),(26,13,'Lead 13','9500000013','2026-12-01 17:07:25',NULL,NULL,13,'User 13',13,'User 13',13,'Status 13',1,'#007bff',2,'Loss',13,'Branch 13',13,'Department 13','Follow-up 2 for Lead 13',0,NULL,NULL),(27,14,'Lead 14','9500000014','2026-12-01 17:07:25',NULL,NULL,14,'User 14',14,'User 14',14,'Status 14',1,'#007bff',2,'Loss',14,'Branch 14',14,'Department 14','Follow-up 1 for Lead 14',0,NULL,NULL),(28,14,'Lead 14','9500000014','2026-12-01 17:07:25',NULL,NULL,14,'User 14',14,'User 14',14,'Status 14',1,'#007bff',2,'Loss',14,'Branch 14',14,'Department 14','Follow-up 2 for Lead 14',0,NULL,NULL),(29,14,'Lead 14','9500000014','2026-12-01 17:07:25',NULL,NULL,14,'User 14',14,'User 14',14,'Status 14',1,'#007bff',2,'Loss',14,'Branch 14',14,'Department 14','Follow-up 3 for Lead 14',0,NULL,NULL),(30,15,'Lead 15','9500000015','2026-12-01 17:07:25',NULL,NULL,15,'User 15',15,'User 15',15,'Status 15',1,'#007bff',2,'Loss',15,'Branch 15',15,'Department 15','Follow-up 1 for Lead 15',0,NULL,NULL),(31,16,'Lead 16','9500000016','2026-12-01 17:07:25',NULL,NULL,16,'User 16',16,'User 16',16,'Status 16',1,'#007bff',2,'Loss',16,'Branch 16',16,'Department 16','Follow-up 1 for Lead 16',0,NULL,NULL),(32,16,'Lead 16','9500000016','2026-12-01 17:07:25',NULL,NULL,16,'User 16',16,'User 16',16,'Status 16',1,'#007bff',2,'Loss',16,'Branch 16',16,'Department 16','Follow-up 2 for Lead 16',0,NULL,NULL),(33,17,'Lead 17','9500000017','2026-12-01 17:07:25',NULL,NULL,17,'User 17',17,'User 17',17,'Status 17',1,'#007bff',2,'Loss',17,'Branch 17',17,'Department 17','Follow-up 1 for Lead 17',0,NULL,NULL),(34,17,'Lead 17','9500000017','2026-12-01 17:07:25',NULL,NULL,17,'User 17',17,'User 17',17,'Status 17',1,'#007bff',2,'Loss',17,'Branch 17',17,'Department 17','Follow-up 2 for Lead 17',0,NULL,NULL),(35,17,'Lead 17','9500000017','2026-12-01 17:07:25',NULL,NULL,17,'User 17',17,'User 17',17,'Status 17',1,'#007bff',2,'Loss',17,'Branch 17',17,'Department 17','Follow-up 3 for Lead 17',0,NULL,NULL),(36,18,'Lead 18','9500000018','2026-12-01 17:07:25',NULL,NULL,18,'User 18',18,'User 18',18,'Status 18',1,'#007bff',2,'Loss',18,'Branch 18',18,'Department 18','Follow-up 1 for Lead 18',0,NULL,NULL),(37,19,'Lead 19','9500000019','2026-12-01 17:07:25',NULL,NULL,19,'User 19',19,'User 19',19,'Status 19',1,'#007bff',2,'Loss',19,'Branch 19',19,'Department 19','Follow-up 1 for Lead 19',0,NULL,NULL),(38,19,'Lead 19','9500000019','2026-12-01 17:07:25',NULL,NULL,19,'User 19',19,'User 19',19,'Status 19',1,'#007bff',2,'Loss',19,'Branch 19',19,'Department 19','Follow-up 2 for Lead 19',0,NULL,NULL),(39,20,'Lead 20','9500000020','2026-12-01 17:07:25',NULL,NULL,20,'User 20',20,'User 20',20,'Status 20',1,'#007bff',2,'Loss',20,'Branch 20',20,'Department 20','Follow-up 1 for Lead 20',0,NULL,NULL),(40,20,'Lead 20','9500000020','2026-12-01 17:07:25',NULL,NULL,20,'User 20',20,'User 20',20,'Status 20',1,'#007bff',2,'Loss',20,'Branch 20',20,'Department 20','Follow-up 2 for Lead 20',0,NULL,NULL),(41,20,'Lead 20','9500000020','2026-12-01 17:07:25',NULL,NULL,20,'User 20',20,'User 20',20,'Status 20',1,'#007bff',2,'Loss',20,'Branch 20',20,'Department 20','Follow-up 3 for Lead 20',0,NULL,NULL);
/*!40000 ALTER TABLE `lead_followups` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_import_export_logs`
--

DROP TABLE IF EXISTS `lead_import_export_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_import_export_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `type` enum('import','export') NOT NULL,
  `file_url` varchar(500) DEFAULT NULL,
  `total_rows` int NOT NULL DEFAULT '0',
  `duplicate_count` int NOT NULL DEFAULT '0',
  `status` varchar(50) DEFAULT NULL,
  `created_by` int NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_delete` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_lead_import_export_company_id` (`company_id`),
  KEY `idx_lead_import_export_created_by` (`created_by`),
  CONSTRAINT `fk_lead_import_export_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_lead_import_export_created_by` FOREIGN KEY (`created_by`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_import_export_logs`
--

LOCK TABLES `lead_import_export_logs` WRITE;
/*!40000 ALTER TABLE `lead_import_export_logs` DISABLE KEYS */;
INSERT INTO `lead_import_export_logs` VALUES (1,18,'import',NULL,1,1,'i',1,'2026-12-30 06:15:00',1,0);
/*!40000 ALTER TABLE `lead_import_export_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `lead_source`
--

DROP TABLE IF EXISTS `lead_source`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `lead_source` (
  `source_id` int NOT NULL AUTO_INCREMENT,
  `source_name` varchar(100) NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`source_id`),
  UNIQUE KEY `uk_source_name` (`source_name`)
) ENGINE=InnoDB AUTO_INCREMENT=14 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `lead_source`
--

LOCK TABLES `lead_source` WRITE;
/*!40000 ALTER TABLE `lead_source` DISABLE KEYS */;
INSERT INTO `lead_source` VALUES (13,'test source',0,1,0);
/*!40000 ALTER TABLE `lead_source` ENABLE KEYS */;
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
  `source_id` int DEFAULT NULL,
  `source_name` varchar(100) DEFAULT NULL,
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
  `enquiry_for_name` varchar(255) DEFAULT NULL,
  `status_id` int DEFAULT NULL,
  `status_name` varchar(100) DEFAULT NULL,
  `is_follow` tinyint(1) NOT NULL DEFAULT '0',
  `color` varchar(20) DEFAULT '#000000',
  `status_type_id` int DEFAULT NULL,
  `status_type_name` varchar(100) DEFAULT NULL,
  `priority_id` int DEFAULT NULL,
  `priority_name` varchar(100) DEFAULT NULL,
  `follow_up_count` int NOT NULL DEFAULT '0',
  `follow_up_date` date DEFAULT NULL,
  `remarks` text,
  `fb_messages_count` int NOT NULL DEFAULT '0',
  `whatsapp_messages_count` int NOT NULL DEFAULT '0',
  `sale_won_date` datetime DEFAULT NULL,
  `sale_won_by_id` int DEFAULT NULL,
  `sale_won_by_name` varchar(255) DEFAULT NULL,
  `sale_lost_date` datetime DEFAULT NULL,
  `sale_lost_by_id` int DEFAULT NULL,
  `sale_lost_by_name` varchar(255) DEFAULT NULL,
  `sale_completed_date` datetime DEFAULT NULL,
  `sale_completed_by_id` int DEFAULT NULL,
  `sale_completed_by_name` varchar(255) DEFAULT NULL,
  `loss_reason` text,
  `created_by_user_id` int NOT NULL,
  `created_by_user_name` varchar(255) NOT NULL,
  `current_sale_status` varchar(50) DEFAULT NULL,
  `current_sale_status_by_id` int DEFAULT NULL,
  `current_sale_status_by_name` varchar(150) DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `deleted_byid` int DEFAULT NULL,
  `deleted_byname` varchar(150) DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `test11_option_id` varchar(255) DEFAULT NULL,
  `test11` varchar(255) DEFAULT NULL,
  `test_number_option_id` varchar(255) DEFAULT NULL,
  `test_number` decimal(18,2) DEFAULT NULL,
  `task_u_option_id` varchar(255) DEFAULT NULL,
  `task_u` decimal(18,2) DEFAULT NULL,
  `test_dropdown_value_2_option_id` varchar(255) DEFAULT NULL,
  `test_dropdown_value_2` varchar(255) DEFAULT NULL,
  `test_dropdown_value_1_option_id` varchar(255) DEFAULT NULL,
  `test_dropdown_value_1` varchar(255) DEFAULT NULL,
  `test_dropdown_value_3_option_id` varchar(255) DEFAULT NULL,
  `test_dropdown_value_3` varchar(255) DEFAULT NULL,
  `project_type_option_id` varchar(255) DEFAULT NULL,
  `project_type` varchar(255) DEFAULT NULL,
  `language_option_id` varchar(255) DEFAULT NULL,
  `language` varchar(255) DEFAULT NULL,
  `critical_bug_option_id` varchar(255) DEFAULT NULL,
  `critical_bug` varchar(255) DEFAULT NULL,
  PRIMARY KEY (`lead_id`),
  KEY `idx_leads_assigned_to` (`assigned_to`),
  KEY `idx_leads_company_id` (`company_id`),
  KEY `idx_leads_branch_id` (`branch_id`),
  KEY `idx_leads_department_id` (`department_id`),
  KEY `idx_leads_status_id` (`status_id`),
  KEY `idx_leads_status_type_id` (`status_type_id`),
  KEY `idx_leads_priority_id` (`priority_id`),
  KEY `idx_leads_follow_up_date` (`follow_up_date`),
  KEY `idx_leads_created_at` (`created_at`),
  KEY `fk_leads_sale_won_by` (`sale_won_by_id`),
  KEY `fk_leads_sale_lost_by` (`sale_lost_by_id`),
  KEY `fk_leads_created_by` (`created_by_user_id`),
  KEY `fk_leads_sale_completed_by` (`sale_completed_by_id`),
  KEY `idx_leads_source_id` (`source_id`),
  CONSTRAINT `fk_leads_assigned_to` FOREIGN KEY (`assigned_to`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_created_by` FOREIGN KEY (`created_by_user_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_priority` FOREIGN KEY (`priority_id`) REFERENCES `priorities` (`priority_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_sale_completed_by` FOREIGN KEY (`sale_completed_by_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_sale_lost_by` FOREIGN KEY (`sale_lost_by_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_sale_won_by` FOREIGN KEY (`sale_won_by_id`) REFERENCES `users` (`user_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_source` FOREIGN KEY (`source_id`) REFERENCES `lead_source` (`source_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_status` FOREIGN KEY (`status_id`) REFERENCES `status` (`status_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_leads_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=41 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `leads`
--

LOCK TABLES `leads` WRITE;
/*!40000 ALTER TABLE `leads` DISABLE KEYS */;
INSERT INTO `leads` VALUES (1,'Lead 1','+91','9500000001','lead1@example.com',NULL,NULL,'Address 1',1,'User 1',NULL,1,'Company 1',1,'Branch 1',1,'Department 1',NULL,NULL,1,'Status 1',1,'#007bff',2,'Loss',1,'Priority 1',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'User 1',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-25 15:40:01',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'7','1',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(2,'Lead 2','+91','9500000002','lead2@example.com',NULL,NULL,'Address 2',2,'User 2',NULL,2,'Company 2',2,'Branch 2',2,'Department 2',NULL,NULL,2,'Status 2',1,'#007bff',2,'Loss',2,'Priority 2',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,2,'User 2',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(3,'Lead 3','+91','9500000003','lead3@example.com',NULL,NULL,'Address 3',3,'User 3',NULL,3,'Company 3',3,'Branch 3',3,'Department 3',NULL,NULL,3,'Status 3',1,'#007bff',2,'Loss',3,'Priority 3',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,3,'User 3',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(4,'Lead 4','+91','9500000004','lead4@example.com',NULL,NULL,'Address 4',4,'User 4',NULL,4,'Company 4',4,'Branch 4',4,'Department 4',NULL,NULL,4,'Status 4',1,'#007bff',2,'Loss',4,'Priority 4',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,4,'User 4',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(5,'Lead 5','+91','9500000005','lead5@example.com',NULL,NULL,'Address 5',5,'User 5',NULL,5,'Company 5',5,'Branch 5',5,'Department 5',NULL,NULL,5,'Status 5',1,'#007bff',2,'Loss',5,'Priority 5',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,5,'User 5',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(6,'Lead 6','+91','9500000006','lead6@example.com',NULL,NULL,'Address 6',6,'User 6',NULL,6,'Company 6',6,'Branch 6',6,'Department 6',NULL,NULL,6,'Status 6',1,'#007bff',2,'Loss',6,'Priority 6',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,6,'User 6',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(7,'Lead 7','+91','9500000007','lead7@example.com',NULL,NULL,'Address 7',7,'User 7',NULL,7,'Company 7',7,'Branch 7',7,'Department 7',NULL,NULL,7,'Status 7',1,'#007bff',2,'Loss',7,'Priority 7',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,7,'User 7',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(8,'Lead 8','+91','9500000008','lead8@example.com',NULL,NULL,'Address 8',8,'User 8',NULL,8,'Company 8',8,'Branch 8',8,'Department 8',NULL,NULL,8,'Status 8',1,'#007bff',2,'Loss',8,'Priority 8',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,8,'User 8',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(9,'Lead 9','+91','9500000009','lead9@example.com',NULL,NULL,'Address 9',9,'User 9',NULL,9,'Company 9',9,'Branch 9',9,'Department 9',NULL,NULL,9,'Status 9',1,'#007bff',2,'Loss',9,'Priority 9',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,9,'User 9',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(10,'Lead 10','+91','9500000010','lead10@example.com',NULL,NULL,'Address 10',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,10,'Status 10',1,'#007bff',2,'Loss',10,'Priority 10',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,10,'User 10',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(11,'Lead 11','+91','9500000011','lead11@example.com',NULL,NULL,'Address 11',11,'User 11',NULL,11,'Company 11',11,'Branch 11',11,'Department 11',NULL,NULL,11,'Status 11',1,'#007bff',2,'Loss',11,'Priority 11',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,11,'User 11',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(12,'Lead 12','+91','9500000012','lead12@example.com',NULL,NULL,'Address 12',12,'User 12',NULL,12,'Company 12',12,'Branch 12',12,'Department 12',NULL,NULL,12,'Status 12',1,'#007bff',2,'Loss',12,'Priority 12',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,12,'User 12',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(13,'Lead 13','+91','9500000013','lead13@example.com',NULL,NULL,'Address 13',13,'User 13',NULL,13,'Company 13',13,'Branch 13',13,'Department 13',NULL,NULL,13,'Status 13',1,'#007bff',2,'Loss',13,'Priority 13',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,13,'User 13',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(14,'Lead 14','+91','9500000014','lead14@example.com',NULL,NULL,'Address 14',14,'User 14',NULL,14,'Company 14',14,'Branch 14',14,'Department 14',NULL,NULL,14,'Status 14',1,'#007bff',2,'Loss',14,'Priority 14',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,14,'User 14',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(15,'Lead 15','+91','9500000015','lead15@example.com',NULL,NULL,'Address 15',15,'User 15',NULL,15,'Company 15',15,'Branch 15',15,'Department 15',NULL,NULL,15,'Status 15',1,'#007bff',2,'Loss',15,'Priority 15',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,15,'User 15',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(16,'Lead 16','+91','9500000016','lead16@example.com',NULL,NULL,'Address 16',16,'User 16',NULL,16,'Company 16',16,'Branch 16',16,'Department 16',NULL,NULL,16,'Status 16',1,'#007bff',2,'Loss',16,'Priority 16',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,16,'User 16',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(17,'Lead 17','+91','9500000017','lead17@example.com',NULL,NULL,'Address 17',17,'User 17',NULL,17,'Company 17',17,'Branch 17',17,'Department 17',NULL,NULL,17,'Status 17',1,'#007bff',2,'Loss',17,'Priority 17',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,17,'User 17',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(18,'Lead 18','+91','9500000018','lead18@example.com',NULL,NULL,'Address 18',18,'User 18',NULL,18,'Company 18',18,'Branch 18',18,'Department 18',NULL,NULL,18,'Status 18',1,'#007bff',2,'Loss',18,'Priority 18',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,18,'User 18',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(19,'Lead 19','+91','9500000019','lead19@example.com',NULL,NULL,'Address 19',19,'User 19',NULL,19,'Company 19',19,'Branch 19',19,'Department 19',NULL,NULL,19,'Status 19',1,'#007bff',2,'Loss',19,'Priority 19',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,19,'User 19',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(20,'Lead 20','+91','9500000020','lead20@example.com',NULL,NULL,'Address 20',20,'User 20',NULL,20,'Company 20',20,'Branch 20',20,'Department 20',NULL,NULL,20,'Status 20',1,'#007bff',2,'Loss',20,'Priority 20',1,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,20,'User 20',NULL,NULL,NULL,0,NULL,NULL,'2026-12-01 11:37:25','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(21,'test','+9123','1234567890','test@gmail.com',NULL,NULL,'address',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,4,'Status 4',0,'#007bff',2,'Loss',NULL,NULL,0,'2026-12-09',NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'123',1,'Admin',NULL,NULL,NULL,0,NULL,NULL,'2026-12-09 07:20:01','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(22,'test','+9123','1234567890','da@sdf',NULL,NULL,'asds',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,4,'Status 4',0,'#007bff',2,'Loss',NULL,NULL,0,'2026-12-17',NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin',NULL,NULL,NULL,0,NULL,NULL,'2026-12-09 07:27:31','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(23,'test','+9123','1231212321','123',13,'test source','123',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,4,'Status 4',0,'#007bff',2,'Loss',11,'Priority 11',0,'2026-12-09','res',0,0,NULL,NULL,NULL,'2026-12-09 14:16:47',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','Loss',1,'Admin',0,NULL,NULL,'2026-12-09 08:46:47','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(24,'test','+9123','123','email',13,'test source','123',1,'Admin',NULL,1,'Company 1',1,'Branch 1',1,'Department 1',NULL,NULL,4,'Status 4',1,'#007bff',2,'Loss',1,'Priority 1',0,'2026-12-09','123',0,0,NULL,NULL,NULL,'2026-12-09 15:55:46',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-09 10:25:46','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(25,'test new 15','+9123','0123456789','15@gmail.com',13,'test source','address15',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,4,'Status 4',0,'#007bff',2,'Loss',10,'Priority 10',0,NULL,'remark test15',0,0,NULL,NULL,NULL,'2026-12-15 12:14:46',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-15 06:44:46','2026-12-16 07:17:40',NULL,'test number',NULL,123.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(26,'123','+91','1232132323','123',13,'test source','123',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,5,'Status 5',1,'#007bff',2,'Loss',11,'Priority 11',0,'2026-12-09','123',0,0,NULL,NULL,NULL,'2026-12-15 12:28:19',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-15 06:58:19','2026-12-16 07:17:40',NULL,'123',NULL,123.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(27,'26dd',NULL,'1231232132','123123',13,'test source','123',1,'Admin',NULL,NULL,NULL,NULL,NULL,1,'Department 1',NULL,NULL,1,'Status 1',1,'#007bff',NULL,NULL,10,'Priority 10',0,'2026-12-17','12321',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-15 06:59:13','2026-12-16 07:17:40',NULL,'232',NULL,123.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(28,'Riju Sabu',NULL,'41104628805817164',NULL,NULL,'facebook',NULL,NULL,NULL,NULL,1,'Company 1',NULL,NULL,NULL,NULL,NULL,NULL,24,'all',1,'#4fba83',NULL,NULL,NULL,NULL,0,NULL,NULL,4,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin',NULL,NULL,NULL,0,NULL,NULL,'2026-12-15 11:55:12','2026-12-21 04:51:30',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(29,'123',NULL,'123',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,'#007bff',NULL,NULL,NULL,NULL,0,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-16 05:57:16','2026-12-16 07:17:40',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(30,'sad',NULL,'2322',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,'#007bff',NULL,NULL,NULL,NULL,0,NULL,NULL,0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-16 10:16:48','2026-12-16 10:16:48',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(31,'111','+9123','1111111111','11',13,'test source','11',10,'User 10',NULL,10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,22,'branch',1,'#40cea3',NULL,NULL,10,'Priority 10',0,'2026-12-11','11',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-16 10:19:56','2026-12-16 10:19:56',NULL,'11',NULL,11.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(32,'11','+91','2222222222','1111',13,'test source','11',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,6,'Status 6',1,'#007bff',2,'Loss',10,'Priority 10',0,'2026-12-18',NULL,0,0,NULL,NULL,NULL,'2026-12-16 16:05:06',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-16 10:35:06','2026-12-16 10:35:06',NULL,'11',NULL,112.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(33,'33','+91','3333333333',NULL,13,'test source','33',11,'User 11',NULL,11,'Company 11',11,'Branch 11',11,'Department 11',NULL,NULL,25,'won status all',1,'#92edbe',1,'Won',11,'Priority 11',0,'2026-12-25','33',0,0,'2026-12-16 16:21:47',1,'Admin',NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','1',1,'Admin',0,NULL,NULL,'2026-12-16 10:51:47','2026-12-16 10:51:47',NULL,'33',NULL,33.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(34,'44','+91','4444444444','44',13,'test source','44',10,'User 10','1, 10',10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,23,'company',1,'#3bce67',NULL,NULL,11,'Priority 11',0,'2026-12-17','44',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-16 11:13:21','2026-12-16 11:13:21',NULL,'44',NULL,44.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(35,'eee','+91','2333333333','23',13,'test source','2332',10,'User 10','1, 10',10,'Company 10',10,'Branch 10',10,'Department 10',NULL,NULL,24,'all',1,'#4fba83',NULL,NULL,11,'Priority 11',0,'2026-12-15','123',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-18 04:00:58','2026-12-18 04:00:58',NULL,'2343',NULL,234.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(36,'created by','+9123','1231231232','12312',13,'test source','123123',NULL,NULL,'1',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,5,'Status 5',1,'#007bff',2,'Loss',10,'Priority 10',0,'2026-12-19',NULL,0,0,NULL,NULL,NULL,'2026-12-18 09:35:57',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-18 04:05:57','2026-12-18 04:05:57',NULL,'12312',NULL,323.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(37,'swaa','+91','1232312312','123',13,'test source','12312',1,'Admin','1',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,5,'Status 5',1,'#007bff',2,'Loss',10,'Priority 10',0,'2026-12-17',NULL,0,0,NULL,NULL,NULL,'2026-12-18 09:49:52',1,'Admin',NULL,NULL,NULL,NULL,1,'Admin','2',1,'Admin',0,NULL,NULL,'2026-12-18 04:19:52','2026-12-18 04:19:52',NULL,'123',NULL,1234.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(38,'general test lead','+91','2343243234','general test lead',13,'test source','general test lead',11,'User 11','1, 11',11,'Company 11',11,'Branch 11',11,'Department 11',1,'General Enquiry',24,'all',1,'#4fba83',NULL,NULL,10,'Priority 10',0,'2026-12-22','123',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-21 10:16:45','2026-12-22 07:04:06',NULL,'general test lead',NULL,4444.00,NULL,2.00,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(39,'test new leadd','+9123','4543523452','123',13,'test source','swww',1,'Admin','1',1,'Company 1',1,'Branch 1',1,'Department 1',1,'General Enquiry',24,'all',1,'#4fba83',NULL,NULL,13,'Priority 13',0,'2026-12-24','yttut',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-22 09:21:15','2026-12-28 05:31:28',NULL,'123',NULL,NULL,NULL,NULL,NULL,'4','7','7',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL),(40,'testing lead','+9123','9988777764','wdd@sdas',13,'test source','asd',13,'User 13','1, 13',13,'Company 13',13,'Branch 13',13,'Department 13',1,'General Enquiry',25,'won status all',1,'#4fba83',NULL,NULL,12,'Priority 12',0,'2026-12-30','123remark',0,0,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin','0',1,'Admin',0,NULL,NULL,'2026-12-28 10:19:08','2026-12-30 04:47:02',NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,NULL,'13','web','16','anugular',NULL,'19');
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
-- Table structure for table `messages`
--

DROP TABLE IF EXISTS `messages`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `messages` (
  `message_id` int NOT NULL AUTO_INCREMENT,
  `conversation_id` int NOT NULL,
  `direction` enum('inbound','outbound') NOT NULL,
  `sender_type` enum('customer','bot','agent') NOT NULL,
  `sent_by` int DEFAULT NULL,
  `content` text,
  `media_url` varchar(500) DEFAULT NULL,
  `message_type` enum('text','image','video','document','template','interactive','location','audio','voice','sticker') NOT NULL DEFAULT 'text',
  `status` enum('sent','delivered','read','failed') NOT NULL DEFAULT 'sent',
  `wa_message_id` varchar(255) DEFAULT NULL,
  `metadata` json DEFAULT NULL,
  `sent_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`message_id`),
  KEY `idx_messages_conv` (`conversation_id`,`sent_at`),
  KEY `idx_messages_wa_id` (`wa_message_id`)
) ENGINE=InnoDB AUTO_INCREMENT=13 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `messages`
--

LOCK TABLES `messages` WRITE;
/*!40000 ALTER TABLE `messages` DISABLE KEYS */;
INSERT INTO `messages` VALUES (1,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_xiKgnUCE3fqRbdoK2ejc2Em3FwyCkVG5O86xfp-bYlNStJYZR3GFFTmr5507DJOyIlA-TMLOPjmHaziMoVX17w',NULL,'2026-12-15 11:55:12'),(2,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_p7DNAqphFFOiWCobnZHAFEm3FwyCkVG5O86xfp-bYlNEOR2LlzJxvX3QZGSWUQvB_yPubwCA_Mfsz96Dno1nCw',NULL,'2026-12-15 11:55:12'),(3,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_V8Zg1Ua_5fMBckhevs4Ck0m3FwyCkVG5O86xfp-bYlMoB1NiI864KL9kEZxdq0aVx4i7MraB_ISNJ6ppPWGS3w',NULL,'2026-12-15 11:55:12'),(4,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_pQmFLvXtEY0cYbXwJI2bo0m3FwyCkVG5O86xfp-bYlPUZLMTj5_zMPid9htRc6GmcjfxB6vaDJ9s_-mt0cZ-Dg',NULL,'2026-12-15 11:55:12'),(5,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_NhcFRfhn27SW2ep0wEAHp0m3FwyCkVG5O86xfp-bYlN5ADYNCNR1zRqrcYvZC8X2GPmWncBH4rT3VhssOyCD_A',NULL,'2026-12-15 11:55:12'),(6,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_cM5sv-zUQlcgUIU0HxovB0m3FwyCkVG5O86xfp-bYlN0VYO5XqCUK3ztWLmSoAj1jQcyx59dfUkY0BgFle7ljg',NULL,'2026-12-15 11:55:12'),(7,1,'inbound','customer',NULL,'Where are you located?',NULL,'text','delivered','m_B2xjc5sij0uXA4o9ljl4a0m3FwyCkVG5O86xfp-bYlP6Kcea5rUUSJw4V51T4H4c9OGFDFJo1pjoCbPY9Y9tCw',NULL,'2026-12-15 11:55:12'),(8,1,'inbound','customer',NULL,'Helllooo',NULL,'text','delivered','m_e482moK6XyxItuxCEnjUYUm3FwyCkVG5O86xfp-bYlNiHP3kutOffrJuonzlzxCkLcdA9Vb_UMdvG418GyTRxg',NULL,'2026-12-16 10:42:16'),(9,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_DzLxRtei9UDUgkyr28c2Ikm3FwyCkVG5O86xfp-bYlOflqm_FEB_AFqitB320i6NpX7T-UkKezLfgxMzdcc-3g',NULL,'2026-12-17 05:09:23'),(10,1,'inbound','customer',NULL,'Wow',NULL,'text','delivered','m_Nb1wahw-_jKyEod3db1NZUm3FwyCkVG5O86xfp-bYlMGoZNYivqGHX6gizbjbOjk8txGRe3lQwKBXvHyniVuCA',NULL,'2026-12-17 05:09:37'),(11,1,'inbound','customer',NULL,'Hi',NULL,'text','delivered','m_VT9kUe6W-KTnqogwlKk72km3FwyCkVG5O86xfp-bYlNDc0OW13X_OBKjDnl2Q9Ri-0g8K-7ULaOBlI0q6R8irw',NULL,'2026-12-17 05:29:27'),(12,1,'inbound','customer',NULL,'Wow',NULL,'text','delivered','m_mcXjScCexoPm_063AldC9km3FwyCkVG5O86xfp-bYlPgPyQSBrKP5oG4d2QnX1g2rtpptNL44HsL6NxbyRGQug',NULL,'2026-12-21 04:51:30');
/*!40000 ALTER TABLE `messages` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `payments`
--

DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `payments` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `party_type` enum('customer','supplier') NOT NULL,
  `party_id` int NOT NULL,
  `party_name` varchar(255) DEFAULT NULL,
  `payment_type` enum('receipt','payout','advance') NOT NULL,
  `amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `payment_mode` varchar(50) NOT NULL,
  `payment_date` date NOT NULL,
  `reference_no` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_payments_company_id` (`company_id`),
  KEY `idx_payments_party` (`party_type`,`party_id`),
  KEY `idx_payments_payment_date` (`payment_date`),
  CONSTRAINT `fk_payments_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `payments`
--

LOCK TABLES `payments` WRITE;
/*!40000 ALTER TABLE `payments` DISABLE KEYS */;
INSERT INTO `payments` VALUES (1,20,'Company 20','supplier',1,'test','payout',2.00,'cash','2026-12-30','34',1,0,'2026-12-30 09:11:30','2026-12-30 09:14:04');
/*!40000 ALTER TABLE `payments` ENABLE KEYS */;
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
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `priorities`
--

LOCK TABLES `priorities` WRITE;
/*!40000 ALTER TABLE `priorities` DISABLE KEYS */;
INSERT INTO `priorities` VALUES (1,'Priority 1',1,0),(2,'Priority 2',1,0),(3,'Priority 3',1,0),(4,'Priority 4',1,0),(5,'Priority 5',1,0),(6,'Priority 6',1,0),(7,'Priority 7',1,0),(8,'Priority 8',1,0),(9,'Priority 9',1,0),(10,'Priority 10',1,0),(11,'Priority 11',1,0),(12,'Priority 12',1,0),(13,'Priority 13',1,0),(14,'Priority 14',1,0),(15,'Priority 15',1,0),(16,'Priority 16',1,0),(17,'Priority 17',1,0),(18,'Priority 18',1,0),(19,'Priority 19',1,0),(20,'Priority 20',1,0);
/*!40000 ALTER TABLE `priorities` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `process_flow`
--

DROP TABLE IF EXISTS `process_flow`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `process_flow` (
  `flow_id` int NOT NULL AUTO_INCREMENT,
  `process_flow_string` text,
  `enquiry_for_id` int DEFAULT NULL,
  `enquiry_for_name` varchar(500) DEFAULT NULL,
  `task_type_id` int NOT NULL,
  `task_type_name` varchar(500) DEFAULT NULL,
  `status_id` int NOT NULL,
  `status_name` varchar(500) DEFAULT NULL,
  `update_in_lead_status` tinyint DEFAULT '0',
  `lead_status_id` int DEFAULT NULL,
  `lead_status_name` varchar(500) DEFAULT NULL,
  `template_id` varchar(255) DEFAULT NULL,
  `msg_template_id` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`flow_id`)
) ENGINE=InnoDB AUTO_INCREMENT=20 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `process_flow`
--

LOCK TABLES `process_flow` WRITE;
/*!40000 ALTER TABLE `process_flow` DISABLE KEYS */;
INSERT INTO `process_flow` VALUES (5,'1-2-2',1,'General Enquiry',2,'test process1',2,'Status 2',0,NULL,'',NULL,NULL,1,0),(9,'1-2-2-11[5]',1,'General Enquiry',2,'test process1',2,'Status 2',0,NULL,'',NULL,NULL,1,0),(10,'1-2-2-13[10]',1,'General Enquiry',2,'test process1',2,'Status 2',0,NULL,'',NULL,NULL,1,0),(12,'1-2-2-12[7]',1,'General Enquiry',2,'test process1',2,'Status 2',0,NULL,'',NULL,NULL,1,0),(13,'1-2-2',1,'General Enquiry',2,'test process1',2,'Status 2',0,NULL,'',NULL,NULL,1,0),(14,'1-4-6-12[7]',1,'General Enquiry',4,'tyy',6,'Status 6',0,NULL,'',NULL,NULL,1,0),(15,'1-4-6',1,'General Enquiry',4,'tyy',6,'Status 6',0,NULL,'',NULL,NULL,1,0),(16,'1-5-9',1,'General Enquiry',5,'bug check',9,'Status 9',0,NULL,'','5','6',1,0),(17,'1-5-9-14[13]-15[16]-16[19]',1,'General Enquiry',5,'bug check',9,'Status 9',1,25,'won status all','8','8',1,0),(18,'1-5-9-14[13]-15[16]',1,'General Enquiry',5,'bug check',9,'Status 9',0,24,'all',NULL,NULL,1,0),(19,'1-5-9-14[13]-15[16]-16[20]',1,'General Enquiry',5,'bug check',9,'Status 9',0,NULL,'',NULL,NULL,1,0);
/*!40000 ALTER TABLE `process_flow` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `process_flow_custom_fields`
--

DROP TABLE IF EXISTS `process_flow_custom_fields`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `process_flow_custom_fields` (
  `id` int NOT NULL AUTO_INCREMENT,
  `flow_id` int NOT NULL,
  `custom_field_id` int NOT NULL,
  `custom_field_name` varchar(150) DEFAULT NULL,
  `custom_field_type` varchar(50) DEFAULT NULL,
  `option_id` int DEFAULT NULL,
  `option_name` varchar(500) DEFAULT NULL,
  `is_view_only` tinyint(1) NOT NULL DEFAULT '0',
  `is_event` tinyint(1) NOT NULL DEFAULT '0',
  `is_flow` tinyint(1) NOT NULL DEFAULT '0',
  `is_data_entry` tinyint(1) NOT NULL DEFAULT '0',
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '0',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`id`),
  KEY `idx_flow_id` (`flow_id`),
  KEY `idx_custom_field_id` (`custom_field_id`)
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `process_flow_custom_fields`
--

LOCK TABLES `process_flow_custom_fields` WRITE;
/*!40000 ALTER TABLE `process_flow_custom_fields` DISABLE KEYS */;
INSERT INTO `process_flow_custom_fields` VALUES (1,5,12,'test dropdown value 1','dropdown',NULL,NULL,0,1,0,1,0,0),(2,6,12,'test dropdown value 1','dropdown',1,'1',0,1,0,0,0,0),(3,7,12,'test dropdown value 1','dropdown',1,'1',0,1,0,0,0,0),(4,8,12,'test dropdown value 1','dropdown',1,'1',0,1,0,0,0,0),(5,9,11,'test dropdown value 2','dropdown',5,'2',0,1,0,0,0,0),(6,10,12,'test dropdown value 1','dropdown',NULL,NULL,0,1,0,0,0,0),(7,10,13,'test dropdown value 3','dropdown',10,'1',0,1,0,0,0,0),(8,12,12,'test dropdown value 1','dropdown',7,'1',0,1,0,0,0,0),(9,14,11,'test dropdown value 2','dropdown',NULL,NULL,0,0,0,1,0,0),(10,14,12,'test dropdown value 1','dropdown',7,'1',0,1,0,0,0,0),(11,14,13,'test dropdown value 3','dropdown',NULL,NULL,1,0,0,0,0,0),(12,15,12,'test dropdown value 1','dropdown',NULL,NULL,0,1,0,0,0,0),(13,16,14,'project type','dropdown',NULL,NULL,1,1,0,0,0,0),(14,16,16,'Critical bug','dropdown',NULL,NULL,0,1,0,1,1,0),(15,16,15,'Language','dropdown',NULL,NULL,1,1,0,0,0,0),(16,17,14,'project type','dropdown',NULL,NULL,0,1,0,0,0,1),(17,17,16,'Critical bug','dropdown',19,'yes',0,0,1,0,0,0),(18,17,15,'Language','dropdown',NULL,NULL,0,1,0,0,0,1),(19,18,14,'project type','dropdown',13,'web',0,0,1,0,0,0),(20,18,16,'Critical bug','dropdown',NULL,NULL,0,1,0,1,1,0),(21,18,15,'Language','dropdown',16,'anugular',0,0,1,0,0,0),(22,19,14,'project type','dropdown',13,'web',0,0,1,0,0,0),(23,19,16,'Critical bug','dropdown',20,'no',0,0,1,0,0,0),(24,19,15,'Language','dropdown',16,'anugular',0,0,1,0,0,0),(25,17,14,'project type','dropdown',13,'web',0,0,1,0,0,0),(26,17,15,'Language','dropdown',16,'anugular',0,0,1,0,0,0);
/*!40000 ALTER TABLE `process_flow_custom_fields` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `process_flow_documents`
--

DROP TABLE IF EXISTS `process_flow_documents`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `process_flow_documents` (
  `Process_Flow_Documents_Id` int NOT NULL AUTO_INCREMENT,
  `flow_id` int DEFAULT NULL,
  `Document_Type_Id` int DEFAULT NULL,
  `Document_Name` varchar(255) DEFAULT NULL,
  `is_view` tinyint(1) NOT NULL DEFAULT '0',
  `is_select` tinyint(1) NOT NULL DEFAULT '0',
  `is_mandatory` tinyint(1) NOT NULL DEFAULT '0',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`Process_Flow_Documents_Id`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `process_flow_documents`
--

LOCK TABLES `process_flow_documents` WRITE;
/*!40000 ALTER TABLE `process_flow_documents` DISABLE KEYS */;
INSERT INTO `process_flow_documents` VALUES (1,5,4,'cat2doctype',1,0,0,0),(2,5,3,'test doc 23',0,1,0,0),(3,13,2,'doc test 2',0,1,0,0),(4,16,3,'test doc 23',1,0,0,1),(5,16,2,'doc test 2',0,1,0,1),(6,17,2,'doc test 2',1,0,0,1),(7,17,1,'doc test1',0,1,0,1),(8,19,4,'cat2doctype',1,0,0,0);
/*!40000 ALTER TABLE `process_flow_documents` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `process_flow_task`
--

DROP TABLE IF EXISTS `process_flow_task`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `process_flow_task` (
  `flow_task_id` int NOT NULL AUTO_INCREMENT,
  `flow_id` int NOT NULL,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `branch_id` int NOT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int NOT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `task_type_id` int NOT NULL,
  `task_name` varchar(255) DEFAULT NULL,
  `Show_User` tinyint DEFAULT '0',
  `user_id` int DEFAULT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`flow_task_id`)
) ENGINE=InnoDB AUTO_INCREMENT=15 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `process_flow_task`
--

LOCK TABLES `process_flow_task` WRITE;
/*!40000 ALTER TABLE `process_flow_task` DISABLE KEYS */;
INSERT INTO `process_flow_task` VALUES (1,5,10,'Company 10',10,'Branch 10',10,'Department 10',2,'test process1',1,10,'User 10',0),(2,6,14,'Company 14',14,'Branch 14',14,'Department 14',1,'Follow Up Call',0,NULL,'',0),(3,7,12,'Company 12',12,'Branch 12',12,'Department 12',1,'Follow Up Call',0,NULL,'',0),(4,8,10,'Company 10',10,'Branch 10',10,'Department 10',1,'Follow Up Call',0,NULL,'',0),(5,9,10,'Company 10',10,'Branch 10',10,'Department 10',2,'test process1',0,NULL,'',0),(6,10,10,'Company 10',10,'Branch 10',10,'Department 10',1,'Follow Up Call',1,10,'User 10',0),(7,12,13,'Company 13',13,'Branch 13',13,'Department 13',2,'test process1',0,NULL,'',0),(8,13,11,'Company 11',11,'Branch 11',11,'Department 11',4,'tyy',1,11,'User 11',0),(9,14,11,'Company 11',11,'Branch 11',11,'Department 11',4,'tyy',1,NULL,'',0),(10,15,13,'Company 13',13,'Branch 13',13,'Department 13',4,'tyy',0,NULL,'',0),(11,16,11,'Company 11',11,'Branch 11',11,'Department 11',5,'bug check',1,NULL,'',0),(12,17,13,'Company 13',13,'Branch 13',13,'Department 13',4,'tyy',0,NULL,'',0),(13,18,12,'Company 12',12,'Branch 12',12,'Department 12',1,'Follow Up Call',0,NULL,'',0),(14,19,13,'Company 13',13,'Branch 13',13,'Department 13',5,'bug check',0,NULL,'',0);
/*!40000 ALTER TABLE `process_flow_task` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `production_orders`
--

DROP TABLE IF EXISTS `production_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `production_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `warehouse_id` int NOT NULL,
  `warehouse_name` varchar(255) DEFAULT NULL,
  `bom_id` int NOT NULL,
  `bom_name` varchar(255) DEFAULT NULL,
  `order_no` varchar(50) NOT NULL,
  `qty_planned` decimal(15,3) NOT NULL DEFAULT '0.000',
  `qty_produced` decimal(15,3) NOT NULL DEFAULT '0.000',
  `production_cost` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` varchar(30) NOT NULL DEFAULT 'DRAFT',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_production_orders_company_order_no` (`company_id`,`order_no`),
  KEY `idx_production_orders_company_id` (`company_id`),
  KEY `idx_production_orders_warehouse_id` (`warehouse_id`),
  KEY `idx_production_orders_bom_id` (`bom_id`),
  CONSTRAINT `fk_production_orders_bom` FOREIGN KEY (`bom_id`) REFERENCES `bom_headers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_production_orders_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_production_orders_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `production_orders`
--

LOCK TABLES `production_orders` WRITE;
/*!40000 ALTER TABLE `production_orders` DISABLE KEYS */;
INSERT INTO `production_orders` VALUES (1,20,NULL,1,NULL,1,NULL,'dghjy',765.000,987.000,986.00,'DRAFT',1,0,'2026-12-30 10:13:35','2026-12-30 10:13:35');
/*!40000 ALTER TABLE `production_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_invoices`
--

DROP TABLE IF EXISTS `purchase_invoices`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_invoices` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `supplier_id` int NOT NULL,
  `supplier_name` varchar(255) DEFAULT NULL,
  `grn_id` int DEFAULT NULL,
  `invoice_no` varchar(100) NOT NULL,
  `invoice_date` date NOT NULL,
  `tax_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `paid_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` varchar(50) NOT NULL DEFAULT 'pending',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_purchase_invoices_company` (`company_id`),
  KEY `idx_purchase_invoices_supplier` (`supplier_id`),
  KEY `idx_purchase_invoices_grn` (`grn_id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_invoices`
--

LOCK TABLES `purchase_invoices` WRITE;
/*!40000 ALTER TABLE `purchase_invoices` DISABLE KEYS */;
INSERT INTO `purchase_invoices` VALUES (1,11,'Company 11',1,'test',234567,'VSI202601KAZ0136','2026-12-30',454.00,453.00,453.00,'pending','2026-12-30 07:58:52','2026-12-30 07:58:52');
/*!40000 ALTER TABLE `purchase_invoices` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_orders`
--

DROP TABLE IF EXISTS `purchase_orders`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_orders` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `warehouse_id` int NOT NULL,
  `warehouse_name` varchar(255) DEFAULT NULL,
  `supplier_id` int NOT NULL,
  `supplier_name` varchar(255) DEFAULT NULL,
  `po_number` varchar(50) NOT NULL,
  `order_date` date NOT NULL,
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `status` varchar(30) NOT NULL DEFAULT 'DRAFT',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `po_number` (`po_number`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_orders`
--

LOCK TABLES `purchase_orders` WRITE;
/*!40000 ALTER TABLE `purchase_orders` DISABLE KEYS */;
INSERT INTO `purchase_orders` VALUES (1,10,1,'test',1,'test','po24232','2026-12-30',5682.00,'PENDING','2026-12-30 07:36:41','2026-12-30 07:36:41');
/*!40000 ALTER TABLE `purchase_orders` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `purchase_returns`
--

DROP TABLE IF EXISTS `purchase_returns`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `purchase_returns` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `purchase_invoice_id` int NOT NULL,
  `invoice_no` varchar(100) DEFAULT NULL,
  `debit_note_no` varchar(50) NOT NULL,
  `return_date` date NOT NULL,
  `total_amount` decimal(15,2) NOT NULL DEFAULT '0.00',
  `reason` text,
  PRIMARY KEY (`id`),
  KEY `fk_purchase_returns_company` (`company_id`),
  KEY `fk_purchase_returns_purchase_invoice` (`purchase_invoice_id`),
  CONSTRAINT `fk_purchase_returns_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`),
  CONSTRAINT `fk_purchase_returns_purchase_invoice` FOREIGN KEY (`purchase_invoice_id`) REFERENCES `purchase_invoices` (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `purchase_returns`
--

LOCK TABLES `purchase_returns` WRITE;
/*!40000 ALTER TABLE `purchase_returns` DISABLE KEYS */;
INSERT INTO `purchase_returns` VALUES (1,18,'Company 18',1,'VSI202601KAZ0136','2323','2026-12-31',356.00,NULL);
/*!40000 ALTER TABLE `purchase_returns` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `service_requests`
--

DROP TABLE IF EXISTS `service_requests`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `service_requests` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `customer_id` int NOT NULL,
  `project_id` int DEFAULT NULL,
  `ticket_no` varchar(50) NOT NULL,
  `issue_description` text NOT NULL,
  `scheduled_date` datetime DEFAULT NULL,
  `assigned_tech_id` int DEFAULT NULL,
  `status` varchar(30) NOT NULL DEFAULT 'OPEN',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_service_requests_company_ticket` (`company_id`,`ticket_no`),
  KEY `idx_service_requests_company_id` (`company_id`),
  KEY `idx_service_requests_customer_id` (`customer_id`),
  KEY `idx_service_requests_project_id` (`project_id`),
  KEY `idx_service_requests_assigned_tech_id` (`assigned_tech_id`),
  CONSTRAINT `fk_service_requests_assigned_tech` FOREIGN KEY (`assigned_tech_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_service_requests_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_service_requests_customer` FOREIGN KEY (`customer_id`) REFERENCES `customers` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `service_requests`
--

LOCK TABLES `service_requests` WRITE;
/*!40000 ALTER TABLE `service_requests` DISABLE KEYS */;
/*!40000 ALTER TABLE `service_requests` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `social_accounts`
--

DROP TABLE IF EXISTS `social_accounts`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `social_accounts` (
  `social_account_id` int NOT NULL AUTO_INCREMENT,
  `campaign_id` int DEFAULT NULL,
  `campaign_name` varchar(150) DEFAULT NULL,
  `platform` enum('whatsapp','facebook','instagram') NOT NULL,
  `account_name` varchar(150) NOT NULL,
  `phone_number` varchar(30) DEFAULT NULL,
  `phone_id` varchar(100) DEFAULT NULL,
  `account_id` varchar(100) DEFAULT NULL,
  `token` text,
  `verify_token` varchar(255) DEFAULT NULL,
  `waba_id` varchar(100) DEFAULT NULL,
  `app_id` varchar(100) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`social_account_id`),
  KEY `idx_social_campaign` (`campaign_id`,`platform`,`is_deleted`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `social_accounts`
--

LOCK TABLES `social_accounts` WRITE;
/*!40000 ALTER TABLE `social_accounts` DISABLE KEYS */;
INSERT INTO `social_accounts` VALUES (1,NULL,NULL,'whatsapp','Solaris WhatsApp','+1 555 143 2269','1476835902184700',NULL,'enc:v1:04ae9f0b70939063be3d9ae8:b0e8c1d97c0e159189b0945902f0c6b2:36e2e41cf45adccbeda58effe751bb5e550b7b392e6de179ff7e0e2ce8fa890320ab5aa5755bc5f1d712fba39343fee3d1901b567f24045262c3bee0836ff12325bae511e87db871f09ac1dab51e4c376edc0dc15f8bc7ab03a31172b0c53386bfa1f5033da226976a93c46bf1b993a3acfe105a9eacf5724023cc72f540ff691562fccdf2489655001af67193115366b2b145b2c2147eaa453498ea77c18c8164ae3fb27bc8ce322c902917cbceac5a404100580234270ac13ad5d07ea4554755147328852a8dfb88b3501f5420b55cce4276924f','solaris_64b348hj_mxfpkg5v','1865754481383263','1847603809842392',1,0,'2026-12-09 05:56:45','2026-12-09 05:56:45'),(2,NULL,NULL,'facebook','CRM integration',NULL,NULL,'1496033766928204','enc:v1:13e9d16c63415b1dd7f47814:b2ce7dd078986cbc0ae0cb9e7ed1e473:bff9c43a5b0abefcbbec7a81e353d4a2b56b71d06e9793da699fa677097a445d26682f4696871da0d468aa5ac469c2dbf8e12923051d4bf52337a6e7cde0e0131839dd0a30a601e7e888eb3ac85237696fe2899210dc547535cdfbb40e11cf84bbd623154c6d48e8e75c4d11990b652c00379192eee2ac7cf68940a8aabd24b94048e69c4ebff95e4ae676661dc33837e847675e34b31278d42dee3c459370f24477fb04e5faae6d1687c5afccfadbc0e796e9e35120a3cf0cc5415aef02535a7c8a4d926258ef4d31be89c90b','solaris_i4q7ndta_mxfpxf7d',NULL,NULL,1,0,'2026-12-09 06:02:18','2026-12-09 10:58:09');
/*!40000 ALTER TABLE `social_accounts` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `solar_bundle_items`
--

DROP TABLE IF EXISTS `solar_bundle_items`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solar_bundle_items` (
  `id` int NOT NULL AUTO_INCREMENT,
  `bundle_id` int NOT NULL,
  `bundle_name` varchar(255) DEFAULT NULL,
  `item_id` bigint unsigned NOT NULL,
  `item_name` varchar(255) DEFAULT NULL,
  `qty` decimal(15,3) NOT NULL DEFAULT '0.000',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_solar_bundle_items_bundle_item` (`bundle_id`,`item_id`),
  KEY `idx_solar_bundle_items_bundle_id` (`bundle_id`),
  KEY `idx_solar_bundle_items_item_id` (`item_id`),
  CONSTRAINT `fk_solar_bundle_items_bundle` FOREIGN KEY (`bundle_id`) REFERENCES `solar_plant_bundles` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_solar_bundle_items_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `solar_bundle_items`
--

LOCK TABLES `solar_bundle_items` WRITE;
/*!40000 ALTER TABLE `solar_bundle_items` DISABLE KEYS */;
INSERT INTO `solar_bundle_items` VALUES (1,1,'24kw (45.00 kW)',1,'afthab (2)',121.000,1,0,'2026-12-30 10:00:02','2026-12-30 10:00:02');
/*!40000 ALTER TABLE `solar_bundle_items` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `solar_plant_bundles`
--

DROP TABLE IF EXISTS `solar_plant_bundles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `solar_plant_bundles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `bundle_name` varchar(255) NOT NULL,
  `capacity_kw` decimal(10,2) NOT NULL,
  `total_cost` decimal(15,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_solar_plant_bundles_company_name` (`company_id`,`bundle_name`),
  KEY `idx_solar_plant_bundles_company_id` (`company_id`),
  CONSTRAINT `fk_solar_plant_bundles_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `solar_plant_bundles`
--

LOCK TABLES `solar_plant_bundles` WRITE;
/*!40000 ALTER TABLE `solar_plant_bundles` DISABLE KEYS */;
INSERT INTO `solar_plant_bundles` VALUES (1,19,'Company 19','24kw',45.00,123456.00,1,0,'2026-12-30 09:49:50','2026-12-30 09:49:50');
/*!40000 ALTER TABLE `solar_plant_bundles` ENABLE KEYS */;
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
  `is_remark` tinyint(1) NOT NULL DEFAULT '0',
  `color` varchar(20) DEFAULT '#000000',
  `sequence` int NOT NULL DEFAULT '0',
  `is_transfer` tinyint(1) NOT NULL DEFAULT '0',
  `transfer_id` int DEFAULT NULL,
  `transfer_name` varchar(255) DEFAULT NULL,
  `status_type_id` int DEFAULT NULL,
  `status_type_name` varchar(100) DEFAULT NULL,
  `view_in_id` int NOT NULL,
  `view_in_name` varchar(100) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`status_id`),
  KEY `idx_status_type_id` (`status_type_id`),
  KEY `idx_status_view_in_id` (`view_in_id`),
  CONSTRAINT `fk_status_type` FOREIGN KEY (`status_type_id`) REFERENCES `status_types` (`status_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_status_view_type` FOREIGN KEY (`view_in_id`) REFERENCES `status_view_types` (`view_in_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=26 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `status`
--

LOCK TABLES `status` WRITE;
/*!40000 ALTER TABLE `status` DISABLE KEYS */;
INSERT INTO `status` VALUES (1,'Status 1',1,0,'#007bff',1,1,1,'Department 1',NULL,NULL,1,'Lead',1,0),(2,'Status 2',1,0,'#007bff',2,0,NULL,NULL,2,'Loss',2,'Task',1,0),(3,'Status 3',1,0,'#6de265',3,1,NULL,NULL,1,'Won',1,'Lead',1,0),(4,'Status 4',1,0,'#007bff',4,1,NULL,NULL,NULL,NULL,1,'Lead',1,0),(5,'Status 5',1,0,'#007bff',5,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(6,'Status 6',1,0,'#007bff',6,0,NULL,NULL,2,'Loss',2,'Task',1,0),(7,'Status 7',1,0,'#007bff',7,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(8,'Status 8',1,0,'#007bff',8,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(9,'Status 9',1,0,'#007bff',9,0,NULL,NULL,2,'Loss',2,'Task',1,0),(10,'Status 10',1,0,'#007bff',10,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(11,'Status 11',1,0,'#007bff',11,0,NULL,NULL,2,'Loss',2,'Task',1,0),(12,'Status 12',1,0,'#007bff',12,0,NULL,NULL,2,'Loss',2,'Task',1,0),(13,'Status 13',1,0,'#007bff',13,0,NULL,NULL,2,'Loss',2,'Task',1,0),(14,'Status 14',1,0,'#007bff',14,0,NULL,NULL,2,'Loss',2,'Task',1,0),(15,'Status 15',1,0,'#007bff',15,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(16,'Status 16',1,0,'#007bff',16,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(17,'Status 17',1,0,'#007bff',17,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(18,'Status 18',1,0,'#007bff',18,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(19,'Status 19',1,0,'#007bff',19,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(20,'Status 20',1,0,'#007bff',20,0,NULL,NULL,2,'Loss',1,'Lead',1,0),(21,'dept',1,1,'#2f7f51',-1,1,1,'Department 1',NULL,NULL,1,'Lead',1,0),(22,'branch',1,1,'#40cea3',-2,2,10,'Branch 10',NULL,NULL,1,'Lead',1,0),(23,'company',1,1,'#3bce67',-3,3,10,'Company 10',NULL,NULL,1,'Lead',1,0),(24,'all',1,1,'#4fba83',-4,4,NULL,NULL,NULL,NULL,1,'Lead',1,0),(25,'won status all',1,1,'#92edbe',0,4,NULL,NULL,1,'Won',1,'Lead',1,0);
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
) ENGINE=InnoDB AUTO_INCREMENT=4 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `status_types`
--

LOCK TABLES `status_types` WRITE;
/*!40000 ALTER TABLE `status_types` DISABLE KEYS */;
INSERT INTO `status_types` VALUES (3,'Completed'),(2,'Loss'),(1,'Won');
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
-- Table structure for table `stock_transfers`
--

DROP TABLE IF EXISTS `stock_transfers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `stock_transfers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `from_warehouse_id` int NOT NULL,
  `from_warehouse_name` varchar(255) DEFAULT NULL,
  `to_warehouse_id` int NOT NULL,
  `to_warehouse_name` varchar(255) DEFAULT NULL,
  `transfer_no` varchar(50) NOT NULL,
  `status` enum('requested','dispatched','received') NOT NULL DEFAULT 'requested',
  `dispatched_at` timestamp NULL DEFAULT NULL,
  `received_at` timestamp NULL DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_stock_transfers_transfer_no` (`transfer_no`),
  KEY `idx_stock_transfers_from_warehouse` (`from_warehouse_id`),
  KEY `idx_stock_transfers_to_warehouse` (`to_warehouse_id`),
  CONSTRAINT `fk_stock_transfers_from_warehouse` FOREIGN KEY (`from_warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_stock_transfers_to_warehouse` FOREIGN KEY (`to_warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `stock_transfers`
--

LOCK TABLES `stock_transfers` WRITE;
/*!40000 ALTER TABLE `stock_transfers` DISABLE KEYS */;
INSERT INTO `stock_transfers` VALUES (1,1,'test (KKP)',2,'afthab (234342)','24356789','dispatched','2026-12-29 21:44:43',NULL,1,0,'2026-12-30 08:44:43','2026-12-30 08:46:45');
/*!40000 ALTER TABLE `stock_transfers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `suppliers`
--

DROP TABLE IF EXISTS `suppliers`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `suppliers` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `gst_no` varchar(50) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `address` text,
  `opening_balance` decimal(15,2) NOT NULL DEFAULT '0.00',
  `current_balance` decimal(15,2) NOT NULL DEFAULT '0.00',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_suppliers_company_id` (`company_id`),
  CONSTRAINT `fk_suppliers_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `suppliers`
--

LOCK TABLES `suppliers` WRITE;
/*!40000 ALTER TABLE `suppliers` DISABLE KEYS */;
INSERT INTO `suppliers` VALUES (1,20,'test','23467','1212121212','a@gmail.com',NULL,1000.00,679.00,1,0,'2026-12-30 07:35:45','2026-12-30 07:35:45');
/*!40000 ALTER TABLE `suppliers` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task`
--

DROP TABLE IF EXISTS `task`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task` (
  `task_id` int NOT NULL AUTO_INCREMENT,
  `lead_id` int DEFAULT NULL,
  `lead_name` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `enquiry_for_id` int DEFAULT NULL,
  `enquiry_for_name` varchar(255) DEFAULT NULL,
  `task_status_id` int DEFAULT NULL,
  `task_status_name` varchar(100) DEFAULT NULL,
  `is_follow` tinyint(1) NOT NULL DEFAULT '0',
  `task_type_id` int DEFAULT NULL,
  `task_type_name` varchar(255) DEFAULT NULL,
  `task_type_color` varchar(20) DEFAULT '#000000',
  `description` text,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `to_user_id` int DEFAULT NULL,
  `to_user_name` varchar(255) DEFAULT NULL,
  `created_by_id` int DEFAULT NULL,
  `created_by_name` varchar(255) DEFAULT NULL,
  `task_date` date DEFAULT NULL,
  `task_time` time DEFAULT NULL,
  `task_start_date` date DEFAULT NULL,
  `task_start_time` time DEFAULT NULL,
  `estimated_completion_date` date DEFAULT NULL,
  `completion_date` date DEFAULT NULL,
  `completion_time` time DEFAULT NULL,
  `next_followup_date` date DEFAULT NULL,
  `location` varchar(300) DEFAULT NULL,
  `task_documents` json DEFAULT NULL,
  `reminder_sent` tinyint(1) NOT NULL DEFAULT '0',
  `remark` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_id`),
  KEY `idx_task_lead_id` (`lead_id`),
  KEY `idx_task_status_id` (`task_status_id`),
  KEY `idx_task_type_id` (`task_type_id`),
  KEY `idx_task_company_id` (`company_id`),
  KEY `idx_task_branch_id` (`branch_id`),
  KEY `idx_task_department_id` (`department_id`),
  KEY `idx_task_to_user_id` (`to_user_id`),
  KEY `idx_task_created_by_id` (`created_by_id`),
  KEY `idx_task_date` (`task_date`),
  CONSTRAINT `fk_task_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_created_by` FOREIGN KEY (`created_by_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_lead` FOREIGN KEY (`lead_id`) REFERENCES `leads` (`lead_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_status` FOREIGN KEY (`task_status_id`) REFERENCES `status` (`status_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_to_user` FOREIGN KEY (`to_user_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_task_type` FOREIGN KEY (`task_type_id`) REFERENCES `task_type` (`task_type_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=27 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task`
--

LOCK TABLES `task` WRITE;
/*!40000 ALTER TABLE `task` DISABLE KEYS */;
INSERT INTO `task` VALUES (1,37,'swaa',NULL,NULL,NULL,1,'Pending',0,1,'Follow Up Call','#2563eb','Follow up with lead swaa',1,'SOLARIS',1,'Branch 1',1,'Department 1',1,'Admin',1,'Admin','2026-12-18','10:01:49','2026-12-18','10:01:49','2026-12-19',NULL,NULL,'2026-12-17',NULL,NULL,0,'Initial task',1,0,'2026-12-18 04:31:49','2026-12-18 04:31:49'),(2,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,2,'test process1','#000000','test proceees',NULL,NULL,NULL,NULL,NULL,NULL,10,'User 10',1,'adm','2026-12-18',NULL,'2026-12-18',NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-18 09:55:22','2026-12-18 09:55:22'),(3,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,1,'Follow Up Call','#000000','123',NULL,NULL,NULL,NULL,NULL,NULL,1,'Admin',1,'adm','2026-12-21',NULL,'2026-12-21',NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-21 04:18:55','2026-12-21 04:18:55'),(4,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,2,'test process1','#000000','123213',NULL,NULL,NULL,NULL,NULL,NULL,10,'User 10',1,'adm','2026-12-21',NULL,'2026-12-21',NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-21 04:28:49','2026-12-21 04:28:49'),(5,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,1,'Follow Up Call','#2563eb','dess',1,'SOLARIS',1,'Branch 1',1,'Department 1',1,'Admin',1,'adm','2026-12-21',NULL,'2026-12-21',NULL,NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,1,'2026-12-21 04:34:52','2026-12-22 07:12:32'),(6,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,2,'test process1','#2563eb','123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-21','10:08:26','2026-12-21','10:08:26',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-21 04:38:26','2026-12-22 07:12:32'),(7,37,'swaa',NULL,NULL,NULL,2,'Status 2',0,2,'test process1','#2563eb','1234',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-21','12:33:17','2026-12-21','12:33:17',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-21 07:03:17','2026-12-22 07:12:32'),(8,38,'general test lead',NULL,NULL,NULL,2,'Status 2',0,2,'test process1','#2563eb','333222',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-21','15:48:49','2026-12-21','15:48:49',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-21 10:18:49','2026-12-22 07:12:32'),(9,39,'test new leadd',NULL,1,'General Enquiry',2,'Status 2',1,2,'test process1','#2563eb','123123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-22','14:51:33','2026-12-22','14:51:33',NULL,NULL,NULL,NULL,NULL,NULL,0,'',1,0,'2026-12-22 09:21:33','2026-12-23 07:25:57'),(10,39,'test new leadd',NULL,1,'\"General Enquiry\"',NULL,NULL,0,1,'Follow Up Call','#2563eb','123123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm',NULL,'16:34:52',NULL,'16:34:52',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-22 11:04:52','2026-12-22 11:04:52'),(11,39,'test new leadd',NULL,1,'General Enquiry',2,'Status 2',0,1,'Follow Up Call','#2563eb','123123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-22','16:59:45','2026-12-22','16:59:45',NULL,NULL,NULL,NULL,NULL,NULL,0,'',1,0,'2026-12-22 11:29:45','2026-12-22 11:32:13'),(12,39,'test new leadd',NULL,1,'General Enquiry',1,'Pending',0,1,'Follow Up Call','#2563eb','123123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-22','17:12:52','2026-12-22','17:12:52',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-22 11:42:52','2026-12-22 11:42:52'),(13,39,'test new leadd',NULL,1,'General Enquiry',1,'Pending',1,1,'Follow Up Call','#2563eb','123123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-23','13:08:56','2026-12-23','13:08:56',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-23 07:38:56','2026-12-23 07:38:56'),(14,39,'test new leadd',NULL,1,'General Enquiry',6,'Status 6',1,4,'tyy','#2563eb','1234123',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-25','20:50:42','2026-12-25','20:50:42',NULL,NULL,NULL,NULL,NULL,NULL,0,'',1,0,'2026-12-25 15:20:42','2026-12-25 15:49:35'),(15,39,'test new leadd',NULL,1,'General Enquiry',6,'Status 6',1,4,'tyy','#2563eb','1234123',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',1,'adm','2026-12-25','21:19:35','2026-12-25','21:19:35',NULL,NULL,NULL,NULL,NULL,NULL,0,'',1,0,'2026-12-25 15:49:35','2026-12-28 05:25:05'),(16,39,'test new leadd','4543523452',1,'General Enquiry',2,'Status 2',1,2,'test process1','#2563eb','123123',13,'Company 13',13,'Branch 13',13,'Department 13',10,'User 10',1,'adm','2026-12-28','10:52:22','2026-12-28','10:52:22',NULL,NULL,NULL,NULL,NULL,NULL,0,'',1,0,'2026-12-28 05:22:22','2026-12-28 05:31:28'),(17,39,'test new leadd','4543523452',1,'General Enquiry',2,'Status 2',1,4,'tyy','#2563eb','1234123',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',1,'adm','2026-12-28','10:55:05','2026-12-28','10:55:05',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-28 05:25:05','2026-12-28 05:25:05'),(18,39,'test new leadd','4543523452',1,'General Enquiry',2,'Status 2',1,2,'test process1','#2563eb','123123',13,'Company 13',13,'Branch 13',13,'Department 13',10,'User 10',1,'adm','2026-12-28','11:01:28','2026-12-28','11:01:28',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-28 05:31:28','2026-12-28 05:31:28'),(19,40,'testing lead','9988777764',1,'General Enquiry',9,'Status 9',1,5,'bug check','#2563eb','456',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',1,'adm','2026-12-16','16:20:05','2026-12-16','16:20:05',NULL,NULL,NULL,'2026-12-31',NULL,NULL,0,'',1,0,'2026-12-28 10:50:05','2026-12-29 11:07:42'),(20,40,'testing lead','9988777764',1,'General Enquiry',9,'Status 9',1,5,'bug check','#2563eb','456',13,'Company 13',13,'Branch 13',13,'Department 13',11,'User 11',1,'adm','2026-12-18','16:28:31','2026-12-18','16:28:31',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-29 10:58:31','2026-12-29 10:58:31'),(21,40,'testing lead','9988777764',1,'General Enquiry',9,'Status 9',1,5,'bug check','#2563eb','456',13,'Company 13',13,'Branch 13',13,'Department 13',11,'User 11',1,'adm','2026-12-31','16:37:42','2026-12-31','16:37:42',NULL,NULL,NULL,'2026-12-31',NULL,NULL,0,'',1,0,'2026-12-29 11:07:42','2026-12-30 04:47:01'),(22,40,'testing lead','9988777764',1,'General Enquiry',2,'Status 2',1,2,'test process1','#2563eb','12321',10,'Company 10',10,'Branch 10',10,'Department 10',10,'User 10',1,'adm','2026-12-29','17:04:47','2026-12-29','17:04:47',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-29 11:34:47','2026-12-29 11:34:47'),(23,40,'testing lead','9988777764',1,'General Enquiry',9,'Status 9',1,3,'test v2','#a65480','dfsg',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',1,'adm','2026-12-29','17:08:13','2026-12-29','17:08:13',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-29 11:38:13','2026-12-29 11:38:13'),(24,40,'testing lead','9988777764',1,'General Enquiry',2,'Status 2',1,4,'tyy','#2563eb','456',13,'Company 13',13,'Branch 13',13,'Department 13',11,'User 11',1,'adm','2026-12-31','10:17:02','2026-12-31','10:17:02',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-30 04:47:02','2026-12-30 04:47:02'),(25,NULL,NULL,NULL,NULL,NULL,6,'Status 6',1,1,'Follow Up Call','#2563eb',NULL,19,'Company 19',19,'Branch 19',19,'Department 19',19,'User 19',1,'adm','2026-12-30','10:35:02','2026-12-30','10:35:02',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-30 05:05:02','2026-12-30 05:05:02'),(26,40,'testing lead','9988777764',1,'General Enquiry',11,'Status 11',1,5,'bug check','#2563eb','sdfsdf',11,'Company 11',11,'Branch 11',11,'Department 11',11,'User 11',1,'adm','2026-12-30','12:01:53','2026-12-30','12:01:53',NULL,NULL,NULL,NULL,NULL,NULL,0,NULL,1,0,'2026-12-30 06:31:53','2026-12-30 06:31:53');
/*!40000 ALTER TABLE `task` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task_followup`
--

DROP TABLE IF EXISTS `task_followup`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_followup` (
  `task_followup_id` int NOT NULL AUTO_INCREMENT,
  `task_id` int NOT NULL,
  `lead_id` int DEFAULT NULL,
  `lead_name` varchar(255) DEFAULT NULL,
  `phone` varchar(20) DEFAULT NULL,
  `enquiry_for_id` int DEFAULT NULL,
  `enquiry_for_name` varchar(255) DEFAULT NULL,
  `task_type_id` int DEFAULT NULL,
  `task_type_name` varchar(255) DEFAULT NULL,
  `task_status_id` int DEFAULT NULL,
  `task_status_name` varchar(100) DEFAULT NULL,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(150) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `by_user_id` int DEFAULT NULL,
  `by_user_name` varchar(255) DEFAULT NULL,
  `date_time` datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `next_followup_date` date DEFAULT NULL,
  `location` varchar(300) DEFAULT NULL,
  `description` text,
  `remark` text,
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`task_followup_id`),
  KEY `idx_tf_task_id` (`task_id`),
  KEY `idx_tf_lead_id` (`lead_id`),
  KEY `idx_tf_company_id` (`company_id`),
  KEY `idx_tf_branch_id` (`branch_id`),
  KEY `idx_tf_department_id` (`department_id`),
  CONSTRAINT `fk_tf_task` FOREIGN KEY (`task_id`) REFERENCES `task` (`task_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=18 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_followup`
--

LOCK TABLES `task_followup` WRITE;
/*!40000 ALTER TABLE `task_followup` DISABLE KEYS */;
INSERT INTO `task_followup` VALUES (1,9,39,'test new leadd',NULL,NULL,NULL,2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 16:28:54','2026-12-23',NULL,'123123','tst',0),(2,9,39,'test new leadd',NULL,NULL,NULL,2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 16:29:28','2026-12-23',NULL,'123123','tst',0),(3,9,39,'test new leadd',NULL,1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 16:34:52','2026-12-23',NULL,'123123','tst',0),(4,9,39,'test new leadd',NULL,1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 16:59:45',NULL,NULL,'123123','',0),(5,11,39,'test new leadd',NULL,1,'General Enquiry',1,'Follow Up Call',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 17:02:13',NULL,NULL,'123123','',0),(6,9,39,'test new leadd',NULL,1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-22 17:12:52',NULL,NULL,'123123','',0),(7,9,39,'test new leadd',NULL,1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-23 12:55:57',NULL,NULL,'123123','',0),(8,9,39,'test new leadd',NULL,1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-23 13:08:56',NULL,NULL,'123123','',0),(9,14,39,'test new leadd',NULL,1,'General Enquiry',4,'tyy',6,'Status 6',NULL,'',NULL,'',NULL,'',1,'','2026-12-25 21:19:35',NULL,NULL,'1234123','',0),(10,15,39,'test new leadd','',1,'General Enquiry',4,'tyy',9,'Status 9',NULL,'',NULL,'',NULL,'',1,'','2026-12-28 10:51:35','2026-12-16',NULL,'1234123','',0),(11,9,39,'test new leadd','',1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-28 10:52:22',NULL,NULL,'123123','',0),(12,9,39,'test new leadd','',1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-28 10:54:26',NULL,NULL,'123123','',0),(13,15,39,'test new leadd','',1,'General Enquiry',4,'tyy',6,'Status 6',NULL,'',NULL,'',NULL,'',1,'','2026-12-28 10:55:05',NULL,NULL,'1234123','',0),(14,16,39,'test new leadd','4543523452',1,'General Enquiry',2,'test process1',2,'Status 2',NULL,'',NULL,'',NULL,'',1,'','2026-12-28 11:01:28',NULL,NULL,'123123','',0),(15,19,40,'testing lead','9988777764',1,'General Enquiry',5,'bug check',9,'Status 9',NULL,'',NULL,'',NULL,'',1,'','2026-12-29 16:28:31','2026-12-18',NULL,'456','',0),(16,19,40,'testing lead','9988777764',1,'General Enquiry',5,'bug check',9,'Status 9',NULL,'',NULL,'',NULL,'',1,'','2026-12-29 16:37:42','2026-12-31',NULL,'456','',0),(17,21,40,'testing lead','9988777764',1,'General Enquiry',5,'bug check',9,'Status 9',NULL,'',NULL,'',NULL,'',1,'','2026-12-30 10:17:01','2026-12-31',NULL,'456','',0);
/*!40000 ALTER TABLE `task_followup` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `task_type`
--

DROP TABLE IF EXISTS `task_type`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `task_type` (
  `task_type_id` int NOT NULL AUTO_INCREMENT,
  `task_type_name` varchar(255) NOT NULL,
  `icon` varchar(250) DEFAULT NULL,
  `color` varchar(20) DEFAULT '#000000',
  `sort_order` int NOT NULL DEFAULT '0',
  `default_status_id` int DEFAULT NULL,
  `default_status_name` varchar(100) DEFAULT NULL,
  `statuses` json DEFAULT NULL,
  `company_id` int DEFAULT NULL,
  `company_name` varchar(255) DEFAULT NULL,
  `branch_id` int DEFAULT NULL,
  `branch_name` varchar(255) DEFAULT NULL,
  `department_id` int DEFAULT NULL,
  `department_name` varchar(255) DEFAULT NULL,
  `duration` int NOT NULL DEFAULT '0',
  `location_tracking` tinyint(1) NOT NULL DEFAULT '0',
  `description` text,
  `manual_creation` tinyint(1) NOT NULL DEFAULT '0',
  `daily_target` int NOT NULL DEFAULT '0',
  `monthly_target` int NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`task_type_id`),
  KEY `idx_task_type_default_status_id` (`default_status_id`),
  CONSTRAINT `fk_task_type_default_status` FOREIGN KEY (`default_status_id`) REFERENCES `status` (`status_id`) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=6 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `task_type`
--

LOCK TABLES `task_type` WRITE;
/*!40000 ALTER TABLE `task_type` DISABLE KEYS */;
INSERT INTO `task_type` VALUES (1,'Follow Up Call','phone','#2563eb',1,1,'Pending','[{\"id\": 1, \"name\": \"Pending\"}, {\"id\": 2, \"name\": \"Completed\"}]',1,'SOLARIS',1,'Branch 1',1,'Department 1',30,0,'Standard follow up call',1,10,200,1,0,'2026-12-18 04:31:37','2026-12-18 04:31:37'),(2,'test process1','/uploads/task-type-icon/1797577024444-8ac0e537b32dde65.jpeg','#2563eb',1,2,'Status 2','[{\"id\": 2, \"name\": \"Status 2\"}, {\"id\": 6, \"name\": \"Status 6\"}, {\"id\": 9, \"name\": \"Status 9\"}, {\"id\": 11, \"name\": \"Status 11\"}]',10,'Company 10',10,'Branch 10',10,'Department 10',12,1,'123',1,1,1,1,0,'2026-12-18 06:58:08','2026-12-25 15:07:47'),(3,'test v2','/uploads/task-type-icon/1797938243115-f0f57a43a9cc254b.jpeg','#a65480',4,2,'Status 2','[{\"id\": 2, \"name\": \"Status 2\"}, {\"id\": 6, \"name\": \"Status 6\"}, {\"id\": 9, \"name\": \"Status 9\"}, {\"id\": 11, \"name\": \"Status 11\"}]',11,'Company 11',11,'Branch 11',11,'Department 11',3,0,'qwew',0,0,0,1,0,'2026-12-22 11:17:46','2026-12-25 15:07:47'),(4,'tyy',NULL,'#2563eb',2,2,'Status 2','[{\"id\": 2, \"name\": \"Status 2\"}, {\"id\": 6, \"name\": \"Status 6\"}, {\"id\": 9, \"name\": \"Status 9\"}, {\"id\": 11, \"name\": \"Status 11\"}]',10,'Company 10',10,'Branch 10',10,'Department 10',12,0,'12',0,0,0,1,0,'2026-12-25 15:06:45','2026-12-25 15:06:45'),(5,'bug check',NULL,'#2563eb',0,9,'Status 9','[{\"id\": 2, \"name\": \"Status 2\"}, {\"id\": 6, \"name\": \"Status 6\"}, {\"id\": 9, \"name\": \"Status 9\"}]',11,'Company 11',11,'Branch 11',11,'Department 11',33,1,'23',1,0,0,1,0,'2026-12-28 10:21:57','2026-12-28 10:21:57');
/*!40000 ALTER TABLE `task_type` ENABLE KEYS */;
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
-- Table structure for table `user_warehouse_permissions`
--

DROP TABLE IF EXISTS `user_warehouse_permissions`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `user_warehouse_permissions` (
  `id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `user_name` varchar(255) DEFAULT NULL,
  `warehouse_id` int NOT NULL,
  `warehouse_name` varchar(255) DEFAULT NULL,
  `can_view` tinyint(1) NOT NULL DEFAULT '0',
  `can_edit` tinyint(1) NOT NULL DEFAULT '0',
  `can_approve` tinyint(1) NOT NULL DEFAULT '0',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_user_warehouse_perm` (`user_id`,`warehouse_id`),
  KEY `idx_user_warehouse_perm_user_id` (`user_id`),
  KEY `idx_user_warehouse_perm_warehouse_id` (`warehouse_id`),
  CONSTRAINT `fk_user_warehouse_perm_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_user_warehouse_perm_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `user_warehouse_permissions`
--

LOCK TABLES `user_warehouse_permissions` WRITE;
/*!40000 ALTER TABLE `user_warehouse_permissions` DISABLE KEYS */;
INSERT INTO `user_warehouse_permissions` VALUES (1,20,'User 20',2,'afthab (234342)',1,1,1,1,0,'2026-12-30 09:02:12','2026-12-30 09:03:56');
/*!40000 ALTER TABLE `user_warehouse_permissions` ENABLE KEYS */;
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
  `work_status_id` int NOT NULL DEFAULT '1',
  `work_status_name` varchar(150) NOT NULL DEFAULT 'Working',
  `work_status_color` varchar(50) NOT NULL DEFAULT '#808080',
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
  KEY `idx_users_work_status_id` (`work_status_id`),
  CONSTRAINT `fk_users_branch` FOREIGN KEY (`branch_id`) REFERENCES `branches` (`branch_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_department` FOREIGN KEY (`department_id`) REFERENCES `departments` (`department_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `user_roles` (`role_id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_users_user_type` FOREIGN KEY (`user_type_id`) REFERENCES `user_type` (`user_type_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=21 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `users`
--

LOCK TABLES `users` WRITE;
/*!40000 ALTER TABLE `users` DISABLE KEYS */;
INSERT INTO `users` VALUES (1,'Admin','adm','123','user1@company.com','9600000001',1,'SOLARIS',1,'Branch 1',1,'Department 1',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(2,'User 2','user_2','hashed_password','user2@company.com','9600000002',2,'Company 2',2,'Branch 2',2,'Department 2',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(3,'User 3','user_3','hashed_password','user3@company.com','9600000003',3,'Company 3',3,'Branch 3',3,'Department 3',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(4,'User 4','user_4','hashed_password','user4@company.com','9600000004',4,'Company 4',4,'Branch 4',4,'Department 4',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(5,'User 5','user_5','hashed_password','user5@company.com','9600000005',5,'Company 5',5,'Branch 5',5,'Department 5',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(6,'User 6','user_6','hashed_password','user6@company.com','9600000006',6,'Company 6',6,'Branch 6',6,'Department 6',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(7,'User 7','user_7','hashed_password','user7@company.com','9600000007',7,'Company 7',7,'Branch 7',7,'Department 7',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(8,'User 8','user_8','hashed_password','user8@company.com','9600000008',8,'Company 8',8,'Branch 8',8,'Department 8',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(9,'User 9','user_9','hashed_password','user9@company.com','9600000009',9,'Company 9',9,'Branch 9',9,'Department 9',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(10,'User 10','user_10','hashed_password','user10@company.com','9600000010',10,'Company 10',10,'Branch 10',10,'Department 10',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(11,'User 11','user_11','hashed_password','user11@company.com','9600000011',11,'Company 11',11,'Branch 11',11,'Department 11',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(12,'User 12','user_12','hashed_password','user12@company.com','9600000012',12,'Company 12',12,'Branch 12',12,'Department 12',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(13,'User 13','user_13','hashed_password','user13@company.com','9600000013',13,'Company 13',13,'Branch 13',13,'Department 13',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(14,'User 14','user_14','hashed_password','user14@company.com','9600000014',14,'Company 14',14,'Branch 14',14,'Department 14',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(15,'User 15','user_15','hashed_password','user15@company.com','9600000015',15,'Company 15',15,'Branch 15',15,'Department 15',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(16,'User 16','user_16','hashed_password','user16@company.com','9600000016',16,'Company 16',16,'Branch 16',16,'Department 16',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(17,'User 17','user_17','hashed_password','user17@company.com','9600000017',17,'Company 17',17,'Branch 17',17,'Department 17',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(18,'User 18','user_18','hashed_password','user18@company.com','9600000018',18,'Company 18',18,'Branch 18',18,'Department 18',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(19,'User 19','user_19','hashed_password','user19@company.com','9600000019',19,'Company 19',19,'Branch 19',19,'Department 19',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23'),(20,'User 20','user_20','hashed_password','user20@company.com','9600000020',20,'Company 20',20,'Branch 20',20,'Department 20',1,'Admin',NULL,NULL,1,NULL,1,'Working','#22C55E',1,0,'2026-12-01 11:37:25','2026-12-10 05:44:23');
/*!40000 ALTER TABLE `users` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicle_logs`
--

DROP TABLE IF EXISTS `vehicle_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicle_logs` (
  `id` int NOT NULL AUTO_INCREMENT,
  `vehicle_id` int NOT NULL,
  `service_request_id` int DEFAULT NULL,
  `log_type` enum('maintenance','fuel','trip') NOT NULL,
  `cost` decimal(15,2) NOT NULL DEFAULT '0.00',
  `log_date` date NOT NULL,
  `notes` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_vehicle_logs_vehicle_id` (`vehicle_id`),
  KEY `idx_vehicle_logs_service_request_id` (`service_request_id`),
  KEY `idx_vehicle_logs_log_date` (`log_date`),
  CONSTRAINT `fk_vehicle_logs_service_request` FOREIGN KEY (`service_request_id`) REFERENCES `service_requests` (`id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_vehicle_logs_vehicle` FOREIGN KEY (`vehicle_id`) REFERENCES `vehicles` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicle_logs`
--

LOCK TABLES `vehicle_logs` WRITE;
/*!40000 ALTER TABLE `vehicle_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicle_logs` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `vehicles`
--

DROP TABLE IF EXISTS `vehicles`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `vehicles` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `reg_number` varchar(50) NOT NULL,
  `model` varchar(150) NOT NULL,
  `insurance_expiry` date DEFAULT NULL,
  `rc_doc_url` varchar(500) DEFAULT NULL,
  `assigned_tech_id` int DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_vehicles_company_reg` (`company_id`,`reg_number`),
  KEY `idx_vehicles_company_id` (`company_id`),
  KEY `idx_vehicles_assigned_tech_id` (`assigned_tech_id`),
  CONSTRAINT `fk_vehicles_assigned_tech` FOREIGN KEY (`assigned_tech_id`) REFERENCES `users` (`user_id`) ON DELETE SET NULL ON UPDATE CASCADE,
  CONSTRAINT `fk_vehicles_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `vehicles`
--

LOCK TABLES `vehicles` WRITE;
/*!40000 ALTER TABLE `vehicles` DISABLE KEYS */;
/*!40000 ALTER TABLE `vehicles` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouse_stock`
--

DROP TABLE IF EXISTS `warehouse_stock`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouse_stock` (
  `id` int NOT NULL AUTO_INCREMENT,
  `warehouse_id` int NOT NULL,
  `warehouse_name` varchar(255) DEFAULT NULL,
  `item_id` bigint unsigned NOT NULL,
  `item_name` varchar(255) DEFAULT NULL,
  `qty_on_hand` decimal(15,3) NOT NULL DEFAULT '0.000',
  `qty_reserved` decimal(15,3) NOT NULL DEFAULT '0.000',
  `reorder_level` decimal(15,3) NOT NULL DEFAULT '0.000',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_warehouse_stock_warehouse_item` (`warehouse_id`,`item_id`),
  KEY `idx_warehouse_stock_warehouse_id` (`warehouse_id`),
  KEY `idx_warehouse_stock_item_id` (`item_id`),
  CONSTRAINT `fk_warehouse_stock_item` FOREIGN KEY (`item_id`) REFERENCES `items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `fk_warehouse_stock_warehouse` FOREIGN KEY (`warehouse_id`) REFERENCES `warehouses` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouse_stock`
--

LOCK TABLES `warehouse_stock` WRITE;
/*!40000 ALTER TABLE `warehouse_stock` DISABLE KEYS */;
INSERT INTO `warehouse_stock` VALUES (1,1,'test (KKP)',1,'afthab (2)',1.000,1.000,10002.000,1,0,'2026-12-30 08:22:44','2026-12-30 08:30:19');
/*!40000 ALTER TABLE `warehouse_stock` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `warehouses`
--

DROP TABLE IF EXISTS `warehouses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `warehouses` (
  `id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `name` varchar(255) NOT NULL,
  `code` varchar(50) NOT NULL,
  `address` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_warehouses_company_code` (`company_id`,`code`),
  KEY `idx_warehouses_company_id` (`company_id`),
  CONSTRAINT `fk_warehouses_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `warehouses`
--

LOCK TABLES `warehouses` WRITE;
/*!40000 ALTER TABLE `warehouses` DISABLE KEYS */;
INSERT INTO `warehouses` VALUES (1,19,'test','KKP','g',1,0,'2026-12-30 06:14:29','2026-12-30 06:14:29'),(2,20,'afthab','234342',NULL,1,0,'2026-12-30 08:44:16','2026-12-30 08:44:16');
/*!40000 ALTER TABLE `warehouses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `website_widgets`
--

DROP TABLE IF EXISTS `website_widgets`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `website_widgets` (
  `widget_id` int NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `chatbot_id` int NOT NULL,
  `widget_name` varchar(150) NOT NULL,
  `welcome_message` text,
  `brand_color` varchar(20) NOT NULL DEFAULT '#2563eb',
  `position` enum('bottom-right','bottom-left') NOT NULL DEFAULT 'bottom-right',
  `allowed_domains` json DEFAULT NULL,
  `widget_token` varchar(100) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`widget_id`),
  UNIQUE KEY `uq_website_widgets_token` (`widget_token`),
  KEY `idx_widgets_company` (`company_id`,`chatbot_id`,`is_deleted`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `website_widgets`
--

LOCK TABLES `website_widgets` WRITE;
/*!40000 ALTER TABLE `website_widgets` DISABLE KEYS */;
/*!40000 ALTER TABLE `website_widgets` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `work_status`
--

DROP TABLE IF EXISTS `work_status`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `work_status` (
  `work_status_id` int NOT NULL AUTO_INCREMENT,
  `name` varchar(150) NOT NULL,
  `sort_order` int NOT NULL DEFAULT '0',
  `color` varchar(50) NOT NULL DEFAULT '#808080',
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  PRIMARY KEY (`work_status_id`)
) ENGINE=InnoDB AUTO_INCREMENT=3 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `work_status`
--

LOCK TABLES `work_status` WRITE;
/*!40000 ALTER TABLE `work_status` DISABLE KEYS */;
INSERT INTO `work_status` VALUES (1,'Working',1,'#22C55E',1,0),(2,'Leave',2,'#EF4444',1,0);
/*!40000 ALTER TABLE `work_status` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Table structure for table `zoho_sync_logs`
--

DROP TABLE IF EXISTS `zoho_sync_logs`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!50503 SET character_set_client = utf8mb4 */;
CREATE TABLE `zoho_sync_logs` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `company_id` int NOT NULL,
  `entity_type` varchar(50) NOT NULL,
  `local_id` bigint unsigned NOT NULL,
  `zoho_id` varchar(100) DEFAULT NULL,
  `sync_status` varchar(30) NOT NULL DEFAULT 'PENDING',
  `last_synced_at` timestamp NULL DEFAULT NULL,
  `error_message` text,
  `is_active` tinyint(1) NOT NULL DEFAULT '1',
  `is_deleted` tinyint(1) NOT NULL DEFAULT '0',
  `created_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_zoho_sync_company_id` (`company_id`),
  KEY `idx_zoho_sync_entity_local` (`entity_type`,`local_id`),
  KEY `idx_zoho_sync_zoho_id` (`zoho_id`),
  KEY `idx_zoho_sync_status` (`sync_status`),
  CONSTRAINT `fk_zoho_sync_logs_company` FOREIGN KEY (`company_id`) REFERENCES `companies` (`company_id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
/*!40101 SET character_set_client = @saved_cs_client */;

--
-- Dumping data for table `zoho_sync_logs`
--

LOCK TABLES `zoho_sync_logs` WRITE;
/*!40000 ALTER TABLE `zoho_sync_logs` DISABLE KEYS */;
/*!40000 ALTER TABLE `zoho_sync_logs` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-30 15:44:32
