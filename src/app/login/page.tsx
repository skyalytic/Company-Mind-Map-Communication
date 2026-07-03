'use client';

export const dynamic = 'force-dynamic';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';

function Logo({ className = '' }: { className?: string }) {
  return (
    <svg
      width="28"
      height="26"
      viewBox="0 0 20 18"
      fill="none"
      className={className}
    >
      <rect x="0.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11.5" y="0.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="0.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11.5" y="10.5" width="8" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

function FeatureItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode;
  title: string;
  desc: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/60 text-[#5b8bfa] shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-[15px] font-medium text-[#454f5a]">{title}</p>
        <p className="mt-0.5 text-[13px] text-[#909399]">{desc}</p>
      </div>
    </div>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/mindmap';

  const [account, setAccount] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetch('/api/auth/me')
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          const user = json.data;
          if (user.must_change_password) {
            router.replace('/change-password');
          } else {
            router.replace(redirectPath);
          }
        }
      })
      .catch(() => {
        // 未登录，留在登录页
      });
  }, [router, redirectPath]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account.trim() || !password) {
      setError('请输入账号和密码');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ account: account.trim(), password }),
      });
      const json = await res.json();
      if (json.success) {
        const user = json.data;
        if (user.must_change_password) {
          router.replace('/change-password');
        } else {
          router.replace(redirectPath);
        }
      } else {
        setError(json.error || '登录失败');
      }
    } catch (err) {
      setError('网络错误，请稍后重试');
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
        <Logo className="text-[#5b8bfa]" />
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
              <Logo className="text-[#5b8bfa]" />
              <span className="text-xl font-semibold text-[#454f5a]">公司管理平台</span>
            </div>
            <p className="text-sm text-[#909399]">高效管理，赋能企业增长</p>
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-[#454f5a]">账号</label>
              <input
                type="text"
                value={account}
                onChange={e => setAccount(e.target.value)}
                placeholder="手机号或花名"
                className="h-11 w-full rounded-lg border border-[#dcdfe6] bg-white px-4 text-sm text-[#454f5a] placeholder:text-[#c0c4cc] focus:border-[#5b8bfa] focus:outline-none focus:ring-2 focus:ring-[#5b8bfa]/10"
                autoFocus
              />
            </div>

            <div className="mb-5">
              <label className="mb-2 block text-sm font-medium text-[#454f5a]">密码</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="h-11 w-full rounded-lg border border-[#dcdfe6] bg-white px-4 pr-10 text-sm text-[#454f5a] placeholder:text-[#c0c4cc] focus:border-[#5b8bfa] focus:outline-none focus:ring-2 focus:ring-[#5b8bfa]/10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(v => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#c0c4cc] hover:text-[#909399]"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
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
              {submitting ? '登录中...' : '登录'}
            </button>
          </form>

          {/* 提示 */}
          <div className="mt-6 rounded-lg bg-[#f5f7fa] px-6 py-4 text-xs leading-relaxed text-[#909399]">
            <p className="mb-1.5 font-medium text-[#606266]">提示：</p>
            <p>本系统为内部系统，无注册功能。</p>
            <p className="mt-1">新员工账号由人事部门创建，初始密码为 <span className="font-mono font-medium text-[#5b8bfa]">123456</span></p>
            <p className="mt-1">首次登录需强制修改密码，可使用手机号或花名登录</p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#f4f5f8]">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-2 border-[#5b8bfa] border-t-transparent" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
