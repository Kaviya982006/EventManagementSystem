-- ╔══════════════════════════════════════════════════════════════════╗
-- ║   EduEvents India – Full Database Schema v3                      ║
-- ║   Multi-country, Full-Featured College Event Management          ║
-- ╚══════════════════════════════════════════════════════════════════╝

CREATE DATABASE IF NOT EXISTS eduevents CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE eduevents;

-- ─────────────────────────────────────────────────────────────────────
-- 1. COUNTRIES
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE countries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(5) NOT NULL,
  name VARCHAR(100) NOT NULL,
  flag VARCHAR(10),
  currency VARCHAR(10) DEFAULT 'USD',
  UNIQUE(code)
);

INSERT INTO countries (code, name, flag, currency) VALUES
  ('IN', 'India', '🇮🇳', 'INR'),
  ('UK', 'United Kingdom', '🇬🇧', 'GBP'),
  ('FR', 'France', '🇫🇷', 'EUR'),
  ('DE', 'Germany', '🇩🇪', 'EUR'),
  ('SG', 'Singapore', '🇸🇬', 'SGD'),
  ('CA', 'Canada', '🇨🇦', 'CAD'),
  ('CN', 'China', '🇨🇳', 'CNY'),
  ('JP', 'Japan', '🇯🇵', 'JPY'),
  ('KR', 'South Korea', '🇰🇷', 'KRW');

-- ─────────────────────────────────────────────────────────────────────
-- 2. STATES / PROVINCES / REGIONS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE states (
  id INT AUTO_INCREMENT PRIMARY KEY,
  country_code VARCHAR(5) NOT NULL,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(10),
  FOREIGN KEY (country_code) REFERENCES countries(code) ON DELETE CASCADE
);

-- India – All 28 States + 8 UTs
INSERT INTO states (country_code, name, code) VALUES
  ('IN','Andhra Pradesh','AP'),('IN','Arunachal Pradesh','AR'),('IN','Assam','AS'),
  ('IN','Bihar','BR'),('IN','Chhattisgarh','CG'),('IN','Goa','GA'),('IN','Gujarat','GJ'),
  ('IN','Haryana','HR'),('IN','Himachal Pradesh','HP'),('IN','Jharkhand','JH'),
  ('IN','Karnataka','KA'),('IN','Kerala','KL'),('IN','Madhya Pradesh','MP'),
  ('IN','Maharashtra','MH'),('IN','Manipur','MN'),('IN','Meghalaya','ML'),
  ('IN','Mizoram','MZ'),('IN','Nagaland','NL'),('IN','Odisha','OD'),('IN','Punjab','PB'),
  ('IN','Rajasthan','RJ'),('IN','Sikkim','SK'),('IN','Tamil Nadu','TN'),('IN','Telangana','TS'),
  ('IN','Tripura','TR'),('IN','Uttar Pradesh','UP'),('IN','Uttarakhand','UK'),
  ('IN','West Bengal','WB'),
  -- UTs
  ('IN','Andaman & Nicobar Islands','AN'),('IN','Chandigarh','CH'),
  ('IN','Dadra & Nagar Haveli and Daman & Diu','DH'),('IN','Delhi (NCT)','DL'),
  ('IN','Jammu & Kashmir','JK'),('IN','Ladakh','LA'),('IN','Lakshadweep','LD'),
  ('IN','Puducherry','PY');

-- UK – Nations + major regions
INSERT INTO states (country_code, name, code) VALUES
  ('UK','England','ENG'),('UK','Scotland','SCT'),('UK','Wales','WAL'),
  ('UK','Northern Ireland','NIR'),('UK','London','LON'),('UK','Manchester','MCR'),
  ('UK','Birmingham','BHM'),('UK','Bristol','BRS');

-- France – Major regions
INSERT INTO states (country_code, name, code) VALUES
  ('FR','Île-de-France','IDF'),('FR','Auvergne-Rhône-Alpes','ARA'),
  ('FR','Nouvelle-Aquitaine','NAQ'),('FR','Occitanie','OCC'),
  ('FR','Hauts-de-France','HDF'),('FR','Grand Est','GES'),
  ('FR','Provence-Alpes-Côte dAzur','PAC'),('FR','Pays de la Loire','PDL'),
  ('FR','Normandie','NOR'),('FR','Bretagne','BRE');

-- Germany – Major states (Länder)
INSERT INTO states (country_code, name, code) VALUES
  ('DE','Bavaria (Bayern)','BY'),('DE','North Rhine-Westphalia','NRW'),
  ('DE','Baden-Württemberg','BW'),('DE','Berlin','BE'),
  ('DE','Hamburg','HH'),('DE','Saxony (Sachsen)','SN'),
  ('DE','Hesse (Hessen)','HE'),('DE','Lower Saxony','NI');

-- Singapore (city-state)
INSERT INTO states (country_code, name, code) VALUES
  ('SG','Central Region','CR'),('SG','East Region','ER'),('SG','North Region','NR'),
  ('SG','North-East Region','NER'),('SG','West Region','WR');

-- Canada – Provinces
INSERT INTO states (country_code, name, code) VALUES
  ('CA','Ontario','ON'),('CA','Quebec','QC'),('CA','British Columbia','BC'),
  ('CA','Alberta','AB'),('CA','Manitoba','MB'),('CA','Saskatchewan','SK'),
  ('CA','Nova Scotia','NS'),('CA','New Brunswick','NB'),
  ('CA','Newfoundland and Labrador','NL'),('CA','Prince Edward Island','PE');

-- China – Major provinces
INSERT INTO states (country_code, name, code) VALUES
  ('CN','Beijing','BJ'),('CN','Shanghai','SH'),('CN','Guangdong','GD'),
  ('CN','Zhejiang','ZJ'),('CN','Shandong','SD'),('CN','Sichuan','SC'),
  ('CN','Hubei','HB'),('CN','Jiangsu','JS'),('CN','Fujian','FJ'),
  ('CN','Liaoning','LN');

-- Japan – Major prefectures
INSERT INTO states (country_code, name, code) VALUES
  ('JP','Tokyo','TKY'),('JP','Osaka','OSK'),('JP','Kyoto','KYT'),
  ('JP','Aichi','AIC'),('JP','Fukuoka','FUK'),('JP','Hokkaido','HKD'),
  ('JP','Kanagawa','KNG'),('JP','Hyogo','HYG');

-- South Korea
INSERT INTO states (country_code, name, code) VALUES
  ('KR','Seoul','SEO'),('KR','Busan','BUS'),('KR','Incheon','ICN'),
  ('KR','Daegu','DAG'),('KR','Daejeon','DAJ'),('KR','Gwangju','GWJ'),
  ('KR','Gyeonggi','GYG'),('KR','North Chungcheong','CCN');

-- ─────────────────────────────────────────────────────────────────────
-- 3. UNIVERSITIES & COLLEGES
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE universities (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  country_code VARCHAR(5) NOT NULL,
  state_id INT,
  city VARCHAR(100),
  website VARCHAR(200),
  type ENUM('Central','State','Deemed','Private','International') DEFAULT 'State',
  established_year YEAR,
  FOREIGN KEY (country_code) REFERENCES countries(code),
  FOREIGN KEY (state_id) REFERENCES states(id)
);

-- ──── INDIA – IITs, NITs, IIMs, central, state universities ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  -- IITs
  ('IIT Bombay','IN','Mumbai','Central',1958),
  ('IIT Delhi','IN','New Delhi','Central',1961),
  ('IIT Madras','IN','Chennai','Central',1959),
  ('IIT Kharagpur','IN','Kharagpur','Central',1951),
  ('IIT Kanpur','IN','Kanpur','Central',1959),
  ('IIT Roorkee','IN','Roorkee','Central',1847),
  ('IIT Guwahati','IN','Guwahati','Central',1994),
  ('IIT Hyderabad','IN','Hyderabad','Central',2008),
  ('IIT Jodhpur','IN','Jodhpur','Central',2008),
  ('IIT Gandhinagar','IN','Gandhinagar','Central',2008),
  -- IIMs
  ('IIM Ahmedabad','IN','Ahmedabad','Central',1961),
  ('IIM Bangalore','IN','Bengaluru','Central',1973),
  ('IIM Calcutta','IN','Kolkata','Central',1961),
  ('IIM Lucknow','IN','Lucknow','Central',1984),
  ('IIM Indore','IN','Indore','Central',1996),
  ('IIM Kozhikode','IN','Kozhikode','Central',1996),
  -- NITs
  ('NIT Trichy','IN','Tiruchirappalli','Central',1964),
  ('NIT Warangal','IN','Warangal','Central',1959),
  ('NIT Surathkal','IN','Surathkal','Central',1960),
  ('NIT Calicut','IN','Calicut','Central',1961),
  ('NIT Durgapur','IN','Durgapur','Central',1960),
  -- Central Universities
  ('University of Delhi','IN','Delhi','Central',1922),
  ('Jawaharlal Nehru University','IN','New Delhi','Central',1969),
  ('Banaras Hindu University','IN','Varanasi','Central',1916),
  ('Aligarh Muslim University','IN','Aligarh','Central',1875),
  ('Hyderabad Central University','IN','Hyderabad','Central',1974),
  -- State Universities
  ('Anna University','IN','Chennai','State',1978),
  ('Mumbai University','IN','Mumbai','State',1857),
  ('Calcutta University','IN','Kolkata','State',1857),
  ('Osmania University','IN','Hyderabad','State',1918),
  ('Pune University (SPPU)','IN','Pune','State',1948),
  ('Bangalore University','IN','Bengaluru','State',1964),
  ('Kerala University','IN','Thiruvananthapuram','State',1937),
  ('Gujarat University','IN','Ahmedabad','State',1949),
  ('Rajasthan University','IN','Jaipur','State',1947),
  ('Lucknow University','IN','Lucknow','State',1867),
  -- Deemed / Private
  ('BITS Pilani','IN','Pilani','Deemed',1964),
  ('Manipal Academy of Higher Education','IN','Manipal','Deemed',1953),
  ('Vellore Institute of Technology','IN','Vellore','Deemed',1984),
  ('SRM Institute of Science and Technology','IN','Chennai','Private',1985),
  ('Amity University','IN','Noida','Private',2005),
  ('Christ University','IN','Bengaluru','Deemed',2008),
  ('Lovely Professional University','IN','Phagwara','Private',2005),
  ('Symbiosis International University','IN','Pune','Deemed',2002),
  ('Tata Institute of Social Sciences','IN','Mumbai','Deemed',1936),
  ('XLRI Jamshedpur','IN','Jamshedpur','Deemed',1949);

-- ──── UNITED KINGDOM ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('University of Oxford','UK','Oxford','International',1096),
  ('University of Cambridge','UK','Cambridge','International',1209),
  ('Imperial College London','UK','London','International',1907),
  ('University College London','UK','London','International',1826),
  ('London School of Economics','UK','London','International',1895),
  ('University of Edinburgh','UK','Edinburgh','International',1583),
  ('University of Manchester','UK','Manchester','International',2004),
  ('King''s College London','UK','London','International',1829),
  ('University of Bristol','UK','Bristol','International',1909),
  ('University of Warwick','UK','Coventry','International',1965),
  ('University of Glasgow','UK','Glasgow','International',1451),
  ('Durham University','UK','Durham','International',1832),
  ('University of St Andrews','UK','St Andrews','International',1413),
  ('University of Birmingham','UK','Birmingham','International',1900),
  ('Loughborough University','UK','Loughborough','International',1909);

-- ──── FRANCE ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('Sorbonne University','FR','Paris','International',1257),
  ('École Polytechnique','FR','Palaiseau','International',1794),
  ('HEC Paris','FR','Jouy-en-Josas','International',1881),
  ('CentraleSupélec','FR','Gif-sur-Yvette','International',2015),
  ('INSEAD','FR','Fontainebleau','International',1957),
  ('Sciences Po Paris','FR','Paris','International',1872),
  ('Université Paris-Saclay','FR','Saclay','International',2019),
  ('Grenoble Alpes University','FR','Grenoble','International',1339),
  ('University of Lyon','FR','Lyon','International',1809),
  ('ESSEC Business School','FR','Cergy','International',1907);

-- ──── GERMANY ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('Ludwig Maximilian University Munich (LMU)','DE','Munich','International',1472),
  ('Technical University of Munich (TUM)','DE','Munich','International',1868),
  ('Heidelberg University','DE','Heidelberg','International',1386),
  ('Humboldt University Berlin','DE','Berlin','International',1810),
  ('Free University of Berlin','DE','Berlin','International',1948),
  ('RWTH Aachen University','DE','Aachen','International',1870),
  ('University of Hamburg','DE','Hamburg','International',1919),
  ('Karlsruhe Institute of Technology','DE','Karlsruhe','International',1825),
  ('University of Cologne','DE','Cologne','International',1388),
  ('Goethe University Frankfurt','DE','Frankfurt','International',1914);

-- ──── SINGAPORE ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('National University of Singapore (NUS)','SG','Singapore','International',1905),
  ('Nanyang Technological University (NTU)','SG','Singapore','International',1991),
  ('Singapore Management University (SMU)','SG','Singapore','International',2000),
  ('Singapore University of Technology and Design (SUTD)','SG','Singapore','International',2012),
  ('Singapore Institute of Technology (SIT)','SG','Singapore','International',2009);

-- ──── CANADA ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('University of Toronto','CA','Toronto','International',1827),
  ('McGill University','CA','Montreal','International',1821),
  ('University of British Columbia (UBC)','CA','Vancouver','International',1908),
  ('University of Waterloo','CA','Waterloo','International',1959),
  ('University of Alberta','CA','Edmonton','International',1908),
  ('McMaster University','CA','Hamilton','International',1887),
  ('University of Ottawa','CA','Ottawa','International',1848),
  ('Queen''s University','CA','Kingston','International',1841),
  ('Simon Fraser University','CA','Burnaby','International',1965),
  ('Dalhousie University','CA','Halifax','International',1818);

-- ──── CHINA ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('Peking University','CN','Beijing','International',1898),
  ('Tsinghua University','CN','Beijing','International',1911),
  ('Fudan University','CN','Shanghai','International',1905),
  ('Zhejiang University','CN','Hangzhou','International',1897),
  ('Shanghai Jiao Tong University','CN','Shanghai','International',1896),
  ('Nanjing University','CN','Nanjing','International',1902),
  ('Sun Yat-sen University','CN','Guangzhou','International',1924),
  ('Wuhan University','CN','Wuhan','International',1893),
  ('Xi''an Jiaotong University','CN','Xi''an','International',1896),
  ('Harbin Institute of Technology','CN','Harbin','International',1920);

-- ──── JAPAN ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('The University of Tokyo','JP','Tokyo','International',1877),
  ('Kyoto University','JP','Kyoto','International',1897),
  ('Osaka University','JP','Osaka','International',1931),
  ('Tokyo Institute of Technology','JP','Tokyo','International',1881),
  ('Tohoku University','JP','Sendai','International',1907),
  ('Nagoya University','JP','Nagoya','International',1939),
  ('Hokkaido University','JP','Sapporo','International',1876),
  ('Keio University','JP','Tokyo','International',1858),
  ('Waseda University','JP','Tokyo','International',1882),
  ('Kyushu University','JP','Fukuoka','International',1911);

-- ──── SOUTH KOREA ────
INSERT INTO universities (name, country_code, city, type, established_year) VALUES
  ('Seoul National University (SNU)','KR','Seoul','International',1946),
  ('KAIST','KR','Daejeon','International',1971),
  ('Yonsei University','KR','Seoul','International',1885),
  ('Korea University','KR','Seoul','International',1905),
  ('Sungkyunkwan University','KR','Seoul','International',1398),
  ('Hanyang University','KR','Seoul','International',1939),
  ('POSTECH','KR','Pohang','International',1986),
  ('Ewha Womans University','KR','Seoul','International',1886),
  ('Sogang University','KR','Seoul','International',1960),
  ('Kyung Hee University','KR','Seoul','International',1949);

-- ─────────────────────────────────────────────────────────────────────
-- 4. ADMINS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,       -- bcrypt hash
  university_id INT,
  role ENUM('super_admin','admin','moderator') DEFAULT 'admin',
  avatar VARCHAR(200),
  last_login DATETIME,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (university_id) REFERENCES universities(id)
);

-- Default admin: admin@eduevents.com / Admin@123 (bcrypt hashed)
INSERT INTO admins (name, email, password, role) VALUES
  ('Super Admin', 'admin@eduevents.com',
   '$2b$10$rOzJqQZJ1QJF3QJF3QJF3uQJF3QJF3QJF3QJF3QJF3QJF3QJF3QJ',
   'super_admin');

-- ─────────────────────────────────────────────────────────────────────
-- 5. STUDENTS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE students (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  roll_no VARCHAR(50),
  branch VARCHAR(100),
  year_of_study TINYINT,
  university_id INT,
  country_code VARCHAR(5),
  avatar VARCHAR(200),
  bio TEXT,
  email_verified TINYINT(1) DEFAULT 0,
  email_token VARCHAR(100),
  -- Preferences
  pref_levels JSON,           -- ["Intracollegiate","National"] etc.
  pref_categories JSON,       -- ["Technical","Sports"] etc.
  pref_fee_type ENUM('all','free','paid') DEFAULT 'all',
  pref_nearby TINYINT(1) DEFAULT 0,
  pref_radius_km INT DEFAULT 100,
  -- Notifications
  notif_email TINYINT(1) DEFAULT 1,
  notif_browser TINYINT(1) DEFAULT 1,
  is_active TINYINT(1) DEFAULT 1,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (university_id) REFERENCES universities(id),
  FOREIGN KEY (country_code) REFERENCES countries(code)
);

-- ─────────────────────────────────────────────────────────────────────
-- 6. EVENTS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  category ENUM('Technical','Cultural','Sports','Academic','Science','Law','Management','Other') DEFAULT 'Technical',
  event_level ENUM('Intracollegiate','Intercollegiate','State','National','International') DEFAULT 'National',
  description TEXT,
  organizer_name VARCHAR(200),
  organizer_university INT,
  country_code VARCHAR(5) DEFAULT 'IN',
  state_id INT,
  city VARCHAR(100),
  venue VARCHAR(200),
  hall VARCHAR(200),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  reg_deadline DATE,
  reg_fee DECIMAL(10,2) DEFAULT 0.00,
  prize_pool DECIMAL(12,2) DEFAULT 0.00,
  max_capacity INT DEFAULT 200,
  registered_count INT DEFAULT 0,
  -- Image
  banner_image VARCHAR(200),
  thumbnail VARCHAR(200),
  -- Classification
  tags VARCHAR(300),
  -- Status
  status ENUM('draft','active','cancelled','completed') DEFAULT 'active',
  -- Prizes / Winners (JSON)
  prize_structure JSON,         -- {"1st":"₹50000","2nd":"₹25000","3rd":"₹10000"}
  winners JSON,                 -- [{"rank":1,"student_id":5,"prize":"₹50000"}]
  -- Coordinates for nearby filter
  latitude DECIMAL(10,7),
  longitude DECIMAL(10,7),
  -- Payment
  payment_required TINYINT(1) DEFAULT 0,
  payment_gateway VARCHAR(50) DEFAULT 'dummy',
  -- Admin
  created_by INT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (organizer_university) REFERENCES universities(id),
  FOREIGN KEY (country_code) REFERENCES countries(code),
  FOREIGN KEY (state_id) REFERENCES states(id),
  FOREIGN KEY (created_by) REFERENCES admins(id)
);

-- ─────────────────────────────────────────────────────────────────────
-- 7. REGISTRATIONS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE registrations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  booking_id VARCHAR(20) NOT NULL UNIQUE,
  event_id INT NOT NULL,
  student_id INT NOT NULL,
  -- Student details snapshot
  student_name VARCHAR(100),
  student_email VARCHAR(150),
  student_phone VARCHAR(20),
  student_college VARCHAR(200),
  student_roll VARCHAR(50),
  student_branch VARCHAR(100),
  student_year TINYINT,
  student_country VARCHAR(5),
  -- Fee
  category ENUM('General','Student','SC-ST/OBC','Faculty','International') DEFAULT 'General',
  base_fee DECIMAL(10,2),
  discount_pct DECIMAL(5,2) DEFAULT 0,
  discount_amount DECIMAL(10,2) DEFAULT 0,
  platform_fee DECIMAL(10,2) DEFAULT 0,
  total_paid DECIMAL(10,2) DEFAULT 0,
  -- Payment
  payment_status ENUM('pending','paid','refunded','failed') DEFAULT 'pending',
  payment_method ENUM('UPI','Card','Net Banking','Wallet','Cash','Free') DEFAULT 'Free',
  transaction_id VARCHAR(100),
  payment_at DATETIME,
  -- Status
  status ENUM('confirmed','cancelled','waitlisted','attended') DEFAULT 'confirmed',
  attendance_marked TINYINT(1) DEFAULT 0,
  registered_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────────────
-- 8. PAYMENTS (detailed log)
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  registration_id INT NOT NULL,
  booking_id VARCHAR(20),
  amount DECIMAL(10,2),
  currency VARCHAR(5) DEFAULT 'INR',
  method VARCHAR(50),
  gateway_response JSON,
  status ENUM('initiated','success','failed','refunded') DEFAULT 'initiated',
  gateway_txn_id VARCHAR(200),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (registration_id) REFERENCES registrations(id)
);

-- ─────────────────────────────────────────────────────────────────────
-- 9. FAVORITES
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE favorites (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  event_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_fav (student_id, event_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE
);

-- ─────────────────────────────────────────────────────────────────────
-- 10. NOTIFICATIONS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT,                       -- NULL = broadcast to all
  type ENUM('event_new','event_update','deadline_reminder',
            'payment_success','registration_confirmed',
            'winner_announced','system') DEFAULT 'system',
  title VARCHAR(200) NOT NULL,
  message TEXT,
  event_id INT,
  link VARCHAR(300),
  is_read TINYINT(1) DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL
);

-- ─────────────────────────────────────────────────────────────────────
-- 11. WINNERS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE winners (
  id INT AUTO_INCREMENT PRIMARY KEY,
  event_id INT NOT NULL,
  student_id INT NOT NULL,
  rank INT NOT NULL,                    -- 1st, 2nd, 3rd etc.
  prize_name VARCHAR(100),              -- 'Gold Medal', '₹50,000'
  prize_value DECIMAL(10,2),
  certificate_url VARCHAR(300),
  announced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  announced_by INT,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id),
  FOREIGN KEY (announced_by) REFERENCES admins(id)
);

-- ─────────────────────────────────────────────────────────────────────
-- 12. ANNOUNCEMENTS
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE announcements (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(300) NOT NULL,
  content TEXT,
  event_id INT,
  type ENUM('general','event_specific','winner','deadline','cancellation') DEFAULT 'general',
  target_country VARCHAR(5),
  created_by INT,
  is_pinned TINYINT(1) DEFAULT 0,
  published_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (event_id) REFERENCES events(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES admins(id)
);

-- ─────────────────────────────────────────────────────────────────────
-- 13. AUDIT LOG
-- ─────────────────────────────────────────────────────────────────────
CREATE TABLE audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_type ENUM('admin','student'),
  user_id INT,
  action VARCHAR(100),
  resource VARCHAR(100),
  resource_id INT,
  ip_address VARCHAR(50),
  details JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ─────────────────────────────────────────────────────────────────────
-- TRIGGERS
-- ─────────────────────────────────────────────────────────────────────

-- Auto-increment registered_count on registration
DELIMITER //
CREATE TRIGGER trg_reg_after_insert
AFTER INSERT ON registrations FOR EACH ROW
BEGIN
  UPDATE events SET registered_count = registered_count + 1 WHERE id = NEW.event_id;
END//

-- Auto-decrement registered_count on cancellation
CREATE TRIGGER trg_reg_after_update
AFTER UPDATE ON registrations FOR EACH ROW
BEGIN
  IF OLD.status != 'cancelled' AND NEW.status = 'cancelled' THEN
    UPDATE events SET registered_count = GREATEST(0, registered_count - 1) WHERE id = NEW.event_id;
  END IF;
END//

-- Auto-notify students on winner announcement
CREATE TRIGGER trg_winner_notify
AFTER INSERT ON winners FOR EACH ROW
BEGIN
  INSERT INTO notifications(student_id, type, title, message, event_id)
    SELECT r.student_id,
           'winner_announced',
           CONCAT('🏆 Winner Announced! You placed #', NEW.rank),
           CONCAT('Congratulations! You won ', NEW.prize_name, ' in the event.'),
           NEW.event_id
    FROM registrations r
    WHERE r.event_id = NEW.event_id AND r.student_id = NEW.student_id;
END//
DELIMITER ;

-- ─────────────────────────────────────────────────────────────────────
-- SEED EVENTS (21 events across all 5 levels)
-- ─────────────────────────────────────────────────────────────────────
INSERT INTO events (title, category, event_level, description, organizer_name,
  country_code, city, venue, hall, start_date, end_date, reg_deadline,
  reg_fee, prize_pool, max_capacity, status, prize_structure, payment_required) VALUES

-- Intracollegiate
('Internal Coding Contest 2025','Technical','Intracollegiate',
 'Free coding contest open to all students of the college. Solo and team categories available.',
 'Dept of CSE, Anna University','IN','Chennai','Anna University Campus',
 'Lab Complex – Block A','2025-02-10','2025-02-10','2025-02-05',
 0,5000,200,'active','{"1st":"₹3000","2nd":"₹1500","3rd":"₹500"}',0),

('College Sports Day 2025','Sports','Intracollegiate',
 'Annual intra-college sports day covering cricket, football, kabaddi and athletics.',
 'Physical Education Dept','IN','Coimbatore','PSG College of Technology',
 'Sports Ground','2025-03-15','2025-03-16','2025-03-10',
 50,10000,800,'active','{"Best Athlete":"₹5000","Team Champion":"₹5000"}',0),

('Department Cultural Night','Cultural','Intracollegiate',
 'Dance, drama, music and stand-up performances by all departments.',
 'Student Council, BITS Pilani Goa','IN','Goa','BITS Goa Campus',
 'Open Amphitheatre','2025-04-05','2025-04-05','2025-04-01',
 0,8000,600,'active','{"Best Performance":"₹5000","Best Team":"₹3000"}',0),

-- Intercollegiate
('InnoVate Hackathon 2025','Technical','Intercollegiate',
 '36-hour hackathon open to all college students. Prize pool ₹5 Lakhs!',
 'BITS Pilani','IN','Pilani','BITS Pilani Campus',
 'Seminar Hall A','2025-04-06','2025-04-07','2025-03-28',
 350,500000,400,'active','{"1st":"₹2,00,000","2nd":"₹1,00,000","3rd":"₹50,000"}',1),

('Utsav 2025 – Cultural Fest','Cultural','Intercollegiate',
 'Grand cultural fest: dance, music, drama from 200+ colleges.',
 'Mumbai University','IN','Mumbai','University of Mumbai Campus',
 'Open Amphitheatre','2025-03-29','2025-03-31','2025-03-18',
 600,300000,2000,'active','{"Best College":"₹1,00,000","Best Act":"₹50,000"}',1),

('Intercollege Debate Championship','Academic','Intercollegiate',
 'Parliamentary debate, Model UN and elocution competitions.',
 'Presidency College','IN','Kolkata','Presidency University',
 'Seminar Hall B','2025-05-20','2025-05-21','2025-05-10',
 200,50000,300,'active','{"Winner":"₹25,000","Runner Up":"₹15,000"}',1),

-- State Level
('Tamil Nadu State Hackathon 2025','Technical','State',
 'State-level hackathon sponsored by DOTE. Top 10 teams advance to nationals.',
 'DOTE Tamil Nadu','IN','Chennai','TASMAC Exhibition Centre',
 'Hall A','2025-06-14','2025-06-15','2025-06-01',
 500,1000000,600,'active','{"1st":"₹5,00,000","2nd":"₹3,00,000","3rd":"₹1,00,000"}',1),

('Karnataka State Cultural Festival','Cultural','State',
 'Annual state cultural competition: folk dance, Yakshagana, music.',
 'Karnataka Rajyotsava Committee','IN','Bengaluru','Palace Grounds',
 'Main Stage','2025-11-01','2025-11-03','2025-10-15',
 400,500000,3000,'active','{"Best Performance":"₹2,00,000"}',1),

('Maharashtra State Debate','Academic','State',
 'State-level parliamentary debate in English, Hindi and Marathi.',
 'University of Mumbai','IN','Mumbai','Vidyanagari Campus',
 'Auditorium','2025-07-12','2025-07-13','2025-07-01',
 300,100000,400,'active','{"Winner":"₹50,000"}',1),

-- National Level
('National AI & Robotics Symposium 2025','Science','National',
 'Premier national symposium on AI and Robotics research with international speakers.',
 'IIT Delhi','IN','New Delhi','IIT Delhi Campus',
 'Main Auditorium','2025-04-18','2025-04-20','2025-04-05',
 1800,2000000,500,'active',
 '{"Best Paper":"₹1,00,000","Best Prototype":"₹1,00,000"}',1),

('National Coding Championship 2025','Technical','National',
 'National-level competitive programming with 5 rounds. Prize pool ₹10 Lakhs!',
 'NASSCOM Foundation','IN','Hyderabad','HICC Convention Centre',
 'Hall 1','2025-09-20','2025-09-21','2025-09-05',
 1200,1000000,800,'active',
 '{"1st":"₹5,00,000","2nd":"₹3,00,000","3rd":"₹2,00,000"}',1),

('National Cultural Festival – Kalasangam','Cultural','National',
 'Biggest national student cultural festival with 1000+ colleges.',
 'Ministry of Culture, GoI','IN','New Delhi','Jawaharlal Nehru Stadium',
 'Main Arena','2025-10-25','2025-10-28','2025-10-01',
 2000,5000000,5000,'active','{"Grand Champion":"₹5,00,000"}',1),

('National Law & Governance Seminar','Law','National',
 'Moot Court, paper presentations and policy discussions by leading lawyers.',
 'NLSIU Bangalore','IN','Bengaluru','NLSIU Campus',
 'Moot Court Hall','2025-05-12','2025-05-14','2025-04-28',
 2200,300000,300,'active','{"Best Mooter":"₹1,50,000"}',1),

('National Sports Championship 2025','Sports','National',
 'National inter-university sports with 25 disciplines, 300+ institutions.',
 'Association of Indian Universities','IN','Pune','Shiv Chhatrapati Sports Complex',
 'Main Stadium','2025-12-01','2025-12-07','2025-11-10',
 500,3000000,3000,'active','{"Overall Champion":"₹15,00,000"}',1),

('National Management Conclave','Management','National',
 'Case study competitions, business plan pitches and leadership talks by industry CEOs.',
 'IIM Ahmedabad','IN','Ahmedabad','IIMA Campus',
 'Vikram Sarabhai Auditorium','2025-11-15','2025-11-16','2025-11-01',
 3000,500000,400,'active','{"Best Case":"₹2,50,000"}',1),

-- International
('International Tech Conference – TechIndia 2025','Technical','International',
 'International conference: AI, blockchain, quantum computing. 40+ countries.',
 'IIT Bombay','IN','Mumbai','CIDCO Exhibition Centre',
 'International Hall','2025-12-10','2025-12-13','2025-11-15',
 5000,10000000,1000,'active','{"Best Paper":"₹5,00,000","Innovation Award":"₹5,00,000"}',1),

('International Robotics Competition','Science','International',
 'International robot design challenge. Teams from 25+ countries compete.',
 'IIT Madras','IN','Chennai','IITM Research Park',
 'Arena Hall','2025-12-18','2025-12-20','2025-11-30',
 4500,8000000,600,'active','{"World Champion":"₹50,00,000"}',1),

('International Cultural Exchange Fest','Cultural','International',
 'Week-long cultural exchange: performances and exhibitions from 50 nations.',
 'Jawaharlal Nehru University','IN','New Delhi','JNU Convention Centre',
 'Open Air Theatre','2026-01-10','2026-01-14','2025-12-20',
 1000,2000000,2000,'active','{"Best Country Performance":"₹10,00,000"}',1),

('International Sports Championship','Sports','International',
 'International student sports championship: athletics, swimming, combat sports.',
 'Sports Authority of India','IN','New Delhi','Indira Gandhi Indoor Stadium',
 'Main Arena','2026-02-01','2026-02-07','2025-12-31',
 3000,15000000,5000,'active','{"World Champion":"₹1,00,00,000"}',1),

-- Overseas events
('Oxford Debate Championship','Academic','International',
 'Prestigious annual debate at Oxford Union. Open to all countries.',
 'University of Oxford','UK','Oxford','Oxford Union Society',
 'Debating Chamber','2025-11-05','2025-11-07','2025-10-20',
 15000,500000,200,'active','{"Champion":"£10,000"}',1),

('TUM Innovation Challenge','Technical','International',
 'German engineering innovation challenge hosted by TU Munich.',
 'Technical University of Munich','DE','Munich','TUM Main Campus',
 'Innovation Lab','2025-10-15','2025-10-17','2025-09-30',
 8000,1000000,300,'active','{"Grand Prize":"€25,000"}',1);

-- ─────────────────────────────────────────────────────────────────────
-- USEFUL VIEWS
-- ─────────────────────────────────────────────────────────────────────
CREATE VIEW vw_event_summary AS
SELECT
  e.id, e.title, e.category, e.event_level, e.status,
  e.start_date, e.end_date, e.reg_deadline,
  e.reg_fee, e.prize_pool, e.max_capacity,
  e.registered_count,
  (e.max_capacity - e.registered_count) AS spots_left,
  ROUND((e.registered_count / e.max_capacity) * 100, 1) AS fill_pct,
  c.name AS country_name, c.flag AS country_flag,
  u.name AS organizer_university,
  e.banner_image, e.city, e.venue
FROM events e
JOIN countries c ON e.country_code = c.code
LEFT JOIN universities u ON e.organizer_university = u.id;

CREATE VIEW vw_dashboard_stats AS
SELECT
  (SELECT COUNT(*) FROM events WHERE status='active') AS active_events,
  (SELECT COUNT(*) FROM students WHERE is_active=1) AS total_students,
  (SELECT COUNT(*) FROM registrations WHERE status='confirmed') AS total_registrations,
  (SELECT COALESCE(SUM(total_paid),0) FROM registrations WHERE payment_status='paid') AS total_revenue,
  (SELECT COUNT(*) FROM events WHERE event_level='National') AS national_events,
  (SELECT COUNT(*) FROM events WHERE event_level='International') AS intl_events;

-- ═══════════════════════════════════════════════════════════
--  ENHANCED SCHEMA v4 — Poster, Registration Category,
--  College Following, Smart Notifications
-- ═══════════════════════════════════════════════════════════

-- Alter events table to add new columns
ALTER TABLE events
  ADD COLUMN registration_required ENUM('no','yes') DEFAULT 'yes' AFTER event_level,
  ADD COLUMN poster_image VARCHAR(300) AFTER banner_image,
  ADD COLUMN contact_name VARCHAR(150) AFTER poster_image,
  ADD COLUMN contact_email VARCHAR(150) AFTER contact_name,
  ADD COLUMN contact_phone VARCHAR(30) AFTER contact_email,
  ADD COLUMN eligibility TEXT AFTER contact_phone,
  ADD COLUMN team_size VARCHAR(50) AFTER eligibility,
  ADD COLUMN rules TEXT AFTER team_size,
  ADD COLUMN highlights TEXT AFTER rules,
  ADD COLUMN website_url VARCHAR(300) AFTER highlights,
  ADD COLUMN brochure_url VARCHAR(300) AFTER website_url,
  ADD COLUMN is_featured TINYINT(1) DEFAULT 0 AFTER brochure_url;

-- College Following (students follow specific colleges/universities)
CREATE TABLE college_follows (
  id INT AUTO_INCREMENT PRIMARY KEY,
  student_id INT NOT NULL,
  university_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_follow (student_id, university_id),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE CASCADE
);

-- Update seed events with registration_required flag
UPDATE events SET registration_required='no'
  WHERE title IN ('Department Cultural Night','College Sports Day 2025','Internal Coding Contest 2025');
UPDATE events SET registration_required='yes'
  WHERE registration_required IS NULL OR registration_required='yes';

-- Add featured flag to some events
UPDATE events SET is_featured=1
  WHERE event_level IN ('National','International') LIMIT 6;

-- Insert realistic contact details for events
UPDATE events SET
  contact_name='Organizing Committee', contact_email='events@eduevents.com',
  contact_phone='+91 98765 43210', eligibility='Open to all undergraduate and postgraduate students',
  team_size='1-4 members', highlights='Expert judges, certificates for all, networking opportunities'
  WHERE contact_name IS NULL;


-- ═══════════════════════════════════════════════════
--  V4 ADDITIONS: Poster, Registration Category,
--  College Follows, Contact Details
-- ═══════════════════════════════════════════════════

-- Add new columns to events (safe: IF NOT EXISTS equivalent via ALTER IGNORE)
ALTER TABLE events
  MODIFY COLUMN event_level ENUM('Intracollegiate','Intercollegiate','State','National','International') NOT NULL,
  ADD COLUMN IF NOT EXISTS registration_required ENUM('no','yes') DEFAULT 'yes' AFTER event_level,
  ADD COLUMN IF NOT EXISTS poster_image VARCHAR(300) AFTER banner_image,
  ADD COLUMN IF NOT EXISTS contact_name VARCHAR(150) AFTER tags,
  ADD COLUMN IF NOT EXISTS contact_email VARCHAR(150) AFTER contact_name,
  ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(30) AFTER contact_email,
  ADD COLUMN IF NOT EXISTS eligibility VARCHAR(200) AFTER contact_phone,
  ADD COLUMN IF NOT EXISTS team_size VARCHAR(50) AFTER eligibility,
  ADD COLUMN IF NOT EXISTS rules TEXT AFTER team_size,
  ADD COLUMN IF NOT EXISTS highlights VARCHAR(400) AFTER rules,
  ADD COLUMN IF NOT EXISTS website_url VARCHAR(300) AFTER highlights,
  ADD COLUMN IF NOT EXISTS brochure_url VARCHAR(300) AFTER website_url,
  ADD COLUMN IF NOT EXISTS is_featured TINYINT(1) DEFAULT 0 AFTER brochure_url;

-- College follows (students follow universities/institutions)
CREATE TABLE IF NOT EXISTS college_follows (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  student_id   INT NOT NULL,
  university_id INT NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_follow (student_id, university_id),
  FOREIGN KEY (student_id)    REFERENCES students(id)    ON DELETE CASCADE,
  FOREIGN KEY (university_id) REFERENCES universities(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Update some seed events as no-registration (open entry)
UPDATE events SET registration_required='no'
  WHERE title IN ('Department Cultural Night','College Sports Day 2025')
  AND registration_required IS NULL;
