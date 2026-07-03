import { redirect } from 'next/navigation';

/**
 * 动态路由: /profile/[userId]
 * 已登录系统后, 只能查看自己的资料, 重定向到 /profile
 */
export default async function ProfileUserPage({
  params,
}: {
  params: Promise<{ userId: string }>;
}) {
  await params; // 消费 params
  redirect('/profile');
}
