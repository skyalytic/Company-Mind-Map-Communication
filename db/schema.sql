-- ============================================================
-- 企业管理平台 - 数据库初始化脚本
-- 数据库: company_mindmap
-- MySQL 8.0
-- ============================================================

CREATE DATABASE IF NOT EXISTS company_mindmap
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE company_mindmap;

-- ============================================================
-- 1. 部门表
-- ============================================================
DROP TABLE IF EXISTS departments;
CREATE TABLE departments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '部门名称',
  color VARCHAR(20) DEFAULT '#2ec4b6' COMMENT '部门颜色',
  parent_id INT NULL COMMENT '父部门ID',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='部门表';

-- ============================================================
-- 2. 用户表
--    职位: dept_head=部门负责人, hr_head=人事负责人,
--          member=成员, admin=程序管理员, boss=老板
--    程序管理员也是成员/部门负责人, 拥有最高权限
-- ============================================================
DROP TABLE IF EXISTS users;
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  alias VARCHAR(50) NOT NULL COMMENT '花名',
  phone VARCHAR(20) NOT NULL UNIQUE COMMENT '手机号',
  password VARCHAR(255) NOT NULL COMMENT '密码(明文,开发阶段)',
  position ENUM('dept_head','hr_head','hr','member','boss') NOT NULL DEFAULT 'member' COMMENT '职位',
  department_id INT NULL COMMENT '所属部门ID',
  avatar_url VARCHAR(500) NULL COMMENT '头像URL',
  is_dept_head BOOLEAN DEFAULT FALSE COMMENT '是否同时为部门负责人(admin可兼任)',
  is_admin BOOLEAN DEFAULT FALSE COMMENT '是否为管理员(最高权限)',
  must_change_password BOOLEAN DEFAULT TRUE COMMENT '是否需要强制修改密码(新增/重置密码后为TRUE)',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_dept (department_id),
  INDEX idx_position (position),
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='用户表';

-- ============================================================
-- 3. 季度目标表 (公司战略目标 / 季度目标)
-- ============================================================
DROP TABLE IF EXISTS quarterly_goals;
CREATE TABLE quarterly_goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL COMMENT '目标名称',
  goal_year INT NOT NULL COMMENT '年份',
  quarter VARCHAR(10) NOT NULL COMMENT '季度 Q1/Q2/Q3/Q4',
  department_id INT NULL COMMENT '关联部门(NULL=公司级)',
  user_id INT NULL COMMENT '关联用户(NULL=部门级,有值=个人级)',
  progress INT DEFAULT 0 COMMENT '进度百分比',
  brief_points TEXT NULL COMMENT '简要要点(JSON数组)',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='季度目标表';

-- ============================================================
-- 4. 项目表 (脑图中的项目节点)
-- ============================================================
DROP TABLE IF EXISTS projects;
CREATE TABLE projects (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL COMMENT '项目名称',
  progress INT DEFAULT 0 COMMENT '进度',
  color VARCHAR(20) DEFAULT '#2ec4b6' COMMENT '颜色',
  quarterly_goal_id INT NOT NULL COMMENT '所属季度目标',
  department_id INT NULL COMMENT '所属部门',
  user_id INT NULL COMMENT '关联用户(NULL=部门级,有值=个人级)',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (quarterly_goal_id) REFERENCES quarterly_goals(id) ON DELETE CASCADE,
  FOREIGN KEY (department_id) REFERENCES departments(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_user (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='项目表';

-- ============================================================
-- 5. 维度表 (项目下的维度)
-- ============================================================
DROP TABLE IF EXISTS dimensions;
CREATE TABLE dimensions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(200) NOT NULL COMMENT '维度名称',
  project_id INT NOT NULL,
  sort_order INT DEFAULT 0,
  FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='维度表';

-- ============================================================
-- 6. 目标表 (维度下的目标内容, 支持无限层级)
-- ============================================================
DROP TABLE IF EXISTS goals;
CREATE TABLE goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dimension_id INT NOT NULL,
  parent_id INT NULL COMMENT '父节点ID, NULL=顶层L3节点',
  name VARCHAR(255) DEFAULT '' COMMENT '节点名称',
  content TEXT NOT NULL COMMENT '节点内容',
  sort_order INT DEFAULT 0,
  FOREIGN KEY (dimension_id) REFERENCES dimensions(id) ON DELETE CASCADE,
  INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='目标节点表(支持无限层级)';

-- ============================================================
-- 7. 核心问题表 (维度下的问题, 支持无限层级)
-- ============================================================
DROP TABLE IF EXISTS questions;
CREATE TABLE questions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  dimension_id INT NOT NULL,
  parent_id INT NULL COMMENT '父节点ID, NULL=顶层L3节点',
  name VARCHAR(255) DEFAULT '' COMMENT '节点名称',
  content TEXT NOT NULL COMMENT '节点内容',
  sort_order INT DEFAULT 0,
  FOREIGN KEY (dimension_id) REFERENCES dimensions(id) ON DELETE CASCADE,
  INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='核心问题节点表(支持无限层级)';

-- ============================================================
-- 8. 消息表
-- ============================================================
DROP TABLE IF EXISTS messages;
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL COMMENT '标题',
  preview VARCHAR(500) NOT NULL COMMENT '预览内容',
  content TEXT NULL COMMENT '完整内容',
  time_label VARCHAR(50) NOT NULL COMMENT '显示时间标签',
  read_status BOOLEAN DEFAULT FALSE COMMENT '是否已读',
  category ENUM('unread','read') DEFAULT 'unread',
  user_id INT NULL COMMENT '接收用户',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='消息表';

-- ============================================================
-- 9. 评论表
-- ============================================================
DROP TABLE IF EXISTS comments;
CREATE TABLE comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(50) NOT NULL COMMENT '目标类型: mindmap/project',
  target_id INT NOT NULL COMMENT '目标ID',
  user_id INT NULL,
  parent_id INT NULL COMMENT '父评论ID (回复用)',
  content TEXT NOT NULL COMMENT '评论内容',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (parent_id) REFERENCES comments(id) ON DELETE CASCADE,
  INDEX idx_parent (parent_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='评论表';

-- ============================================================
-- 10. 详情面板表 (脑图右侧详情)
-- ============================================================
DROP TABLE IF EXISTS detail_panels;
CREATE TABLE detail_panels (
  id INT AUTO_INCREMENT PRIMARY KEY,
  target_type VARCHAR(50) NOT NULL COMMENT 'mindmap/project/quarter',
  target_id INT NOT NULL,
  title VARCHAR(200) NULL,
  content TEXT NULL COMMENT '详情内容(HTML/文本)',
  progress INT NULL,
  UNIQUE KEY uniq_target (target_type, target_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='详情面板表';


-- ============================================================
-- =====================  种子数据  ============================
-- ============================================================

-- 部门数据 (来自 orgTree)
INSERT INTO departments (id, name, color, parent_id, sort_order) VALUES
(1, '软件部', '#2ec4b6', NULL, 1),
(2, '项目部', '#2ec4b6', NULL, 2),
(3, '人事部', '#ffc107', NULL, 3),
(4, '运营部', '#9c27b0', NULL, 4),
(5, '内容部', '#e91e63', NULL, 5);

-- 用户数据 (来自各页面的硬编码)
-- 职位: dept_head=部门负责人, hr_head=人事负责人, member=成员, admin=程序管理员, boss=老板
INSERT INTO users (id, alias, phone, password, position, department_id, is_dept_head, is_admin, must_change_password) VALUES
(1, '老板',   '13800000001', '123456', 'boss',      NULL, FALSE, FALSE, TRUE),
(2, '茯苓',   '13800000002', '123456', 'dept_head', 1,    TRUE,  FALSE, TRUE),   -- 软件部负责人
(3, '萱草',   '13800000003', '123456', 'member',    1,    FALSE, FALSE, TRUE),   -- 软件部成员
(4, '文竹',   '13800000004', '123456', 'hr_head',   3,    FALSE, FALSE, TRUE),   -- 人事部 人事负责人
(5, '大青',   '13800000005', '123456', 'member',    1,    FALSE, FALSE, TRUE),   -- 软件部成员(评论者)
(6, '梦蝶',   '13800000006', '123456', 'member',    1,    FALSE, TRUE,  TRUE);   -- 软件部成员+管理员(最高权限)

-- 季度目标 (公司战略目标 → Q2季度目标)
INSERT INTO quarterly_goals (id, name, goal_year, quarter, department_id, progress) VALUES
(1, '公司战略目标', 2026, 'Q2', NULL, 65),
(2, 'Q2季度目标',   2026, 'Q2', NULL, 65),
(3, '软件部季度目标', 2026, 'Q2', 1, 75);

-- 项目数据 (来自 projects 数组)
INSERT INTO projects (id, name, progress, color, quarterly_goal_id, department_id, sort_order) VALUES
(1, '项目一：37键2.0落地', 75, '#2ec4b6', 3, 1, 1),
(2, '项目二', 60, '#4caf50', 3, 1, 2),
(3, '项目三', 50, '#ffc107', 3, 1, 3),
(4, '项目四', 40, '#9c27b0', 3, 1, 4),
(5, '项目五', 75, '#e91e63', 3, 1, 5);

-- 维度数据 (项目一的3个维度)
INSERT INTO dimensions (id, name, project_id, sort_order) VALUES
(1, '维度1：工厂协同',     1, 1),
(2, '维度2：硬件实现',     1, 2),
(3, '维度3：软件与AI实现', 1, 3);

-- 目标数据 (维度1的目标)
INSERT INTO goals (dimension_id, content, sort_order) VALUES
(1, '确保工厂真正理解37键2.0的产品方向，并能够稳定支持：产品推进、量产与风险同步。', 1);

-- 核心问题数据 (维度1的问题)
INSERT INTO questions (dimension_id, content, sort_order) VALUES
(1, '1.工厂是否真正理解37键2.0的产品定义？', 1),
(1, '2.工厂与硬件小组如何更好的协同研发？', 2);

-- 消息数据 (来自 mockMessages)
INSERT INTO messages (id, title, preview, content, time_label, read_status, category, user_id) VALUES
(1, '老板评论了「2024年Q2季度规划」', '请补充一下市场分析部分的数据来源~', '请补充一下市场分析部分的数据来源~', '10分钟前', FALSE, 'unread', 3),
(2, '老板评论了「产品设计项目进度」', '整体思路不错，建议再细化时间节点', '整体思路不错，建议再细化时间节点', '1小时前', FALSE, 'unread', 3),
(3, '系统通知', '您的OKR已更新至最新版本', '您的OKR已更新至最新版本', '2小时前', FALSE, 'unread', 3),
(4, '张经理评论了「工厂协同方案」', '关于第二阶段的时间安排，我有一些想法', '关于第二阶段的时间安排，我有一些想法', '昨天', TRUE, 'read', 3),
(5, '系统通知', '您有一条新的任务分配', '您有一条新的任务分配', '昨天', TRUE, 'read', 3);

-- 评论数据 (动态生成, 无硬编码)

-- 详情面板数据 (来自 DetailPanel)
INSERT INTO detail_panels (target_type, target_id, title, content, progress) VALUES
('quarter', 3, '软件部季度目标',
'1. 弹唱3.0的核心能力突破\nKTV唱的体验升级：2个功能（围绕唱得更好、更爽）\n1.调音：可对唱的音色进行实时调音，跟唱的放（全名K歌功能）\n2.和声：多一个垫音，唱歌更丰富（全名K歌功能）\n弹唱：AI增强可玩性：3个功能（明确的形态）\n3.调节音轨：可调节贝斯，敲击，吉他，钢琴，合音器\n4.双音色：多音色，多旋律，可实现多种风格弹（提供默认风格选择）\n5.AI扒谱',
75);
