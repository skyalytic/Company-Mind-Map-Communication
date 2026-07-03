import { getCurrentUserFromHeaders } from '@/lib/session';
import { redirect } from 'next/navigation';
import { queryOne } from '@/lib/db';

/**
 * 动态路由: /mindmap/[deptId]
 * 取消部门脑图入口: 重定向到部门负责人的个人脑图
 * (部门负责人的个人脑图 = 部门脑图, 后端 is_dept_head 判断自动显示部门级数据)
 */
export default async function MindmapDeptPage({
  params,
}: {
  params: Promise<{ deptId: string }>;
}) {
  const user = await getCurrentUserFromHeaders();
  if (!user) redirect('/login');
  if (user.must_change_password) redirect('/change-password');

  const { deptId } = await params;
  const id = Number(deptId);

  // 查找该部门的负责人
  const head = await queryOne<{ id: number }>(
    'SELECT id FROM users WHERE department_id = ? AND is_dept_head = TRUE ORDER BY id LIMIT 1',
    [id]
  );
  if (head) {
    redirect(`/mindmap/user/${head.id}`);
  }
  // 无负责人, 回退到当前用户的个人脑图
  redirect(`/mindmap/user/${user.id}`);
}
