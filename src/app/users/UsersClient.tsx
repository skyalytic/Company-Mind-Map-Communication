'use client';

import Sidebar from '@/components/Sidebar';
import Avatar from '@/components/Avatar';
import { useState, useMemo } from 'react';
import type { User, Position, Department } from '@/lib/types';
import { POSITION_LABELS } from '@/lib/types';

const HR_POSITION_OPTIONS: Position[] = ['member', 'hr'];
const FULL_POSITION_OPTIONS: Position[] = ['member', 'hr', 'dept_head', 'hr_head', 'boss'];

interface Permissions {
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
}

function DeptIcon({ name, color = '#2ec4b6', size = 14 }: { name: string; color?: string; size?: number }) {
  const isIconFormat = color && color.startsWith('icon:');
  const iconKey = isIconFormat ? color.substring(5) : null;
  const renderColor = isIconFormat ? '#2ec4b6' : color;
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
  const icon = iconKey || getIcon(name);
  const s = size;
  const paths: Record<string, React.ReactNode> = {
    code: (<><path d="M5 4L2 7L5 10" stroke={renderColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><path d="M11 4L14 7L11 10" stroke={renderColor} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" fill="none"/><line x1="9" y1="3" x2="7" y2="11" stroke={renderColor} strokeWidth="1.5" strokeLinecap="round"/></>),
    rocket: (<><path d="M9 1.5C11.5 2 13 4 13 7C13 9 12 10.5 10 11.5L9.5 13H6.5L6 11.5C4 10.5 3 9 3 7C3 4 4.5 2 7 1.5" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/><circle cx="8" cy="6" r="1.3" fill={renderColor}/><path d="M6 13L5 14M10 13L11 14" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/></>),
    people: (<><circle cx="5" cy="5" r="2" stroke={renderColor} strokeWidth="1.3" fill="none"/><circle cx="11" cy="5" r="2" stroke={renderColor} strokeWidth="1.3" fill="none"/><path d="M1.5 12C1.5 10 3 9 5 9C7 9 8.5 10 8.5 12" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round" fill="none"/><path d="M7.5 12C7.5 10 9 9 11 9C13 9 14.5 10 14.5 12" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round" fill="none"/></>),
    chart: (<><rect x="1.5" y="1.5" width="11" height="11" rx="1.5" stroke={renderColor} strokeWidth="1.3" fill="none"/><rect x="3.5" y="8" width="2" height="3" fill={renderColor}/><rect x="6.5" y="6" width="2" height="5" fill={renderColor}/><rect x="9.5" y="4" width="2" height="7" fill={renderColor}/></>),
    edit: (<><path d="M9.5 2L12 4.5L5 11.5H2.5V9L9.5 2Z" stroke={renderColor} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M8 3.5L10.5 6" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/><line x1="2" y1="13" x2="12" y2="13" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/></>),
    design: (<><circle cx="7" cy="7" r="5.5" stroke={renderColor} strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill={renderColor}/><circle cx="4" cy="4" r="0.8" fill={renderColor}/><circle cx="10" cy="4" r="0.8" fill={renderColor}/><circle cx="4" cy="10" r="0.8" fill={renderColor}/><circle cx="10" cy="10" r="0.8" fill={renderColor}/></>),
    money: (<><circle cx="7" cy="7" r="5.5" stroke={renderColor} strokeWidth="1.3" fill="none"/><path d="M8.5 5C8.5 4 7.8 3.5 7 3.5C6.2 3.5 5.5 4 5.5 5C5.5 7 8.5 6 8.5 8C8.5 9 7.8 9.5 7 9.5C6.2 9.5 5.5 9 5.5 8" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round" fill="none"/><line x1="7" y1="2" x2="7" y2="3.5" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/><line x1="7" y1="9.5" x2="7" y2="11" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/></>),
    sale: (<><path d="M3 5L7 1.5L11 5V12C11 12.5 10.5 13 10 13H4C3.5 13 3 12.5 3 12V5Z" stroke={renderColor} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><rect x="5.5" y="8" width="3" height="5" fill={renderColor}/></>),
    default: (<><rect x="2" y="2" width="10" height="10" rx="2" stroke={renderColor} strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill={renderColor}/></>),
  };
  return (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      {paths[icon]}
    </svg>
  );
}

export default function UsersClient({
  initialUsers,
  initialDepartments,
  currentUser,
  permissions,
}: {
  initialUsers: User[];
  initialDepartments: Department[];
  currentUser: User;
  permissions: Permissions;
}) {
  const [users, setUsers] = useState<User[]>(initialUsers);
  const [departments] = useState<Department[]>(initialDepartments);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);
  const [resetTarget, setResetTarget] = useState<User | null>(null);
  const [activeDeptId, setActiveDeptId] = useState<number | null>(departments[0]?.id ?? null);
  const [searchText, setSearchText] = useState('');

  const isHR = currentUser.position === 'hr';
  const positionOptions = isHR ? HR_POSITION_OPTIONS : FULL_POSITION_OPTIONS;
  const showAdminCheckbox = currentUser.is_admin === true;

  const deptMembers = useMemo(() => {
    const q = searchText.toLowerCase();
    return users.filter(u => {
      if (activeDeptId === null) return false;
      const matchDept = u.department_id === activeDeptId;
      const matchSearch = !q || u.alias.toLowerCase().includes(q);
      return matchDept && matchSearch;
    });
  }, [users, activeDeptId, searchText]);

  const activeDept = departments.find(d => d.id === activeDeptId);

  const loadData = async () => {
    try {
      const res = await fetch('/api/users');
      const json = await res.json();
      if (json.success) setUsers(json.data);
    } catch (err) {
      console.error('加载用户列表失败:', err);
    }
  };

  const handleDelete = (user: User) => {
    if (user.id === currentUser.id) {
      alert('不能删除当前登录用户');
      return;
    }
    setDeleteTarget(user);
  };

  const confirmDeleteUser = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/users/${deleteTarget.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setUsers(prev => prev.filter(u => u.id !== deleteTarget.id));
      } else {
        alert(json.error || '删除失败');
      }
    } catch (err) {
      alert('网络错误');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleResetPassword = (user: User) => {
    setResetTarget(user);
  };

  const confirmResetPassword = async () => {
    if (!resetTarget) return;
    try {
      const res = await fetch(`/api/users/${resetTarget.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reset_password: true }),
      });
      const json = await res.json();
      if (json.success) {
        alert(`已将「${resetTarget.alias}」的密码重置为 123456`);
      } else {
        alert(json.error || '重置失败');
      }
    } catch (err) {
      alert('网络错误');
    } finally {
      setResetTarget(null);
    }
  };

  const deptMemberCount = (deptId: number) => users.filter(u => u.department_id === deptId).length;

  return (
    <div className="h-screen flex">
      <Sidebar />

      {/* 左侧通讯录导航 */}
      <div className="w-[220px] h-screen bg-[#f7f8fa] border-r border-[#e8e8e8] flex flex-col shrink-0">
        <div className="px-5 py-4 border-b border-[#e8e8e8]">
          <h1 className="text-base font-semibold text-[#333]">通讯录</h1>
        </div>

        {/* 公司根节点 */}
        <div className="px-3 py-3">
          <div className="flex items-center gap-2 px-2 py-2 rounded-md bg-[#eef4ff] text-[#5b8bfa]">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="1" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
              <rect x="9" y="1" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
              <rect x="1" y="9" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
              <rect x="9" y="9" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none"/>
            </svg>
            <span className="text-sm font-medium">公司</span>
          </div>
        </div>

        {/* 部门列表 */}
        <div className="flex-1 overflow-y-auto px-3 pb-4">
          <div className="flex items-center gap-2 px-2 py-2 text-[#5b8bfa]">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <circle cx="7" cy="6" r="3" stroke="currentColor" strokeWidth="1.3" fill="none"/>
              <path d="M2 14C2 11 4 9 7 9C10 9 12 11 12 14" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
              <path d="M11 3C12.5 3.5 13.5 5 13.5 7C13.5 8.5 12.8 9.8 11.8 10.6" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" fill="none"/>
            </svg>
            <span className="text-sm font-medium">组织内联系人</span>
          </div>
          <div className="mt-1 space-y-0.5">
            {departments.map(dept => (
              <button
                key={dept.id}
                onClick={() => { setActiveDeptId(dept.id); setSearchText(''); }}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-md text-left transition-colors ${
                  activeDeptId === dept.id ? 'bg-[#eef4ff] text-[#5b8bfa]' : 'text-[#454f5a] hover:bg-[#eef0f4]'
                }`}
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" className={`shrink-0 transition-transform ${activeDeptId === dept.id ? 'rotate-90' : ''}`}>
                  <path d="M3 2L7 5L3 8" fill="currentColor"/>
                </svg>
                <div className="w-5 h-5 flex items-center justify-center rounded shrink-0" style={{ backgroundColor: `${dept.color || '#2ec4b6'}1a` }}>
                  <DeptIcon name={dept.name} color={dept.color || '#2ec4b6'} size={12} />
                </div>
                <span className="text-xs font-medium truncate">{dept.name}</span>
                <span className="text-[10px] text-[#999] ml-auto shrink-0">{deptMemberCount(dept.id)}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 右侧成员列表 */}
      <div className="flex-1 h-screen flex flex-col bg-white min-w-0">
        {/* 顶部标题栏 */}
        <header className="h-[52px] bg-white border-b border-[#e3e3e3] flex items-center justify-between px-6 shrink-0">
          <div className="flex items-center gap-2 text-sm text-[#333]">
            <span className="text-[#5b8bfa] cursor-pointer hover:underline">公司</span>
            <span className="text-[#c0c4cc]">›</span>
            <span className="font-medium">{activeDept?.name || '组织内联系人'}</span>
          </div>
          {permissions.canAdd && (
            <button
              onClick={() => setShowAddForm(true)}
              className="flex items-center gap-1 px-3 py-1.5 text-xs bg-white border border-[#5b8bfa] text-[#5b8bfa] rounded hover:bg-[#f5f8ff]"
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M6 2V10M2 6H10" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round"/></svg>
              添加企业成员
            </button>
          )}
        </header>

        {/* 成员列表 */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeDept && (
            <div className="mb-4 flex items-center gap-2">
              <div className="w-6 h-6 flex items-center justify-center rounded" style={{ backgroundColor: `${activeDept.color || '#2ec4b6'}1a` }}>
                <DeptIcon name={activeDept.name} color={activeDept.color || '#2ec4b6'} size={16} />
              </div>
              <span className="text-sm font-medium text-[#333]">{activeDept.name}</span>
              <span className="text-[11px] text-[#999]">{deptMembers.length}人</span>
            </div>
          )}

          <div className="space-y-1">
            {deptMembers.map(u => (
              <div
                key={u.id}
                className="flex items-center gap-3 py-2 px-3 rounded-lg hover:bg-[#f7f8fa] group"
              >
                <Avatar name={u.alias} avatarUrl={u.avatar_url} size={36} />
                <span className="text-sm text-[#333] font-medium min-w-[80px]">{u.alias}</span>
                <div className="flex items-center gap-1.5 flex-1">
                  {u.is_dept_head ? (
                    <span className="px-2 py-0.5 bg-[#fff8e6] text-[10px] text-[#f5a623] rounded-full shrink-0">部门负责人</span>
                  ) : null}
                  <span className="px-2 py-0.5 bg-[#edf4ff] text-[10px] text-[#5b8bfa] rounded-full shrink-0">{POSITION_LABELS[u.position]}</span>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  {permissions.canEdit && (
                    <button
                      onClick={() => setEditingUser(u)}
                      className="text-[11px] text-[#2a82e4] hover:underline"
                    >
                      编辑
                    </button>
                  )}
                  {permissions.canEdit && (
                    <button
                      onClick={() => handleResetPassword(u)}
                      className="text-[11px] text-[#f5a623] hover:underline"
                    >
                      重置密码
                    </button>
                  )}
                  {permissions.canDelete && u.id !== currentUser.id && (
                    <button
                      onClick={() => handleDelete(u)}
                      className="text-[11px] text-[#f5322e] hover:underline"
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {deptMembers.length === 0 && (
            <div className="text-center py-16 text-sm text-[#999]">暂无成员</div>
          )}
        </div>
      </div>

      {/* 新增/编辑用户弹窗 */}
      {showAddForm && (
        <UserEditForm
          departments={departments}
          currentUser={currentUser}
          positionOptions={positionOptions}
          showAdminCheckbox={showAdminCheckbox}
          onClose={() => setShowAddForm(false)}
          onSuccess={async () => {
            setShowAddForm(false);
            await loadData();
          }}
        />
      )}

      {editingUser && (
        <UserEditForm
          user={editingUser}
          departments={departments}
          currentUser={currentUser}
          positionOptions={positionOptions}
          showAdminCheckbox={showAdminCheckbox}
          onClose={() => setEditingUser(null)}
          onSuccess={async () => {
            setEditingUser(null);
            await loadData();
          }}
        />
      )}

      {deleteTarget && (
        <ConfirmModal
          title="删除用户"
          message={`确定要删除用户「${deleteTarget.alias}」吗？`}
          confirmText="确定删除"
          onClose={() => setDeleteTarget(null)}
          onConfirm={confirmDeleteUser}
        />
      )}

      {resetTarget && (
        <ConfirmModal
          title="重置密码"
          message={`确定要将用户「${resetTarget.alias}」的密码重置为 123456 吗？`}
          confirmText="确定重置"
          onClose={() => setResetTarget(null)}
          onConfirm={confirmResetPassword}
        />
      )}
    </div>
  );
}

// ============ 用户编辑/新增表单 ============
function UserEditForm({
  user,
  departments,
  currentUser,
  positionOptions,
  showAdminCheckbox,
  onClose,
  onSuccess,
}: {
  user?: User;
  departments: Department[];
  currentUser: User;
  positionOptions: Position[];
  showAdminCheckbox: boolean;
  onClose: () => void;
  onSuccess: () => void;
}) {
  const isEdit = Boolean(user);
  const [alias, setAlias] = useState(user?.alias || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [position, setPosition] = useState<Position>(user?.position || 'member');
  const [departmentId, setDepartmentId] = useState<number | ''>(user?.department_id || '');
  const [isAdmin, setIsAdmin] = useState(user?.is_admin || false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async () => {
    if (!alias.trim() || !phone.trim()) {
      setError('花名、手机号不能为空');
      return;
    }
    if (!/^1\d{10}$/.test(phone.trim())) {
      setError('请输入正确的手机号格式');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      const payload: Record<string, unknown> = {
        alias: alias.trim(),
        phone: phone.trim(),
        position,
        department_id: departmentId === '' ? null : departmentId,
      };
      if (showAdminCheckbox) {
        payload.is_admin = isAdmin;
      }
      const res = isEdit
        ? await fetch(`/api/users/${user!.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
      const json = await res.json();
      if (json.success) {
        onSuccess();
      } else {
        setError(json.error || '保存失败');
      }
    } catch {
      setError('网络错误');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-[60]" onClick={onClose}>
      <div className="bg-white rounded-lg p-5 w-[440px] shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-medium text-[#333] mb-4">{isEdit ? '编辑用户' : '新增用户'}</h3>
        <div className="space-y-3">
          <div>
            <label className="text-xs text-[#666]">花名</label>
            <input
              value={alias}
              onChange={e => setAlias(e.target.value)}
              className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa]"
            />
          </div>
          <div>
            <label className="text-xs text-[#666]">手机号</label>
            <input
              value={phone}
              onChange={e => setPhone(e.target.value)}
              className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa]"
            />
          </div>
          <div>
            <label className="text-xs text-[#666]">职位</label>
            <select
              value={position}
              onChange={e => setPosition(e.target.value as Position)}
              className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] bg-white"
            >
              {positionOptions.map(p => (
                <option key={p} value={p}>{POSITION_LABELS[p]}</option>
              ))}
            </select>
          </div>
          {!isHR(currentUser) && (
            <div>
              <label className="text-xs text-[#666]">部门</label>
              <select
                value={departmentId}
                onChange={e => setDepartmentId(e.target.value ? Number(e.target.value) : '')}
                className="w-full mt-1 px-3 py-1.5 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] bg-white"
              >
                <option value="">未分配</option>
                {departments.map(d => (
                  <option key={d.id} value={d.id}>{d.name}</option>
                ))}
              </select>
            </div>
          )}
          {showAdminCheckbox && (
            <>
              <label className="flex items-center gap-2 text-sm text-[#454f5a] cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAdmin}
                  onChange={e => setIsAdmin(e.target.checked)}
                  className="accent-[#5b8bfa]"
                />
                是否为管理员(最高权限)
              </label>
              <p className="text-xs text-[#999]">提示: 部门负责人请在「部门管理」中指定</p>
            </>
          )}
        </div>
        {error && <p className="text-xs text-[#f5322e] mt-3">{error}</p>}
        <div className="flex justify-end gap-2 mt-4">
          <button
            onClick={onClose}
            className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]"
            disabled={submitting}
          >
            取消
          </button>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="px-3 py-1.5 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea] disabled:opacity-50"
          >
            {submitting ? '处理中...' : isEdit ? '保存' : '新增'}
          </button>
        </div>
      </div>
    </div>
  );
}

function isHR(user: User): boolean {
  return user.position === 'hr';
}

function ConfirmModal({ title, message, confirmText, onClose, onConfirm }: { title: string; message: string; confirmText: string; onClose: () => void; onConfirm: () => void; }) {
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
