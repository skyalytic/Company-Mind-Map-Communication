import { redirect } from 'next/navigation';
import { getCurrentUserFromHeaders } from '@/lib/session';

export default async function Home() {
  const user = await getCurrentUserFromHeaders();
  if (!user) {
    redirect('/login');
  }
  if (user.must_change_password) {
    redirect('/change-password');
  }
  redirect('/mindmap');
}
