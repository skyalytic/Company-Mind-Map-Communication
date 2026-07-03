/**
 * 权限工具函数 - 前后端通用
 */
import type { User } from '@/lib/types';

/**
 * 判断用户是否可以编辑指定脑图
 *
 * 权限规则:
 * - boss: 能改全公司所有人的脑图
 * - is_admin (管理员): 能改全部人的(管理员有最高权限)
 * - dept_head / hr_head (部门负责人): 只能改自己部门的季度目标和自己部门成员的脑图
 * - member (成员): 只能改自己的脑图
 *
 * @param currentUser 当前登录用户
 * @param deptId 当前查看的部门ID
 * @param userId 当前查看的用户ID(查看个人脑图时), 未传则表示查看部门脑图
 */
export function canEditMindmap(
  currentUser: User | null,
  deptId?: number,
  userId?: number
): boolean {
  if (!currentUser) return false;

  // 1. boss、admin 始终可以编辑
  if (currentUser.position === 'boss' || currentUser.is_admin) {
    return true;
  }

  // 2. 部门负责人 (dept_head / hr_head): 只能编辑自己部门的脑图, 以及自己部门成员的个人脑图
  if (currentUser.position === 'dept_head' || currentUser.position === 'hr_head' || currentUser.is_dept_head) {
    // 查看个人脑图: 该用户必须是自己部门的成员
    if (userId !== undefined) {
      // 自己的脑图当然可以编辑
      if (userId === currentUser.id) return true;
      // 其他成员: 需要查询该用户是否属于自己部门
      // 由于这里没有数据库访问, 通过 deptId 判断
      // 当查看个人脑图时, deptId 是该用户所属部门
      return deptId !== undefined && deptId === currentUser.department_id;
    }
    // 查看部门脑图: 必须是自己部门
    return deptId !== undefined && deptId === currentUser.department_id;
  }

  // 3. 普通成员: 只能编辑自己的脑图
  if (userId !== undefined) {
    return userId === currentUser.id;
  }

  // 普通成员查看部门脑图: 不能编辑(只能查看)
  return false;
}

/**
 * 判断用户是否可以管理部门(增删改部门, 指定负责人)
 * 权限: 只有 hr_head/boss/admin
 */
export function canManageDepartments(user: User | null): boolean {
  if (!user) return false;
  return user.position === 'hr_head' || user.position === 'boss' || user.is_admin;
}

/**
 * 判断用户是否可以编辑指定季度的内容
 * 过去和未来的季度只有老板/管理员可以编辑, 当前季度按正常权限
 *
 * @param user 当前登录用户
 * @param goalYear 季度目标的年份
 * @param goalQuarter 季度 (Q1/Q2/Q3/Q4)
 */
export function canEditQuarter(
  user: User | null,
  goalYear?: number,
  goalQuarter?: string
): boolean {
  if (!user) return false;
  // 老板/管理员可以编辑任何季度
  if (user.position === 'boss' || user.is_admin) return true;
  // 没有季度信息, 允许 (向后兼容, 由 canEditMindmap 进一步校验)
  if (!goalYear || !goalQuarter) return true;
  // 计算当前季度
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentQuarter = `Q${Math.ceil((now.getMonth() + 1) / 3)}`;
  // 非老板/管理员只能编辑当前季度
  return goalYear === currentYear && goalQuarter === currentQuarter;
}

/**
 * 判断用户是否可以管理人员(增删改用户)
 * 权限: hr_head/boss/admin 可以增删改
 *       hr 只能新增，不能编辑删除
 */
export function canManageUsers(user: User | null): { canAdd: boolean; canEdit: boolean; canDelete: boolean } {
  if (!user) return { canAdd: false, canEdit: false, canDelete: false };

  // hr_head/boss/admin 拥有完整权限
  if (user.position === 'hr_head' || user.position === 'boss' || user.is_admin) {
    return { canAdd: true, canEdit: true, canDelete: true };
  }

  // hr 只能新增
  if (user.position === 'hr') {
    return { canAdd: true, canEdit: false, canDelete: false };
  }

  return { canAdd: false, canEdit: false, canDelete: false };
}
