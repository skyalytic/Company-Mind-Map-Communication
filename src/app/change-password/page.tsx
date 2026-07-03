'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ChangePasswordPage() {
  const router = useRouter();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [userName, setUserName] = useState('');

  // 获取当前用户信息
  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          setUserName(json.data.alias);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!newPassword || !confirmPassword) {
      setError('请填写所有字段');
      return;
    }
    if (newPassword.length < 6) {
      setError('新密码至少 6 位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          new_password: newPassword,
        }),
      });
      const json = await res.json();
      if (json.success) {
        router.replace('/mindmap');
      } else {
        setError(json.error || '修改密码失败');
      }
    } catch (err) {
      setError('网络错误, 请稍后重试');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-[#eef4ff] via-[#f7faff] to-[#e8f0ff]"
      style={{
        backgroundImage: 'url(/login-bg.png), linear-gradient(135deg, #eef4ff 0%, #f7faff 50%, #e8f0ff 100%)',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
      }}
    >
      {/* 左侧品牌区域 */}
      <div className="absolute left-10 top-10 flex items-center gap-2.5 xl:left-16 xl:top-12">
        <svg width="28" height="26" viewBox="0 0 20 18" fill="none" className="text-[#5b8bfa]">
          <rect x="0.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <rect x="11.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <rect x="0.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
          <rect x="11.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
        </svg>
        <div>
          <h1 className="text-lg font-semibold tracking-wide text-[#454f5a]">公司管理平台</h1>
          <p className="text-xs text-[#909399]">高效管理，赋能企业增长</p>
        </div>
      </div>

      {/* 登录卡片 */}
      <div className="flex min-h-screen items-center justify-center px-4">
        <div className="w-full max-w-[420px] rounded-2xl bg-white/95 p-8 shadow-[0_8px_40px_-12px_rgba(91,139,250,0.18)] backdrop-blur-sm sm:p-10">
          {/* 卡片头部 */}
          <div className="mb-8 text-center">
            <div className="mb-3 flex items-center justify-center gap-2.5">
              <svg width="28" height="26" viewBox="0 0 20 18" fill="none" className="text-[#5b8bfa]">
                <rect x="0.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <rect x="11.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <rect x="0.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
                <rect x="11.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
              </svg>
              <span className="text-xl font-semibold text-[#454f5a]">公司管理平台</span>
            </div>
            <p className="text-sm text-[#909399]">
              {userName ? `欢迎，${userName}。请设置新密码` : '首次登录，请设置新密码'}
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-[#454f5a]">新密码</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="至少 6 位"
                className="h-11 w-full rounded-lg border border-[#dcdfe6] bg-white px-4 text-sm text-[#454f5a] placeholder:text-[#c0c4cc] focus:border-[#5b8bfa] focus:outline-none focus:ring-2 focus:ring-[#5b8bfa]/10"
                autoFocus
              />
            </div>
            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-[#454f5a]">确认新密码</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="请再次输入新密码"
                className="h-11 w-full rounded-lg border border-[#dcdfe6] bg-white px-4 text-sm text-[#454f5a] placeholder:text-[#c0c4cc] focus:border-[#5b8bfa] focus:outline-none focus:ring-2 focus:ring-[#5b8bfa]/10"
              />
            </div>

            {error && (
              <div className="mb-4 rounded-md border border-[#ffcccc] bg-[#fff0f0] px-3 py-2 text-xs text-[#f5322e]">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="h-11 w-full rounded-lg bg-[#5b8bfa] text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#4a7aea] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? '提交中...' : '设置密码并进入系统'}
            </button>
          </form>

          {/* 安全提示 */}
          <div className="mt-6 rounded-lg bg-[#f5f7fa] px-6 py-4 text-xs leading-relaxed text-[#909399]">
            <p className="mb-1.5 font-medium text-[#606266]">安全提示</p>
            <p>设置密码后将自动进入系统，之后可随时在「个人主页」中修改密码。</p>
          </div>
        </div>
      </div>
    </div>
  );
}
