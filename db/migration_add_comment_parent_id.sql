-- 迁移脚本: 为 comments 表添加 parent_id 字段, 支持评论回复
-- 在云服务器 MySQL 上执行

ALTER TABLE comments ADD COLUMN parent_id INT NULL COMMENT '父评论ID (回复用)' AFTER user_id;
ALTER TABLE comments ADD INDEX idx_parent (parent_id);
ALTER TABLE comments ADD FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE;

-- 验证
SELECT 'comments 表结构:' AS info;
DESCRIBE comments;
