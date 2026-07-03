import MessagesPage from './MessagesPage';
import { getMessages } from '@/lib/queries';
import { getCurrentUserFromHeaders } from '@/lib/session';
import { redirect } from 'next/navigation';

/**
 * 消息页面 - 服务端组件
 */
export default async function InboxPage() {
  const user = await getCurrentUserFromHeaders();
  if (!user) {
    redirect('/login');
  }
  if (user.must_change_password) {
    redirect('/change-password');
  }

  const initialMessages = await getMessages(undefined, user.id);
  return <MessagesPage initialMessages={initialMessages} />;
}
