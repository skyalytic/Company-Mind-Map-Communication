/**
 * 数据库查询函数 - 服务端组件使用
 * 直接查询数据库，无需通过 API
 */
import { query, queryOne, executeInsert } from '@/lib/db';
import type {
  User, Department, Project, Dimension, Goal, Question,
  QuarterlyGoal, Message, Comment, DetailPanel, Position,
} from '@/lib/types';

/** 创建初始模版: 3个项目(项目一~三), 每个项目3个维度(维度1~3), 每个维度1个目标+1个核心问题 */
async function createMindmapTemplate(goalId: number, departmentId: number, userId: number | null) {
  const projectColors = ['#2ec4b6', '#ff9f1c', '#e71d36'];
  const projectNames = ['项目一', '项目二', '项目三'];
  const dimensionNames = ['维度1', '维度2', '维度3'];
  for (let pi = 0; pi < 3; pi++) {
    const { insertId: projId } = await executeInsert(
      'INSERT INTO projects (name, progress, color, quarterly_goal_id, department_id, user_id, sort_order) VALUES (?, 0, ?, ?, ?, ?, ?)',
      [projectNames[pi], projectColors[pi], goalId, departmentId, userId, pi]
    );
    for (let di = 0; di < 3; di++) {
      const { insertId: dimId } = await executeInsert(
        'INSERT INTO dimensions (name, project_id, sort_order) VALUES (?, ?, ?)',
        [dimensionNames[di], projId, di]
      );
      await executeInsert(
        'INSERT INTO goals (dimension_id, parent_id, name, content, sort_order) VALUES (?, NULL, ?, ?, ?)',
        [dimId, '目标', '请输入目标', 0]
      );
      await executeInsert(
        'INSERT INTO questions (dimension_id, parent_id, name, content, sort_order) VALUES (?, NULL, ?, ?, ?)',
        [dimId, '核心问题', '请输入核心问题', 0]
      );
    }
  }
}

/** 获取脑图完整数据 */
export async function getMindmapData(departmentId: number, userId?: number) {
  // 部门负责人的个人脑图 = 部门脑图 (查 user_id IS NULL 的部门级数据)
  if (userId) {
    const u = await queryOne<{ is_dept_head: boolean }>('SELECT is_dept_head FROM users WHERE id = ?', [userId]);
    if (u?.is_dept_head) userId = undefined;
  }

  // 计算当前年份和季度
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentQuarter = `Q${Math.ceil(currentMonth / 3)}`;

  // 1. 季度目标
  let goals: QuarterlyGoal[];
  if (userId) {
    // 个人脑图: 只查该用户在该部门的个人目标
    goals = await query<QuarterlyGoal>(
      'SELECT * FROM quarterly_goals WHERE department_id = ? AND user_id = ? ORDER BY id',
      [departmentId, userId]
    );
  } else {
    // 部门脑图: 查部门目标 + 公司级目标 (user_id IS NULL, 保持原有行为)
    goals = await query<QuarterlyGoal>(
      'SELECT * FROM quarterly_goals WHERE (department_id = ? OR department_id IS NULL) AND user_id IS NULL ORDER BY id',
      [departmentId]
    );
  }

  // 2. 确定当前要显示的季度目标: 优先取当前季度的目标
  //    如果当前季度没有目标, 自动创建 (季度过期自动跳转到当前季度) + 初始模版
  let deptGoal: QuarterlyGoal | null | undefined = goals.find(g =>
    g.goal_year === currentYear && g.quarter === currentQuarter &&
    (userId ? g.user_id === userId : g.user_id === null)
  );
  if (!deptGoal) {
    const goalName = userId
      ? `${currentYear}${currentQuarter}个人目标`
      : `${currentYear}${currentQuarter}部门目标`;
    const { insertId: newGoalId } = await executeInsert(
      'INSERT INTO quarterly_goals (name, goal_year, quarter, department_id, user_id, progress) VALUES (?, ?, ?, ?, ?, 0)',
      [goalName, currentYear, currentQuarter, departmentId, userId ?? null]
    );
    // 创建初始模版: 3个项目, 每个项目3个维度, 每个维度1个目标+1个核心问题
    await createMindmapTemplate(newGoalId, departmentId, userId ?? null);
    // 重新获取所有目标
    if (userId) {
      goals = await query<QuarterlyGoal>(
        'SELECT * FROM quarterly_goals WHERE department_id = ? AND user_id = ? ORDER BY id',
        [departmentId, userId]
      );
    } else {
      goals = await query<QuarterlyGoal>(
        'SELECT * FROM quarterly_goals WHERE (department_id = ? OR department_id IS NULL) AND user_id IS NULL ORDER BY id',
        [departmentId]
      );
    }
    deptGoal = goals.find(g => g.id === newGoalId);
  }
  const goalId = deptGoal?.id;

  // 2. 项目
  let projects: Project[] = [];
  if (goalId) {
    if (userId) {
      projects = await query<Project>(
        'SELECT * FROM projects WHERE quarterly_goal_id = ? AND user_id = ? ORDER BY sort_order, id',
        [goalId, userId]
      );
    } else {
      projects = await query<Project>(
        'SELECT * FROM projects WHERE quarterly_goal_id = ? AND user_id IS NULL ORDER BY sort_order, id',
        [goalId]
      );
    }
  }

  // 3. 维度
  const projectIds = projects.map((p) => p.id);
  let dimensions: Dimension[] = [];
  if (projectIds.length > 0) {
    const placeholders = projectIds.map(() => '?').join(',');
    dimensions = await query<Dimension>(
      `SELECT * FROM dimensions WHERE project_id IN (${placeholders}) ORDER BY project_id, sort_order, id`,
      projectIds
    );
  }

  // 4. 目标和问题
  const dimensionIds = dimensions.map((d) => d.id);
  let allGoals: Goal[] = [];
  let allQuestions: Question[] = [];
  if (dimensionIds.length > 0) {
    const placeholders = dimensionIds.map(() => '?').join(',');
    allGoals = await query<Goal>(
      `SELECT * FROM goals WHERE dimension_id IN (${placeholders}) ORDER BY dimension_id, sort_order, id`,
      dimensionIds
    );
    allQuestions = await query<Question>(
      `SELECT * FROM questions WHERE dimension_id IN (${placeholders}) ORDER BY dimension_id, sort_order, id`,
      dimensionIds
    );
  }

  // 5. 组装项目树
  // 递归构建节点树 (支持无限层级, 根据 parent_id 建立父子关系)
  const buildTree = <T extends { id: number; parent_id: number | null }>(
    nodes: T[]
  ): (T & { children: T[] })[] => {
    const nodeMap = new Map<number, T & { children: T[] }>();
    const roots: (T & { children: T[] })[] = [];
    nodes.forEach(n => nodeMap.set(n.id, { ...n, children: [] }));
    nodes.forEach(n => {
      const node = nodeMap.get(n.id)!;
      if (n.parent_id === null || n.parent_id === undefined) {
        roots.push(node);
      } else {
        const parent = nodeMap.get(n.parent_id);
        if (parent) parent.children.push(node);
        else roots.push(node);
      }
    });
    return roots;
  };

  const projectsWithChildren = projects.map((proj) => ({
    ...proj,
    dimensions: dimensions
      .filter((d) => d.project_id === proj.id)
      .map((dim) => ({
        ...dim,
        goals: buildTree(allGoals.filter((g) => g.dimension_id === dim.id)),
        questions: buildTree(allQuestions.filter((q) => q.dimension_id === dim.id)),
      })),
  }));

  // L0 进度由项目进度动态计算 (取所有项目平均进度)
  const dynamicGoal = deptGoal
    ? {
        ...deptGoal,
        progress: projects.length > 0
          ? Math.round(projects.reduce((sum, p) => sum + (p.progress || 0), 0) / projects.length)
          : 0,
      }
    : null;

  // 6. 组织树
  const departments = await query<Department>(
    'SELECT * FROM departments ORDER BY sort_order, id'
  );
  const users = await query<User>(
    `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url,
            u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at,
            d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     ORDER BY u.id`
  );
  const departmentsWithMembers = departments.map((dept) => ({
    ...dept,
    members: users
      .filter((u) => u.department_id === dept.id)
      .map((u) => ({
        id: u.id,
        name: u.alias,
        role: u.is_dept_head || u.position === 'dept_head' ? '负责人' : undefined,
        position: u.position,
        phone: u.phone,
        avatar_url: u.avatar_url,
      })),
  }));

  // 7. 详情面板
  let detailPanel: DetailPanel | null = null;
  if (goalId) {
    detailPanel = await queryOne<DetailPanel>(
      'SELECT * FROM detail_panels WHERE target_type = ? AND target_id = ?',
      ['quarter', goalId]
    );
  }

  // 8. 评论
  let comments: Comment[] = [];
  if (goalId) {
    comments = await query<Comment>(
      `SELECT c.*, u.alias AS user_alias
       FROM comments c
       LEFT JOIN users u ON c.user_id = u.id
       WHERE c.target_type = ? AND c.target_id = ?
       ORDER BY c.created_at`,
      ['mindmap', goalId]
    );
  }

  // 9. 当前部门
  const currentDept = await queryOne<Department>(
    'SELECT * FROM departments WHERE id = ?',
    [departmentId]
  );

  return {
    currentDepartment: currentDept,
    quarterlyGoals: goals,
    currentGoal: dynamicGoal,
    projects: projectsWithChildren,
    orgTree: { departments: departmentsWithMembers },
    detailPanel,
    comments,
  };
}

/** 获取消息列表 */
export async function getMessages(category?: string, userId?: number) {
  let sql = 'SELECT * FROM messages WHERE 1=1';
  const params: (string | number)[] = [];
  if (category) {
    sql += ' AND category = ?';
    params.push(category);
  }
  if (userId) {
    sql += ' AND (user_id = ? OR user_id IS NULL)';
    params.push(userId);
  }
  sql += ' ORDER BY created_at DESC, id';
  return query<Message>(sql, params);
}

/** 获取用户资料(含菜单项) */
export async function getProfile(userId: number) {
  const user = await queryOne<User>(
    `SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url,
            u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at,
            d.name AS department_name
     FROM users u
     LEFT JOIN departments d ON u.department_id = d.id
     WHERE u.id = ?`,
    [userId]
  );
  if (!user) return null;

  const { POSITION_LABELS } = await import('@/lib/types');
  const menuItems = buildMenuItems(user);

  return {
    ...user,
    position_label: POSITION_LABELS[user.position],
    menuItems,
  };
}

/** 所有职位选项(用于人员管理) - 不含 admin (admin由is_admin字段控制) */
export const POSITION_OPTIONS: Position[] = ['member', 'hr', 'dept_head', 'hr_head', 'boss'];

function buildMenuItems(user: User) {
  const items = [
    { iconType: 'avatar', label: '修改头像' },
    { iconType: 'phone', label: '修改手机号' },
    { iconType: 'password', label: '修改密码' },
  ];
  // hr_head/boss/admin 可见部门管理和人员管理
  if (user.position === 'hr_head' || user.position === 'boss' || user.is_admin) {
    items.push({ iconType: 'departments', label: '部门管理' });
    items.push({ iconType: 'users', label: '人员管理' });
  } else if (user.position === 'hr') {
    // hr 只能看到人员管理(且只能新增)
    items.push({ iconType: 'users', label: '人员管理' });
  }
  items.push({ iconType: 'logout', label: '退出登录' });
  return items;
}
