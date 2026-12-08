-- Online Examination System (MySQL)
-- Database: online_examination_system
-- Import this file in phpMyAdmin or MySQL CLI before starting the server.

CREATE DATABASE IF NOT EXISTS online_examination_system;
USE online_examination_system;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  full_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('admin', 'student') NOT NULL DEFAULT 'student',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  
);

CREATE TABLE IF NOT EXISTS courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS exams (
  id INT AUTO_INCREMENT PRIMARY KEY,
  course_id INT NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT,
  duration_minutes INT NOT NULL DEFAULT 30,
  created_by INT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  exam_id INT NOT NULL,
  question_text TEXT NOT NULL,
  option_a VARCHAR(255) NOT NULL,
  option_b VARCHAR(255) NOT NULL,
  option_c VARCHAR(255) NOT NULL,
  option_d VARCHAR(255) NOT NULL,
  correct_option ENUM('A','B','C','D') NOT NULL,
  marks INT NOT NULL DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS results (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  exam_id INT NOT NULL,
  score INT NOT NULL DEFAULT 0,
  total_marks INT NOT NULL DEFAULT 0,
  percentage DECIMAL(5,2) NOT NULL DEFAULT 0,
  grade VARCHAR(2) NOT NULL,
  taken_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exam_id) REFERENCES exams(id) ON DELETE CASCADE
);

-- Default admin account (password: Admin@123)
INSERT INTO users (full_name, email, password, role)
VALUES (
  'System Administrator',
  'admin@exam.com',
  '$2b$10$lpzVMuUh88YXme8OHfkiv.bwrRJbZCZqeDwztGwVsD0KL6cTxn5VC',
  'admin'
)
ON DUPLICATE KEY UPDATE email = email;

-- Sample exam and questions
INSERT INTO exams (title, description, duration_minutes, created_by)
SELECT 'Web Programming Basics', 'A short quiz on HTML, CSS, JavaScript and SQL.', 5, u.id
FROM users u
WHERE u.email = 'admin@exam.com'
  AND NOT EXISTS (SELECT 1 FROM exams WHERE title = 'Web Programming Basics')
LIMIT 1;

INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
SELECT e.id, 'What does HTML stand for?', 'Hyper Text Markup Language', 'High Text Machine Language', 'Hyper Tool Multi Language', 'Home Text Markup Language', 'A', 1
FROM exams e WHERE e.title = 'Web Programming Basics'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.exam_id = e.id AND q.question_text = 'What does HTML stand for?');

INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
SELECT e.id, 'Which language is used to style web pages?', 'Java', 'CSS', 'PHP', 'Python', 'B', 1
FROM exams e WHERE e.title = 'Web Programming Basics'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.exam_id = e.id AND q.question_text = 'Which language is used to style web pages?');

INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
SELECT e.id, 'Which language makes web pages interactive?', 'HTML', 'CSS', 'JavaScript', 'SQL', 'C', 1
FROM exams e WHERE e.title = 'Web Programming Basics'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.exam_id = e.id AND q.question_text = 'Which language makes web pages interactive?');

INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
SELECT e.id, 'Which HTML tag is used to create a hyperlink?', '<link>', '<a>', '<href>', '<url>', 'B', 1
FROM exams e WHERE e.title = 'Web Programming Basics'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.exam_id = e.id AND q.question_text = 'Which HTML tag is used to create a hyperlink?');

INSERT INTO questions (exam_id, question_text, option_a, option_b, option_c, option_d, correct_option, marks)
SELECT e.id, 'Which language is commonly used for database queries?', 'CSS', 'HTML', 'SQL', 'JavaScript', 'C', 1
FROM exams e WHERE e.title = 'Web Programming Basics'
AND NOT EXISTS (SELECT 1 FROM questions q WHERE q.exam_id = e.id AND q.question_text = 'Which language is commonly used for database queries?');
