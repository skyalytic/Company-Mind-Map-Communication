/**
 * 共享类型定义 - 前后端通用
 */

/** 职位枚举 */
export type Position = 'dept_head' | 'hr_head' | 'hr' | 'member' | 'boss';

/** 职位中文标签映射 */
export const POSITION_LABELS: Record<Position, string> = {
  dept_head: '部门负责人',
  hr_head: '人事负责人',
  hr: '人事',
  member: '成员',
  boss: '老板',
};

/** 用户类型 */
export interface User {
  id: number;
  alias: string;        // 花名
  phone: string;        // 手机号
  password: string;     // 密码(开发阶段明文)
  position: Position;   // 职位
  department_id: number | null;
  department_name?: string;
  avatar_url: string | null;
  is_dept_head: boolean;
  is_admin: boolean;    // 是否为管理员(最高权限)
  must_change_password: boolean; // 是否需要强制修改密码
  created_at: string;
}

/** 部门类型 */
export interface Department {
  id: number;
  name: string;
  color: string;
  parent_id: number | null;
  sort_order: number;
  members?: User[];
}

/** 季度目标 */
export interface QuarterlyGoal {
  id: number;
  name: string;
  goal_year: number;
  quarter: string;
  department_id: number | null;
  user_id?: number | null;
  progress: number;
  brief_points?: string | null;
}

/** 项目 */
export interface Project {
  id: number;
  name: string;
  progress: number;
  color: string;
  quarterly_goal_id: number;
  department_id: number | null;
  user_id?: number | null;
  sort_order: number;
  dimensions?: Dimension[];
}

/** 维度 */
export interface Dimension {
  id: number;
  name: string;
  project_id: number;
  sort_order: number;
  goals?: Goal[];
  questions?: Question[];
}

/** 维度(含必填goals/questions, 用于脑图展示) */
export interface DimensionWithChildren {
  id: number;
  name: string;
  project_id: number;
  sort_order: number;
  goals: GoalNode[];
  questions: QuestionNode[];
}

/** 项目(含必填dimensions, 用于脑图展示) */
export interface ProjectWithChildren extends Omit<Project, 'dimensions'> {
  dimensions: DimensionWithChildren[];
}

/** 目标节点(支持无限层级) */
export interface GoalNode {
  id: number;
  dimension_id: number;
  parent_id: number | null;
  name: string;
  content: string;
  sort_order: number;
  children?: GoalNode[];
}

/** 核心问题节点(支持无限层级) */
export interface QuestionNode {
  id: number;
  dimension_id: number;
  parent_id: number | null;
  name: string;
  content: string;
  sort_order: number;
  children?: QuestionNode[];
}

/** 目标 (兼容旧类型) */
export interface Goal extends GoalNode {}

/** 核心问题 (兼容旧类型) */
export interface Question extends QuestionNode {}

/** 消息 */
export interface Message {
  id: number;
  title: string;
  preview: string;
  content: string | null;
  time_label: string;
  read_status: boolean;
  category: 'unread' | 'read';
  user_id: number | null;
  created_at: string;
}

/** 评论 */
export interface Comment {
  id: number;
  target_type: string;
  target_id: number;
  user_id: number | null;
  parent_id?: number | null;
  user_alias?: string;
  user_avatar?: string | null;
  user_position?: string;
  content: string;
  created_at: string;
}

/** 讨论群 */
export interface ChatGroup {
  id: number;
  name: string;
  target_type: string;
  target_id: number;
  created_at: string;
  updated_at: string;
}

/** 群成员 */
export interface ChatGroupMember {
  id: number;
  group_id: number;
  user_id: number;
  role: 'admin' | 'member';
  joined_at: string;
}

/** 群消息 */
export interface ChatMessage {
  id: number;
  group_id: number;
  user_id: number | null;
  content: string;
  created_at: string;
}

/** 详情面板 */
export interface DetailPanel {
  id: number;
  target_type: string;
  target_id: number;
  title: string | null;
  content: string | null;
  progress: number | null;
}

/** 周进度 (L7节点) */
export interface WeeklyProgress {
  id: number;
  target_type: string;
  target_id: number;
  week_label: string;
  card_point: string | null;
  solution: string | null;
  summary: string | null;
  plan_url: string | null;
  created_at?: string;
  updated_at?: string;
}

/** 组织树节点 */
export interface OrgTreeNode {
  name: string;
  icon: string;
  color?: string;
  expanded?: boolean;
  members?: { name: string; role?: string }[];
  children?: OrgTreeNode[];
}
