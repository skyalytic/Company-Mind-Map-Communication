-- 迁移脚本: 为 goals 和 questions 表添加 parent_id 和 name 字段, 支持无限层级节点
-- 在云服务器 MySQL 上执行

-- 1. goals 表添加 parent_id 和 name 字段
ALTER TABLE goals ADD COLUMN parent_id INT NULL COMMENT '父节点ID, NULL=顶层L3节点' AFTER dimension_id;
ALTER TABLE goals ADD COLUMN name VARCHAR(255) DEFAULT '' COMMENT '节点名称' AFTER parent_id;
ALTER TABLE goals ADD INDEX idx_parent (parent_id);

-- 2. questions 表添加 parent_id 和 name 字段
ALTER TABLE questions ADD COLUMN parent_id INT NULL COMMENT '父节点ID, NULL=顶层L3节点' AFTER dimension_id;
ALTER TABLE questions ADD COLUMN name VARCHAR(255) DEFAULT '' COMMENT '节点名称' AFTER parent_id;
ALTER TABLE questions ADD INDEX idx_parent (parent_id);

-- 3. 更新现有数据: 设置默认 name (如果之前没有 name 字段)
UPDATE goals SET name = '目标' WHERE name = '' OR name IS NULL;
UPDATE questions SET name = '核心问题' WHERE name = '' OR name IS NULL;

-- 验证
SELECT 'goals 表结构:' AS info;
DESCRIBE goals;
SELECT 'questions 表结构:' AS info;
DESCRIBE questions;
