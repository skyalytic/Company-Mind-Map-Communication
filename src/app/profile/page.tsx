import ProfileClient from './ProfileClient';
import { getProfile } from '@/lib/queries';
import { getCurrentUserFromHeaders } from '@/lib/session';
import { redirect } from 'next/navigation';

/**
 * 个人主页 - 服务端组件
 * 从 session 获取当前登录用户
 */
export default async function ProfilePage() {
  const user = await getCurrentUserFromHeaders();
  if (!user) {
    redirect('/login');
  }
  if (user.must_change_password) {
    redirect('/change-password');
  }

  const initialData = await getProfile(user.id);
  return <ProfileClient initialData={initialData || undefined} />;
}
