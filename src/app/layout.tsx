import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: '公司管理平台',
  description: '公司管理平台 - 脑图、消息、个人中心',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
