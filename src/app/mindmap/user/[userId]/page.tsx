import MindmapPage from '../../MindmapPage';
import { getMindmapData } from '@/lib/queries';
import { getCurrentUserFromHeaders } from '@/lib/session';
import { canEditMindmap } from '@/lib/permissions';
import { redirect } from 'next/navigation';
import { queryOne } from '@/lib/db';
import type { User } from '@/lib/types';

/**
 * 动态路由: /mindmap/user/[userId]
 * 显示指定成员的个人脑图（基于其所在部门数据）
 *
 * 查看权限: 所有人都有权限查看
 * 编辑权限: 由 canEditMindmap 控制
 */
export default async function UserMindmapPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  const currentUser = await getCurrentUserFromHeaders();
  if (!currentUser) redirect('/login');
  if (currentUser.must_change_password) redirect('/change-password');

  const { userId } = await params;
  const id = Number(userId);

  const user = await queryOne<User>(
    'SELECT id, alias, phone, position, department_id, avatar_url, is_dept_head, is_admin, must_change_password, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );

  if (!user) {
    redirect('/mindmap');
  }

  const deptId = user.department_id || 1;

  // 所有人都有权限查看，编辑权限由 canEditMindmap 控制
  const initialData = await getMindmapData(deptId, id);
  const canEdit = canEditMindmap(currentUser, deptId, id);
  return (
    <MindmapPage
      deptId={deptId}
      userId={id}
      userName={user.alias}
      userAvatar={user.avatar_url}
      currentUser={currentUser}
      canEdit={canEdit}
      initialData={initialData}
    />
  );
}
