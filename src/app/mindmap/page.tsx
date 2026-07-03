import { getCurrentUserFromHeaders } from '@/lib/session';
import { redirect } from 'next/navigation';

/**
 * 脑图首页 - 重定向到当前用户的个人脑图
 * 部门负责人的个人脑图会自动显示部门级数据 (后端 is_dept_head 判断)
 */
export default async function Mindmap() {
  const user = await getCurrentUserFromHeaders();
  if (!user) {
    redirect('/login');
  }
  if (user.must_change_password) {
    redirect('/change-password');
  }
  redirect(`/mindmap/user/${user.id}`);
}
