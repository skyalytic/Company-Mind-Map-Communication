-- ============================================================
-- 周进度表 (L7 节点详情)
-- target_type: goal | question
-- target_id: 对应 goals / questions 表 id
-- week_label: 如 "第2周(6.09-6.15)"
-- ============================================================
DROP TABLE IF EXISTS weekly_progresses;
CREATE TABLE weekly_progresses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(50) NOT NULL COMMENT '目标类型: goal/question',
  target_id INT NOT NULL COMMENT '节点ID',
  week_label VARCHAR(50) NOT NULL COMMENT '周次标签, 如 第2周(6.09-6.15)',
  card_point TEXT NULL COMMENT '本周卡点',
  solution TEXT NULL COMMENT '解决方案',
  summary TEXT NULL COMMENT '本周进度总结',
  plan_url VARCHAR(500) NULL COMMENT '方案文件URL',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_target_week (target_type, target_id, week_label),
  INDEX idx_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='周进度表(L7节点)';
