-- ============================================================
-- 季度目标讨论群 - 数据库表
-- 一个季度目标(department + year + quarter)对应一个群
-- target_type='quarterly_goal', target_id=quarterly_goals.id
-- ============================================================

DROP TABLE IF EXISTS chat_messages;
DROP TABLE IF EXISTS chat_group_members;
DROP TABLE IF EXISTS chat_groups;

CREATE TABLE chat_groups (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL COMMENT '群名称, 如 "2026 Q2 季度目标讨论群"',
  target_type VARCHAR(50) NOT NULL COMMENT '关联目标类型: quarterly_goal',
  target_id INT NOT NULL COMMENT '关联目标ID',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_target (target_type, target_id),
  INDEX idx_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='讨论群表';

CREATE TABLE chat_group_members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL COMMENT '群ID',
  user_id INT NOT NULL COMMENT '用户ID',
  role ENUM('admin','member') NOT NULL DEFAULT 'member' COMMENT '角色: admin 管理员(加人/删人/改群名), member 普通成员',
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uniq_group_user (group_id, user_id),
  INDEX idx_group (group_id),
  INDEX idx_user (user_id),
  FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='群成员表';

CREATE TABLE chat_messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  group_id INT NOT NULL COMMENT '群ID',
  user_id INT NULL COMMENT '发送者用户ID (系统消息可为 NULL)',
  content TEXT NOT NULL COMMENT '消息内容',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_group_created (group_id, created_at),
  FOREIGN KEY (group_id) REFERENCES chat_groups(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='群消息表';
