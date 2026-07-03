'use client';

import Sidebar from '@/components/Sidebar';
import Avatar from '@/components/Avatar';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { User, Department } from '@/lib/types';

// 部门图标列表 - 用于新建部门时的图标选择器
const DEPT_ICONS = [
  { key: 'code', svg: <><path d="M5 4L2 7L5 10" stroke="#2ec4b6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M11 4L14 7L11 10" stroke="#2ec4b6" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><line x1="9" y1="3" x2="7" y2="11" stroke="#2ec4b6" strokeWidth="1.5" strokeLinecap="round"/></> },
  { key: 'rocket', svg: <><path d="M9 1.5C11.5 2 13 4 13 7C13 9 12 10.5 10 11.5L9.5 13H6.5L6 11.5C4 10.5 3 9 3 7C3 4 4.5 2 7 1.5" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx="8" cy="6" r="1.3" fill="#2ec4b6"/></> },
  { key: 'people', svg: <><circle cx="5" cy="5" r="2" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><circle cx="11" cy="5" r="2" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><path d="M1.5 12C1.5 10 3 9 5 9C7 9 8.5 10 8.5 12" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M7.5 12C7.5 10 9 9 11 9C13 9 14.5 10 14.5 12" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round" fill="none"/></> },
  { key: 'chart', svg: <><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><rect x="3.5" y="8" width="2" height="3" fill="#2ec4b6"/><rect x="6.5" y="6" width="2" height="5" fill="#2ec4b6"/><rect x="9.5" y="4" width="2" height="7" fill="#2ec4b6"/></> },
  { key: 'edit', svg: <><path d="M9.5 2L12 4.5L5 11.5H2.5V9L9.5 2Z" stroke="#2ec4b6" strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M8 3.5L10.5 6" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round"/></> },
  { key: 'design', svg: <><circle cx="7" cy="7" r="5.5" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill="#2ec4b6"/></> },
  { key: 'money', svg: <><circle cx="7" cy="7" r="5.5" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><path d="M8.5 5C8.5 4 7.8 3.5 7 3.5C6.2 3.5 5.5 4 5.5 5C5.5 7 8.5 6 8.5 8C8.5 9 7.8 9.5 7 9.5C6.2 9.5 5.5 9 5.5 8" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round" fill="none"/></> },
  { key: 'sale', svg: <><path d="M3 5L7 1.5L11 5V12C11 12.5 10.5 13 10 13H4C3.5 13 3 12.5 3 12V5Z" stroke="#2ec4b6" strokeWidth="1.3" strokeLinejoin="round" fill="none"/><rect x="5.5" y="8" width="3" height="5" fill="#2ec4b6"/></> },
  { key: 'gear', svg: <><circle cx="7" cy="7" r="2.5" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><path d="M7 1V3M7 11V13M1 7H3M11 7H13M2.5 2.5L4 4M10 10L11.5 11.5M2.5 11.5L4 10M10 4L11.5 2.5" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round"/></> },
  { key: 'star', svg: <><path d="M7 1L8.5 5L13 5.5L9.5 8.5L10.5 13L7 10.5L3.5 13L4.5 8.5L1 5.5L5.5 5Z" stroke="#2ec4b6" strokeWidth="1.3" strokeLinejoin="round" fill="none"/></> },
  { key: 'shield', svg: <><path d="M7 1L2 3V7C2 10 4 12 7 13C10 12 12 10 12 7V3L7 1Z" stroke="#2ec4b6" strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M5 7L6.5 8.5L9 6" stroke="#2ec4b6" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></> },
  { key: 'heart', svg: <><path d="M7 12C7 12 1.5 8.5 1.5 5C1.5 3 3 1.5 5 1.5C6 1.5 7 2 7 3C7 2 8 1.5 9 1.5C11 1.5 12.5 3 12.5 5C12.5 8.5 7 12 7 12Z" stroke="#2ec4b6" strokeWidth="1.3" strokeLinejoin="round" fill="none"/></> },
  { key: 'default', svg: <><rect x="2" y="2" width="10" height="10" rx="2" stroke="#2ec4b6" strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill="#2ec4b6"/></> },
];

interface MenuItemDef {
  iconType: string;
  label: string;
}

interface ProfileData extends User {
  position_label: string;
  menuItems: MenuItemDef[];
}

function MenuIcon({ type }: { type: string }) {
  const iconMap: Record<string, React.ReactNode> = {
    avatar: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="10" cy="8" r="4" stroke="#5b8bfa" strokeWidth="1.5"/>
        <path d="M3 18C3 14.134 6.134 11 10 11C13.866 11 17 14.134 17 18" stroke="#5b8bfa" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    phone: (
      <svg width="18" height="20" viewBox="0 0 18 20" fill="none">
        <rect x="2" y="1" width="14" height="18" rx="3" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <line x1="6" y1="3" x2="12" y2="3" stroke="#5b8bfa" strokeWidth="1"/>
        <circle cx="9" cy="16" r="1.5" fill="#5b8bfa"/>
      </svg>
    ),
    password: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="3" y="9" width="14" height="9" rx="2" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <path d="M6 9V6C6 3.79 7.79 2 10 2C12.21 2 14 3.79 14 6V9" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <circle cx="10" cy="13.5" r="1.5" fill="#5b8bfa"/>
      </svg>
    ),
    users: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <circle cx="8" cy="7" r="3" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <path d="M2 18C2 14.134 4.686 11 8 11C11.314 11 14 14.134 14 18" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <circle cx="15" cy="7" r="2.5" stroke="#5b8bfa" strokeWidth="1.2" fill="none"/>
        <path d="M15 11C17.2 11 19 13.5 19 16" stroke="#5b8bfa" strokeWidth="1.2" fill="none"/>
      </svg>
    ),
    departments: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="2" y="2" width="6" height="6" rx="1" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <rect x="12" y="2" width="6" height="6" rx="1" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <rect x="2" y="12" width="6" height="6" rx="1" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <rect x="12" y="12" width="6" height="6" rx="1" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
      </svg>
    ),
    logout: (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
        <rect x="7" y="2" width="11" height="16" rx="2" stroke="#5b8bfa" strokeWidth="1.5" fill="none"/>
        <path d="M1 10H14" stroke="#5b8bfa" strokeWidth="1.5" strokeLinecap="round"/>
        <path d="M11 6L15 10L11 14" stroke="#5b8bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
  };
  return <>{iconMap[type] || null}</>;
}

function ArrowRight() {
  return (
    <svg width="8" height="14" viewBox="0 0 8 14" fill="none">
      <path d="M1 1L7 7L1 13" stroke="#c0c4cc" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}


export default function ProfileClient({
  initialData,
}: {
  initialData?: ProfileData;
}) {
  const router = useRouter();
  const [data, setData] = useState<ProfileData | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  // 当前打开的弹窗类型
  const [activeModal, setActiveModal] = useState<'avatar' | 'phone' | 'password' | 'logout' | 'alias' | 'departments' | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  // 从后端 API 获取用户资料(仅当无初始数据时)
  useEffect(() => {
    if (initialData) {
      setData(initialData);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    fetch('/api/profile')
      .then(res => res.json())
      .then(json => {
        if (!cancelled && json.success) {
          setData(json.data);
        }
      })
      .catch(err => console.error('Failed to fetch profile:', err))
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [initialData]);

  // 菜单项点击处理
  const handleMenuClick = (item: MenuItemDef) => {
    // 人员管理跳转到独立页面
    if (item.iconType === 'users') {
      router.push('/users');
      return;
    }
    setActiveModal(item.iconType as typeof activeModal);
  };

  // 资料更新成功后刷新本地数据
  const refreshProfile = async () => {
    try {
      const res = await fetch('/api/profile');
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (err) {
      console.error('刷新资料失败:', err);
    }
  };

  if (loading || !data) {
    return (
      <div className="h-screen flex">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block w-8 h-8 border-2 border-[#5b8bfa] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm text-[#999]">加载用户资料...</p>
          </div>
        </div>
      </div>
    );
  }

  const menuItems = data.menuItems;

  return (
    <div className="h-screen flex">
      <Sidebar />
      <div className="flex-1 h-screen flex flex-col bg-white overflow-auto min-w-0">
      {/* Top Header */}
      <header className="h-[52px] bg-white border-b border-[#e3e3e3] flex items-center px-6 shrink-0">
        <h1 className="text-lg font-semibold text-[#454f5a]">个人主页</h1>
      </header>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-[800px] mx-auto">
          {/* Profile Card */}
          <div className="bg-white rounded-lg border border-[#e3e3e3] overflow-hidden mb-5">
            <div className="flex">
              {/* Left info */}
              <div className="flex-1 p-6">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => setActiveModal('avatar')}
                    title="点击更换头像"
                  >
                    <Avatar
                      name={data.alias}
                      avatarUrl={data.avatar_url}
                      size={80}
                    />
                    <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-white">
                        <path d="M10 4L8.5 6H5C4.45 6 4 6.45 4 7V14C4 14.55 4.45 15 5 15H15C15.55 15 16 14.55 16 14V7C16 6.45 15.55 6 15 6H11.5L10 4Z" stroke="currentColor" strokeWidth="1.3" fill="none"/>
                        <circle cx="10" cy="10.5" r="2.5" stroke="currentColor" strokeWidth="1.3"/>
                      </svg>
                    </div>
                  </div>

                  {/* Info */}
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-xl font-semibold text-[#454f5a]">{data.alias}</h2>
                      {/* 职位标签 - 蓝框方框 */}
                      <span className="px-2 py-0.5 bg-[#edf4ff] text-[11px] text-[#5b8bfa] rounded">
                        {data.position_label}
                      </span>
                      {/* 铅笔图标: 点击修改花名 */}
                      <button
                        onClick={() => setActiveModal('alias')}
                        className="p-1 text-[#999] hover:text-[#5b8bfa] transition-colors"
                        title="修改花名"
                      >
                        <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                          <path d="M11.5 2.5L13.5 4.5L5 13H3V11L11.5 2.5Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round"/>
                          <path d="M10 4L12 6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/>
                        </svg>
                      </button>
                    </div>
                    <p className="text-sm text-[#606266] mt-1.5">部门：{data.department_name || '未分配'}</p>
                    <p className="text-sm text-[#606266] mt-1">手机：{data.phone}</p>
                  </div>
                </div>
              </div>

              {/* Right gradient decoration */}
              <div className="w-[200px] relative overflow-hidden">
                <div
                  className="absolute inset-0"
                  style={{
                    background: 'linear-gradient(135deg, #f5f7fa 0%, #cbe0ff 100%)',
                  }}
                />
                {/* Wave shape */}
                <svg className="absolute left-0 top-0 h-full" viewBox="0 0 40 200" preserveAspectRatio="none" style={{ width: '40px' }}>
                  <path d="M40 0 C20 40, 10 80, 30 120 C50 160, 20 180, 40 200 L0 200 L0 0 Z" fill="white"/>
                </svg>
              </div>
            </div>
          </div>

          {/* Menu Card */}
          <div className="bg-white rounded-lg border border-[#e3e3e3] overflow-hidden">
            {menuItems.map((item, index) => (
              <div key={item.label}>
                <div
                  onClick={() => handleMenuClick(item)}
                  className="flex items-center gap-3 px-5 py-4 hover:bg-[#fafbfc] cursor-pointer transition-colors"
                >
                  {/* Icon with circular background */}
                  <div className="w-10 h-10 rounded-full bg-[#edf4ff] flex items-center justify-center shrink-0">
                    <MenuIcon type={item.iconType} />
                  </div>
                  {/* Label */}
                  <span className="flex-1 text-sm text-[#454f5a]">{item.label}</span>
                  {/* Arrow */}
                  <ArrowRight />
                </div>
                {index < menuItems.length - 1 && (
                  <div className="h-px bg-[#e4e7ed] ml-[68px]" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>

      {/* 弹窗: 修改头像 */}
      {activeModal === 'avatar' && (
        <EditAvatarModal
          currentAvatar={data.avatar_url}
          onClose={() => setActiveModal(null)}
          onSuccess={async () => {
            await refreshProfile();
            setActiveModal(null);
          }}
        />
      )}

      {/* 弹窗: 修改手机号 */}
      {activeModal === 'phone' && (
        <EditPhoneModal
          currentPhone={data.phone}
          onClose={() => setActiveModal(null)}
          onSuccess={async () => {
            await refreshProfile();
            setActiveModal(null);
          }}
        />
      )}

      {/* 弹窗: 修改密码 */}
      {activeModal === 'password' && (
        <EditPasswordModal
          onClose={() => setActiveModal(null)}
          onSuccess={() => setActiveModal(null)}
        />
      )}

      {/* 弹窗: 部门管理 */}
      {activeModal === 'departments' && (
        <DepartmentManagementModal
          onClose={() => setActiveModal(null)}
        />
      )}

      {/* 弹窗: 修改花名 */}
      {activeModal === 'alias' && (
        <EditAliasModal
          currentAlias={data.alias}
          onClose={() => setActiveModal(null)}
          onSuccess={async () => {
            await refreshProfile();
            setActiveModal(null);
          }}
        />
      )}

      {/* 弹窗: 退出登录确认 */}
      {activeModal === 'logout' && (
        <ConfirmModal
          title="退出登录"
          message="确定要退出登录吗？"
          confirmText={loggingOut ? '退出中...' : '退出'}
          onClose={() => setActiveModal(null)}
          onConfirm={async () => {
            setLoggingOut(true);
            try {
              await fetch('/api/auth/logout', { method: 'POST' });
              router.replace('/login');
            } catch (err) {
              console.error('退出登录失败:', err);
              setLoggingOut(false);
            }
          }}
        />
      )}
    </div>
  );
}

// ============ 修改头像弹窗 ============
function EditAvatarModal({
  currentAvatar,
  onClose,
  onSuccess,
}: {
  currentAvatar: string | null;
  onClose: () => void;
  onSuccess: (avatarUrl: string) => void;
}) {
  const [preview, setPreview] = useState(currentAvatar || '');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;

    // 验证文件类型
    if (!f.type.startsWith('image/')) {
      setError('只能上传图片文件');
      return;
    }

    // 验证文件大小 (最大 2MB)
    if (f.size > 2 * 1024 * 1024) {
      setError('图片大小不能超过 2MB');
      return;
    }

    setFile(f);
    setError('');

    // 预览
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreview(e.target?.result as string);
    };
    reader.readAsDataURL(f);
  };

  const handleSave = async () => {
    if (!file) {
      setError('请选择图片文件');
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('avatar', file);

      const res = await fetch('/api/profile/avatar', {
        method: 'POST',
        body: formData,
      });
      const json = await res.json();
      if (json.success) {
        onSuccess(json.data.avatar_url);
      } else {
        setError(json.error || '上传失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="修改头像" onClose={onClose}>
      <div className="flex items-center gap-4 mb-4">
        <div className="w-16 h-16 rounded-full bg-[#ccc] overflow-hidden flex items-center justify-center text-xl font-semibold text-white">
          {preview ? (
            <img src={preview} alt="预览" className="w-full h-full object-cover" />
          ) : (
            '头像'
          )}
        </div>
        <div className="flex-1">
          <label className="block mb-2">
            <span className="text-xs text-[#666]">选择本地图片</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="block w-full mt-1 text-xs text-[#666] file:mr-2 file:py-1 file:px-3 file:border-0 file:text-xs file:bg-[#5b8bfa] file:text-white file:rounded file:cursor-pointer"
            />
          </label>
          <p className="text-xs text-[#999]">支持 JPG、PNG 格式，最大 2MB</p>
        </div>
      </div>
      {error && <p className="text-xs text-[#f5322e] mb-3">{error}</p>}
      <ModalActions onClose={onClose} onConfirm={handleSave} confirming={submitting} confirmText="上传" />
    </ModalShell>
  );
}

// ============ 修改手机号弹窗 ============
function EditPhoneModal({
  currentPhone,
  onClose,
  onSuccess,
}: {
  currentPhone: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [phone, setPhone] = useState(currentPhone);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!phone.trim()) {
      setError('手机号不能为空');
      return;
    }
    if (!/^1\d{10}$/.test(phone.trim())) {
      setError('请输入正确的手机号格式');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone: phone.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        onSuccess();
      } else {
        setError(json.error || '保存失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="修改手机号" onClose={onClose}>
      <p className="text-xs text-[#999] mb-2">当前手机号: {currentPhone}</p>
      <input
        value={phone}
        onChange={e => setPhone(e.target.value)}
        placeholder="请输入新手机号"
        className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-4"
      />
      {error && <p className="text-xs text-[#f5322e] mb-3">{error}</p>}
      <ModalActions onClose={onClose} onConfirm={handleSave} confirming={submitting} confirmText="保存" />
    </ModalShell>
  );
}

// ============ 修改密码弹窗 ============
function EditPasswordModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!oldPassword || !newPassword || !confirmPassword) {
      setError('请填写所有字段');
      return;
    }
    if (newPassword.length < 6) {
      setError('新密码至少 6 位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      // 使用 /api/auth/change-password (会校验旧密码并清除 must_change_password)
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ old_password: oldPassword, new_password: newPassword }),
      });
      const json = await res.json();
      if (json.success) {
        onSuccess();
      } else {
        setError(json.error || '保存失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="修改密码" onClose={onClose}>
      <input
        type="password"
        value={oldPassword}
        onChange={e => setOldPassword(e.target.value)}
        placeholder="请输入旧密码"
        className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-3"
      />
      <input
        type="password"
        value={newPassword}
        onChange={e => setNewPassword(e.target.value)}
        placeholder="请输入新密码(至少6位)"
        className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-3"
      />
      <input
        type="password"
        value={confirmPassword}
        onChange={e => setConfirmPassword(e.target.value)}
        placeholder="请再次输入新密码"
        className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-4"
      />
      {error && <p className="text-xs text-[#f5322e] mb-3">{error}</p>}
      <ModalActions onClose={onClose} onConfirm={handleSave} confirming={submitting} confirmText="保存" />
    </ModalShell>
  );
}

// ============ 通用弹窗组件 ============
function ModalShell({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg p-5 w-[400px] shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-medium text-[#333] mb-4">{title}</h3>
        {children}
      </div>
    </div>
  );
}

function ModalActions({ onClose, onConfirm, confirming, confirmText }: { onClose: () => void; onConfirm: () => void; confirming: boolean; confirmText: string }) {
  return (
    <div className="flex justify-end gap-2">
      <button
        onClick={onClose}
        className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]"
        disabled={confirming}
      >
        取消
      </button>
      <button
        onClick={onConfirm}
        disabled={confirming}
        className="px-3 py-1.5 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea] disabled:opacity-50"
      >
        {confirming ? '处理中...' : confirmText}
      </button>
    </div>
  );
}

function ConfirmModal({ title, message, confirmText, onClose, onConfirm }: { title: string; message: string; confirmText: string; onClose: () => void; onConfirm: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg p-5 w-[360px] shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-medium text-[#333] mb-2">{title}</h3>
        <p className="text-sm text-[#666] mb-4">{message}</p>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]">取消</button>
          <button onClick={onConfirm} className="px-3 py-1.5 text-xs bg-[#f5322e] text-white rounded hover:bg-[#e0281f]">{confirmText}</button>
        </div>
      </div>
    </div>
  );
}

// ============ 修改花名弹窗 ============
function EditAliasModal({
  currentAlias,
  onClose,
  onSuccess,
}: {
  currentAlias: string;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const [alias, setAlias] = useState(currentAlias);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    if (!alias.trim()) {
      setError('花名不能为空');
      return;
    }
    if (alias.trim() === currentAlias) {
      setError('花名未变更');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alias: alias.trim() }),
      });
      const json = await res.json();
      if (json.success) {
        onSuccess();
      } else {
        setError(json.error || '保存失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ModalShell title="修改花名" onClose={onClose}>
      <p className="text-xs text-[#999] mb-2">当前花名: {currentAlias}</p>
      <input
        value={alias}
        onChange={e => setAlias(e.target.value)}
        placeholder="请输入新花名"
        className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-4"
      />
      {error && <p className="text-xs text-[#f5322e] mb-3">{error}</p>}
      <ModalActions onClose={onClose} onConfirm={handleSave} confirming={submitting} confirmText="保存" />
    </ModalShell>
  );
}

// ============ 部门管理弹窗 ============
interface DeptWithHead extends Omit<Department, 'members'> {
  head: { id: number; alias: string } | null;
  members: { id: number; alias: string; is_dept_head: boolean; position: string }[];
}

// 部门图标预览组件 - 根据部门名称匹配 SVG 图标，或解析 icon:xxx 格式
function DeptIconPreview({ name, color }: { name: string; color: string }) {
  const getIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('软件') || n.includes('开发') || n.includes('技术')) return 'code';
    if (n.includes('项目') || n.includes('产品')) return 'rocket';
    if (n.includes('人事') || n.includes('hr')) return 'people';
    if (n.includes('运营') || n.includes('市场')) return 'chart';
    if (n.includes('内容') || n.includes('编辑')) return 'edit';
    if (n.includes('设计')) return 'design';
    if (n.includes('财务')) return 'money';
    if (n.includes('销售')) return 'sale';
    return 'default';
  };

  // 如果 color 是 icon:xxx 格式，直接使用该图标（颜色固定为 #2ec4b6）
  if (color && color.startsWith('icon:')) {
    const iconKey = color.substring(5);
    const iconData = DEPT_ICONS.find(i => i.key === iconKey);
    if (iconData) {
      return (
        <svg width="16" height="16" viewBox="0 0 14 14" fill="none">
          {iconData.svg}
        </svg>
      );
    }
  }

  // 否则根据名称匹配，使用 color 值渲染
  const icon = getIcon(name);
  const paths: Record<string, React.ReactNode> = {
    code: (<><path d="M5 4L2 7L5 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M11 4L14 7L11 10" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><line x1="9" y1="3" x2="7" y2="11" stroke={color} strokeWidth="1.5" strokeLinecap="round"/></>),
    rocket: (<><path d="M9 1.5C11.5 2 13 4 13 7C13 9 12 10.5 10 11.5L9.5 13H6.5L6 11.5C4 10.5 3 9 3 7C3 4 4.5 2 7 1.5" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx="8" cy="6" r="1.3" fill={color}/><path d="M6 13L5 14M10 13L11 14" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></>),
    people: (<><circle cx="5" cy="5" r="2" stroke={color} strokeWidth="1.3" fill="none"/><circle cx="11" cy="5" r="2" stroke={color} strokeWidth="1.3" fill="none"/><path d="M1.5 12C1.5 10 3 9 5 9C7 9 8.5 10 8.5 12" stroke={color} strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M7.5 12C7.5 10 9 9 11 9C13 9 14.5 10 14.5 12" stroke={color} strokeWidth="1.3" strokeLinecap="round" fill="none"/></>),
    chart: (<><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke={color} strokeWidth="1.3" fill="none"/><rect x="3.5" y="8" width="2" height="3" fill={color}/><rect x="6.5" y="6" width="2" height="5" fill={color}/><rect x="9.5" y="4" width="2" height="7" fill={color}/></>),
    edit: (<><path d="M9.5 2L12 4.5L5 11.5H2.5V9L9.5 2Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M8 3.5L10.5 6" stroke={color} strokeWidth="1.3" strokeLinecap="round"/><line x1="2" y1="13" x2="12" y2="13" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></>),
    design: (<><circle cx="7" cy="7" r="5.5" stroke={color} strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill={color}/><circle cx="4" cy="4" r="0.8" fill={color}/><circle cx="10" cy="4" r="0.8" fill={color}/><circle cx="4" cy="10" r="0.8" fill={color}/><circle cx="10" cy="10" r="0.8" fill={color}/></>),
    money: (<><circle cx="7" cy="7" r="5.5" stroke={color} strokeWidth="1.3" fill="none"/><path d="M8.5 5C8.5 4 7.8 3.5 7 3.5C6.2 3.5 5.5 4 5.5 5C5.5 7 8.5 6 8.5 8C8.5 9 7.8 9.5 7 9.5C6.2 9.5 5.5 9 5.5 8" stroke={color} strokeWidth="1.3" strokeLinecap="round" fill="none"/><line x1="7" y1="2" x2="7" y2="3.5" stroke={color} strokeWidth="1.3" strokeLinecap="round"/><line x1="7" y1="9.5" x2="7" y2="11" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></>),
    sale: (<><path d="M3 5L7 1.5L11 5V12C11 12.5 10.5 13 10 13H4C3.5 13 3 12.5 3 12V5Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><rect x="5.5" y="8" width="3" height="5" fill={color}/></>),
    gear: (<><circle cx="7" cy="7" r="2.5" stroke={color} strokeWidth="1.3" fill="none"/><path d="M7 1V3M7 11V13M1 7H3M11 7H13M2.5 2.5L4 4M10 10L11.5 11.5M2.5 11.5L4 10M10 4L11.5 2.5" stroke={color} strokeWidth="1.3" strokeLinecap="round"/></>),
    star: (<><path d="M7 1L8.5 5L13 5.5L9.5 8.5L10.5 13L7 10.5L3.5 13L4.5 8.5L1 5.5L5.5 5Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/></>),
    shield: (<><path d="M7 1L2 3V7C2 10 4 12 7 13C10 12 12 10 12 7V3L7 1Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M5 7L6.5 8.5L9 6" stroke={color} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></>),
    heart: (<><path d="M7 12C7 12 1.5 8.5 1.5 5C1.5 3 3 1.5 5 1.5C6 1.5 7 2 7 3C7 2 8 1.5 9 1.5C11 1.5 12.5 3 12.5 5C12.5 8.5 7 12 7 12Z" stroke={color} strokeWidth="1.3" strokeLinejoin="round" fill="none"/></>),
    default: (<><rect x="2" y="2" width="10" height="10" rx="2" stroke={color} strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill={color}/></>),
  };
  return (
    <svg width="16" height="16" viewBox="0 0 14 14" fill="none">
      {paths[icon]}
    </svg>
  );
}

function DepartmentManagementModal({ onClose }: { onClose: () => void }) {
  const [departments, setDepartments] = useState<DeptWithHead[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newDeptName, setNewDeptName] = useState('');
  const [selectedIcon, setSelectedIcon] = useState('default');
  const [addingDept, setAddingDept] = useState(false);
  const [editingDeptId, setEditingDeptId] = useState<number | null>(null);
  const [editHeadId, setEditHeadId] = useState<number | ''>('');
  const [editName, setEditName] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DeptWithHead | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/departments');
      const json = await res.json();
      if (json.success) {
        setDepartments(json.data);
      }
    } catch (err) {
      console.error('加载部门列表失败:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAddDept = async () => {
    if (!newDeptName.trim()) {
      setError('部门名称不能为空');
      return;
    }
    setAddingDept(true);
    setError('');
    try {
      const res = await fetch('/api/departments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newDeptName.trim(), color: `icon:${selectedIcon}` }),
      });
      const json = await res.json();
      if (json.success) {
        setShowAddForm(false);
        setNewDeptName('');
        setSelectedIcon('default');
        await loadData();
      } else {
        setError(json.error || '新增失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setAddingDept(false);
    }
  };

  const handleDeleteDept = (dept: DeptWithHead) => {
    setDeleteTarget(dept);
  };

  const confirmDeleteDept = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/departments/${deleteTarget.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        await loadData();
      } else {
        alert(json.error || '删除失败');
      }
    } catch (err) {
      alert('网络错误');
    } finally {
      setDeleteTarget(null);
    }
  };

  const openEditHead = (dept: DeptWithHead) => {
    setEditingDeptId(dept.id);
    setEditName(dept.name);
    setEditHeadId(dept.head?.id || '');
    setError('');
  };

  const handleSaveEdit = async () => {
    if (!editingDeptId) return;
    if (!editName.trim()) {
      setError('部门名称不能为空');
      return;
    }
    setSavingEdit(true);
    setError('');
    try {
      const res = await fetch(`/api/departments/${editingDeptId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName.trim(),
          head_id: editHeadId === '' ? null : editHeadId,
        }),
      });
      const json = await res.json();
      if (json.success) {
        setEditingDeptId(null);
        setEditName('');
        setEditHeadId('');
        await loadData();
      } else {
        setError(json.error || '保存失败');
      }
    } catch (err) {
      setError('网络错误');
    } finally {
      setSavingEdit(false);
    }
  };

  const currentEditDept = editingDeptId ? departments.find(d => d.id === editingDeptId) : null;

  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div
        className="bg-white rounded-lg w-[720px] max-h-[80vh] flex flex-col shadow-xl"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-3 border-b border-[#e3e3e3]">
          <h3 className="text-base font-medium text-[#333]">部门管理</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowAddForm(true)}
              className="px-3 py-1 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea]"
            >
              + 新增部门
            </button>
            <button onClick={onClose} className="text-[#999] hover:text-[#333]">
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto">
          {loading ? (
            <div className="flex items-center justify-center py-10">
              <div className="inline-block w-6 h-6 border-2 border-[#5b8bfa] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[#f5f7fa] text-[#606266] text-xs">
                <tr>
                  <th className="px-4 py-2 text-left font-medium">ID</th>
                  <th className="px-4 py-2 text-left font-medium">部门名称</th>
                  <th className="px-4 py-2 text-left font-medium">负责人</th>
                  <th className="px-4 py-2 text-left font-medium">成员数</th>
                  <th className="px-4 py-2 text-left font-medium">操作</th>
                </tr>
              </thead>
              <tbody>
                {departments.map(d => (
                  <tr key={d.id} className="border-b border-[#f0f0f0] hover:bg-[#fafbfc]">
                    <td className="px-4 py-2 text-[#666]">{d.id}</td>
                    <td className="px-4 py-2 text-[#333]">
                      <span className="inline-flex items-center gap-2">
                        <DeptIconPreview name={d.name} color={d.color} />
                        {d.name}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-[#666]">{d.head?.alias || '未指定'}</td>
                    <td className="px-4 py-2 text-[#666]">{d.members?.length || 0}</td>
                    <td className="px-4 py-2">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditHead(d)}
                          className="text-xs text-[#2a82e4] hover:underline"
                        >
                          编辑/指定负责人
                        </button>
                        <button
                          onClick={() => handleDeleteDept(d)}
                          className="text-xs text-[#f5322e] hover:underline"
                        >
                          删除
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {departments.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-[#999]">暂无部门数据</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 新增部门表单 */}
      {showAddForm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]" onClick={() => setShowAddForm(false)}>
          <div className="bg-white rounded-lg p-5 w-[400px] shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-medium text-[#333] mb-4">新增部门</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#666]">部门名称</label>
                <input
                  value={newDeptName}
                  onChange={e => setNewDeptName(e.target.value)}
                  placeholder="请输入部门名称"
                  className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa]"
                />
              </div>
              <div>
                <label className="text-xs text-[#666]">部门图标</label>
                <div className="grid grid-cols-6 gap-2 mt-1">
                  {DEPT_ICONS.map(icon => (
                    <button
                      key={icon.key}
                      onClick={() => setSelectedIcon(icon.key)}
                      className={`flex items-center justify-center p-2 rounded border-2 transition-colors ${
                        selectedIcon === icon.key
                          ? 'border-[#5b8bfa] bg-[#edf4ff]'
                          : 'border-[#e3e3e3] hover:border-[#5b8bfa]'
                      }`}
                    >
                      <svg width="20" height="20" viewBox="0 0 14 14" fill="none">
                        {icon.svg}
                      </svg>
                    </button>
                  ))}
                </div>
              </div>
            </div>
            {error && <p className="text-xs text-[#f5322e] mt-3">{error}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]"
                disabled={addingDept}
              >
                取消
              </button>
              <button
                onClick={handleAddDept}
                disabled={addingDept}
                className="px-3 py-1.5 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea] disabled:opacity-50"
              >
                {addingDept ? '处理中...' : '新增'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 编辑部门/指定负责人表单 */}
      {editingDeptId && currentEditDept && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]" onClick={() => setEditingDeptId(null)}>
          <div className="bg-white rounded-lg p-5 w-[440px] shadow-xl" onClick={e => e.stopPropagation()}>
            <h3 className="text-base font-medium text-[#333] mb-4">编辑部门 - {currentEditDept.name}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-[#666]">部门名称</label>
                <input
                  value={editName}
                  onChange={e => setEditName(e.target.value)}
                  className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa]"
                />
              </div>
              <div>
                <label className="text-xs text-[#666]">部门负责人</label>
                <select
                  value={editHeadId}
                  onChange={e => setEditHeadId(e.target.value ? Number(e.target.value) : '')}
                  className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] bg-white"
                >
                  <option value="">未指定</option>
                  {currentEditDept.members?.map(m => (
                    <option key={m.id} value={m.id}>
                      {m.alias}{m.is_dept_head ? ' (现任负责人)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-[#999] mt-1">提示: 指定负责人后, 该成员的职位将自动设为「部门负责人」</p>
              </div>
            </div>
            {error && <p className="text-xs text-[#f5322e] mt-3">{error}</p>}
            <div className="flex justify-end gap-2 mt-4">
              <button
                onClick={() => setEditingDeptId(null)}
                className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]"
                disabled={savingEdit}
              >
                取消
              </button>
              <button
                onClick={handleSaveEdit}
                disabled={savingEdit}
                className="px-3 py-1.5 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea] disabled:opacity-50"
              >
                {savingEdit ? '处理中...' : '保存'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <ConfirmModal
          title="删除部门"
          message={`确定要删除部门「${deleteTarget.name}」吗？`}
          confirmText="确定删除"
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDeleteDept}
        />
      )}
    </div>
  );
}
