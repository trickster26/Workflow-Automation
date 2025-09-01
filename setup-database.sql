-- Create the database for the workflow automation platform
CREATE DATABASE IF NOT EXISTS workflow_platform 
CHARACTER SET utf8mb4 
COLLATE utf8mb4_unicode_ci;

-- Optionally create a dedicated user (uncomment if needed)
-- CREATE USER IF NOT EXISTS 'workflow_user'@'localhost' IDENTIFIED BY 'workflow_password';
-- GRANT ALL PRIVILEGES ON workflow_platform.* TO 'workflow_user'@'localhost';
-- FLUSH PRIVILEGES;

USE workflow_platform;

-- Database is now ready for TypeORM to create tables automatically