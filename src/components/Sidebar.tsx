'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, useEffect } from 'react';

const navItems = [
  {
    href: '/mindmap',
    label: '脑图',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.6" fill="none"/>
        <circle cx="10" cy="10" r="5" stroke="currentColor" strokeWidth="1.6" fill="none"/>
        <circle cx="10" cy="10" r="2" fill="currentColor"/>
      </svg>
    ),
  },
  {
    href: '/inbox',
    label: '消息',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M2 3H18V14H10L5 18V14H2V3Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round"/>
        <line x1="6" y1="7" x2="14" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
        <line x1="6" y1="10.5" x2="11" y2="10.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
  {
    href: '/profile',
    label: '个人主页',
    icon: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
        <circle cx="10" cy="7" r="4" stroke="currentColor" strokeWidth="1.5"/>
        <path d="M3 18C3 14.134 6.134 11 10 11C13.866 11 17 14.134 17 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const [unreadCount, setUnreadCount] = useState(0);

  // 获取未读消息数
  const fetchUnread = async () => {
    try {
      const meRes = await fetch('/api/auth/me');
      const meJson = await meRes.json();
      if (!meJson.success || !meJson.data?.id) return;
      const msgRes = await fetch(`/api/messages?category=unread&user_id=${meJson.data.id}`);
      const msgJson = await msgRes.json();
      if (msgJson.success && Array.isArray(msgJson.data)) {
        setUnreadCount(msgJson.data.length);
      }
    } catch {
      // 忽略错误
    }
  };

  useEffect(() => {
    fetchUnread();
    // 每 30 秒轮询一次未读消息
    const timer = setInterval(fetchUnread, 30000);
    return () => clearInterval(timer);
  }, []);

  // 进入消息页时清除角标
  useEffect(() => {
    if (pathname.startsWith('/inbox')) {
      setUnreadCount(0);
    }
  }, [pathname]);

  return (
    <aside className="w-[72px] h-screen bg-[#454f5a] flex flex-col items-center shrink-0">
      {/* Logo */}
      <div className="flex items-center gap-1.5 pt-5 pb-1">
        <svg width="20" height="18" viewBox="0 0 20 18" fill="none" xmlns="http://www.w3.org/2000/svg">
          <rect x="0.5" y="0.5" width="8" height="7" rx="1" stroke="white" strokeWidth="1.2"/>
          <rect x="11.5" y="0.5" width="8" height="7" rx="1" stroke="white" strokeWidth="1.2"/>
          <rect x="0.5" y="10.5" width="8" height="7" rx="1" stroke="white" strokeWidth="1.2"/>
          <rect x="11.5" y="10.5" width="8" height="7" rx="1" stroke="white" strokeWidth="1.2"/>
        </svg>
        <span className="text-white text-sm font-medium">公司</span>
      </div>

      {/* Nav Items */}
      <nav className="flex flex-col items-center mt-10 gap-8">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const showBadge = item.href === '/inbox' && unreadCount > 0 && !isActive;
          return (
            <Link
              key={item.href}
              href={item.href}
              className="flex flex-col items-center gap-1.5 group relative"
            >
              <div
                className={`${
                  isActive ? 'text-white' : 'text-[#808080]'
                } group-hover:text-white transition-colors relative`}
              >
                {item.icon}
                {showBadge && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 bg-[#f5222d] text-white text-[10px] font-medium rounded-full flex items-center justify-center leading-none">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </div>
              <span
                className={`text-xs ${
                  isActive ? 'text-white' : 'text-[#808080]'
                } group-hover:text-white transition-colors`}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
