import UsersClient from './UsersClient';
import { getCurrentUserFromHeaders } from '@/lib/session';
import { redirect } from 'next/navigation';
import { canManageUsers } from '@/lib/permissions';
import { query } from '@/lib/db';
import type { User, Department } from '@/lib/types';

export default async function UsersPage() {
  const user = await getCurrentUserFromHeaders();
  if (!user) redirect('/login');
  if (user.must_change_password) redirect('/change-password');

  const perms = canManageUsers(user);
  if (!perms.canAdd && !perms.canEdit && !perms.canDelete) {
    redirect('/profile');
  }

  const [users, departments] = await Promise.all([
    query<User>(`SELECT u.id, u.alias, u.phone, u.position, u.department_id, u.avatar_url, u.is_dept_head, u.is_admin, u.must_change_password, u.created_at, u.updated_at, d.name AS department_name FROM users u LEFT JOIN departments d ON u.department_id = d.id ORDER BY u.id`, []),
    query<Department>('SELECT * FROM departments ORDER BY sort_order, id', []),
  ]);

  return <UsersClient initialUsers={users} initialDepartments={departments} currentUser={user} permissions={perms} />;
}
