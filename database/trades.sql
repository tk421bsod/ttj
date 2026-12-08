CREATE TABLE IF NOT EXISTS trades (
    id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

INSERT IGNORE INTO trades (name)
VALUES
    ('Automotive'),
    ('Aviation'),
    ('Carpentry'),
    ('Manufacturing'),
    ('Mechatronics'),
    ('Welding');