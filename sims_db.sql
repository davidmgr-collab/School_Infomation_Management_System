-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Generation Time: Nov 24, 2026 at 08:47 AM
-- Server version: 10.4.32-MariaDB
-- PHP Version: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `sims_db`
--

-- --------------------------------------------------------

--
-- Table structure for table `academic_years`
--

CREATE TABLE `academic_years` (
  `id` int(11) NOT NULL,
  `year_name` varchar(30) NOT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `status` enum('upcoming','active','completed') NOT NULL DEFAULT 'upcoming'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `academic_years`
--

INSERT INTO `academic_years` (`id`, `year_name`, `start_date`, `end_date`, `status`) VALUES
(1, '2026', NULL, NULL, 'active');

-- --------------------------------------------------------

--
-- Table structure for table `attendance_records`
--

CREATE TABLE `attendance_records` (
  `id` int(11) NOT NULL,
  `session_id` int(11) NOT NULL,
  `enrollment_id` int(11) NOT NULL,
  `attendance_status` enum('Present','Absent','Late','Excused') NOT NULL,
  `remarks` varchar(255) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attendance_records`
--

INSERT INTO `attendance_records` (`id`, `session_id`, `enrollment_id`, `attendance_status`, `remarks`, `updated_at`) VALUES
(61, 22, 16, 'Absent', NULL, '2026-11-16 15:54:53');

-- --------------------------------------------------------

--
-- Table structure for table `attendance_sessions`
--

CREATE TABLE `attendance_sessions` (
  `id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `attendance_date` date NOT NULL,
  `session_name` enum('Morning','Afternoon','Full day') NOT NULL DEFAULT 'Full day',
  `recorded_by` int(11) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `attendance_sessions`
--

INSERT INTO `attendance_sessions` (`id`, `term_id`, `attendance_date`, `session_name`, `recorded_by`, `created_at`) VALUES
(15, 1, '2026-01-06', 'Morning', 1, '2026-11-16 11:00:23'),
(16, 1, '2026-01-06', 'Afternoon', 1, '2026-11-16 11:00:23'),
(17, 1, '2026-01-07', 'Morning', 1, '2026-11-16 11:00:23'),
(18, 1, '2026-01-07', 'Afternoon', 1, '2026-11-16 11:00:23'),
(19, 1, '2026-01-08', 'Full day', 1, '2026-11-16 11:00:23'),
(20, 1, '2026-01-09', 'Morning', 1, '2026-11-16 11:00:23'),
(21, 1, '2026-01-12', 'Full day', 1, '2026-11-16 11:00:23'),
(22, 1, '2026-11-16', 'Full day', 5, '2026-11-16 15:54:53');

-- --------------------------------------------------------

--
-- Table structure for table `combinations`
--

CREATE TABLE `combinations` (
  `id` int(11) NOT NULL,
  `level_id` int(11) NOT NULL,
  `combination_name` varchar(80) NOT NULL,
  `description` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `combinations`
--

INSERT INTO `combinations` (`id`, `level_id`, `combination_name`, `description`) VALUES
(1, 1, 'General', NULL),
(2, 2, 'General', NULL),
(3, 3, 'General', NULL),
(4, 1, 'SWD', 'Software Development'),
(5, 1, 'CSA', 'Computer Systems and Architecture'),
(6, 1, 'BDC', 'Business Data Computing'),
(7, 1, 'WOT', 'Web and Online Technology'),
(8, 1, 'PLT', 'Programming and Logic Technology'),
(9, 2, 'SWD', 'Software Development'),
(10, 2, 'CSA', 'Computer Systems and Architecture'),
(11, 2, 'BDC', 'Business Data Computing'),
(12, 2, 'WOT', 'Web and Online Technology'),
(13, 2, 'PLT', 'Programming and Logic Technology'),
(14, 3, 'SWD', 'Software Development'),
(15, 3, 'CSA', 'Computer Systems and Architecture'),
(16, 3, 'BDC', 'Business Data Computing'),
(17, 3, 'WOT', 'Web and Online Technology'),
(18, 3, 'PLT', 'Programming and Logic Technology');

-- --------------------------------------------------------

--
-- Table structure for table `levels`
--

CREATE TABLE `levels` (
  `id` int(11) NOT NULL,
  `level_name` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `levels`
--

INSERT INTO `levels` (`id`, `level_name`) VALUES
(1, 'L3'),
(2, 'L4'),
(3, 'L5');

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` int(11) NOT NULL,
  `permission_name` varchar(100) NOT NULL,
  `description` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `permissions`
--

INSERT INTO `permissions` (`id`, `permission_name`, `description`) VALUES
(1, 'view_students', 'View student information'),
(2, 'create_students', 'Register students'),
(3, 'update_students', 'Edit student information'),
(4, 'delete_students', 'Delete student records'),
(5, 'manage_users', 'Manage system users'),
(6, 'manage_roles', 'Manage roles and permissions'),
(7, 'manage_supplies', 'Manage school supplies'),
(8, 'update_distribution', 'Update individual supply statuses'),
(9, 'confirm_distribution', 'Confirm final supply distribution'),
(10, 'view_reports', 'View system reports');

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` int(11) NOT NULL,
  `role_name` varchar(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `role_name`) VALUES
(1, 'admin'),
(2, 'animation'),
(3, 'secretary');

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `id` int(11) NOT NULL,
  `role_id` int(11) NOT NULL,
  `permission_id` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `students`
--

CREATE TABLE `students` (
  `id` int(11) NOT NULL,
  `admission_number` varchar(50) NOT NULL,
  `first_name` varchar(80) NOT NULL,
  `last_name` varchar(80) NOT NULL,
  `gender` enum('Male','Female','Other') NOT NULL,
  `date_of_birth` date DEFAULT NULL,
  `phone` varchar(30) DEFAULT NULL,
  `guardian_name` varchar(120) DEFAULT NULL,
  `guardian_phone` varchar(30) DEFAULT NULL,
  `address` varchar(255) DEFAULT NULL,
  `status` enum('active','inactive','graduated') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `students`
--

INSERT INTO `students` (`id`, `admission_number`, `first_name`, `last_name`, `gender`, `date_of_birth`, `phone`, `guardian_name`, `guardian_phone`, `address`, `status`, `created_at`, `updated_at`) VALUES
(1, 'STU001', 'Jean', 'Uwimana', 'Male', '2005-03-12', '0788000001', 'Peter Uwimana', '0788111001', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-16 10:57:27'),
(2, 'STU002', 'Alice', 'Mukamana', 'Female', '2006-05-19', '0788000002', 'Mary Mukamana', '0788111002', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-16 15:17:05'),
(3, 'STU003', 'David', 'Mugiraneza', 'Male', '2005-08-14', '0788000003', 'John Niyonzima', '0788111003', 'BURERA', 'inactive', '2026-11-16 10:57:27', '2026-11-20 09:43:51'),
(4, 'STU004', 'Grace', 'Ingabire', 'Female', '2006-01-09', '0788000004', 'Sarah Ingabire', '0788111004', 'Musanze', 'active', '2026-11-16 10:57:27', '2026-11-20 09:41:50'),
(5, 'STU005', 'Eric', 'Habimana', 'Male', '2025-01-21', '0788000005', 'Paul Habimana', '0788111005', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-18 14:01:49'),
(6, 'STU006', 'Diane', 'Uwamahoro', 'Female', '2005-07-17', '0788000006', 'Anne Uwamahoro', '0788111006', 'Rubavu', 'active', '2026-11-16 10:57:27', '2026-11-18 06:52:34'),
(7, 'STU007', 'Patrick', 'Mugisha', 'Male', '2004-04-08', '0788000007', 'James Mugisha', '0788111007', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-20 09:42:56'),
(8, 'STU008', 'messi', 'Niyomukunzi', 'Female', '2005-09-24', '0788000008', 'Rose Mukeshimana', '0788111008', 'Musanze', 'active', '2026-11-16 10:57:27', '2026-11-17 10:42:55'),
(9, 'STU009', 'Samuel', 'Nkurunziza', 'Male', '2006-02-13', '0788000009', 'David Nkurunziza', '0788111009', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-20 09:43:28'),
(10, 'STU010', 'Olive', 'Nyirahabimana', 'Female', '2004-12-04', '0788000010', 'Grace Nyirahabimana', '0788111010', 'Musanze', 'active', '2026-11-16 10:57:27', '2026-11-20 09:42:27'),
(11, 'STU011', 'Emmanuel', 'Nsengimana', 'Male', '2005-06-15', '0788000011', 'Joseph Nsengimana', '0788111011', 'Kigali', 'active', '2026-11-16 10:57:27', '2026-11-18 06:53:03'),
(12, 'STU012', 'Beatrice', 'Umutoni', 'Female', '2006-10-29', '0788000012', 'Alice Umutoni', '0788111012', 'Rubavu', 'inactive', '2026-11-16 10:57:27', '2026-11-20 09:44:00'),
(13, '004', 'mugiraneza', 'david', 'Male', '2026-11-20', '0738998033', 'nsenga samuel', '0783211653', 'kagogo', 'inactive', '2026-11-20 13:15:34', '2026-11-20 13:38:10'),
(15, '001', 'david', 'Mugiraneza', 'Male', '2026-11-20', NULL, 'nsenga samuel', '0783211653', 'kagogo', 'active', '2026-11-20 13:42:46', '2026-11-20 13:42:46'),
(16, '002', 'Etienne', 'Dusengimana', 'Male', NULL, NULL, 'mugisha samuel', '0794444367', 'kirehe', 'active', '2026-11-20 15:25:46', '2026-11-20 15:25:46'),
(17, '0010', 'Kirabo ', 'ange', 'Female', '2026-11-23', NULL, 'jean claude', '0789999990', 'musanze', 'active', '2026-11-23 13:56:25', '2026-11-23 13:56:25'),
(18, '006', 'shema', 'valens', 'Male', '2024-09-09', '079654899', 'mutabazi ', '0798764465', 'nyagatare', 'active', '2026-11-23 14:01:00', '2026-11-23 14:01:00');

-- --------------------------------------------------------

--
-- Table structure for table `student_enrollments`
--

CREATE TABLE `student_enrollments` (
  `id` int(11) NOT NULL,
  `student_id` int(11) NOT NULL,
  `academic_year_id` int(11) NOT NULL,
  `combination_id` int(11) NOT NULL,
  `enrollment_date` date NOT NULL,
  `status` enum('active','completed','transferred') NOT NULL DEFAULT 'active'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `student_enrollments`
--

INSERT INTO `student_enrollments` (`id`, `student_id`, `academic_year_id`, `combination_id`, `enrollment_date`, `status`) VALUES
(13, 1, 1, 4, '2026-11-16', 'active'),
(16, 2, 1, 9, '2026-11-16', 'active'),
(17, 12, 1, 14, '2026-11-16', 'active'),
(18, 3, 1, 14, '2026-11-16', 'active'),
(19, 8, 1, 14, '2026-11-17', 'active'),
(20, 6, 1, 6, '2026-11-18', 'active'),
(21, 11, 1, 11, '2026-11-18', 'active'),
(22, 5, 1, 12, '2026-11-18', 'active'),
(23, 4, 1, 5, '2026-11-20', 'active'),
(24, 10, 1, 5, '2026-11-20', 'active'),
(25, 7, 1, 18, '2026-11-20', 'active'),
(26, 9, 1, 18, '2026-11-20', 'active'),
(27, 13, 1, 14, '2026-11-20', 'active'),
(28, 15, 1, 14, '2026-11-20', 'active'),
(29, 16, 1, 7, '2026-11-20', 'active'),
(30, 17, 1, 14, '2026-11-23', 'active'),
(31, 18, 1, 14, '2026-11-23', 'active');

-- --------------------------------------------------------

--
-- Table structure for table `student_material_checks`
--

CREATE TABLE `student_material_checks` (
  `id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `checking_date` date NOT NULL,
  `enrollment_id` int(11) NOT NULL,
  `spoon_status` enum('Available','Missing') NOT NULL,
  `cup_status` enum('Available','Missing') NOT NULL,
  `bucket_status` enum('Available','Missing') NOT NULL,
  `checked_by` int(11) NOT NULL,
  `checked_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `student_material_check_items`
--

CREATE TABLE `student_material_check_items` (
  `id` int(11) NOT NULL,
  `check_session_id` int(11) NOT NULL,
  `material_key` varchar(60) NOT NULL,
  `material_status` enum('OK','NYC') NOT NULL,
  `paid_amount` decimal(12,2) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `student_material_check_items`
--

INSERT INTO `student_material_check_items` (`id`, `check_session_id`, `material_key`, `material_status`, `paid_amount`) VALUES
(1, 1, 'ram', 'OK', NULL),
(2, 1, 'buckets', 'OK', NULL),
(3, 1, 'ikiyiko', 'OK', NULL),
(4, 1, 'ifoke', 'NYC', NULL),
(5, 1, 'isahane', 'OK', NULL),
(6, 1, 'igikombe', 'OK', NULL),
(7, 1, 'ph', 'OK', NULL),
(8, 1, 'net', 'OK', NULL),
(9, 1, 'enter_mines', 'NYC', NULL),
(10, 1, 'decision', 'OK', NULL),
(11, 2, 'ram', 'OK', NULL),
(12, 2, 'buckets', 'OK', NULL),
(13, 2, 'ikiyiko', 'OK', NULL),
(14, 2, 'ifoke', 'OK', NULL),
(15, 2, 'isahane', 'OK', NULL),
(16, 2, 'igikombe', 'OK', NULL),
(17, 2, 'ph', 'OK', NULL),
(18, 2, 'net', 'OK', NULL),
(19, 2, 'enter_mines', 'NYC', NULL),
(20, 2, 'decision', 'OK', NULL),
(21, 3, 'ram', 'OK', NULL),
(22, 3, 'buckets', 'OK', NULL),
(23, 3, 'ikiyiko', 'OK', NULL),
(24, 3, 'ifoke', 'OK', NULL),
(25, 3, 'isahane', 'OK', NULL),
(26, 3, 'igikombe', 'OK', NULL),
(27, 3, 'ph', 'OK', NULL),
(28, 3, 'net', 'OK', NULL),
(29, 3, 'enter_mines', 'OK', 92000.00),
(30, 3, 'decision', 'OK', NULL),
(41, 5, 'ram', 'OK', NULL),
(42, 5, 'buckets', 'OK', NULL),
(43, 5, 'ikiyiko', 'OK', NULL),
(44, 5, 'ifoke', 'OK', NULL),
(45, 5, 'isahane', 'OK', NULL),
(46, 5, 'igikombe', 'OK', NULL),
(47, 5, 'ph', 'OK', NULL),
(48, 5, 'net', 'OK', NULL),
(49, 5, 'enter_mines', 'OK', 92000.00),
(50, 5, 'decision', 'OK', NULL),
(51, 6, 'ph', 'OK', NULL),
(52, 6, 'enter_mines', 'OK', 92000.00),
(53, 6, 'decision', 'OK', NULL),
(54, 6, 'trip', 'OK', NULL),
(55, 7, 'ram', 'OK', NULL),
(56, 7, 'buckets', 'OK', NULL),
(57, 7, 'ikiyiko', 'OK', NULL),
(58, 7, 'ifoke', 'OK', NULL),
(59, 7, 'isahane', 'OK', NULL),
(60, 7, 'igikombe', 'OK', NULL),
(61, 7, 'ph', 'OK', NULL),
(62, 7, 'net', 'OK', NULL),
(63, 7, 'enter_mines', 'OK', 110000.00),
(64, 7, 'decision', 'OK', NULL),
(65, 8, 'ram', 'OK', NULL),
(66, 8, 'buckets', 'OK', NULL),
(67, 8, 'ikiyiko', 'OK', NULL),
(68, 8, 'ifoke', 'OK', NULL),
(69, 8, 'isahane', 'OK', NULL),
(70, 8, 'igikombe', 'OK', NULL),
(71, 8, 'ph', 'OK', NULL),
(72, 8, 'net', 'OK', NULL),
(73, 8, 'enter_mines', 'OK', 110000.00),
(74, 8, 'decision', 'OK', NULL),
(75, 9, 'ram', 'OK', NULL),
(76, 9, 'buckets', 'OK', NULL),
(77, 9, 'ikiyiko', 'OK', NULL),
(78, 9, 'ifoke', 'OK', NULL),
(79, 9, 'isahane', 'OK', NULL),
(80, 9, 'igikombe', 'OK', NULL),
(81, 9, 'ph', 'OK', NULL),
(82, 9, 'net', 'OK', NULL),
(83, 9, 'enter_mines', 'OK', 110000.00),
(84, 9, 'decision', 'OK', NULL),
(95, 11, 'ram', 'OK', NULL),
(96, 11, 'buckets', 'OK', NULL),
(97, 11, 'ikiyiko', 'OK', NULL),
(98, 11, 'ifoke', 'OK', NULL),
(99, 11, 'isahane', 'OK', NULL),
(100, 11, 'igikombe', 'OK', NULL),
(101, 11, 'ph', 'OK', NULL),
(102, 11, 'net', 'OK', NULL),
(103, 11, 'enter_mines', 'OK', 110000.00),
(104, 11, 'decision', 'OK', NULL);

-- --------------------------------------------------------

--
-- Table structure for table `student_material_check_sessions`
--

CREATE TABLE `student_material_check_sessions` (
  `id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `checking_date` date NOT NULL,
  `enrollment_id` int(11) NOT NULL,
  `checked_by` int(11) NOT NULL,
  `checked_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `student_material_check_sessions`
--

INSERT INTO `student_material_check_sessions` (`id`, `term_id`, `checking_date`, `enrollment_id`, `checked_by`, `checked_at`) VALUES
(1, 1, '2026-11-16', 13, 1, '2026-11-16 13:29:44'),
(2, 1, '2026-11-16', 16, 5, '2026-11-16 15:59:29'),
(3, 1, '2026-11-17', 17, 5, '2026-11-17 10:45:23'),
(5, 1, '2026-11-17', 18, 5, '2026-11-17 10:45:23'),
(6, 2, '2026-11-18', 17, 5, '2026-11-18 07:21:50'),
(7, 1, '2026-11-20', 19, 5, '2026-11-20 13:18:27'),
(8, 1, '2026-11-20', 25, 5, '2026-11-20 15:19:33'),
(9, 1, '2026-11-23', 28, 5, '2026-11-23 14:26:42'),
(11, 1, '2026-11-23', 31, 5, '2026-11-23 14:26:42');

-- --------------------------------------------------------

--
-- Table structure for table `student_tickets`
--

CREATE TABLE `student_tickets` (
  `id` int(11) NOT NULL,
  `enrollment_id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `location` enum('Gicumbi','Byumba','Kigali','Musanze','Nyagatare') NOT NULL,
  `amount` decimal(10,2) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `student_tickets`
--

INSERT INTO `student_tickets` (`id`, `enrollment_id`, `term_id`, `location`, `amount`, `created_at`, `updated_at`) VALUES
(1, 28, 1, 'Nyagatare', 5000.00, '2026-11-23 13:24:17', '2026-11-23 14:26:42'),
(3, 31, 1, 'Nyagatare', 5000.00, '2026-11-23 14:24:28', '2026-11-23 14:26:42');

-- --------------------------------------------------------

--
-- Table structure for table `supplies`
--

CREATE TABLE `supplies` (
  `id` int(11) NOT NULL,
  `supply_code` varchar(50) NOT NULL,
  `supply_name` varchar(150) NOT NULL,
  `description` text DEFAULT NULL,
  `status` enum('active','inactive') DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supply_distributions`
--

CREATE TABLE `supply_distributions` (
  `id` int(11) NOT NULL,
  `enrollment_id` int(11) NOT NULL,
  `term_id` int(11) NOT NULL,
  `distribution_status` enum('pending','completed') DEFAULT 'pending',
  `confirmed_by` int(11) DEFAULT NULL,
  `completed_at` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `supply_distribution_items`
--

CREATE TABLE `supply_distribution_items` (
  `id` int(11) NOT NULL,
  `distribution_id` int(11) NOT NULL,
  `supply_id` int(11) NOT NULL,
  `supply_status` enum('OK','NYC') DEFAULT 'NYC',
  `updated_by` int(11) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Table structure for table `terms`
--

CREATE TABLE `terms` (
  `id` int(11) NOT NULL,
  `academic_year_id` int(11) NOT NULL,
  `term_number` tinyint(4) NOT NULL,
  `term_name` varchar(40) NOT NULL,
  `start_date` date DEFAULT NULL,
  `end_date` date DEFAULT NULL,
  `status` enum('upcoming','active','completed') NOT NULL DEFAULT 'upcoming'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `terms`
--

INSERT INTO `terms` (`id`, `academic_year_id`, `term_number`, `term_name`, `start_date`, `end_date`, `status`) VALUES
(1, 1, 1, 'Term I', NULL, NULL, 'active'),
(2, 1, 2, 'Term II', NULL, NULL, 'upcoming'),
(3, 1, 3, 'Term III', NULL, NULL, 'upcoming');

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` int(11) NOT NULL,
  `full_name` varchar(120) NOT NULL,
  `username` varchar(60) NOT NULL,
  `email` varchar(150) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role_id` int(11) NOT NULL,
  `status` enum('active','inactive') NOT NULL DEFAULT 'active',
  `created_at` timestamp NOT NULL DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `full_name`, `username`, `email`, `password`, `role_id`, `status`, `created_at`) VALUES
(1, 'System Administrator', 'admin', 'admin@sims.local', '$2a$12$WvdZA9L2XS7otLIlD6iE3O1FpZacAVVIbcNdF3zGi4Dv5XQipPw0q', 1, 'active', '2026-11-16 06:30:58'),
(2, 'David mugiraneza', 'David', 'davidmugiraneza34@gmail.com', '$2a$12$i7hfpWK43WVUFt0GWETm7eQQGGumR1dYWGhqvj1wjoBT13x4LYKoW', 1, 'active', '2026-11-16 06:39:55'),
(4, 'David mugiraneza', 'MG', 'davidmugiraneza@gmail.com', '$2a$12$4irasUaqinMb5hLDdgLY6uZZ4xvjsKtdFVwRbtvAEX1p1QnlOEgau', 2, 'active', '2026-11-16 06:45:23'),
(5, 'david', 'Animat', 'davidmugiraneza1@gmail.com', '$2a$12$qHToRslfzP2S07UGAPMAhe0XtMopJ/IT2gyptuXM2ZTiPBuI4Zof2', 2, 'active', '2026-11-16 06:59:51'),
(9, 'DavidSec', 'DavidSec', 'DavidSec@gmail.com', '$2a$12$N6X/yyF61G/CjfsgzYxOfeQYKiB9hSHOHcFnpc1YHccceRRk1xrjS', 3, 'active', '2026-11-17 11:16:08');

--
-- Indexes for dumped tables
--

--
-- Indexes for table `academic_years`
--
ALTER TABLE `academic_years`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `year_name` (`year_name`);

--
-- Indexes for table `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_session_enrollment` (`session_id`,`enrollment_id`),
  ADD KEY `fk_record_enrollment` (`enrollment_id`);

--
-- Indexes for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_attendance_session` (`term_id`,`attendance_date`,`session_name`),
  ADD KEY `fk_session_user` (`recorded_by`);

--
-- Indexes for table `combinations`
--
ALTER TABLE `combinations`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_combination_level` (`level_id`,`combination_name`);

--
-- Indexes for table `levels`
--
ALTER TABLE `levels`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `level_name` (`level_name`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `permission_name` (`permission_name`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `role_name` (`role_name`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_role_permission` (`role_id`,`permission_id`),
  ADD KEY `permission_id` (`permission_id`);

--
-- Indexes for table `students`
--
ALTER TABLE `students`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `admission_number` (`admission_number`);

--
-- Indexes for table `student_enrollments`
--
ALTER TABLE `student_enrollments`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_student_year` (`student_id`,`academic_year_id`),
  ADD KEY `fk_enrollment_year` (`academic_year_id`),
  ADD KEY `fk_enrollment_combination` (`combination_id`);

--
-- Indexes for table `student_material_checks`
--
ALTER TABLE `student_material_checks`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_material_check_student_day` (`term_id`,`checking_date`,`enrollment_id`),
  ADD KEY `fk_material_check_enrollment` (`enrollment_id`),
  ADD KEY `fk_material_check_user` (`checked_by`);

--
-- Indexes for table `student_material_check_items`
--
ALTER TABLE `student_material_check_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_material_session_item` (`check_session_id`,`material_key`);

--
-- Indexes for table `student_material_check_sessions`
--
ALTER TABLE `student_material_check_sessions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_material_session` (`term_id`,`checking_date`,`enrollment_id`),
  ADD KEY `fk_material_session_enrollment` (`enrollment_id`),
  ADD KEY `fk_material_session_user` (`checked_by`);

--
-- Indexes for table `student_tickets`
--
ALTER TABLE `student_tickets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_student_term_ticket` (`enrollment_id`,`term_id`),
  ADD KEY `term_id` (`term_id`);

--
-- Indexes for table `supplies`
--
ALTER TABLE `supplies`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `supply_code` (`supply_code`);

--
-- Indexes for table `supply_distributions`
--
ALTER TABLE `supply_distributions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_enrollment_term` (`enrollment_id`,`term_id`),
  ADD KEY `fk_distributions_terms` (`term_id`),
  ADD KEY `fk_distributions_users` (`confirmed_by`);

--
-- Indexes for table `supply_distribution_items`
--
ALTER TABLE `supply_distribution_items`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `unique_distribution_supply` (`distribution_id`,`supply_id`),
  ADD KEY `fk_distribution_items_supplies` (`supply_id`),
  ADD KEY `fk_distribution_items_users` (`updated_by`);

--
-- Indexes for table `terms`
--
ALTER TABLE `terms`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `uq_term_year_number` (`academic_year_id`,`term_number`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `username` (`username`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `fk_users_role` (`role_id`);

--
-- AUTO_INCREMENT for dumped tables
--

--
-- AUTO_INCREMENT for table `academic_years`
--
ALTER TABLE `academic_years`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT for table `attendance_records`
--
ALTER TABLE `attendance_records`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=62;

--
-- AUTO_INCREMENT for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=23;

--
-- AUTO_INCREMENT for table `combinations`
--
ALTER TABLE `combinations`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `levels`
--
ALTER TABLE `levels`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `permissions`
--
ALTER TABLE `permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- AUTO_INCREMENT for table `roles`
--
ALTER TABLE `roles`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `role_permissions`
--
ALTER TABLE `role_permissions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `students`
--
ALTER TABLE `students`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=19;

--
-- AUTO_INCREMENT for table `student_enrollments`
--
ALTER TABLE `student_enrollments`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=32;

--
-- AUTO_INCREMENT for table `student_material_checks`
--
ALTER TABLE `student_material_checks`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=2;

--
-- AUTO_INCREMENT for table `student_material_check_items`
--
ALTER TABLE `student_material_check_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=125;

--
-- AUTO_INCREMENT for table `student_material_check_sessions`
--
ALTER TABLE `student_material_check_sessions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=14;

--
-- AUTO_INCREMENT for table `student_tickets`
--
ALTER TABLE `student_tickets`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- AUTO_INCREMENT for table `supplies`
--
ALTER TABLE `supplies`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supply_distributions`
--
ALTER TABLE `supply_distributions`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `supply_distribution_items`
--
ALTER TABLE `supply_distribution_items`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT for table `terms`
--
ALTER TABLE `terms`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT for table `users`
--
ALTER TABLE `users`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=11;

--
-- Constraints for dumped tables
--

--
-- Constraints for table `attendance_records`
--
ALTER TABLE `attendance_records`
  ADD CONSTRAINT `fk_record_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`),
  ADD CONSTRAINT `fk_record_session` FOREIGN KEY (`session_id`) REFERENCES `attendance_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `attendance_sessions`
--
ALTER TABLE `attendance_sessions`
  ADD CONSTRAINT `fk_session_term` FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`),
  ADD CONSTRAINT `fk_session_user` FOREIGN KEY (`recorded_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `combinations`
--
ALTER TABLE `combinations`
  ADD CONSTRAINT `fk_combinations_level` FOREIGN KEY (`level_id`) REFERENCES `levels` (`id`);

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permissions_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `student_enrollments`
--
ALTER TABLE `student_enrollments`
  ADD CONSTRAINT `fk_enrollment_combination` FOREIGN KEY (`combination_id`) REFERENCES `combinations` (`id`),
  ADD CONSTRAINT `fk_enrollment_student` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`),
  ADD CONSTRAINT `fk_enrollment_year` FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years` (`id`);

--
-- Constraints for table `student_material_checks`
--
ALTER TABLE `student_material_checks`
  ADD CONSTRAINT `fk_material_check_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`),
  ADD CONSTRAINT `fk_material_check_term` FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`),
  ADD CONSTRAINT `fk_material_check_user` FOREIGN KEY (`checked_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `student_material_check_items`
--
ALTER TABLE `student_material_check_items`
  ADD CONSTRAINT `fk_material_item_session` FOREIGN KEY (`check_session_id`) REFERENCES `student_material_check_sessions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `student_material_check_sessions`
--
ALTER TABLE `student_material_check_sessions`
  ADD CONSTRAINT `fk_material_session_enrollment` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`),
  ADD CONSTRAINT `fk_material_session_term` FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`),
  ADD CONSTRAINT `fk_material_session_user` FOREIGN KEY (`checked_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `student_tickets`
--
ALTER TABLE `student_tickets`
  ADD CONSTRAINT `student_tickets_ibfk_1` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`),
  ADD CONSTRAINT `student_tickets_ibfk_2` FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`);

--
-- Constraints for table `supply_distributions`
--
ALTER TABLE `supply_distributions`
  ADD CONSTRAINT `fk_distributions_enrollments` FOREIGN KEY (`enrollment_id`) REFERENCES `student_enrollments` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_distributions_terms` FOREIGN KEY (`term_id`) REFERENCES `terms` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_distributions_users` FOREIGN KEY (`confirmed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `supply_distribution_items`
--
ALTER TABLE `supply_distribution_items`
  ADD CONSTRAINT `fk_distribution_items_distributions` FOREIGN KEY (`distribution_id`) REFERENCES `supply_distributions` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_distribution_items_supplies` FOREIGN KEY (`supply_id`) REFERENCES `supplies` (`id`) ON UPDATE CASCADE,
  ADD CONSTRAINT `fk_distribution_items_users` FOREIGN KEY (`updated_by`) REFERENCES `users` (`id`) ON DELETE SET NULL ON UPDATE CASCADE;

--
-- Constraints for table `terms`
--
ALTER TABLE `terms`
  ADD CONSTRAINT `fk_terms_year` FOREIGN KEY (`academic_year_id`) REFERENCES `academic_years` (`id`);

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `fk_users_role` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
