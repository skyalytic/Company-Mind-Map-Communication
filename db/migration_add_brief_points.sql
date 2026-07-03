-- 为季度目标表添加简要要点字段
ALTER TABLE quarterly_goals ADD COLUMN brief_points TEXT NULL COMMENT '简要要点(JSON数组)';
