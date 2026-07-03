import { NextResponse } from 'next/server';
import { query, queryOne, executeInsert } from '@/lib/db';
import type { Project, Dimension, Goal, Question, QuarterlyGoal, Department, User, Comment, DetailPanel } from '@/lib/types';
import { getCurrentUserFromRequest } from '@/lib/session';
import { canEditMindmap, canEditQuarter } from '@/lib/permissions';

/**
 * 创建初始模版: 3个项目(项目一~三), 每个项目3个维度(维度1~3), 每个维度1个目标+1个核心问题
 */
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
      // 每个维度1个目标 (parent_id=NULL 表示顶层L3节点)
      await executeInsert(
        'INSERT INTO goals (dimension_id, parent_id, name, content, sort_order) VALUES (?, NULL, ?, ?, ?)',
        [dimId, '目标', '请输入目标', 0]
      );
      // 每个维度1个核心问题 (parent_id=NULL 表示顶层L3节点)
      await executeInsert(
        'INSERT INTO questions (dimension_id, parent_id, name, content, sort_order) VALUES (?, NULL, ?, ?, ?)',
        [dimId, '核心问题', '请输入核心问题', 0]
      );
    }
  }
}

/**
 * GET /api/mindmap - 获取脑图完整数据
 * 可选查询参数: department_id (默认 1=软件部)
 * 返回: 季度目标、项目(含维度/目标/问题)、组织树、详情面板、评论
 */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const departmentId = Number(searchParams.get('department_id') || '1');
    const userIdStr = searchParams.get('user_id');
    let userId = userIdStr ? Number(userIdStr) : undefined;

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

    // 提前读取 goal_id 和 skip_template 参数 (skip_template=true 时跳过所有自动创建逻辑, 用于 MemberCard hover)
    const goalIdParam = searchParams.get('goal_id');
    const skipTemplate = searchParams.get('skip_template') === 'true';

    // 1. 获取季度目标(按部门 + 用户区分个人/部门脑图)
    let goals: QuarterlyGoal[];
    if (userId) {
      // 个人脑图: 只查该用户在该部门的个人目标
      goals = await query<QuarterlyGoal>(
        'SELECT * FROM quarterly_goals WHERE department_id = ? AND user_id = ? ORDER BY id',
        [departmentId, userId]
      );
      // 个人脑图首次访问时自动创建当前季度的季度目标 + 初始模版
      // skip_template=true 时跳过 (MemberCard hover 场景, 避免数据库膨胀)
      if (goals.length === 0 && !skipTemplate) {
        const { insertId: goalId } = await executeInsert(
          'INSERT INTO quarterly_goals (name, goal_year, quarter, department_id, user_id, progress) VALUES (?, ?, ?, ?, ?, 0)',
          [`${currentYear}${currentQuarter}个人目标`, currentYear, currentQuarter, departmentId, userId]
        );
        // 创建初始模版: 3个项目, 每个项目3个维度, 每个维度1个目标+1个核心问题
        await createMindmapTemplate(goalId, departmentId, userId);
        goals = await query<QuarterlyGoal>(
          'SELECT * FROM quarterly_goals WHERE department_id = ? AND user_id = ? ORDER BY id',
          [departmentId, userId]
        );
      }
    } else {
      // 部门脑图: 查部门目标 + 公司级目标 (user_id IS NULL)
      goals = await query<QuarterlyGoal>(
        'SELECT * FROM quarterly_goals WHERE (department_id = ? OR department_id IS NULL) AND user_id IS NULL ORDER BY id',
        [departmentId]
      );
      // 部门脑图首次访问时自动创建当前季度的季度目标 + 初始模版
      // skip_template=true 时跳过 (MemberCard hover 场景)
      if (goals.length === 0 && !skipTemplate) {
        const { insertId: goalId } = await executeInsert(
          'INSERT INTO quarterly_goals (name, goal_year, quarter, department_id, user_id, progress) VALUES (?, ?, ?, ?, NULL, 0)',
          [`${currentYear}${currentQuarter}部门目标`, currentYear, currentQuarter, departmentId]
        );
        // 创建初始模版: 3个项目, 每个项目3个维度, 每个维度1个目标+1个核心问题
        await createMindmapTemplate(goalId, departmentId, null);
        goals = await query<QuarterlyGoal>(
          'SELECT * FROM quarterly_goals WHERE (department_id = ? OR department_id IS NULL) AND user_id IS NULL ORDER BY id',
          [departmentId]
        );
      }
    }

    // 2. 确定当前要显示的季度目标
    // - 如果指定了 goal_id, 直接从数据库查询该目标 (不依赖过滤后的 goals 数组, 避免 user_id 不匹配导致找不到)
    // - 否则优先取当前季度的目标
    // - 如果当前季度没有目标, 自动创建 (季度过期自动跳转)
    let deptGoal: QuarterlyGoal | null | undefined;

    if (goalIdParam) {
      // 用户指定了 goal_id, 直接从数据库查询 (避免因 user_id 过滤导致找不到)
      deptGoal = await queryOne<QuarterlyGoal>(
        'SELECT * FROM quarterly_goals WHERE id = ?',
        [Number(goalIdParam)]
      );
      // 如果 goal 不在 goals 数组中 (如刚创建的目标), 补充进去, 确保前端 quarterlyGoals 包含该目标
      if (deptGoal) {
        const g = deptGoal;
        if (!goals.find(x => x.id === g.id)) {
          goals.push(g);
        }
      }
    }

    if (!deptGoal) {
      if (skipTemplate) {
        // MemberCard hover 场景: 优先显示当前季度数据, 没有才回退到最近有数据的季度
        // (当前季度即使进度为 0% 也应显示, 保持与脑图主界面一致)
        deptGoal = goals.find(g =>
          g.goal_year === currentYear && g.quarter === currentQuarter &&
          (userId ? g.user_id === userId : g.user_id === null)
        );

        // 当前季度没有目标时, 才查找最近一个有真实项目进度的季度目标
        if (!deptGoal) {
          const sortedGoals = [...goals].sort((a, b) => {
            if (a.goal_year !== b.goal_year) return b.goal_year - a.goal_year;
            return Number(b.quarter.replace('Q', '')) - Number(a.quarter.replace('Q', ''));
          });
          for (const g of sortedGoals) {
            const projs = userId
              ? await query<Project>(
                  'SELECT * FROM projects WHERE quarterly_goal_id = ? AND user_id = ? ORDER BY sort_order, id',
                  [g.id, userId]
                )
              : await query<Project>(
                  'SELECT * FROM projects WHERE quarterly_goal_id = ? AND user_id IS NULL ORDER BY sort_order, id',
                  [g.id]
                );
            // 找到第一个有非零进度项目的季度目标
            if (projs.length > 0 && projs.some(p => (p.progress || 0) > 0)) {
              deptGoal = g;
              break;
            }
          }
          // 若所有季度都没有进度数据, 回退到最近的季度目标
          if (!deptGoal) {
            deptGoal = sortedGoals[0] || null;
          }
        }
      } else {
        // 正常访问脑图: 优先查找当前季度的目标
        deptGoal = goals.find(g =>
          g.goal_year === currentYear && g.quarter === currentQuarter &&
          (userId ? g.user_id === userId : g.user_id === null)
        );

        // 如果当前季度没有目标, 自动创建 (季度过期自动跳转到当前季度)
        if (!deptGoal) {
          const goalName = userId
            ? `${currentYear}${currentQuarter}个人目标`
            : `${currentYear}${currentQuarter}部门目标`;
          const { insertId: newGoalId } = await executeInsert(
            'INSERT INTO quarterly_goals (name, goal_year, quarter, department_id, user_id, progress) VALUES (?, ?, ?, ?, ?, 0)',
            [goalName, currentYear, currentQuarter, departmentId, userId ?? null]
          );
          // 创建初始模版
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
      }
    }

    const goalId = deptGoal?.id;

    // 3. 获取项目列表
    // 注意: 未来季度不自动创建模版, 如果该季度目标存在但没有项目, 返回空数组 (显示空白)
    let projects: Project[] = [];
    if (goalId) {
      if (goalIdParam) {
        // 指定了 goal_id 时, 直接按 quarterly_goal_id 查询 (goal 本身已确定范围, 不再用 user_id 过滤, 避免部门/个人目标 projects 不匹配)
        projects = await query<Project>(
          'SELECT * FROM projects WHERE quarterly_goal_id = ? ORDER BY sort_order, id',
          [goalId]
        );
      } else if (userId) {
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
      // 只有当前季度或过去季度才自动创建模版 (未来季度显示空白)
      // skip_template=true 时跳过模版创建 (用于切换季度目标, 避免覆盖原有数据)
      if (projects.length === 0 && !skipTemplate) {
        const goalYear = deptGoal?.goal_year || currentYear;
        const goalQuarter = deptGoal?.quarter || currentQuarter;
        const isFuture = goalYear > currentYear ||
          (goalYear === currentYear && Number(goalQuarter.replace('Q', '')) > Number(currentQuarter.replace('Q', '')));

        if (!isFuture) {
          // 当前或过去季度: 自动创建初始模版
          await createMindmapTemplate(goalId, departmentId, userId || null);
          // 重新获取项目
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
        // 未来季度: projects 保持空数组, 前端显示空白
      }
    }

    // 3. 获取所有维度
    const projectIds = projects.map((p) => p.id);
    let dimensions: Dimension[] = [];
    if (projectIds.length > 0) {
      const placeholders = projectIds.map(() => '?').join(',');
      dimensions = await query<Dimension>(
        `SELECT * FROM dimensions WHERE project_id IN (${placeholders}) ORDER BY project_id, sort_order, id`,
        projectIds
      );
    }

    // 4. 获取所有目标(维度下, 含子节点)
    const dimensionIds = dimensions.map((d) => d.id);
    let allGoals: Goal[] = [];
    let allQuestions: Question[] = [];
    if (dimensionIds.length > 0) {
      const placeholders = dimensionIds.map(() => '?').join(',');
      allGoals = await query<Goal>(
        `SELECT * FROM goals WHERE dimension_id IN (${placeholders}) ORDER BY sort_order, id`,
        dimensionIds
      );
      allQuestions = await query<Question>(
        `SELECT * FROM questions WHERE dimension_id IN (${placeholders}) ORDER BY sort_order, id`,
        dimensionIds
      );
    }

    // 递归构建节点树 (支持无限层级)
    const buildTree = <T extends { id: number; parent_id: number | null }>(
      nodes: T[]
    ): (T & { children: T[] })[] => {
      const nodeMap = new Map<number, T & { children: T[] }>();
      const roots: (T & { children: T[] })[] = [];
      // 第一遍: 创建所有节点
      nodes.forEach(n => {
        nodeMap.set(n.id, { ...n, children: [] });
      });
      // 第二遍: 建立父子关系
      nodes.forEach(n => {
        const node = nodeMap.get(n.id)!;
        if (n.parent_id === null || n.parent_id === undefined) {
          roots.push(node);
        } else {
          const parent = nodeMap.get(n.parent_id);
          if (parent) {
            parent.children.push(node);
          } else {
            // 父节点不存在, 当作根节点
            roots.push(node);
          }
        }
      });
      return roots;
    };

    // 5. 组装项目树结构 (递归构建 goals/questions 树)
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

    // 6. 获取组织树数据(部门+成员)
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

    // 7. 获取详情面板(对应季度目标)
    let detailPanel: DetailPanel | null = null;
    if (goalId) {
      detailPanel = await queryOne<DetailPanel>(
        'SELECT * FROM detail_panels WHERE target_type = ? AND target_id = ?',
        ['quarter', goalId]
      );
    }

    // 8. 获取评论
    let comments: Comment[] = [];
    if (goalId) {
      comments = await query<Comment>(
        `SELECT c.*, u.alias AS user_alias, u.avatar_url AS user_avatar
         FROM comments c
         LEFT JOIN users u ON c.user_id = u.id
         WHERE c.target_type = ? AND c.target_id = ?
         ORDER BY c.created_at`,
        ['mindmap', goalId]
      );
    }

    // 9. 获取当前部门信息
    const currentDept = await queryOne<Department>(
      'SELECT * FROM departments WHERE id = ?',
      [departmentId]
    );

    return NextResponse.json({
      success: true,
      data: {
        currentDepartment: currentDept,
        quarterlyGoals: goals,
        currentGoal: dynamicGoal,
        projects: projectsWithChildren,
        orgTree: {
          departments: departmentsWithMembers,
        },
        detailPanel,
        comments,
      },
    });
  } catch (err) {
    console.error('GET /api/mindmap error:', err);
    return NextResponse.json(
      { success: false, error: '获取脑图数据失败' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/mindmap - 新增节点(项目/维度/目标/问题)
 * body: { type, name, projectId?, dimensionId?, quarterlyGoalId?, departmentId? }
 * 权限: 需要登录且具有该脑图的编辑权限
 */
export async function POST(request: Request) {
  try {
    // 权限校验
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { type, name, projectId, parentId, quarterlyGoalId, departmentId } = body;
    let userId: number | undefined = body.userId;
    let dimensionId: number | undefined = body.dimensionId;

    // 部门负责人的个人脑图 = 部门脑图 (写入 user_id IS NULL)
    if (userId) {
      const u = await queryOne<{ is_dept_head: boolean }>('SELECT is_dept_head FROM users WHERE id = ?', [userId]);
      if (u?.is_dept_head) userId = undefined;
    }

    if (!name || !type) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 name/type' },
        { status: 400 }
      );
    }

    // 校验编辑权限 (userId 区分个人脑图 vs 部门脑图)
    // 对于 dimension/goal/question, 需先查询实际所属 project 的 department_id 和 user_id, 防止请求体伪造权限
    let authDeptId: number | undefined = departmentId;
    let authUserId: number | undefined = userId;
    if (type === 'dimension') {
      if (!projectId) {
        return NextResponse.json({ success: false, error: '缺少 projectId' }, { status: 400 });
      }
      const proj = await queryOne<{ department_id: number | null; user_id: number | null }>(
        'SELECT department_id, user_id FROM projects WHERE id = ?',
        [projectId]
      );
      authDeptId = proj?.department_id ?? undefined;
      authUserId = proj?.user_id ?? undefined;
    } else if (type === 'goal' || type === 'question') {
      // 如果有 parentId, 说明是在已有节点下添加子节点, 需查询父节点的 dimension_id
      if (parentId) {
        const tableName = type === 'goal' ? 'goals' : 'questions';
        const parent = await queryOne<{ dimension_id: number; parent_id: number | null }>(
          `SELECT dimension_id, parent_id FROM ${tableName} WHERE id = ?`,
          [parentId]
        );
        if (!parent) {
          return NextResponse.json({ success: false, error: '父节点不存在' }, { status: 400 });
        }
        dimensionId = parent.dimension_id;
      }
      if (!dimensionId) {
        return NextResponse.json({ success: false, error: '缺少 dimensionId' }, { status: 400 });
      }
      const proj = await queryOne<{ department_id: number | null; user_id: number | null }>(
        'SELECT p.department_id, p.user_id FROM dimensions d JOIN projects p ON d.project_id = p.id WHERE d.id = ?',
        [dimensionId]
      );
      authDeptId = proj?.department_id ?? undefined;
      authUserId = proj?.user_id ?? undefined;
    }
    if (!canEditMindmap(currentUser, authDeptId || 1, authUserId)) {
      return NextResponse.json(
        { success: false, error: '无编辑权限' },
        { status: 403 }
      );
    }

    // 季度权限校验: 非老板/管理员不能编辑过去/未来季度的内容
    // 查询操作目标的季度信息
    let goalYear: number | undefined;
    let goalQuarter: string | undefined;
    if (quarterlyGoalId) {
      const goal = await queryOne<QuarterlyGoal>('SELECT goal_year, quarter FROM quarterly_goals WHERE id = ?', [quarterlyGoalId]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'dimension' && projectId) {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM projects p JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE p.id = ?', [projectId]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if ((type === 'goal' || type === 'question') && dimensionId) {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM dimensions d JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE d.id = ?', [dimensionId]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    }
    if (!canEditQuarter(currentUser, goalYear, goalQuarter)) {
      return NextResponse.json(
        { success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' },
        { status: 403 }
      );
    }

    let newId: number | null = null;

    if (type === 'project') {
      // 新增项目
      const fallbackGoal = userId
        ? await queryOne<QuarterlyGoal>(
            'SELECT id FROM quarterly_goals WHERE department_id = ? AND user_id = ? ORDER BY id LIMIT 1',
            [departmentId || 1, userId]
          )
        : await queryOne<QuarterlyGoal>(
            'SELECT id FROM quarterly_goals WHERE (department_id = ? OR department_id IS NULL) AND user_id IS NULL ORDER BY id LIMIT 1',
            [departmentId || 1]
          );
      const goalId = quarterlyGoalId || fallbackGoal?.id;
      if (!goalId) {
        return NextResponse.json({ success: false, error: '未找到季度目标' }, { status: 400 });
      }
      const result = await query<{ id: number; sort_order: number }>(
        'SELECT COUNT(*) AS sort_order FROM projects WHERE quarterly_goal_id = ?',
        [goalId]
      );
      const sortOrder = result[0]?.sort_order || 0;
      const { insertId } = await executeInsert(
        'INSERT INTO projects (name, progress, color, quarterly_goal_id, department_id, user_id, sort_order) VALUES (?, 0, ?, ?, ?, ?, ?)',
        [name, '#2ec4b6', goalId, departmentId || null, userId ?? null, sortOrder]
      );
      newId = insertId || null;
    } else if (type === 'dimension') {
      // 新增维度
      if (!projectId) {
        return NextResponse.json({ success: false, error: '缺少 projectId' }, { status: 400 });
      }
      const result = await query<{ sort_order: number }>(
        'SELECT COUNT(*) AS sort_order FROM dimensions WHERE project_id = ?',
        [projectId]
      );
      const sortOrder = result[0]?.sort_order || 0;
      const { insertId } = await executeInsert(
        'INSERT INTO dimensions (name, project_id, sort_order) VALUES (?, ?, ?)',
        [name, projectId, sortOrder]
      );
      newId = insertId || null;
    } else if (type === 'goal') {
      // 新增目标节点 (支持在已有节点下添加子节点)
      if (!dimensionId) {
        return NextResponse.json({ success: false, error: '缺少 dimensionId' }, { status: 400 });
      }
      const result = await query<{ sort_order: number }>(
        'SELECT COUNT(*) AS sort_order FROM goals WHERE dimension_id = ? AND parent_id ' + (parentId ? '= ?' : 'IS NULL'),
        parentId ? [dimensionId, parentId] : [dimensionId]
      );
      const sortOrder = result[0]?.sort_order || 0;
      const { insertId } = await executeInsert(
        'INSERT INTO goals (dimension_id, parent_id, name, content, sort_order) VALUES (?, ?, ?, ?, ?)',
        [dimensionId, parentId || null, name, name, sortOrder]
      );
      newId = insertId || null;
    } else if (type === 'question') {
      // 新增核心问题节点 (支持在已有节点下添加子节点)
      if (!dimensionId) {
        return NextResponse.json({ success: false, error: '缺少 dimensionId' }, { status: 400 });
      }
      const result = await query<{ sort_order: number }>(
        'SELECT COUNT(*) AS sort_order FROM questions WHERE dimension_id = ? AND parent_id ' + (parentId ? '= ?' : 'IS NULL'),
        parentId ? [dimensionId, parentId] : [dimensionId]
      );
      const sortOrder = result[0]?.sort_order || 0;
      const { insertId } = await executeInsert(
        'INSERT INTO questions (dimension_id, parent_id, name, content, sort_order) VALUES (?, ?, ?, ?, ?)',
        [dimensionId, parentId || null, name, name, sortOrder]
      );
      newId = insertId || null;
    } else {
      return NextResponse.json(
        { success: false, error: '不支持的节点类型: ' + type },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, data: { id: newId } });
  } catch (err) {
    console.error('POST /api/mindmap error:', err);
    return NextResponse.json(
      { success: false, error: '新增节点失败' },
      { status: 500 }
    );
  }
}

/**
 * PUT /api/mindmap - 更新节点(名称/进度)
 * body: { type, id, name?, progress? }
 * 权限: 需要登录且具有该脑图的编辑权限
 */
export async function PUT(request: Request) {
  try {
    // 权限校验
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const body = await request.json();
    const { type, id, name, content, progress } = body;

    if (!type || !id) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 type/id' },
        { status: 400 }
      );
    }

    // 根据节点类型查询所属部门 + 实际 user_id, 然后校验权限
    // 注意: 不能使用请求体中的 userId, 否则普通成员可伪造 userId 越权编辑部门公共项目
    let deptId: number | undefined;
    let authUserId: number | undefined;
    if (type === 'project') {
      const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [id]);
      deptId = proj?.department_id || undefined;
      authUserId = proj?.user_id ?? undefined;
    } else if (type === 'dimension') {
      const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [id]);
      if (dim) {
        const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [dim.project_id]);
        deptId = proj?.department_id || undefined;
        authUserId = proj?.user_id ?? undefined;
      }
    } else if (type === 'goal' || type === 'question') {
      // 查询 goal/question 所属维度, 再查项目, 再查部门
      const dimIdRow = type === 'goal'
        ? await queryOne<{ dimension_id: number }>('SELECT dimension_id FROM goals WHERE id = ?', [id])
        : await queryOne<{ dimension_id: number }>('SELECT dimension_id FROM questions WHERE id = ?', [id]);
      if (dimIdRow) {
        const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [dimIdRow.dimension_id]);
        if (dim) {
          const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [dim.project_id]);
          deptId = proj?.department_id || undefined;
          authUserId = proj?.user_id ?? undefined;
        }
      }
    } else if (type === 'quarterly_goal') {
      const goal = await queryOne<QuarterlyGoal>('SELECT department_id, user_id FROM quarterly_goals WHERE id = ?', [id]);
      deptId = goal?.department_id || undefined;
      authUserId = goal?.user_id ?? undefined;
    }

    if (!canEditMindmap(currentUser, deptId || 1, authUserId)) {
      return NextResponse.json(
        { success: false, error: '无编辑权限' },
        { status: 403 }
      );
    }

    // 季度权限校验: 非老板/管理员不能编辑过去/未来季度的内容
    let goalYear: number | undefined;
    let goalQuarter: string | undefined;
    if (type === 'quarterly_goal') {
      const goal = await queryOne<QuarterlyGoal>('SELECT goal_year, quarter FROM quarterly_goals WHERE id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'project') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM projects p JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE p.id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'dimension') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM dimensions d JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE d.id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'goal' || type === 'question') {
      const tableName = type === 'goal' ? 'goals' : 'questions';
      const goal = await queryOne<QuarterlyGoal>(
        `SELECT q.goal_year, q.quarter FROM ${tableName} n JOIN dimensions d ON n.dimension_id = d.id JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE n.id = ?`,
        [id]
      );
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    }
    if (!canEditQuarter(currentUser, goalYear, goalQuarter)) {
      return NextResponse.json(
        { success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' },
        { status: 403 }
      );
    }

    if (type === 'project') {
      if (name !== undefined && progress !== undefined) {
        await query('UPDATE projects SET name = ?, progress = ? WHERE id = ?', [name, progress, id]);
      } else if (name !== undefined) {
        await query('UPDATE projects SET name = ? WHERE id = ?', [name, id]);
      } else if (progress !== undefined) {
        await query('UPDATE projects SET progress = ? WHERE id = ?', [progress, id]);
      }
    } else if (type === 'dimension') {
      if (name !== undefined) {
        await query('UPDATE dimensions SET name = ? WHERE id = ?', [name, id]);
      }
    } else if (type === 'goal') {
      if (name !== undefined) {
        await query('UPDATE goals SET name = ? WHERE id = ?', [name, id]);
      }
      if (content !== undefined) {
        await query('UPDATE goals SET content = ? WHERE id = ?', [content, id]);
      }
    } else if (type === 'question') {
      if (name !== undefined) {
        await query('UPDATE questions SET name = ? WHERE id = ?', [name, id]);
      }
      if (content !== undefined) {
        await query('UPDATE questions SET content = ? WHERE id = ?', [content, id]);
      }
    } else if (type === 'quarterly_goal') {
      if (progress !== undefined) {
        await query('UPDATE quarterly_goals SET progress = ? WHERE id = ?', [progress, id]);
      }
    } else {
      return NextResponse.json(
        { success: false, error: '不支持的节点类型: ' + type },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('PUT /api/mindmap error:', err);
    return NextResponse.json(
      { success: false, error: '更新节点失败' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/mindmap - 删除节点
 * 查询参数: type, id
 * 权限: 需要登录且具有该脑图的编辑权限
 */
export async function DELETE(request: Request) {
  try {
    // 权限校验
    const currentUser = await getCurrentUserFromRequest(request);
    if (!currentUser) {
      return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const id = Number(searchParams.get('id'));

    if (!type || !id) {
      return NextResponse.json(
        { success: false, error: '缺少必要参数 type/id' },
        { status: 400 }
      );
    }

    // 根据节点类型查询所属部门 + 实际 user_id, 然后校验权限
    // 注意: 不能使用查询参数中的 userId, 否则普通成员可伪造 userId 越权删除部门公共项目
    let deptId: number | undefined;
    let authUserId: number | undefined;
    if (type === 'project') {
      const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [id]);
      deptId = proj?.department_id || undefined;
      authUserId = proj?.user_id ?? undefined;
    } else if (type === 'dimension') {
      const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [id]);
      if (dim) {
        const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [dim.project_id]);
        deptId = proj?.department_id || undefined;
        authUserId = proj?.user_id ?? undefined;
      }
    } else if (type === 'goal' || type === 'question') {
      const dimIdRow = type === 'goal'
        ? await queryOne<{ dimension_id: number }>('SELECT dimension_id FROM goals WHERE id = ?', [id])
        : await queryOne<{ dimension_id: number }>('SELECT dimension_id FROM questions WHERE id = ?', [id]);
      if (dimIdRow) {
        const dim = await queryOne<Dimension>('SELECT project_id FROM dimensions WHERE id = ?', [dimIdRow.dimension_id]);
        if (dim) {
          const proj = await queryOne<Project>('SELECT department_id, user_id FROM projects WHERE id = ?', [dim.project_id]);
          deptId = proj?.department_id || undefined;
          authUserId = proj?.user_id ?? undefined;
        }
      }
    } else if (type === 'quarterly_goal') {
      const goal = await queryOne<QuarterlyGoal>('SELECT department_id, user_id FROM quarterly_goals WHERE id = ?', [id]);
      deptId = goal?.department_id || undefined;
      authUserId = goal?.user_id ?? undefined;
    }

    if (!canEditMindmap(currentUser, deptId || 1, authUserId)) {
      return NextResponse.json(
        { success: false, error: '无编辑权限' },
        { status: 403 }
      );
    }

    // 季度权限校验: 非老板/管理员不能编辑过去/未来季度的内容
    let goalYear: number | undefined;
    let goalQuarter: string | undefined;
    if (type === 'quarterly_goal') {
      const goal = await queryOne<QuarterlyGoal>('SELECT goal_year, quarter FROM quarterly_goals WHERE id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'project') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM projects p JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE p.id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'dimension') {
      const goal = await queryOne<QuarterlyGoal>('SELECT q.goal_year, q.quarter FROM dimensions d JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE d.id = ?', [id]);
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    } else if (type === 'goal' || type === 'question') {
      const tableName = type === 'goal' ? 'goals' : 'questions';
      const goal = await queryOne<QuarterlyGoal>(
        `SELECT q.goal_year, q.quarter FROM ${tableName} n JOIN dimensions d ON n.dimension_id = d.id JOIN projects p ON d.project_id = p.id JOIN quarterly_goals q ON p.quarterly_goal_id = q.id WHERE n.id = ?`,
        [id]
      );
      goalYear = goal?.goal_year;
      goalQuarter = goal?.quarter;
    }
    if (!canEditQuarter(currentUser, goalYear, goalQuarter)) {
      return NextResponse.json(
        { success: false, error: '过去/未来季度不可编辑, 仅当前季度可编辑' },
        { status: 403 }
      );
    }

    if (type === 'project') {
      await query('DELETE FROM projects WHERE id = ?', [id]);
    } else if (type === 'dimension') {
      await query('DELETE FROM dimensions WHERE id = ?', [id]);
    } else if (type === 'goal') {
      await query('DELETE FROM goals WHERE id = ?', [id]);
    } else if (type === 'question') {
      await query('DELETE FROM questions WHERE id = ?', [id]);
    } else {
      return NextResponse.json(
        { success: false, error: '不支持的节点类型: ' + type },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('DELETE /api/mindmap error:', err);
    return NextResponse.json(
      { success: false, error: '删除节点失败' },
      { status: 500 }
    );
  }
}
