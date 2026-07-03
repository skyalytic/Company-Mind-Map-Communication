'use client';

import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import Sidebar from '@/components/Sidebar';
import Avatar from '@/components/Avatar';
import Link from 'next/link';
import type { ProjectWithChildren, Department, Comment, DetailPanel, QuarterlyGoal, User, WeeklyProgress, ChatGroup } from '@/lib/types';
import { POSITION_LABELS } from '@/lib/types';
import { getAvatarColor, getAvatarInitial } from '@/lib/avatar';
import ChatPanel from '@/components/chat/ChatPanel';

// --- API 数据类型 ---
interface OrgDept {
  id: number;
  name: string;
  color: string;
  parent_id: number | null;
  sort_order: number;
  members: { id: number; name: string; role?: string; position?: string; phone?: string; avatar_url?: string | null }[];
}

// --- 部门 SVG 图标 ---
function DeptIcon({ name, color = '#2ec4b6', size = 14 }: { name: string; color?: string; size?: number }) {
  // 解析 icon:xxx 格式：color 字段存储图标名称
  const isIconFormat = color && color.startsWith('icon:');
  const iconKey = isIconFormat ? color.substring(5) : null;
  const renderColor = isIconFormat ? '#2ec4b6' : color;

  // 根据部门名称选择图标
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
    gear: (<><circle cx="7" cy="7" r="2.5" stroke={renderColor} strokeWidth="1.3" fill="none"/><path d="M7 1V3M7 11V13M1 7H3M11 7H13M2.5 2.5L4 4M10 10L11.5 11.5M2.5 11.5L4 10M10 4L11.5 2.5" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round"/></>),
    star: (<><path d="M7 1L8.5 5L13 5.5L9.5 8.5L10.5 13L7 10.5L3.5 13L4.5 8.5L1 5.5L5.5 5Z" stroke={renderColor} strokeWidth="1.3" strokeLinejoin="round" fill="none"/></>),
    shield: (<><path d="M7 1L2 3V7C2 10 4 12 7 13C10 12 12 10 12 7V3L7 1Z" stroke={renderColor} strokeWidth="1.3" strokeLinejoin="round" fill="none"/><path d="M5 7L6.5 8.5L9 6" stroke={renderColor} strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" fill="none"/></>),
    heart: (<><path d="M7 12C7 12 1.5 8.5 1.5 5C1.5 3 3 1.5 5 1.5C6 1.5 7 2 7 3C7 2 8 1.5 9 1.5C11 1.5 12.5 3 12.5 5C12.5 8.5 7 12 7 12Z" stroke={renderColor} strokeWidth="1.3" strokeLinejoin="round" fill="none"/></>),
    default: (<><rect x="2" y="2" width="10" height="10" rx="2" stroke={renderColor} strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="2" fill={renderColor}/></>),
  };
  return (
    <svg width={s} height={s} viewBox="0 0 14 14" fill="none">
      {paths[icon]}
    </svg>
  );
}

interface MindmapData {
  currentDepartment: Department | null;
  quarterlyGoals: QuarterlyGoal[];
  currentGoal: QuarterlyGoal | null;
  projects: ProjectWithChildren[];
  orgTree: { departments: OrgDept[] };
  detailPanel: DetailPanel | null;
  comments: Comment[];
}

// --- 节点选中信息 ---
interface SelectedNode {
  type: 'root' | 'project' | 'dimension' | 'goal' | 'question' | 'goal_content' | 'question_content';
  id: number | string;
  label: string;
  projectId?: number;
  dimensionId?: number;
  depth?: number;
}

// --- Layout helpers ---
function estimateTextHeight(text: string, maxWidth: number, fontSize: number, lineHeight: number): number {
  const charWidth = fontSize * 1.1;
  const charsPerLine = Math.max(1, Math.floor(maxWidth / charWidth));
  // 按 \n 分段计算行数，每段单独换行
  const lines = text.split('\n').reduce((sum, seg) => sum + Math.max(1, Math.ceil(seg.length / charsPerLine)), 0);
  return lines * lineHeight + 4;
}

// --- Loading Skeleton ---
function Loading() {
  return (
    <div className="h-screen flex items-center justify-center bg-white">
      <div className="text-center">
        <div className="inline-block w-8 h-8 border-2 border-[#5b8bfa] border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-sm text-[#999]">加载脑图数据...</p>
      </div>
    </div>
  );
}

// --- Member Hover Card ---
function MemberCard({ member, currentUser, deptId, highlight }: { member: OrgDept['members'][0]; currentUser?: User; deptId: number; highlight?: boolean }) {
  const [hovered, setHovered] = useState(false);
  const [pos, setPos] = useState({ left: 0, top: 0 });
  const [duties, setDuties] = useState('');
  const [blocker, setBlocker] = useState('');
  const [editingField, setEditingField] = useState<'duties' | 'blocker' | null>(null);
  const [editValue, setEditValue] = useState('');
  const [personalProjects, setPersonalProjects] = useState<ProjectWithChildren[]>([]);
  const [goalId, setGoalId] = useState<number | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mouseInside = useRef(false);

  // 权限检查: 当前用户是否能编辑该成员的职责/卡点
  const canEditMember = currentUser && (
    currentUser.is_admin ||
    currentUser.position === 'boss' ||
    currentUser.id === member.id ||
    (currentUser.position === 'dept_head' && currentUser.is_dept_head) ||
    currentUser.position === 'hr_head'
  );

  const handleEnter = () => {
    mouseInside.current = true;
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; }
    if (ref.current) {
      const rect = ref.current.getBoundingClientRect();
      setPos({ left: rect.right + 8, top: rect.top });
    }
    setHovered(true);
  };

  const handleLeave = () => {
    mouseInside.current = false;
    // 编辑中不关闭卡片, 避免输入中断
    if (editingField) return;
    // 延迟关闭, 鼠标在触发器和卡片之间移动时不会闪烁
    hideTimer.current = setTimeout(() => setHovered(false), 200);
  };

  const cancelHide = () => {
    mouseInside.current = true;
    if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; }
  };

  // 编辑结束后, 若鼠标已离开则关闭卡片
  const maybeCloseAfterEdit = () => {
    if (!mouseInside.current) {
      hideTimer.current = setTimeout(() => setHovered(false), 200);
    }
  };

  // 组件卸载时清理定时器, 避免内存泄漏
  useEffect(() => {
    return () => {
      if (hideTimer.current) { clearTimeout(hideTimer.current); hideTimer.current = null; }
    };
  }, []);

  // 加载成员职责、卡点和个人脑图项目 (按季度隔离, 职责/卡点关联到季度 goal)
  useEffect(() => {
    if (!hovered) return;
    let cancelled = false;
    // 先加载成员个人脑图 (skip_template=true), 拿到当前季度 goal_id
    if (deptId) {
      // 清空旧数据 (切换季度时)
      setDuties('');
      setBlocker('');
      setGoalId(null);
      fetch(`/api/mindmap?department_id=${deptId}&user_id=${member.id}&skip_template=true`)
        .then(res => res.json())
        .then(json => {
          if (cancelled) return;
          if (json.success && json.data?.projects) {
            setPersonalProjects(json.data.projects);
          }
          const gId = json.data?.currentGoal?.id;
          if (gId) {
            setGoalId(gId);
            // 用 goal_id 加载职责和卡点 (按季度隔离)
            fetch(`/api/detail-panels?target_type=member_goal&target_id=${gId}`)
              .then(res => res.json())
              .then(json2 => {
                if (!cancelled && json2.success && json2.data) {
                  setDuties(json2.data.content || '');
                  setBlocker(json2.data.title || '');
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }
    return () => { cancelled = true; };
  }, [hovered, member.id, deptId]);

  const saveField = async (field: 'duties' | 'blocker', value: string) => {
    setEditingField(null);
    if (field === 'duties') setDuties(value);
    else setBlocker(value);
    maybeCloseAfterEdit();
    if (!goalId) return; // 没有 goalId 不保存
    // 保存到 detail_panels (target_type='member_goal', 按季度隔离)
    const payload: Record<string, unknown> = {
      target_type: 'member_goal',
      target_id: goalId,
    };
    if (field === 'duties') {
      payload.content = value;
      payload.title = blocker;
    } else {
      payload.title = value;
      payload.content = duties;
    }
    try {
      await fetch('/api/detail-panels', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error('保存成员信息失败:', err);
    }
  };

  const cancelEdit = () => {
    setEditingField(null);
    maybeCloseAfterEdit();
  };

  return (
    <>
      <Link
        href={`/mindmap/user/${member.id}`}
        ref={ref as unknown as React.Ref<HTMLAnchorElement>}
        className={`flex items-center gap-2 py-1 px-1 cursor-pointer rounded transition-colors ${highlight ? 'bg-[#edf4ff] border border-[#5b8bfa]' : 'hover:bg-[#f2f7ff]'}`}
        onMouseEnter={handleEnter}
        onMouseLeave={handleLeave}
      >
        <Avatar name={member.name} avatarUrl={member.avatar_url} size={20} />
        <span className="text-[11px] text-[#333]">{member.name}</span>
        {member.role && <span className="text-[10px] text-[#999]">{member.role}</span>}
      </Link>

      {/* Hover card - 使用延迟关闭提高稳定性 */}
      {hovered && (
        <div
          className="fixed w-[280px] bg-white rounded-lg shadow-lg border border-[#e3e3e3] z-[100] p-4"
          style={{ left: pos.left, top: pos.top }}
          onMouseEnter={() => { cancelHide(); }}
          onMouseLeave={handleLeave}
        >
          {/* Header */}
          <div className="flex items-start gap-3 mb-3">
            <Avatar name={member.name} avatarUrl={member.avatar_url} size={48} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#454f5a]">{member.name}</span>
                {(() => {
                  const avgProgress = personalProjects.length > 0
                    ? Math.round(personalProjects.reduce((sum, p) => sum + (p.progress || 0), 0) / personalProjects.length)
                    : 0;
                  if (avgProgress === 0) return <span className="px-1.5 py-0.5 bg-[#f0f0f0] text-[#999] text-[10px] rounded-full">未进行</span>;
                  if (avgProgress >= 100) return <span className="px-1.5 py-0.5 bg-[#e8f7e9] text-[#4caf50] text-[10px] rounded-full">已完成</span>;
                  return <span className="px-1.5 py-0.5 bg-[#edf4ff] text-[#5b8bfa] text-[10px] rounded-full">进行中</span>;
                })()}
              </div>
              <p className="text-xs text-[#808080] mt-0.5">
                {(member.position && POSITION_LABELS[member.position as keyof typeof POSITION_LABELS]) || '成员'}
              </p>
            </div>
          </div>

          {/* 负责项目 - 根据脑图 L1 项目实际数据显示 */}
          <div className="mb-3">
            <h4 className="text-xs font-medium text-[#454f5a] mb-2">负责项目({personalProjects.length})</h4>
            <div className="space-y-2">
              {personalProjects.length === 0 ? (
                <p className="text-[11px] text-[#999]">暂无负责项目</p>
              ) : personalProjects.map(p => (
                <div key={p.id}>
                  <div className="flex items-center justify-between text-[11px] mb-0.5">
                    <span className="text-[#454f5a]">{p.name}</span>
                    <span className="text-[#2a82e4]">{p.progress}%</span>
                  </div>
                  <div className="h-1.5 bg-[#ededed] rounded-full overflow-hidden">
                    <div className="h-full bg-[#2a82e4] rounded-full" style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 主要职责 - 可填写 */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-medium text-[#454f5a]">主要职责</h4>
              {canEditMember && editingField !== 'duties' && (
                <button
                  onClick={() => { setEditingField('duties'); setEditValue(duties); }}
                  className="text-[10px] text-[#5b8bfa] hover:underline"
                >
                  {duties ? '编辑' : '填写'}
                </button>
              )}
            </div>
            {editingField === 'duties' ? (
              <div>
                <textarea
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  autoFocus
                  className="w-full h-16 px-2 py-1 text-[11px] border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] resize-none"
                  placeholder="输入主要职责..."
                />
                <div className="flex gap-1 mt-1">
                  <button onClick={() => saveField('duties', editValue)} className="px-2 py-0.5 text-[10px] bg-[#5b8bfa] text-white rounded">保存</button>
                  <button onClick={cancelEdit} className="px-2 py-0.5 text-[10px] border border-[#d4d4d4] rounded text-[#666]">取消</button>
                </div>
              </div>
            ) : duties ? (
              <p className="text-[11px] text-[#666] whitespace-pre-wrap break-words">{duties}</p>
            ) : (
              <p className="text-[11px] text-[#999] italic">未填写</p>
            )}
          </div>

          {/* 卡点 - 可填写 */}
          <div className="mb-3">
            <div className="flex items-center justify-between mb-1">
              <h4 className="text-xs font-medium text-[#454f5a]">卡点</h4>
              {canEditMember && editingField !== 'blocker' && (
                <button
                  onClick={() => { setEditingField('blocker'); setEditValue(blocker); }}
                  className="text-[10px] text-[#5b8bfa] hover:underline"
                >
                  {blocker ? '编辑' : '填写'}
                </button>
              )}
            </div>
            {editingField === 'blocker' ? (
              <div>
                <textarea
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  autoFocus
                  className="w-full h-16 px-2 py-1 text-[11px] border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] resize-none"
                  placeholder="输入卡点..."
                />
                <div className="flex gap-1 mt-1">
                  <button onClick={() => saveField('blocker', editValue)} className="px-2 py-0.5 text-[10px] bg-[#5b8bfa] text-white rounded">保存</button>
                  <button onClick={cancelEdit} className="px-2 py-0.5 text-[10px] border border-[#d4d4d4] rounded text-[#666]">取消</button>
                </div>
              </div>
            ) : blocker ? (
              <div className="bg-[#fff8e6] rounded-md px-2.5 py-2">
                <p className="text-[11px] text-[#666] whitespace-pre-wrap break-words">{blocker}</p>
              </div>
            ) : (
              <p className="text-[11px] text-[#999] italic">未填写</p>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-2 border-t border-[#f0f0f0]">
            <span className="text-[10px] text-[#999]">更新时间: {new Date().toISOString().slice(0, 16).replace('T', ' ')}</span>
            <Link
              href={`/mindmap/user/${member.id}`}
              className="px-3 py-1 border border-[#2a82e4] text-[#2a82e4] text-[11px] rounded-md hover:bg-[#f2f7ff]"
              onClick={() => setHovered(false)}
            >
              查看详情
            </Link>
          </div>
        </div>
      )}
    </>
  );
}

// --- Org Tree Panel (带折叠功能) ---
function OrgTreePanel({ data, selectedNode, onAddChild, canEdit, currentUser, highlightUserId, currentQuarterLabel, onCollapse, onOpenChat, chatUnreadCount, chatOpen, chatPanel }: { data: MindmapData | null; selectedNode: SelectedNode | null; onAddChild: (node: SelectedNode) => void; canEdit?: boolean; currentUser?: User; highlightUserId?: number; currentQuarterLabel?: string; onCollapse?: () => void; onOpenChat?: () => void; chatUnreadCount?: number; chatOpen?: boolean; chatPanel?: React.ReactNode }) {
  const departments = data?.orgTree.departments || [];
  const currentDept = data?.currentDepartment;
  // 折叠状态: key = node id
  // root 和 q2: undefined=展开, true=折叠 (使用 !collapsed[key] 判断显示)
  // 部门: undefined=折叠, false=展开 (使用 collapsed[key] === false 判断显示)
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [searchText, setSearchText] = useState('');
  // root/q2 切换: 默认展开(undefined), 点击切换
  const toggle = (key: string) => setCollapsed(s => ({ ...s, [key]: !s[key] }));
  // 部门切换: 默认折叠(undefined), 第一次点击设为 false(展开)
  const toggleDept = (key: string) => setCollapsed(s => ({ ...s, [key]: s[key] === false ? true : false }));
  // 判断部门是否折叠: undefined/true=折叠, false=展开
  const isDeptCollapsed = (key: string) => collapsed[key] !== false;

  // 展开聊天面板时, 自动收缩部门树
  useEffect(() => {
    if (chatOpen) {
      setCollapsed(prev => {
        const next: Record<string, boolean> = { ...prev };
        next.root = true;
        next.q2 = true;
        departments.forEach(d => { next[`dept-${d.id}`] = true; });
        return next;
      });
    }
  }, [chatOpen, departments]);

  // 当查看个人脑图时, 自动展开该成员所在部门
  useEffect(() => {
    if (highlightUserId && departments.length > 0) {
      const dept = departments.find(d => d.members.some(m => m.id === highlightUserId));
      if (dept) {
        const deptKey = `dept-${dept.id}`;
        setCollapsed(s => ({ ...s, [deptKey]: s[deptKey] === false ? false : false }));
      }
    }
  }, [highlightUserId, departments]);

  // 搜索过滤
  const q = searchText.toLowerCase();
  const filteredDepts = q
    ? departments.filter(d =>
        d.name.toLowerCase().includes(q) ||
        d.members.some(m => m.name.toLowerCase().includes(q))
      )
    : departments;
  const matchProjects = q
    ? (data?.projects || []).filter(p => p.name.toLowerCase().includes(q))
    : [];

  return (
    <div className="w-[260px] border-r border-[#e3e3e3] flex flex-col bg-white shrink-0">
      <div className="flex border-b border-[#e3e3e3] relative">
        <button className="flex-1 text-xs text-[#2a82e4] border-b-2 border-[#2a82e4] py-2.5 font-medium text-center">组织结构</button>
        <button
          onClick={onCollapse}
          className="group relative w-7 flex items-center justify-center text-[#666] hover:bg-[#f5f5f5] hover:text-[#333] transition-colors"
          aria-label="收缩面板"
        >
          <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
            <path d="M6 1L2 5L6 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M12 1L8 5L12 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
          <span className="absolute right-full mr-1 top-1/2 -translate-y-1/2 px-2 py-1 bg-black text-white text-[11px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">收缩</span>
        </button>
      </div>
      {!chatOpen && (
        <div className="px-3 py-2">
          <div className="flex items-center bg-[#f5f5f5] rounded px-2.5 py-1.5">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><circle cx="5" cy="5" r="3.5" stroke="#999" strokeWidth="1"/><line x1="8" y1="8" x2="11" y2="11" stroke="#999" strokeWidth="1"/></svg>
            <input
              type="text"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="搜索部门、负责人或目标"
              className="ml-2 text-[11px] text-[#333] bg-transparent outline-none flex-1 placeholder:text-[#999]"
            />
          </div>
        </div>
      )}
      <div className={`overflow-auto px-3 transition-[height] duration-200 ${chatOpen ? 'flex-1 min-h-0' : 'flex-1'}`}>
        <div className="py-1">
          {/* 根节点: 公司战略目标 */}
          <div
            className="flex items-center gap-1.5 py-1 cursor-pointer select-none"
            onClick={() => toggle('root')}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ transform: collapsed.root ? 'rotate(0deg)' : 'rotate(90deg)', transition: 'transform 0.2s' }}>
              <path d="M3 2L7 5L3 8" fill="#666"/>
            </svg>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="7" cy="7" r="6" stroke="#2a82e4" strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="3.5" stroke="#2a82e4" strokeWidth="1.3" fill="none"/><circle cx="7" cy="7" r="1" fill="#2a82e4"/></svg>
            <span className="text-xs text-[#333] font-medium">公司战略目标</span>
          </div>
          {!collapsed.root && (
            <div className="ml-4 py-0.5">
              {/* Q2季度目标 */}
              <div
                className="flex items-center gap-1.5 py-1 cursor-pointer select-none"
                onClick={() => toggle('q2')}
              >
                <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ transform: collapsed.q2 ? 'rotate(0deg)' : 'rotate(90deg)', transition: 'transform 0.2s' }}>
                  <path d="M3 2L7 5L3 8" fill="#666"/>
                </svg>
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><path d="M3 1.5V12.5" stroke="#5b8bfa" strokeWidth="1.3" strokeLinecap="round"/><path d="M3 2C5 1 7 2 9 3C11 4 12 3 12 3V8C12 8 11 9 9 8C7 7 5 6 3 7" fill="#5b8bfa" fillOpacity="0.2" stroke="#5b8bfa" strokeWidth="1.3" strokeLinejoin="round"/></svg>
                <span className="text-xs text-[#333] font-medium">{currentQuarterLabel || 'Q2'}季度目标</span>
              </div>
              {!collapsed.q2 && (
                <div className="ml-4">
                  {(q ? filteredDepts : departments).map((dept) => {
                    const deptKey = `dept-${dept.id}`;
                    // 搜索时自动展开匹配部门
                    const isMatch = q && (dept.name.toLowerCase().includes(q) || dept.members.some(m => m.name.toLowerCase().includes(q)));
                    const showMembers = q ? isMatch : !isDeptCollapsed(deptKey);
                    return (
                      <div key={dept.id}>
                        <div className={`flex items-center gap-1.5 py-1 rounded px-1 select-none ${dept.id === currentDept?.id ? 'bg-[#f2f7ff]' : ''}`}>
                          {!q && (
                            <div className="cursor-pointer p-0.5" onClick={() => toggleDept(deptKey)}>
                              <svg width="10" height="10" viewBox="0 0 10 10" fill="none" style={{ transform: isDeptCollapsed(deptKey) ? 'rotate(0deg)' : 'rotate(90deg)', transition: 'transform 0.2s' }}>
                                <path d="M3 2L7 5L3 8" fill="#666"/>
                              </svg>
                            </div>
                          )}
                          <div
                            className="flex items-center gap-1.5 flex-1 cursor-pointer hover:opacity-80"
                            onClick={() => !q && toggleDept(deptKey)}
                          >
                            <DeptIcon name={dept.name} color={dept.color || '#2ec4b6'} size={14} />
                            <span className="text-xs text-[#333]">{dept.name}</span>
                          </div>
                        </div>
                        {/* 部门成员 */}
                        {showMembers && dept.members && dept.members.length > 0 && (
                          <div className="ml-6">
                            {dept.members
                              .filter(m => !q || m.name.toLowerCase().includes(q))
                              .map((m) => (
                              <MemberCard key={m.id} member={m} currentUser={currentUser} deptId={dept.id} highlight={highlightUserId === m.id} />
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {/* 搜索匹配的项目 */}
                  {q && matchProjects.length > 0 && (
                    <div className="mt-2">
                      <div className="text-[10px] text-[#999] px-1 mb-1">匹配项目</div>
                      {matchProjects.map(p => (
                        <div key={p.id} className="flex items-center gap-1.5 py-1 px-1">
                          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><rect x="1" y="1" width="12" height="12" rx="2" fill="#f5a623"/></svg>
                          <span className="text-xs text-[#333]">{p.name}</span>
                          <span className="text-[10px] text-[#2a82e4]">{p.progress}%</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {q && filteredDepts.length === 0 && matchProjects.length === 0 && (
                    <div className="text-[11px] text-[#999] py-2 text-center">无匹配结果</div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* 聊天区域: 展开时占 65% 高度 (往上扩展), 收起时显示入口卡片 */}
      {chatOpen ? (
        <div className="h-[60%] min-h-0 flex flex-col border-t border-[#e3e3e3]">
          {chatPanel}
        </div>
      ) : (
        <div className="p-3 border-t border-[#e3e3e3]">
          <button
            onClick={onOpenChat}
            className="w-full flex items-center justify-between px-3 py-2 bg-white border border-[#e3e3e3] rounded-lg shadow-sm hover:bg-[#f9f9f9] transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-[#5b8bfa] flex items-center justify-center text-white">
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                  <path d="M3 4C3 2.89543 3.89543 2 5 2H13C14.1046 2 15 2.89543 15 4V11C15 12.1046 14.1046 13 13 13H9L5 16V13H5C3.89543 13 3 12.1046 3 11V4Z" stroke="white" strokeWidth="1.4" strokeLinejoin="round"/>
                  <circle cx="7" cy="8" r="1" fill="white"/>
                  <circle cx="11" cy="8" r="1" fill="white"/>
                </svg>
              </div>
              <span className="text-xs font-medium text-[#333]">季度目标讨论群</span>
              {chatUnreadCount ? (
                <span className="min-w-[18px] h-[18px] px-1 bg-[#f5222d] text-white text-[10px] font-medium rounded-full flex items-center justify-center leading-none">
                  {chatUnreadCount > 99 ? '99+' : chatUnreadCount}
                </span>
              ) : null}
            </div>
            <svg width="14" height="10" viewBox="0 0 14 10" fill="none" className="text-[#999]">
              <path d="M7 1L3 5L7 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              <path d="M12 1L8 5L12 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            </svg>
          </button>
        </div>
      )}
      <div className="p-3 border-t border-[#e3e3e3]">
        <button
          onClick={() => { if (selectedNode && canEdit) onAddChild(selectedNode); }}
          disabled={!canEdit || !selectedNode}
          className={`w-full py-1.5 border rounded text-xs flex items-center justify-center gap-1 ${
            canEdit && selectedNode
              ? 'border-[#d4d4d4] text-[#666] hover:bg-[#f5f5f5]'
              : 'border-[#e8e8e8] text-[#ccc] cursor-not-allowed'
          }`}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><line x1="6" y1="3" x2="6" y2="9" stroke="currentColor" strokeWidth="1.2"/><line x1="3" y1="6" x2="9" y2="6" stroke="currentColor" strokeWidth="1.2"/></svg>
          {canEdit ? '新增节点' : '无编辑权限'}
        </button>
      </div>
    </div>
  );
}

// --- Mindmap Canvas with zoom/pan/drag ---
function MindmapCanvas({
  data,
  deptId,
  userName,
  userAvatar,
  currentUser,
  selectedNode,
  onSelectNode,
  onEditNode,
  canEdit,
  fullscreen,
  onToggleFullscreen,
  scale,
  pan,
  setScale,
  setPan,
  onUndo,
  onRedo,
  canUndoData,
  canRedoData,
  currentQuarterLabel,
  currentYearLabel,
  onUpdateRootBrief,
}: {
  data: MindmapData | null;
  deptId: number;
  userName?: string;
  userAvatar?: string | null;
  currentUser?: User;
  selectedNode: SelectedNode | null;
  onSelectNode: (node: SelectedNode | null) => void;
  onEditNode: (node: SelectedNode, newLabel: string) => void;
  canEdit?: boolean;
  fullscreen?: boolean;
  onToggleFullscreen?: () => void;
  scale: number;
  pan: { x: number; y: number };
  setScale: React.Dispatch<React.SetStateAction<number>>;
  setPan: React.Dispatch<React.SetStateAction<{ x: number; y: number }>>;
  onUndo?: () => void;
  onRedo?: () => void;
  canUndoData?: boolean;
  canRedoData?: boolean;
  currentQuarterLabel?: string;
  currentYearLabel?: string;
  onUpdateRootBrief?: (briefPoints: string[]) => void;
}) {
  const projects = data?.projects || [];
  const deptName = userName || data?.currentDepartment?.name || '软件部';
  const goalName = `${currentQuarterLabel || 'Q2'}季度目标`;

  // 拖拽状态 (scale/pan 已提升到父组件)
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const svgRef = useRef<SVGSVGElement>(null);

  // 视图历史栈 (用于撤销/重做) - 使用 state 触发按钮 disabled 更新
  const [viewHistory, setViewHistory] = useState<{
    past: { scale: number; pan: { x: number; y: number } }[];
    future: { scale: number; pan: { x: number; y: number } }[];
  }>({ past: [], future: [] });

  const pushViewHistory = useCallback(() => {
    setViewHistory(prev => {
      const past = [...prev.past, { scale, pan }];
      if (past.length > 50) past.shift();
      return { past, future: [] };
    });
  }, [scale, pan]);

  const canUndo = viewHistory.past.length > 0;
  const canRedo = viewHistory.future.length > 0;

  const undoView = useCallback(() => {
    setViewHistory(prev => {
      if (prev.past.length === 0) return prev;
      const newPast = prev.past.slice(0, -1);
      const prevState = prev.past[prev.past.length - 1];
      setScale(prevState.scale);
      setPan(prevState.pan);
      return { past: newPast, future: [...prev.future, { scale, pan }] };
    });
  }, [scale, pan]);

  const redoView = useCallback(() => {
    setViewHistory(prev => {
      if (prev.future.length === 0) return prev;
      const newFuture = prev.future.slice(0, -1);
      const nextState = prev.future[prev.future.length - 1];
      setScale(nextState.scale);
      setPan(nextState.pan);
      return { past: [...prev.past, { scale, pan }], future: newFuture };
    });
  }, [scale, pan]);

  // 节点折叠状态 (key: `project-${id}` 或 `dimension-${id}`)
  const [collapsedNodes, setCollapsedNodes] = useState<Record<string, boolean>>({});
  const toggleCollapse = (key: string) => setCollapsedNodes(prev => ({ ...prev, [key]: !prev[key] }));

  // 搜索状态
  const [searchMatches, setSearchMatches] = useState<SelectedNode[]>([]);
  const [searchIndex, setSearchIndex] = useState(0);

  // 搜索: 只搜索当前可见(非折叠)的节点, L3 搜 name, L4+ 搜 children 的 content
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchDescendants = (children: any[] | undefined, type: 'goal' | 'question', val: string, projectId: number, dimensionId: number, matches: SelectedNode[]) => {
    if (!children || children.length === 0) return;
    children.forEach(child => {
      const childType = type === 'goal' ? 'goal_content' : 'question_content';
      if (child.content?.toLowerCase().includes(val)) {
        matches.push({ type: childType, id: child.id, label: child.content, projectId, dimensionId });
      }
      searchDescendants(child.children, type, val, projectId, dimensionId, matches);
    });
  };
  const doSearch = () => {
    const val = searchInputRef.current?.value.trim().toLowerCase();
    if (!val || !data) { setSearchMatches([]); setSearchIndex(0); return; }
    const matches: SelectedNode[] = [];
    if ((data.currentGoal?.name || `${deptName}季度目标`).toLowerCase().includes(val)) {
      matches.push({ type: 'root', id: 0, label: data.currentGoal?.name || `${deptName}季度目标` });
    }
    data.projects.forEach(p => {
      if (p.name.toLowerCase().includes(val)) {
        matches.push({ type: 'project', id: p.id, label: p.name, projectId: p.id });
      }
      if (collapsedNodes[`project-${p.id}`]) return;
      p.dimensions?.forEach(d => {
        if (d.name.toLowerCase().includes(val)) {
          matches.push({ type: 'dimension', id: d.id, label: d.name, projectId: p.id, dimensionId: d.id });
        }
        if (collapsedNodes[`dimension-${d.id}`]) return;
        // L3 只搜 name (content 不显示在画布上)
        d.goals?.forEach(g => {
          if (g.name.toLowerCase().includes(val)) {
            matches.push({ type: 'goal', id: g.id, label: g.name, projectId: p.id, dimensionId: d.id });
          }
          // L4+ 搜 children 的 content
          searchDescendants(g.children, 'goal', val, p.id, d.id, matches);
        });
        d.questions?.forEach(q => {
          if (q.name.toLowerCase().includes(val)) {
            matches.push({ type: 'question', id: q.id, label: q.name, projectId: p.id, dimensionId: d.id });
          }
          // L4+ 搜 children 的 content
          searchDescendants(q.children, 'question', val, p.id, d.id, matches);
        });
      });
    });
    if (matches.length > 0) {
      const next = searchMatches.length === matches.length ? (searchIndex + 1) % matches.length : 0;
      setSearchMatches(matches);
      setSearchIndex(next);
      onSelectNode(matches[next]);
    } else {
      setSearchMatches([]);
      setSearchIndex(0);
    }
  };

  // Ctrl+Z / Ctrl+Y 撤销重做 (数据操作优先, 其次视图操作)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrl = e.ctrlKey || e.metaKey;
      if (!isCtrl) return;
      if (e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          // Ctrl+Shift+Z = 重做
          if (canRedoData) onRedo?.();
          else redoView();
        } else {
          // Ctrl+Z = 撤销
          if (canUndoData) onUndo?.();
          else undoView();
        }
      } else if (e.key.toLowerCase() === 'y') {
        e.preventDefault();
        if (canRedoData) onRedo?.();
        else redoView();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undoView, redoView, onUndo, onRedo, canUndoData, canRedoData]);

  // 内联编辑状态 - 使用 SVG 坐标(无需考虑缩放/平移)，高度随内容自动拉长
  const [inlineEditing, setInlineEditing] = useState<{
    node: SelectedNode;
    svgRect: { x: number; y: number; width: number; height: number };
    value: string;
    fontSize: number;
    currentHeight: number;
  } | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  // L0 根节点简要要点编辑状态
  const [isEditingRootBrief, setIsEditingRootBrief] = useState(false);
  const [briefDraft, setBriefDraft] = useState('');
  const briefTextareaRef = useRef<HTMLTextAreaElement>(null);
  const briefPoints: string[] = (() => {
    try {
      const raw = data?.currentGoal?.brief_points;
      if (!raw) return [];
      const arr = JSON.parse(raw);
      return Array.isArray(arr) ? arr.filter((s: unknown) => typeof s === 'string') : [];
    } catch {
      return [];
    }
  })();

  // Layout config
  const H_GAP = 50;
  const V_GAP = 20;
  const DIM_H = 36;
  const ROOT_W = 170;
  // 白框区域动态高度: 根据要点内容自动换行计算
  // 每行约13字符(fontSize 10px), 每行高度16px, padding 8+8
  const BRIEF_BOX_TOP = 76; // 白框顶部相对rootY的偏移
  const BRIEF_BOX_MIN_H = 82; // 白框最小高度
  const BRIEF_LINE_H = 16; // 每行高度
  const BRIEF_CHARS_PER_LINE = 13; // 每行字符数(估算)
  const briefBoxHeight = (() => {
    if (!briefPoints.length) return BRIEF_BOX_MIN_H;
    const totalLines = briefPoints.reduce((sum, pt) => {
      // +2 是 "• " 前缀长度
      return sum + Math.max(1, Math.ceil((pt.length + 2) / BRIEF_CHARS_PER_LINE));
    }, 0);
    // 顶部padding 8 + 内容 + 底部padding 8, 至少82
    return Math.max(BRIEF_BOX_MIN_H, totalLines * BRIEF_LINE_H + 16);
  })();
  const ROOT_H = BRIEF_BOX_TOP + briefBoxHeight + 10; // 顶部内容+白框+底部margin
  const ROOT_RX = 16;
  const PROJ_W = 200;
  const PROJ_H = 56;
  const PROJ_RX = 14;
  const DIM_W = 150;
  const DIM_RX = DIM_H / 2;
  const LABEL_W = 90;
  const LABEL_H = 28;
  const LABEL_RX = LABEL_H / 2;
  const CONTENT_RX = 6;
  const SUBQ_MAX_W = 280;
  const SUBQ_LINE_H = 16;
  const SUBQ_FONT = 10;

  // 节点宽度范围
  const NODE_MIN_W = 70;
  const NODE_MAX_W = 180;
  const NODE_PAD = 16; // 左右内边距合计

  // 获取节点显示文本: L3(depth=0)显示name, L4+(depth>0)显示content
  // 因为 handleEditSave 中 L3 编辑 name 字段, L4+ 编辑 content 字段
  const getNodeText = (node: { name?: string; content?: string }, depth: number): string => {
    if (depth === 0) return node.name || node.content || '';
    return node.content || node.name || '';
  };

  // 计算 L1 项目节点自适应宽度 (取所有项目最大宽度, 保持列对齐)
  const calcProjW = (text: string): number => {
    const fontSize = 12;
    const charWidth = fontSize * 1.1;
    const segments = text.split('\n');
    const maxLineLen = Math.max(...segments.map(s => s.length), 1);
    const naturalW = maxLineLen * charWidth + 40; // 40 = 左右内边距
    return Math.min(Math.max(naturalW, 120), 260);
  };
  const adaptiveProjW = useMemo(() => {
    if (!projects || projects.length === 0) return PROJ_W;
    return Math.max(PROJ_W, ...projects.map(p => calcProjW(p.name)));
  }, [projects]);

  // 计算 L2 维度节点自适应宽度 (取所有维度最大宽度, 保持列对齐)
  const calcDimW = (text: string): number => {
    const fontSize = 11;
    const charWidth = fontSize * 1.1;
    const segments = text.split('\n');
    const maxLineLen = Math.max(...segments.map(s => s.length), 1);
    const naturalW = maxLineLen * charWidth + 24; // 24 = 左右内边距
    return Math.min(Math.max(naturalW, 80), 200);
  };
  const adaptiveDimW = useMemo(() => {
    if (!projects || projects.length === 0) return DIM_W;
    let maxW = DIM_W;
    projects.forEach(proj => {
      proj.dimensions.forEach(dim => {
        const w = calcDimW(dim.name);
        if (w > maxW) maxW = w;
      });
    });
    return maxW;
  }, [projects]);

  // 计算 L2 维度节点自适应高度
  const calcDimH = (text: string): number => {
    const fontSize = 11;
    const lineHeight = 15;
    const charWidth = fontSize * 1.1;
    const segments = text.split('\n');
    const w = calcDimW(text);
    const textW = w - 24;
    const charsPerLine = Math.max(1, Math.floor(textW / charWidth));
    const totalLines = segments.reduce((sum, seg) => sum + Math.max(1, Math.ceil(seg.length / charsPerLine)), 0);
    return Math.max(DIM_H, totalLines * lineHeight + 8);
  };

  // 根据文字内容计算节点宽高 (宽度自适应, 超长换行)
  const calculateNodeSize = (text: string, _depth: number): { width: number; height: number } => {
    const fontSize = 11;
    const lineHeight = 16;
    const charWidth = fontSize * 1.1;
    const segments = text.split('\n');
    // 最长一行的自然宽度
    const maxLineLen = Math.max(...segments.map(s => s.length), 1);
    const naturalW = maxLineLen * charWidth + NODE_PAD;
    // 限制在 [MIN, MAX] 范围内 (不再按 depth 缩减宽度)
    const width = Math.min(Math.max(naturalW, NODE_MIN_W), NODE_MAX_W);
    // 根据实际可用文字宽度计算行数
    const textW = width - NODE_PAD;
    const charsPerLine = Math.max(1, Math.floor(textW / charWidth));
    const totalLines = segments.reduce((sum, seg) => sum + Math.max(1, Math.ceil(seg.length / charsPerLine)), 0);
    const height = Math.max(LABEL_H, totalLines * lineHeight + 6);
    return { width, height };
  };

  // 计算节点子树高度 (含所有后代节点垂直排列所需空间, 用于兄弟节点间隔)
  const calculateNodeHeight = (node: { content: string; name?: string; children?: any[] }, depth: number = 0): number => {
    const ownH = calculateOwnHeight(node, depth);
    if (node.children && node.children.length > 0) {
      const childrenH = node.children.reduce((sum, child) => sum + calculateNodeHeight(child, depth + 1) + V_GAP, 0) - V_GAP;
      return Math.max(ownH, childrenH);
    }
    return ownH;
  };

  // 计算节点自身高度 (不含子节点)
  const calculateOwnHeight = (node: { content: string; name?: string }, depth: number = 0): number => {
    const text = getNodeText(node, depth);
    return calculateNodeSize(text, depth).height;
  };

  // 扁平化节点列表 (递归, 用于渲染)
  // 所有层级统一向右水平展开: 子节点排在父节点右侧, 垂直方向以父节点中心对称排列
  interface FlatNode {
    id: number;
    type: 'goal' | 'question';
    name: string;
    content: string;
    parentId: number | null;
    labelY: number;
    contentH: number;
    contentW: number;
    nodeX: number; // 节点左边缘 X = 父节点右边缘 + H_GAP
    dimensionId: number;
    projectId: number;
    parentBranchX: number; // 父节点的 branchX, 用于画从父节点到本节点的水平线
    siblingCount: number; // 兄弟节点数量
    branchX?: number; // 该节点的分支 X (有子节点时, 子节点连线的中转点)
    firstChildY?: number; // 第一个子节点的 labelY (用于画 branchX 垂直线)
    lastChildY?: number; // 最后一个子节点的 labelY
    childCount: number; // 子节点数量
    depth: number; // 节点层级深度: 0=L3, 1=L4, 2=L5, 3=L6, 4=L7...
  }

  interface FlattenResult {
    nodes: FlatNode[];
    firstY: number;
    lastY: number;
  }

  const flattenNodes = (
    nodes: any[],
    type: 'goal' | 'question',
    depth: number,
    parentRightX: number,
    parentCenterY: number,
    parentBranchX: number,
    dimensionId: number,
    projectId: number
  ): FlattenResult => {
    if (!nodes || nodes.length === 0) {
      return { nodes: [], firstY: parentCenterY, lastY: parentCenterY };
    }

    const totalH = nodes.reduce((sum, node) => sum + calculateNodeHeight(node, depth) + V_GAP, 0) - V_GAP;
    let currentY = parentCenterY - totalH / 2;

    const result: FlatNode[] = [];
    let firstY = Infinity;
    let lastY = -Infinity;

    nodes.forEach(node => {
      const ownH = calculateOwnHeight(node, depth);
      const ownW = calculateNodeSize(getNodeText(node, depth), depth).width;
      const allocatedH = calculateNodeHeight(node, depth);
      const nodeX = parentRightX + H_GAP;
      const nodeY = currentY + allocatedH / 2;
      const rightEdge = nodeX + ownW;
      const hasChildren = node.children && node.children.length > 0;
      const branchX = hasChildren ? rightEdge + 25 : undefined;

      let childResult: FlattenResult | null = null;
      if (hasChildren && branchX !== undefined) {
        childResult = flattenNodes(node.children, type, depth + 1, rightEdge, nodeY, branchX, dimensionId, projectId);
      }

      result.push({
        id: node.id,
        type,
        name: node.name || '',
        content: node.content || '',
        depth,
        parentId: node.parent_id,
        labelY: nodeY,
        contentH: ownH,
        contentW: ownW,
        nodeX,
        dimensionId,
        projectId,
        parentBranchX,
        siblingCount: nodes.length,
        branchX,
        firstChildY: childResult?.firstY,
        lastChildY: childResult?.lastY,
        childCount: node.children?.length || 0,
      });

      if (childResult) {
        result.push(...childResult.nodes);
      }

      firstY = Math.min(firstY, nodeY);
      lastY = Math.max(lastY, nodeY);

      currentY += allocatedH + V_GAP;
    });

    return { nodes: result, firstY, lastY };
  };

  // Step 1: Calculate subtree heights
  const projectSubtreeHeights = useMemo(() => {
    return projects.map(proj => {
      if (proj.dimensions.length > 0) {
        const dimHeights = proj.dimensions.map(dim => {
          const dimH = calcDimH(dim.name);
          if (dim.goals.length === 0 && dim.questions.length === 0) return dimH;
          let totalH = 0;
          dim.goals.forEach(goal => {
            totalH += calculateNodeHeight(goal, 0) + V_GAP;
          });
          dim.questions.forEach(q => {
            totalH += calculateNodeHeight(q, 0) + V_GAP;
          });
          return Math.max(dimH, totalH - V_GAP);
        });
        return dimHeights.reduce((sum, h) => sum + h, 0) + (dimHeights.length - 1) * V_GAP;
      }
      return DIM_H * 3 + V_GAP * 2;
    });
  }, [projects]);

  const totalHeight = useMemo(() => {
    const maxH = projectSubtreeHeights.reduce((sum, h) => sum + h, 0) + (projects.length - 1) * V_GAP * 2;
    return Math.max(800, maxH + 200);
  }, [projectSubtreeHeights, projects.length]);

  const projectLayouts = useMemo(() => {
    const layouts: { centerY: number; subtreeH: number }[] = [];
    let currentY = totalHeight / 2 - projectSubtreeHeights.reduce((sum, h) => sum + h, 0) / 2 - (projects.length - 1) * V_GAP;
    projects.forEach((_, i) => {
      const subtreeH = projectSubtreeHeights[i];
      layouts.push({ centerY: currentY + subtreeH / 2, subtreeH });
      currentY += subtreeH + V_GAP * 2;
    });
    return layouts;
  }, [totalHeight, projectSubtreeHeights, projects]);

  const rootX = 30;
  const rootY = totalHeight / 2 - ROOT_H / 2;
  const projX = rootX + ROOT_W + H_GAP;
  const dimX = projX + adaptiveProjW + H_GAP;

  // 滚轮缩放 (React onWheel 是 passive, 不能 preventDefault)
  const handleWheel = useCallback((e: React.WheelEvent) => {
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    pushViewHistory();
    setScale(s => Math.min(3, Math.max(0.3, s + delta)));
  }, [pushViewHistory]);

  // 鼠标拖拽平移 (支持左键和右键拖动)
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    // 编辑中禁止拖动画布
    if (inlineEditing) return;
    // 只允许左键(0)和右键(2)开始拖动
    if (e.button !== 0 && e.button !== 2) return;
    // 只在点击空白区域(非节点)时开始拖拽
    const target = e.target as Element;
    const tag = target.tagName.toLowerCase();
    if (tag === 'rect' || tag === 'text' || tag === 'g' || tag === 'line' || tag === 'circle' || target.closest('[data-node]')) return;
    // 右键拖动时阻止默认行为, 避免弹出菜单干扰
    if (e.button === 2) e.preventDefault();
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  }, [pan, inlineEditing]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    setPan({ x: dragStart.current.panX + dx, y: dragStart.current.panY + dy });
  }, [isDragging]);

  const handleMouseUp = useCallback(() => {
    if (isDragging) pushViewHistory();
    setIsDragging(false);
  }, [isDragging, pushViewHistory]);

  // 节点单击(选中+显示详情, 再次点击同一节点则取消选中)
  const handleNodeClick = (node: SelectedNode) => {
    // 如果点击的是当前已选中的节点, 则取消选中
    if (selectedNode && selectedNode.type === node.type && selectedNode.id === node.id) {
      onSelectNode(null);
    } else {
      onSelectNode(node);
    }
  };
  // 节点双击(编辑) - 无编辑权限时不响应，启动内联编辑
  const handleNodeDoubleClick = (node: SelectedNode, rect: { x: number; y: number; width: number; height: number }, fontSize: number = 12) => {
    if (!canEdit) return;
    if (node.type === 'root') {
      // root 节点: 双击编辑简要要点
      setBriefDraft(briefPoints.join('\n'));
      setIsEditingRootBrief(true);
      setTimeout(() => briefTextareaRef.current?.focus(), 0);
      return;
    }

    // 直接使用 SVG 坐标(不考虑缩放和平移)
    setInlineEditing({
      node,
      svgRect: rect,
      value: node.label,
      fontSize,
      currentHeight: rect.height,
    });

    // 延迟聚焦，确保 textarea 已渲染
    setTimeout(() => {
      textareaRef.current?.focus();
      textareaRef.current?.select();
    }, 0);
  };

  // 保存内联编辑 (允许空值保存, 用于清空节点)
  const saveInlineEdit = () => {
    if (!inlineEditing) return;
    const { node, value } = inlineEditing;
    // 允许空字符串保存 (用户可能需要故意放空节点)
    onEditNode(node, value.trim());
    setInlineEditing(null);
  };

  // 取消内联编辑
  const cancelInlineEdit = () => {
    setInlineEditing(null);
  };

  // 判断节点是否选中
  const isNodeSelected = (type: string, id: number | string) =>
    selectedNode?.type === type && selectedNode?.id === id;

  if (!data) return null;
  const rootProgress = data.projects && data.projects.length > 0
    ? Math.round(data.projects.reduce((sum, p) => sum + (p.progress || 0), 0) / data.projects.length)
    : 0;

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden min-w-0 relative">
      {/* Title bar */}
      <div className="flex items-center px-5 py-2.5 bg-white border-b border-[#e3e3e3] shrink-0">
        <span className="font-semibold text-[#333] text-base">{deptName}季度目标</span>
        <div className="w-px h-4 bg-[#d4d4d4] mx-3" />
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" className="shrink-0">
          <path d="M8 1.5L9.2 5.8L13.5 7L9.2 8.2L8 12.5L6.8 8.2L2.5 7L6.8 5.8L8 1.5Z" fill="none" stroke="#f5a623" strokeWidth="1.2"/>
        </svg>
        <span className="text-xs text-[#999] ml-1">最近更新: {new Date().toISOString().slice(0, 16).replace('T', ' ')}</span>
        {/* 搜索框 - 在标题栏右侧, 详情面板打开时跟随收缩 */}
        <div className="ml-auto flex items-center bg-[#f5f5f5] rounded-md px-3 py-1.5">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="4.5" stroke="#999" strokeWidth="1.2"/><line x1="9.5" y1="9.5" x2="13" y2="13" stroke="#999" strokeWidth="1.2"/></svg>
          <input
            ref={searchInputRef}
            type="text"
            placeholder="搜索节点..."
            className="ml-2 text-xs text-[#333] bg-transparent outline-none w-[120px] placeholder:text-[#999]"
            onKeyDown={e => { if (e.key === 'Enter') doSearch(); }}
          />
          <button
            onClick={doSearch}
            className="ml-1 px-2 py-0.5 text-xs text-[#5b8bfa] hover:text-[#4a7aea] font-medium"
            title="搜索"
          >
            搜索
          </button>
          {searchMatches.length > 0 && (
            <span className="text-[10px] text-[#999] ml-1 whitespace-nowrap">{searchIndex + 1}/{searchMatches.length}</span>
          )}
        </div>
      </div>

      {/* Mindmap Canvas - scrollable with zoom/pan */}
      <div
        className="flex-1 overflow-hidden bg-white relative"
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onContextMenu={e => e.preventDefault()}
        style={{ cursor: isDragging ? 'grabbing' : 'default' }}
      >
        {/* 浮动工具按钮 - 标题栏下方, 左上角浮动, 分组样式 */}
        <div
          className="absolute top-3 left-3 z-50 flex items-center gap-2"
          onMouseDown={e => e.stopPropagation()}
          onWheel={e => e.stopPropagation()}
        >
          {/* 撤销 / 重做 */}
          <div className="flex items-center bg-white rounded-lg border border-[#e0e0e0] overflow-hidden shadow-sm">
            <button
              onClick={() => { if (canUndoData) onUndo?.(); else undoView(); }}
              disabled={!canUndoData && !canUndo}
              className="px-2.5 py-1.5 hover:bg-[#f5f5f5] disabled:opacity-30 disabled:hover:bg-white"
              title="撤销 (Ctrl+Z)"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M4 7H10.5C12.5 7 14 8.5 14 10.5C14 12.5 12.5 14 10.5 14H7" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M7 4L4 7L7 10" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <div className="w-px h-5 bg-[#e0e0e0]" />
            <button
              onClick={() => { if (canRedoData) onRedo?.(); else redoView(); }}
              disabled={!canRedoData && !canRedo}
              className="px-2.5 py-1.5 hover:bg-[#f5f5f5] disabled:opacity-30 disabled:hover:bg-white"
              title="重做 (Ctrl+Y)"
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                <path d="M12 7H5.5C3.5 7 2 8.5 2 10.5C2 12.5 3.5 14 5.5 14H9" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M9 4L12 7L9 10" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>

          {/* 缩放控制 */}
          <div className="flex items-center bg-white rounded-lg border border-[#e0e0e0] overflow-hidden shadow-sm">
            <button
              onClick={() => { pushViewHistory(); setScale(s => Math.max(0.3, s - 0.2)); }}
              className="px-2.5 py-1.5 hover:bg-[#f5f5f5] text-[#555]"
              title="缩小"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><line x1="3" y1="7" x2="11" y2="7" stroke="#555" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
            <span className="px-2 py-1.5 text-xs text-[#333] font-medium min-w-[44px] text-center select-none">{Math.round(scale * 100)}%</span>
            <button
              onClick={() => { pushViewHistory(); setScale(s => Math.min(3, s + 0.2)); }}
              className="px-2.5 py-1.5 hover:bg-[#f5f5f5] text-[#555]"
              title="放大"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none"><line x1="3" y1="7" x2="11" y2="7" stroke="#555" strokeWidth="1.5" strokeLinecap="round"/><line x1="7" y1="3" x2="7" y2="11" stroke="#555" strokeWidth="1.5" strokeLinecap="round"/></svg>
            </button>
          </div>

          {/* 全屏 */}
          <div className="flex items-center bg-white rounded-lg border border-[#e0e0e0] overflow-hidden shadow-sm">
            <button
              onClick={() => onToggleFullscreen?.()}
              className="flex items-center gap-1 px-2.5 py-1.5 hover:bg-[#f5f5f5] text-[#555]"
              title={fullscreen ? '退出全屏' : '全屏显示'}
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M3 6V3H6M8 3H11V6M11 8V11H8M6 11H3V8" stroke="#555" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
              <span className="text-xs text-[#333] font-medium">{fullscreen ? '退出全屏' : '全屏'}</span>
            </button>
          </div>
        </div>

        <svg
          ref={svgRef}
          width="2400"
          height={totalHeight}
          className="block"
          style={{ overflow: 'visible', transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transformOrigin: '0 0', transition: isDragging ? 'none' : 'transform 0.1s' }}
        >
          <defs>
            <filter id="shadow" x="-4%" y="-4%" width="108%" height="108%">
              <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.08"/>
            </filter>
          </defs>

          {/* ===== L0 ROOT NODE ===== */}
          {(() => {
            const rootMidY = rootY + ROOT_H / 2;
            const rootRightX = rootX + ROOT_W;
            const isSel = isNodeSelected('root', deptId);
            // 计算根节点头像: 个人脑图用目标用户头像, 部门脑图用部门负责人头像
            const avatarInfo = (() => {
              if (userName) {
                // 个人脑图: 目标用户头像
                return { url: userAvatar || '', name: userName };
              }
              // 部门脑图: 找到部门负责人头像
              const dept = data?.orgTree.departments.find(d => d.id === deptId);
              const head = dept?.members.find(m => m.position === 'dept_head' || m.role === '负责人');
              return { url: head?.avatar_url || '', name: head?.name || dept?.name || deptName };
            })();
            return (
              <g
                data-node="root"
                style={{ cursor: 'pointer' }}
                onClick={() => handleNodeClick({ type: 'root', id: deptId, label: `${deptName}季度目标` })}
                onDoubleClick={() => handleNodeDoubleClick({ type: 'root', id: deptId, label: `${deptName}季度目标` }, { x: rootX, y: rootY, width: ROOT_W, height: ROOT_H })}
              >
                <rect x={rootX} y={rootY} width={ROOT_W} height={ROOT_H} rx={ROOT_RX} fill="#2a82e4" filter="url(#shadow)" stroke={isSel ? '#f5a623' : 'none'} strokeWidth={isSel ? 3 : 0} />
                {/* 头像 - 与两行文字视觉中心对齐 (第一行 y=30, 第二行 y=48, 视觉中心约 y=35) */}
                <foreignObject x={rootX + 14} y={rootY + 17} width={36} height={36}>
                  {avatarInfo.url ? (
                    <div style={{ borderRadius: '50%', overflow: 'hidden', width: 36, height: 36 }}>
                      <img src={avatarInfo.url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ) : (
                    (() => {
                      const color = getAvatarColor(avatarInfo.name);
                      return (
                        <div style={{ borderRadius: '50%', overflow: 'hidden', width: 36, height: 36, backgroundColor: color.bg, color: color.text, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 600 }}>
                          {getAvatarInitial(avatarInfo.name)}
                        </div>
                      );
                    })()
                  )}
                </foreignObject>
                {/* 第一行: 部门名称 (标题) */}
                <text x={rootX + 58} y={rootY + 30} fill="white" fontSize="14" fontWeight="600" textAnchor="start" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{deptName}</text>
                {/* 第二行: Q几季度目标 (小字, 根据季度动态变化) */}
                <text x={rootX + 58} y={rootY + 48} fill="rgba(255,255,255,0.8)" fontSize="11" textAnchor="start" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{goalName}</text>
                <rect x={rootX + 20} y={rootY + 60} width={ROOT_W - 55} height="5" rx="2.5" fill="rgba(255,255,255,0.3)" />
                <rect x={rootX + 20} y={rootY + 60} width={(ROOT_W - 55) * rootProgress / 100} height="5" rx="2.5" fill="white" />
                <text x={rootX + ROOT_W - 10} y={rootY + 65} fill="rgba(255,255,255,0.9)" fontSize="10" textAnchor="end" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{rootProgress}%</text>
                {/* 白框: 简要要点 (可双击编辑) */}
                <rect x={rootX + 12} y={rootY + BRIEF_BOX_TOP} width={ROOT_W - 24} height={briefBoxHeight} rx={8} fill="white" />
                {!isEditingRootBrief && (
                  briefPoints.length > 0 ? (
                    <foreignObject x={rootX + 12} y={rootY + BRIEF_BOX_TOP} width={ROOT_W - 24} height={briefBoxHeight}>
                      <div
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          if (!canEdit) return;
                          setBriefDraft(briefPoints.join('\n'));
                          setIsEditingRootBrief(true);
                          setTimeout(() => briefTextareaRef.current?.focus(), 0);
                        }}
                        style={{
                          width: '100%',
                          height: '100%',
                          padding: '8px 10px',
                          boxSizing: 'border-box',
                          fontSize: '10px',
                          fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                          color: '#333',
                          lineHeight: 1.4,
                          overflow: 'hidden',
                          cursor: canEdit ? 'text' : 'default',
                        }}
                      >
                        {briefPoints.map((pt, idx) => (
                          <div key={idx} style={{ display: 'flex', marginBottom: 2 }}>
                            <span style={{ flexShrink: 0, marginRight: 4 }}>•</span>
                            <span style={{ wordBreak: 'break-all', whiteSpace: 'pre-wrap' }}>{pt}</span>
                          </div>
                        ))}
                      </div>
                    </foreignObject>
                  ) : (
                    canEdit ? (
                      <text
                        x={rootX + 22}
                        y={rootY + BRIEF_BOX_TOP + 16}
                        fill="#bbb"
                        fontSize="10"
                        fontFamily="PingFang SC, Microsoft YaHei, sans-serif"
                        style={{ pointerEvents: 'none' }}
                      >双击编辑要点</text>
                    ) : null
                  )
                )}
                {isEditingRootBrief && (
                  <foreignObject x={rootX + 12} y={rootY + BRIEF_BOX_TOP} width={ROOT_W - 24} height={briefBoxHeight}>
                    <textarea
                      ref={briefTextareaRef}
                      value={briefDraft}
                      onChange={e => setBriefDraft(e.target.value)}
                      onBlur={() => {
                        const arr = briefDraft.split('\n').map(s => s.trim()).filter(Boolean);
                        setIsEditingRootBrief(false);
                        if (onUpdateRootBrief) onUpdateRootBrief(arr);
                      }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                          e.preventDefault();
                          (e.target as HTMLTextAreaElement).blur();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          setIsEditingRootBrief(false);
                        }
                      }}
                      placeholder="每行一个要点..."
                      style={{
                        width: '100%',
                        height: '100%',
                        border: 'none',
                        outline: 'none',
                        resize: 'none',
                        padding: '8px 10px',
                        boxSizing: 'border-box',
                        fontSize: '10px',
                        fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                        color: '#333',
                        background: 'white',
                        borderRadius: 8,
                        lineHeight: '1.4',
                      }}
                    />
                  </foreignObject>
                )}
                {/* Root → each project */}
                {projects.map((proj, i) => {
                  const projCY = projectLayouts[i].centerY;
                  const midX = (rootRightX + projX) / 2;
                  return (
                    <g key={proj.id}>
                      <path d={`M${rootRightX},${rootMidY} C${midX},${rootMidY} ${midX},${projCY} ${projX},${projCY}`} fill="none" stroke={proj.color} strokeWidth="2" />
                    </g>
                  );
                })}
              </g>
            );
          })()}

          {/* ===== L1 PROJECT NODES + L2+ CHILDREN ===== */}
          {projects.map((proj, pi) => {
            const projCenterY = projectLayouts[pi].centerY;
            const projW = adaptiveProjW;
            const projY = projCenterY - PROJ_H / 2;
            const projRightX = projX + projW;
            const color = proj.color;
            const isProjSel = isNodeSelected('project', proj.id);

            const projNode = (
              <g
                key={`proj-${proj.id}`}
                data-node="project"
                style={{ cursor: 'pointer' }}
                onClick={() => handleNodeClick({ type: 'project', id: proj.id, label: proj.name, projectId: proj.id })}
                onDoubleClick={() => handleNodeDoubleClick({ type: 'project', id: proj.id, label: proj.name, projectId: proj.id }, { x: projX, y: projY, width: projW, height: PROJ_H })}
              >
                <rect x={projX} y={projY} width={projW} height={PROJ_H} rx={PROJ_RX} fill="white" stroke={isProjSel ? '#f5a623' : color} strokeWidth={isProjSel ? 2.5 : 1.5} filter="url(#shadow)" />
                {/* 项目名称 - 使用 foreignObject 支持换行和自适应 */}
                <foreignObject x={projX + 8} y={projY + 6} width={projW - 16} height={24} style={{ pointerEvents: 'none' }}>
                  <div style={{
                    fontSize: '12px',
                    fontWeight: 500,
                    fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                    color: '#333',
                    textAlign: 'center',
                    lineHeight: '1.3',
                    wordBreak: 'break-word',
                    overflowWrap: 'break-word',
                    whiteSpace: 'pre-wrap',
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>{proj.name}</div>
                </foreignObject>
                <text x={projX + 18} y={projY + 40} fill="#999" fontSize="9" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">进度：</text>
                <rect x={projX + 48} y={projY + 33} width={100} height={4} rx={2} fill="#ededed" />
                <rect x={projX + 48} y={projY + 33} width={100 * proj.progress / 100} height={4} rx={2} fill={color} />
                <text x={projX + 156} y={projY + 40} fill="#999" fontSize="9" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{proj.progress}%</text>
              </g>
            );

            if (proj.dimensions.length > 0 && !collapsedNodes[`project-${proj.id}`]) {
              const branchX = projRightX + 25;
              let dimCurrentY = projCenterY - projectSubtreeHeights[pi] / 2;
              const dimLayouts: { centerY: number; subtreeH: number }[] = [];
              proj.dimensions.forEach(dim => {
                const dimH = calcDimH(dim.name);
                let subtreeH = dimH;
                if (dim.goals.length > 0 || dim.questions.length > 0) {
                  let contentH = 0;
                  dim.goals.forEach(goal => { contentH += calculateNodeHeight(goal, 0) + V_GAP; });
                  dim.questions.forEach(q => { contentH += calculateNodeHeight(q, 0) + V_GAP; });
                  subtreeH = Math.max(dimH, contentH - V_GAP);
                }
                dimLayouts.push({ centerY: dimCurrentY + subtreeH / 2, subtreeH });
                dimCurrentY += subtreeH + V_GAP;
              });

              const dimConnections = (
                <g key={`dim-conn-${proj.id}`}>
                  <line x1={projRightX} y1={projCenterY} x2={branchX} y2={projCenterY} stroke={color} strokeWidth="1.5" />
                  <line x1={branchX} y1={dimLayouts[0].centerY} x2={branchX} y2={dimLayouts[dimLayouts.length - 1].centerY} stroke={color} strokeWidth="1" />
                  {dimLayouts.map((dl, di) => <line key={di} x1={branchX} y1={dl.centerY} x2={dimX} y2={dl.centerY} stroke={color} strokeWidth="1.5" />)}
                </g>
              );

              const dimElements = proj.dimensions.map((dim, di) => {
                const dimCenterY = dimLayouts[di].centerY;
                const isDimSel = isNodeSelected('dimension', dim.id);
                const dimW = adaptiveDimW;
                const dimH = calcDimH(dim.name);
                const dimTopY = dimCenterY - dimH / 2;
                const dimNode = (
                  <rect x={dimX} y={dimTopY} width={dimW} height={dimH} rx={DIM_RX} fill="white" stroke={isDimSel ? '#f5a623' : color} strokeWidth={isDimSel ? 2.5 : 1.5} />
                );
                // 维度名称 - 使用 foreignObject 支持换行和自适应
                const dimText = (
                  <foreignObject x={dimX + 6} y={dimTopY + 4} width={dimW - 12} height={dimH - 8} style={{ pointerEvents: 'none' }}>
                    <div style={{
                      fontSize: '11px',
                      fontWeight: 500,
                      fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                      color: '#333',
                      textAlign: 'center',
                      lineHeight: '1.3',
                      wordBreak: 'break-word',
                      overflowWrap: 'break-word',
                      whiteSpace: 'pre-wrap',
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      height: '100%',
                    }}>{dim.name}</div>
                  </foreignObject>
                );

                if (dim.goals.length === 0 && dim.questions.length === 0) {
                  return (
                    <g
                      key={`dim-${dim.id}`}
                      data-node="dimension"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleNodeClick({ type: 'dimension', id: dim.id, label: dim.name, projectId: proj.id, dimensionId: dim.id })}
                      onDoubleClick={() => handleNodeDoubleClick({ type: 'dimension', id: dim.id, label: dim.name, projectId: proj.id, dimensionId: dim.id }, { x: dimX, y: dimTopY, width: dimW, height: dimH })}
                    >
                      {dimNode}
                      {dimText}
                    </g>
                  );
                }

                const dimCollapsed = collapsedNodes[`dimension-${dim.id}`];
                const dimRightEdge = dimX + dimW;
                const trunkX = dimRightEdge + 25;
                // goals 和 questions 分开排列, 整体以 dimCenterY 居中
                const goalsTotalH = dim.goals.reduce((s, g) => s + calculateNodeHeight(g, 0) + V_GAP, 0) - (dim.goals.length > 0 ? V_GAP : 0);
                const questionsTotalH = dim.questions.reduce((s, q) => s + calculateNodeHeight(q, 0) + V_GAP, 0) - (dim.questions.length > 0 ? V_GAP : 0);
                const totalContentH = (goalsTotalH > 0 ? goalsTotalH : 0) + (questionsTotalH > 0 ? questionsTotalH : 0) + ((dim.goals.length > 0 && dim.questions.length > 0) ? V_GAP : 0);
                const contentStartY = dimCenterY - totalContentH / 2;
                const goalsCenterY = dim.goals.length > 0 ? contentStartY + goalsTotalH / 2 : dimCenterY;
                const questionsCenterY = dim.questions.length > 0 ? contentStartY + goalsTotalH + (dim.goals.length > 0 ? V_GAP : 0) + questionsTotalH / 2 : dimCenterY;

                // 递归扁平化所有节点 (含子节点), 统一向右水平展开
                const goalResult = flattenNodes(dim.goals, 'goal', 0, dimRightEdge, goalsCenterY, trunkX, dim.id, proj.id);
                const questionResult = flattenNodes(dim.questions, 'question', 0, dimRightEdge, questionsCenterY, trunkX, dim.id, proj.id);
                const rows: FlatNode[] = [...goalResult.nodes, ...questionResult.nodes];
                const firstChildY = Math.min(goalResult.firstY, questionResult.firstY);
                const lastChildY = Math.max(goalResult.lastY, questionResult.lastY);

                return (
                  <g key={`dim-${dim.id}`}>
                    {/* Dimension 节点 */}
                    <g
                      data-node="dimension"
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleNodeClick({ type: 'dimension', id: dim.id, label: dim.name, projectId: proj.id, dimensionId: dim.id })}
                      onDoubleClick={() => handleNodeDoubleClick({ type: 'dimension', id: dim.id, label: dim.name, projectId: proj.id, dimensionId: dim.id }, { x: dimX, y: dimTopY, width: dimW, height: dimH })}
                    >
                      {dimNode}
                      {dimText}
                    </g>
                    {/* Dimension → 子节点 连接线 */}
                    {!dimCollapsed && rows.length > 0 && (
                      <>
                        {/* L2 右边缘 → trunkX 水平线 */}
                        <line x1={dimRightEdge} y1={dimCenterY} x2={trunkX} y2={dimCenterY} stroke={color} strokeWidth="1.5" />
                        {/* trunkX 垂直线: 从 dimCenterY 延伸到所有 L3 节点范围 */}
                        <line x1={trunkX} y1={Math.min(dimCenterY, firstChildY)} x2={trunkX} y2={Math.max(dimCenterY, lastChildY)} stroke={color} strokeWidth="1.5" />
                      </>
                    )}
                    {/* 折叠/展开按钮 - 展开状态: hover 显示圈+减号; 收缩状态: 常显圈+数量 */}
                    <g
                      className="cursor-pointer"
                      onClick={(e) => { e.stopPropagation(); toggleCollapse(`dimension-${dim.id}`); }}
                      style={{ opacity: dimCollapsed ? 1 : 0, transition: 'opacity 0.2s' }}
                      onMouseEnter={(e) => { (e.currentTarget as SVGGElement).style.opacity = '1'; }}
                      onMouseLeave={(e) => { (e.currentTarget as SVGGElement).style.opacity = dimCollapsed ? '1' : '0'; }}
                    >
                      <circle cx={trunkX} cy={dimCenterY} r="12" fill="transparent" />
                      <circle cx={trunkX} cy={dimCenterY} r="10" fill="white" stroke={color} strokeWidth="1.5" />
                      {dimCollapsed ? (
                        // 收缩状态: 圈+数量
                        <text x={trunkX} y={dimCenterY + 4} fill={color} fontSize="10" fontWeight="600" textAnchor="middle" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{rows.length}</text>
                      ) : (
                        // 展开状态: 圈+减号
                        <line x1={trunkX - 4} y1={dimCenterY} x2={trunkX + 4} y2={dimCenterY} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
                      )}
                    </g>
                    {!dimCollapsed && rows.map((row, ri) => {
                      // 统一节点渲染: 宽度自适应文字, 高度自适应文字, 按 depth 缩进
                      const nodeW = row.contentW;
                      const nodeX = row.nodeX;
                      const nodeH = row.contentH;
                      const nodeTopY = row.labelY - nodeH / 2;
                      // 显示文本: L3(depth=0)显示name, L4+(depth>0)显示content
                      const displayText = getNodeText(row, row.depth);
                      // 节点类型: depth=0 是 goal/question, depth>0 是 goal_content/question_content
                      const nodeType = row.depth === 0
                        ? (row.type === 'goal' ? 'goal' : 'question')
                        : (row.type === 'goal' ? 'goal_content' : 'question_content');
                      const node = {
                        type: nodeType as 'goal' | 'question' | 'goal_content' | 'question_content',
                        id: row.id,
                        label: displayText,
                        projectId: proj.id,
                        dimensionId: dim.id,
                      };
                      const isSel = isNodeSelected(nodeType, row.id);
                      return (
                        <g key={`row-${ri}`}>
                          {/* 连接线: 从父节点的 branchX 水平连线到本节点 (所有层级统一, 粗细一致) */}
                          <line x1={row.parentBranchX} y1={row.labelY} x2={nodeX} y2={row.labelY} stroke={color} strokeWidth="1.5" />
                          {/* 父节点有子节点时: 画 父节点右边缘→branchX 水平线 + branchX 垂直线 */}
                          {row.branchX !== undefined && row.firstChildY !== undefined && row.lastChildY !== undefined && row.childCount >= 1 && (
                            <>
                              {/* 父节点右边缘 → branchX 水平线 (在父节点 labelY 高度) */}
                              <line x1={nodeX + nodeW} y1={row.labelY} x2={row.branchX} y2={row.labelY} stroke={color} strokeWidth="1.5" />
                              {/* branchX 垂直线: 从父节点 labelY 到最远子节点 (独生子女时长度为0不显示) */}
                              <line x1={row.branchX} y1={Math.min(row.labelY, row.firstChildY)} x2={row.branchX} y2={Math.max(row.labelY, row.lastChildY)} stroke={color} strokeWidth="1.5" />
                            </>
                          )}
                          {/* 统一节点框 */}
                          <g
                            data-node={nodeType}
                            style={{ cursor: 'pointer' }}
                            onClick={() => handleNodeClick({ ...node, depth: row.depth })}
                            onDoubleClick={() => handleNodeDoubleClick(node, { x: nodeX, y: nodeTopY, width: nodeW, height: nodeH })}
                          >
                            <rect
                              x={nodeX} y={nodeTopY} width={nodeW} height={nodeH} rx={CONTENT_RX}
                              fill={isSel ? '#fff3e0' : (row.depth === 0 ? 'white' : '#f0f5ff')}
                              stroke={isSel ? '#f5a623' : color}
                              strokeWidth={isSel ? 2 : 1.5}
                            />
                            <foreignObject x={nodeX + 8} y={nodeTopY + 2} width={Math.max(nodeW - 16, 10)} height={Math.max(nodeH - 4, 10)} style={{ pointerEvents: 'none' }}>
                              <div style={{
                                fontSize: '11px',
                                fontWeight: row.depth === 0 ? 600 : 400,
                                fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                                color: '#454f5a',
                                lineHeight: '1.4',
                                wordBreak: 'break-word',
                                overflowWrap: 'break-word',
                                whiteSpace: 'pre-wrap',
                                width: '100%',
                                height: '100%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                textAlign: 'center',
                              }}>{displayText}</div>
                            </foreignObject>
                          </g>
                        </g>
                      );
                    })}
                  </g>
                );
              });

              return (
                <g key={`project-${proj.id}`}>
                  {projNode}
                  {dimConnections}
                  {dimElements}
                  {/* 折叠/展开按钮 - 展开状态: hover 显示圈+减号; 收缩状态: 常显圈+数量 */}
                  <g
                    className="cursor-pointer"
                    onClick={(e) => { e.stopPropagation(); toggleCollapse(`project-${proj.id}`); }}
                    style={{ opacity: collapsedNodes[`project-${proj.id}`] ? 1 : 0, transition: 'opacity 0.2s' }}
                    onMouseEnter={(e) => { (e.currentTarget as SVGGElement).style.opacity = '1'; }}
                    onMouseLeave={(e) => { (e.currentTarget as SVGGElement).style.opacity = collapsedNodes[`project-${proj.id}`] ? '1' : '0'; }}
                  >
                    <circle cx={branchX} cy={projCenterY} r="12" fill="transparent" />
                    <circle cx={branchX} cy={projCenterY} r="10" fill="white" stroke={color} strokeWidth="1.5" />
                    {collapsedNodes[`project-${proj.id}`] ? (
                      // 收缩状态: 圈+数量
                      <text x={branchX} y={projCenterY + 4} fill={color} fontSize="10" fontWeight="600" textAnchor="middle" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{proj.dimensions.length}</text>
                    ) : (
                      // 展开状态: 圈+减号
                      <line x1={branchX - 4} y1={projCenterY} x2={branchX + 4} y2={projCenterY} stroke={color} strokeWidth="1.5" strokeLinecap="round" />
                    )}
                  </g>
                </g>
              );
            } else {
              // 收缩状态: 仅当有子节点时才显示连线 + 圈+数量
              const branchX = projRightX + 25;
              return (
                <g key={`project-${proj.id}`}>
                  {projNode}
                  {proj.dimensions.length > 0 && (
                    <>
                      {/* 收缩状态: 连线从 project 到折叠按钮 */}
                      <line x1={projRightX} y1={projCenterY} x2={branchX} y2={projCenterY} stroke={color} strokeWidth="1.5" />
                      <g
                        className="cursor-pointer"
                        onClick={(e) => { e.stopPropagation(); toggleCollapse(`project-${proj.id}`); }}
                      >
                        <circle cx={branchX} cy={projCenterY} r="12" fill="transparent" />
                        <circle cx={branchX} cy={projCenterY} r="10" fill="white" stroke={color} strokeWidth="1.5" />
                        <text x={branchX} y={projCenterY + 4} fill={color} fontSize="10" fontWeight="600" textAnchor="middle" fontFamily="PingFang SC, Microsoft YaHei, sans-serif">{proj.dimensions.length}</text>
                      </g>
                    </>
                  )}
                </g>
              );
            }
          })}

          {/* 内联编辑 - 直接在节点框内编辑(foreignObject)，高度随内容自动拉长 */}
          {inlineEditing && (
            <foreignObject
              x={inlineEditing.svgRect.x}
              y={inlineEditing.svgRect.y}
              width={inlineEditing.svgRect.width}
              height={inlineEditing.currentHeight}
            >
              <textarea
                ref={textareaRef}
                value={inlineEditing.value}
                onChange={(e) => {
                  const newVal = e.target.value;
                  // 根据 scrollHeight 自动拉长高度
                  const ta = e.target;
                  ta.style.height = 'auto';
                  const newH = Math.max(inlineEditing.svgRect.height, ta.scrollHeight);
                  ta.style.height = `${newH}px`;
                  setInlineEditing({ ...inlineEditing, value: newVal, currentHeight: newH });
                }}
                onBlur={saveInlineEdit}
                onKeyDown={(e) => {
                  // 回车 = 换行 (不保存)
                  // Escape = 取消编辑
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    cancelInlineEdit();
                  }
                  // 阻止事件冒泡，避免触发画布拖拽/缩放
                  e.stopPropagation();
                }}
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                style={{
                  width: '100%',
                  height: '100%',
                  fontSize: `${inlineEditing.fontSize}px`,
                  fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif',
                  border: '2px solid #5b8bfa',
                  borderRadius: '4px',
                  padding: '4px 8px',
                  outline: 'none',
                  resize: 'none',
                  backgroundColor: 'white',
                  lineHeight: '1.4',
                  boxSizing: 'border-box',
                  textAlign: 'center',
                  overflow: 'hidden',
                }}
              />
            </foreignObject>
          )}
        </svg>
      </div>
    </div>
  );
}

// --- 文件扩展名图标 (根据文件类型显示不同颜色标签) ---
function FileExtIcon({ name }: { name: string }) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  const config: Record<string, { label: string; bg: string; color: string }> = {
    pdf: { label: 'PDF', bg: '#fee', color: '#f5222d' },
    doc: { label: 'W', bg: '#e8f0fe', color: '#2b579a' },
    docx: { label: 'W', bg: '#e8f0fe', color: '#2b579a' },
    ppt: { label: 'P', bg: '#fff3e0', color: '#d24726' },
    pptx: { label: 'P', bg: '#fff3e0', color: '#d24726' },
    xls: { label: 'X', bg: '#e8f5e9', color: '#217346' },
    xlsx: { label: 'X', bg: '#e8f5e9', color: '#217346' },
    txt: { label: 'T', bg: '#f0f0f0', color: '#666' },
    zip: { label: 'Z', bg: '#f3e5f5', color: '#7b1fa2' },
    rar: { label: 'Z', bg: '#f3e5f5', color: '#7b1fa2' },
  };
  const imgExts = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);
  if (imgExts.has(ext)) {
    return <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-[9px] font-bold" style={{ background: '#e3f2fd', color: '#1976d2' }}>IMG</span>;
  }
  const c = config[ext] || { label: 'F', bg: '#f0f0f0', color: '#999' };
  return <span className="shrink-0 inline-flex items-center justify-center w-5 h-5 rounded text-[9px] font-bold" style={{ background: c.bg, color: c.color }}>{c.label}</span>;
}

// --- 周进度表单 (L7 节点) ---
function WeeklyProgressForm({
  selectedNode,
  canEdit,
  goalYear,
  goalQuarter,
}: {
  selectedNode: SelectedNode;
  canEdit?: boolean;
  goalYear?: number;
  goalQuarter?: string;
}) {
  // 根据当前选中的季度目标生成本季度周次选项 (13周, 从周一开始)
  // 注意: 必须根据选中季度的 year/quarter 计算, 而非系统时间, 否则跨季度时周次不会跟随切换
  const weekOptions = useMemo(() => {
    const now = new Date();
    const year = goalYear || now.getFullYear();
    const quarterStr = goalQuarter || `Q${Math.ceil((now.getMonth() + 1) / 3)}`;
    const qNum = parseInt(quarterStr.replace('Q', ''));
    const quarterStartMonth = (qNum - 1) * 3;
    const qStart = new Date(year, quarterStartMonth, 1);
    const day = qStart.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    qStart.setDate(qStart.getDate() + diff);
    const opts: { label: string; value: string }[] = [];
    for (let i = 0; i < 13; i++) {
      const start = new Date(qStart);
      start.setDate(qStart.getDate() + i * 7);
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      const fmt = (d: Date) => `${d.getMonth() + 1}.${d.getDate()}`;
      const label = `第${i + 1}周(${fmt(start)}-${fmt(end)})`;
      opts.push({ label, value: label });
    }
    return opts;
  }, [goalYear, goalQuarter]);

  const [weekLabel, setWeekLabel] = useState(weekOptions[0]?.value || '');
  // 季度切换后 weekOptions 重新计算, weekLabel 重置为新季度的第1周 (避免残留旧季度的周次)
  useEffect(() => {
    setWeekLabel(weekOptions[0]?.value || '');
  }, [weekOptions]);
  const [cardPoint, setCardPoint] = useState('');
  const [solution, setSolution] = useState('');
  const [summary, setSummary] = useState('');
  // plan_url 存储为 JSON 数组字符串: [{"url":"...","name":"..."}], 兼容旧的单字符串数据
  const [planFiles, setPlanFiles] = useState<{ url: string; name: string }[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const MAX_FILES = 5;

  // 从 selectedNode.type 推导 target_type: goal*/goal_content → goal, question*/question_content → question
  const targetType = selectedNode.type === 'goal' || selectedNode.type === 'goal_content'
    ? 'goal'
    : selectedNode.type === 'question' || selectedNode.type === 'question_content'
    ? 'question'
    : null;
  const targetId = Number(selectedNode.id);

  // 解析 plan_url: 兼容旧的单字符串格式和新的 JSON 数组格式
  const parsePlanFiles = (planUrl: string | null): { url: string; name: string }[] => {
    if (!planUrl) return [];
    // 尝试解析 JSON 数组
    if (planUrl.startsWith('[')) {
      try {
        const arr = JSON.parse(planUrl);
        if (Array.isArray(arr)) return arr;
      } catch { /* fall through */ }
    }
    // 旧格式: 单个 URL 字符串
    return [{ url: planUrl, name: planUrl.split('/').pop() || '方案文件' }];
  };

  // 加载当前节点+周次的周进度
  const load = useCallback(() => {
    if (!targetType || !weekLabel) return;
    setLoading(true);
    fetch(`/api/weekly-progress?target_type=${targetType}&target_id=${targetId}&week_label=${encodeURIComponent(weekLabel)}`)
      .then(res => res.json())
      .then(json => {
        if (json.success && json.data) {
          const d = json.data as WeeklyProgress;
          setCardPoint(d.card_point || '');
          setSolution(d.solution || '');
          setSummary(d.summary || '');
          setPlanFiles(parsePlanFiles(d.plan_url));
        } else {
          setCardPoint('');
          setSolution('');
          setSummary('');
          setPlanFiles([]);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [targetType, targetId, weekLabel]);

  useEffect(() => {
    load();
  }, [load]);

  // 用 ref 保存最新的表单值, 避免 scheduleSave 闭包捕获到旧值
  const valuesRef = useRef({ cardPoint, solution, summary, planFiles });
  useEffect(() => {
    valuesRef.current = { cardPoint, solution, summary, planFiles };
  }, [cardPoint, solution, summary, planFiles]);

  // 防抖保存
  const scheduleSave = useCallback(() => {
    if (!canEdit || !targetType) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    setSaving(true);
    saveTimer.current = setTimeout(async () => {
      try {
        const v = valuesRef.current;
        await fetch('/api/weekly-progress', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            target_type: targetType,
            target_id: targetId,
            week_label: weekLabel,
            card_point: v.cardPoint,
            solution: v.solution,
            summary: v.summary,
            // 多文件序列化为 JSON 字符串存储, 空数组存 null 避免残留旧数据
            plan_url: v.planFiles.length > 0 ? JSON.stringify(v.planFiles) : null,
          }),
        });
      } catch (err) {
        console.error('保存周进度失败:', err);
      } finally {
        setSaving(false);
      }
    }, 800);
  }, [canEdit, targetType, targetId, weekLabel]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !targetType) return;
    // 限制总文件数不超过 MAX_FILES
    const remaining = MAX_FILES - planFiles.length;
    if (remaining <= 0) {
      alert(`最多上传 ${MAX_FILES} 个文件`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    const toUpload = Array.from(files).slice(0, remaining);
    setUploading(true);
    const newFiles: { url: string; name: string }[] = [];
    try {
      for (const file of toUpload) {
        const form = new FormData();
        form.append('plan', file);
        form.append('target_type', targetType);
        form.append('target_id', String(targetId));
        const res = await fetch('/api/upload/plan', { method: 'POST', body: form });
        const json = await res.json();
        if (json.success && json.data?.plan_url) {
          newFiles.push({ url: json.data.plan_url, name: file.name });
        } else {
          alert(`${file.name} 上传失败: ${json.error || '未知错误'}`);
        }
      }
      if (newFiles.length > 0) {
        setPlanFiles(prev => [...prev, ...newFiles]);
        scheduleSave();
      }
    } catch (err) {
      console.error('上传方案失败:', err);
      alert('上传失败');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const removeFile = (idx: number) => {
    setPlanFiles(prev => prev.filter((_, i) => i !== idx));
    scheduleSave();
  };

  const SectionLabel = ({ children }: { children: React.ReactNode }) => (
    <h4 className="text-sm font-medium text-[#333] mb-2">{children}</h4>
  );

  return (
    <div className="space-y-5">
      {saving && (
        <div className="fixed top-3 right-3 z-50 text-[11px] text-[#5b8bfa] bg-white border border-[#e3e3e3] px-2 py-1 rounded shadow-sm">
          保存中...
        </div>
      )}

      {/* 方案上传 */}
      <div>
        <SectionLabel>方案 ({planFiles.length}/{MAX_FILES})</SectionLabel>
        <input ref={fileInputRef} type="file" multiple className="hidden" onChange={handleFileChange} disabled={!canEdit || uploading || planFiles.length >= MAX_FILES} />
        {planFiles.length === 0 ? (
          /* 空状态: 显示上传区域 */
          <div className="border border-[#e3e3e3] rounded-lg p-4 flex flex-col items-center justify-center text-center bg-white">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none" className="mb-2 text-[#999]">
              <path d="M16 2V22M16 2L10 8M16 2L22 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2 20V26C2 27.1 2.9 28 4 28H28C29.1 28 30 27.1 30 26V20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            <p className="text-xs text-[#999] mb-1">上传方案</p>
            <p className="text-[10px] text-[#bbb] mb-2">支持图片、PDF、Word、PPT、Excel等格式, 最多 {MAX_FILES} 个</p>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={!canEdit || uploading}
              className="px-4 py-1.5 text-xs bg-[#5b8bfa] text-white rounded-md hover:bg-[#4a7aea] disabled:opacity-50"
            >
              {uploading ? '上传中...' : '选择文件'}
            </button>
          </div>
        ) : (
          /* 有文件: 显示文件列表 + 上传按钮 */
          <div className="border border-[#e3e3e3] rounded-lg p-3 bg-white space-y-2">
            {planFiles.map((f, idx) => (
              <div key={idx} className="flex items-center justify-between gap-2 px-2 py-1.5 bg-[#f7f8fa] rounded text-xs">
                <button
                  onClick={() => window.open(`/preview?url=${encodeURIComponent(f.url)}&name=${encodeURIComponent(f.name)}`, '_blank')}
                  className="flex items-center gap-2 truncate flex-1 hover:underline text-left"
                >
                  <FileExtIcon name={f.name} />
                  <span className="text-[#2a82e4] truncate">{f.name}</span>
                </button>
                {canEdit && (
                  <button onClick={() => removeFile(idx)} className="text-[#f5222d] hover:underline shrink-0">删除</button>
                )}
              </div>
            ))}
            {uploading && (
              <p className="text-[10px] text-[#999] text-center py-1">上传中...</p>
            )}
            {canEdit && planFiles.length < MAX_FILES && !uploading && (
              <button
                onClick={() => fileInputRef.current?.click()}
                className="w-full py-1.5 text-xs border border-dashed border-[#5b8bfa] text-[#5b8bfa] rounded-md hover:bg-[#f2f7ff]"
              >
                + 继续上传 ({planFiles.length}/{MAX_FILES})
              </button>
            )}
          </div>
        )}
      </div>

      {/* 周进度 */}
      <div>
        <SectionLabel>周进度</SectionLabel>
        <div className="mb-3">
          <label className="block text-xs text-[#666] mb-1">选择周次</label>
          <div className="relative">
            <select
              value={weekLabel}
              onChange={e => { setWeekLabel(e.target.value); }}
              disabled={!canEdit}
              className="w-full px-3 py-2 pr-8 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa] bg-white appearance-none cursor-pointer"
            >
              {weekOptions.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
            <svg
              className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[#888]"
              width="10"
              height="10"
              viewBox="0 0 10 10"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
        </div>
        <div className="mb-3">
          <label className="block text-xs text-[#666] mb-1">本周卡点</label>
          <textarea
            value={cardPoint}
            onChange={e => { setCardPoint(e.target.value); scheduleSave(); }}
            disabled={!canEdit || loading}
            placeholder="请输入本周遇到的卡点..."
            className="w-full min-h-[80px] px-2 py-1.5 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa] resize-y"
          />
        </div>
        <div className="mb-3">
          <label className="block text-xs text-[#666] mb-1">解决方案</label>
          <textarea
            value={solution}
            onChange={e => { setSolution(e.target.value); scheduleSave(); }}
            disabled={!canEdit || loading}
            placeholder="请输入打算如何解决..."
            className="w-full min-h-[80px] px-2 py-1.5 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa] resize-y"
          />
        </div>
        <div>
          <label className="block text-xs text-[#666] mb-1">本周进度总结</label>
          <textarea
            value={summary}
            onChange={e => { setSummary(e.target.value); scheduleSave(); }}
            disabled={!canEdit || loading}
            placeholder=""
            className="w-full min-h-[80px] px-2 py-1.5 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa] resize-y"
          />
        </div>
      </div>
    </div>
  );
}

// 递归在 goals/questions 树里查找指定 id 的节点 (L4+ 节点在 children 里, 不在根数组)
function findNodeInTree<T extends { id: number; children?: T[] }>(nodes: T[], id: number): T | undefined {
  for (const n of nodes) {
    if (n.id === id) return n;
    if (n.children) {
      const found = findNodeInTree(n.children, id);
      if (found) return found;
    }
  }
  return undefined;
}

// 递归更新 goals/questions 树里指定 id 节点的 content
function updateNodeContentInTree<T extends { id: number; children?: T[] }>(nodes: T[], id: number, newContent: string): T[] {
  return nodes.map(n => {
    if (n.id === id) {
      return { ...n, content: newContent };
    }
    if (n.children) {
      return { ...n, children: updateNodeContentInTree(n.children, id, newContent) };
    }
    return n;
  });
}

// --- Detail Panel (直接编辑, 动态保存) ---
function DetailPanel({
  data,
  selectedNode,
  onSaveDetail,
  onUpdateTitle,
  onAddComment,
  onDeleteComment,
  canEdit,
  currentUser,
  onCollapse,
  goalYear,
  goalQuarter,
}: {
  data: MindmapData | null;
  selectedNode: SelectedNode | null;
  onSaveDetail: (title: string, content: string, progress: number) => void;
  onUpdateTitle?: (title: string) => void;
  onAddComment: (comment: Comment) => void;
  onDeleteComment?: (commentId: number) => void;
  canEdit?: boolean;
  currentUser?: User;
  onCollapse?: () => void;
  goalYear?: number;
  goalQuarter?: string;
}) {
  const panel = data?.detailPanel;
  const comments = data?.comments || [];
  const canComment = currentUser?.position === 'boss' || currentUser?.is_admin === true;
  const [title, setTitle] = useState(panel?.title || '');
  const [content, setContent] = useState(panel?.content || '');
  const [progress, setProgress] = useState(panel?.progress || 0);
  const [submitting, setSubmitting] = useState(false);
  // 防抖保存: 输入时延迟保存, 避免每次按键都发请求
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // 待保存的最新参数 + 节点信息 (用 ref 保存, 供节点切换时 flush 使用)
  // 关键: node 字段在用户输入时保存 (此时 selectedNode 非 null), 切换节点后仍可读到正确的节点信息
  const pendingSaveRef = useRef<{ title: string; content: string; progress: number; node: SelectedNode | null } | null>(null);
  const detailTextareaRef = useRef<HTMLTextAreaElement>(null);

  // textarea 根据内容动态增高, 最高半屏, 超过后滚动; 可手动向下拖拽
  useEffect(() => {
    const el = detailTextareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxH = Math.round(window.innerHeight * 0.5);
    el.style.height = `${Math.min(el.scrollHeight, maxH)}px`;
  }, [title, content]);

  // 选中节点变化时更新内容(仅依赖 selectedNode 变化, 避免编辑时被重置)
  const selectedKey = selectedNode ? `${selectedNode.type}-${selectedNode.id}` : null;
  useEffect(() => {
    let cancelled = false;
    if (selectedNode) {
      // 计算 detail-panel 的 target_type 和 target_id
      let fetchTargetType: string | null = null;
      let fetchTargetId: number | null = null;

      if (selectedNode.type === 'root') {
        setTitle(selectedNode.label);
        const avgProgress = data?.projects && data.projects.length > 0
          ? Math.round(data.projects.reduce((sum, p) => sum + (p.progress || 0), 0) / data.projects.length)
          : 0;
        setContent(panel?.content || '');
        setProgress(avgProgress);
        // root 节点的内容从 panel 加载, 不再 fetch
      } else if (selectedNode.type === 'project') {
        const proj = data?.projects.find(p => p.id === selectedNode.id);
        setTitle(proj?.name || selectedNode.label);
        setContent('');
        setProgress(proj?.progress || 0);
        fetchTargetType = 'project';
        fetchTargetId = Number(selectedNode.id);
      } else if (selectedNode.type === 'dimension' && selectedNode.projectId) {
        const dim = data?.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.id);
        setTitle(dim?.name || selectedNode.label);
        setContent('');
        setProgress(0);
        fetchTargetType = 'dimension';
        fetchTargetId = Number(selectedNode.id);
      } else if (selectedNode.type === 'goal' && selectedNode.projectId && selectedNode.dimensionId) {
        const goal = data?.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.goals.find(g => g.id === selectedNode.id);
        setTitle(goal?.name || '目标');
        setContent('');
        setProgress(0);
        fetchTargetType = 'goal';
        fetchTargetId = Number(selectedNode.id);
      } else if (selectedNode.type === 'question' && selectedNode.projectId && selectedNode.dimensionId) {
        const q = data?.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.questions.find(qq => qq.id === selectedNode.id);
        setTitle(q?.name || '核心问题');
        setContent('');
        setProgress(0);
        fetchTargetType = 'question';
        fetchTargetId = Number(selectedNode.id);
      } else if (selectedNode.type === 'goal_content' && selectedNode.projectId && selectedNode.dimensionId) {
        const goals = data?.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.goals || [];
        // L4 节点在 children 树里, 用递归查找 (不能直接 goals.find, L4 不是根节点)
        const node = findNodeInTree(goals, Number(selectedNode.id));
        setTitle(node?.content || '');
        setContent('');
        setProgress(0);
      } else if (selectedNode.type === 'question_content' && selectedNode.projectId && selectedNode.dimensionId) {
        const questions = data?.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.questions || [];
        const node = findNodeInTree(questions, Number(selectedNode.id));
        setTitle(node?.content || '');
        setContent('');
        setProgress(0);
      } else {
        setTitle(selectedNode.label);
        setContent('');
        setProgress(0);
      }

      // 非 root 节点: 从 API 加载已保存的详情内容
      if (fetchTargetType && fetchTargetId) {
        fetch(`/api/detail-panels?target_type=${fetchTargetType}&target_id=${fetchTargetId}`)
          .then(res => res.json())
          .then(json => {
            if (!cancelled && json.success && json.data && json.data.content) {
              setContent(json.data.content);
            }
          })
          .catch(() => {});
      }
    } else if (panel) {
      setTitle(panel.title || '');
      setContent(panel.content || '');
      setProgress(panel.progress || 0);
    }
    setCommentText('');
    // 切换节点前: 如果有未保存的内容 (800ms 防抖未触发), 立即 flush 保存, 避免内容丢失
    if (saveTimer.current && pendingSaveRef.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
      const { title: t, content: c, progress: p, node: n } = pendingSaveRef.current;
      pendingSaveRef.current = null;
      // 用 pendingSaveRef 里保存的 node (输入时非 null), 避免 selectedNode 变 null 后无法保存
      if (n && (n.type === 'goal_content' || n.type === 'question_content')) {
        // L4 节点: 直接调用 API 保存 content
        const apiType = n.type === 'goal_content' ? 'goal' : 'question';
        fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: apiType, id: n.id, content: t }),
        }).catch(err => console.error('flush L4 save failed:', err));
      } else {
        // 其他节点: 通过 onSaveDetail 保存
        onSaveDetail(t, c, p);
      }
    } else if (saveTimer.current) {
      clearTimeout(saveTimer.current);
      saveTimer.current = null;
    }
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey]);

  // data 变化时, 对 L4 节点重新加载 title (textarea 绑定 title, 解决刷新后 data 延迟加载导致 title 为空)
  useEffect(() => {
    if (!selectedNode || !data) return;
    if (selectedNode.type !== 'goal_content' && selectedNode.type !== 'question_content') return;
    if (!selectedNode.projectId || !selectedNode.dimensionId) return;
    // L4 节点在 children 树里, 用递归查找
    const goals = data.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.goals || [];
    const questions = data.projects.find(p => p.id === selectedNode.projectId)?.dimensions.find(d => d.id === selectedNode.dimensionId)?.questions || [];
    const target = selectedNode.type === 'goal_content'
      ? findNodeInTree(goals, Number(selectedNode.id))
      : findNodeInTree(questions, Number(selectedNode.id));
    if (target && target.content !== undefined) {
      // L4 把 content 加载到 title (textarea 绑定 title)
      setTitle(prev => prev !== target.content ? target.content : prev);
    }
  }, [data, selectedNode]);

  // 组件卸载时清理定时器
  useEffect(() => {
    return () => {
      if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    };
  }, []);

  const detailLines = content.split('\n');

  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');

  // 将选中节点映射为评论目标 (始终绑定到 mindmap + 当前季度目标ID, 实现全员可见)
  const getCommentTarget = useCallback((): { target_type: string; target_id: number } | null => {
    if (!selectedNode || !data) return null;
    if (!data.currentGoal) return null;
    return { target_type: 'mindmap', target_id: data.currentGoal.id };
  }, [selectedNode, data]);

  const handleAddComment = async () => {
    if (!commentText.trim() || !selectedNode) return;
    const target = getCommentTarget();
    if (!target) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_type: target.target_type,
          target_id: target.target_id,
          content: commentText.trim(),
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        onAddComment(json.data as Comment);
        setCommentText('');
      } else {
        console.error('新增评论失败:', json.error);
      }
    } catch (err) {
      console.error('新增评论失败:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddReply = async (parentId: number, content: string) => {
    if (!content.trim() || !selectedNode) return;
    const target = getCommentTarget();
    if (!target) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_type: target.target_type,
          target_id: target.target_id,
          parent_id: parentId,
          content: content.trim(),
        }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        onAddComment(json.data as Comment);
        setReplyText('');
        setReplyingTo(null);
      } else {
        console.error('新增回复失败:', json.error);
      }
    } catch (err) {
      console.error('新增回复失败:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      const res = await fetch(`/api/comments?id=${commentId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        onDeleteComment?.(commentId);
      } else {
        alert('删除评论失败: ' + (json.error || '未知错误'));
      }
    } catch (err) {
      console.error('删除评论失败:', err);
      alert('删除评论失败');
    }
  };

  // 防抖保存: 输入变化后延迟 800ms 保存, 避免频繁请求
  // node 参数: 传入当前 selectedNode (输入时非 null), 保存到 pendingSaveRef 供后续 flush 使用
  const scheduleSave = useCallback((newTitle: string, newContent: string, newProgress: number, node: SelectedNode | null) => {
    if (!canEdit) return;
    // 保存最新参数 + 节点信息到 ref (关键: 此时 node 非 null, 切换节点后仍可读到)
    pendingSaveRef.current = { title: newTitle, content: newContent, progress: newProgress, node };
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (pendingSaveRef.current) {
        const { title: t, content: c, progress: p, node: n } = pendingSaveRef.current;
        pendingSaveRef.current = null;
        // L4 节点: 直接调用 API 保存 content (绕过 handleSaveDetail 的 selectedNode null 检查)
        if (n && (n.type === 'goal_content' || n.type === 'question_content')) {
          const apiType = n.type === 'goal_content' ? 'goal' : 'question';
          fetch('/api/mindmap', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: apiType, id: n.id, content: t }),
          }).catch(err => console.error('scheduleSave L4 failed:', err));
        } else {
          onSaveDetail(t, c, p);
        }
      }
      saveTimer.current = null;
    }, 800);
  }, [canEdit, onSaveDetail]);

  // 标题变化
  const handleTitleChange = (v: string) => {
    setTitle(v);
    // L4 节点 (goal_content/question_content): textarea 绑定 title, 立即更新本地树 data
    // 让脑图节点实时同步 (与双击内联编辑 handleEditSave 同样的立即更新机制)
    if (selectedNode?.type === 'goal_content' || selectedNode?.type === 'question_content') {
      onUpdateTitle?.(v);
    }
    scheduleSave(v, content, progress, selectedNode);
  };

  // 内容变化
  const handleContentChange = (v: string) => {
    setContent(v);
    scheduleSave(title, v, progress, selectedNode);
  };

  // 进度变化
  const handleProgressChange = (v: number) => {
    setProgress(v);
    scheduleSave(title, content, v, selectedNode);
  };

  // 按选中节点过滤评论 (root → mindmap + 季度目标ID)
  const nodeComments = (() => {
    const target = getCommentTarget();
    if (!target) return [];
    return comments.filter(c => c.target_type === target.target_type && c.target_id === target.target_id);
  })();

  // root 节点进度不可编辑 (由项目动态计算); project 进度可编辑; 其他节点无进度条
  const showProgress = selectedNode?.type === 'root' || selectedNode?.type === 'project';
  const progressEditable = canEdit && selectedNode?.type === 'project';
  const titleEditable = canEdit && selectedNode?.type !== 'root';

  return (
    <div className="w-[320px] border-l border-[#e3e3e3] flex flex-col h-full bg-white shrink-0">
      <div className="px-4 pt-3 border-b border-[#e3e3e3] flex items-center justify-between relative">
        <button className="text-sm text-[#2a82e4] border-b-2 border-[#2a82e4] pb-2 font-medium">详情</button>
        <button
          onClick={onCollapse}
          className="group relative w-7 h-7 flex items-center justify-center text-[#666] hover:bg-[#f5f5f5] hover:text-[#333] transition-colors"
          aria-label="收缩面板"
        >
          <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
            <path d="M2 1L6 5L2 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
            <path d="M8 1L12 5L8 9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
          </svg>
          <span className="absolute left-full ml-1 top-1/2 -translate-y-1/2 px-2 py-1 bg-black text-white text-[11px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">收缩</span>
        </button>
      </div>
      <div className="flex-1 overflow-auto p-4">
        {/* L6 节点(进度, depth=3)显示周进度表单, 其他节点显示普通详情 */}
        {selectedNode && selectedNode.depth === 3 && (selectedNode.type === 'goal' || selectedNode.type === 'question' || selectedNode.type === 'goal_content' || selectedNode.type === 'question_content') ? (
          <>
            <WeeklyProgressForm selectedNode={selectedNode} canEdit={canEdit} goalYear={goalYear} goalQuarter={goalQuarter} />
          </>
        ) : (
          <>
            {/* L2维度/L3目标问题: 只显示标题; L4内容: 标题是详情框; 其他: 标题+内容 */}
            {selectedNode?.type === 'dimension' || (selectedNode?.depth === 0 && (selectedNode?.type === 'goal' || selectedNode?.type === 'question')) ? (
              /* L2/L3: 只标题 */
              titleEditable ? (
                <input
                  value={title}
                  onChange={e => handleTitleChange(e.target.value)}
                  className="w-full mb-3 px-2 py-1 text-sm border border-transparent rounded focus:outline-none focus:border-[#5b8bfa] hover:border-[#d4d4d4] transition-colors"
                  placeholder="标题"
                />
              ) : (
                <h4 className="text-sm font-medium text-[#333] mb-2">{title || '未选择节点'}</h4>
              )
            ) : selectedNode?.depth === 1 && (selectedNode?.type === 'goal_content' || selectedNode?.type === 'question_content') ? (
              /* L4: 标题是详情框 textarea, 内容多. 绑定 title 走 handleTitleChange, 和 L3 标题同步机制一致 */
              canEdit ? (
                <textarea
                  ref={detailTextareaRef}
                  value={title}
                  onChange={e => handleTitleChange(e.target.value)}
                  className="w-full min-h-[100px] px-2 py-1 text-xs border border-transparent rounded focus:outline-none focus:border-[#5b8bfa] hover:border-[#d4d4d4] transition-colors resize-y font-sans leading-relaxed overflow-y-auto"
                  placeholder="输入详情内容..."
                />
              ) : (
                <div className="text-xs text-[#333] leading-relaxed whitespace-pre-wrap mb-3">{title}</div>
              )
            ) : (
              /* root/project: 标题 + 内容 */
              <>
                {titleEditable ? (
                  <input
                    value={title}
                    onChange={e => handleTitleChange(e.target.value)}
                    className="w-full mb-3 px-2 py-1 text-sm border border-transparent rounded focus:outline-none focus:border-[#5b8bfa] hover:border-[#d4d4d4] transition-colors"
                    placeholder="标题"
                  />
                ) : (
                  <h4 className="text-sm font-medium text-[#333] mb-2">{title || '未选择节点'}</h4>
                )}
                <div className="mb-4">
                  {canEdit ? (
                    <textarea
                      ref={detailTextareaRef}
                      value={content}
                      onChange={e => handleContentChange(e.target.value)}
                      className="w-full min-h-[100px] px-2 py-1 text-xs border border-transparent rounded focus:outline-none focus:border-[#5b8bfa] hover:border-[#d4d4d4] transition-colors resize-y font-sans leading-relaxed overflow-y-auto"
                      placeholder="输入详情内容..."
                    />
                  ) : content ? (
                    <div className="text-xs text-[#333] leading-relaxed space-y-1">
                      {detailLines.map((line, i) => (
                        <p key={i}>{line}</p>
                      ))}
                    </div>
                  ) : null}
                </div>
              </>
            )}

            {/* 进度 - 只有 root 和 project 有进度条, 其他节点无进度条 */}
            {showProgress && (
            <div className="mb-4">
              <h4 className="text-sm font-medium text-[#333] mb-2">
                当前进度{selectedNode?.type === 'root' && <span className="text-[10px] text-[#999] ml-1">(由项目动态计算)</span>}
              </h4>
              <div className="flex items-center gap-3">
                {progressEditable ? (
                  <>
                    <input type="range" min="0" max="100" value={progress} onChange={e => handleProgressChange(Number(e.target.value))} className="detail-progress flex-1" style={{ '--progress': `${progress}%` } as React.CSSProperties} />
                    <span className="text-sm text-[#2a82e4] font-medium w-10">{progress}%</span>
                  </>
                ) : (
                  <>
                    <div className="flex-1 h-2 bg-[#e8e8e8] rounded-full overflow-hidden relative">
                      <div className="h-full bg-[#2a82e4] rounded-full" style={{ width: `${progress}%` }} />
                      <div className="absolute top-1/2 -translate-y-1/2 w-3 h-3 bg-white rounded-full shadow-sm" style={{ left: `calc(${progress}% - 6px)` }} />
                    </div>
                    <span className="text-sm text-[#2a82e4] font-medium">{progress}%</span>
                  </>
                )}
              </div>
            </div>
            )}
          </>
        )}

        {/* 评论 - 全员可见 */}
        {currentUser && (
        <div>
          {(() => {
            // 顶层评论 + 回复分组
            const topComments = nodeComments.filter(c => !c.parent_id);
            const repliesByParent = nodeComments.reduce((acc, c) => {
              if (c.parent_id) {
                if (!acc[c.parent_id]) acc[c.parent_id] = [];
                acc[c.parent_id].push(c);
              }
              return acc;
            }, {} as Record<number, Comment[]>);

            // 评论权限: 老板全部, 部门负责人/人事负责人仅本部门, 成员不可发起
            const canComment = (() => {
              if (!currentUser || !data?.currentGoal) return false;
              if (currentUser.position === 'boss') return true;
              if (currentUser.position === 'dept_head' || currentUser.position === 'hr_head') {
                return data.currentGoal.department_id === currentUser.department_id;
              }
              return false;
            })();

            // 回复权限: 老板全部, 部门负责人/人事负责人本部门, 成员仅在自己脑图回复老板/负责人的评论
            const canReplyTo = (comment: Comment): boolean => {
              if (!currentUser || !data?.currentGoal) return false;
              if (currentUser.position === 'boss') return true;
              if (currentUser.position === 'dept_head' || currentUser.position === 'hr_head') {
                return data.currentGoal.department_id === currentUser.department_id;
              }
              // 成员: 只能在自己脑图回复老板/负责人的评论
              const isOwnMindmap = data.currentGoal.user_id === currentUser.id;
              const parentIsBossOrHead =
                comment.user_position === 'boss' ||
                comment.user_position === 'dept_head' ||
                comment.user_position === 'hr_head';
              return isOwnMindmap && parentIsBossOrHead;
            };

            return (
              <>
                <h4 className="text-sm font-medium text-[#333] mb-2">评论 ({nodeComments.length})</h4>
                {canComment && (
                <div className="flex gap-2 mb-3">
                  <input
                    value={commentText}
                    onChange={e => setCommentText(e.target.value)}
                    onKeyDown={e => { if (e.key === 'Enter' && !submitting) handleAddComment(); }}
                    className="flex-1 px-3 py-1.5 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa]"
                    placeholder="输入评论.."
                    disabled={submitting}
                  />
                  <button
                    onClick={handleAddComment}
                    disabled={submitting || !commentText.trim()}
                    className="px-2 py-1.5 text-xs bg-[#5b8bfa] text-white rounded-md hover:bg-[#4a7aea] shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submitting ? '发送中...' : '发送'}
                  </button>
                </div>
                )}
                {topComments.map((c) => (
                  <CommentItem
                    key={c.id}
                    comment={c}
                    repliesByParent={repliesByParent}
                    currentUser={currentUser}
                    onReply={handleAddReply}
                    onDelete={handleDeleteComment}
                    submitting={submitting}
                    canReplyTo={canReplyTo}
                  />
                ))}
              </>
            );
          })()}
        </div>
        )}
      </div>
    </div>
  );
}

// --- 评论单项组件 (支持回复、删除、嵌套回复展示) ---
function CommentItem({
  comment,
  repliesByParent,
  currentUser,
  onReply,
  onDelete,
  submitting,
  canReplyTo,
}: {
  comment: Comment;
  repliesByParent: Record<number, Comment[]>;
  currentUser: User;
  onReply: (parentId: number, content: string) => void;
  onDelete: (commentId: number) => void;
  submitting: boolean;
  canReplyTo: (comment: Comment) => boolean;
}) {
  const [showReply, setShowReply] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const replies = repliesByParent[comment.id] || [];
  const canDelete = currentUser.is_admin || currentUser.position === 'boss' || comment.user_id === currentUser.id;
  const canReply = canReplyTo(comment);

  // 提交回复: 调用父级 onReply, 成功后清空 (父级 onReply 内部 setSubmitting, 完成后 CommentItem 重新渲染)
  const submitReply = () => {
    if (!replyText.trim() || submitting) return;
    onReply(comment.id, replyText);
  };

  return (
    <div className="mb-3">
      <div className="flex items-start gap-2">
        <Avatar name={comment.user_alias || '匿名'} avatarUrl={comment.user_avatar} size={28} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#333]">{comment.user_alias || '匿名'}</span>
            {canDelete && (
              <button
                onClick={() => setConfirmOpen(true)}
                className="text-[#bbb] hover:text-[#ff4d4f] transition-colors p-1"
                title="删除"
              >
                <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                  <path d="M2 4H12" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M5 4V2.5C5 2.22386 5.22386 2 5.5 2H8.5C8.77614 2 9 2.22386 9 2.5V4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <path d="M3 4L3.5 11.5C3.5 11.7761 3.72386 12 4 12H10C10.2761 12 10.5 11.7761 10.5 11.5L11 4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </div>
          <p className="text-xs text-[#666] mt-0.5 whitespace-pre-wrap break-words">{comment.content}</p>
        </div>
      </div>

      {/* 回复按钮: 在头像下方 (最左), 无图标, 仅权限允许时显示 */}
      {canReply && (
      <div className="mt-1">
        <button
          onClick={() => setShowReply(v => !v)}
          className="text-xs text-[#5b8bfa] hover:text-[#4a7aea] font-medium"
        >
          回复
        </button>
      </div>
      )}

      {/* 回复框: 在头像下方 (最左), 不缩进到文字下 */}
      {showReply && canReply && (
        <div className="flex gap-2 mt-2">
          <input
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && !submitting && replyText.trim()) {
                submitReply();
              }
            }}
            className="flex-1 px-3 py-1.5 text-xs border border-[#d4d4d4] rounded-md focus:outline-none focus:border-[#5b8bfa]"
            placeholder="回复..."
            disabled={submitting}
            autoFocus
          />
          <button
            onClick={submitReply}
            disabled={submitting || !replyText.trim()}
            className="px-2 py-1.5 text-xs bg-[#5b8bfa] text-white rounded-md hover:bg-[#4a7aea] shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? '发送中...' : '发送'}
          </button>
        </div>
      )}

      {/* 嵌套回复: 在头像下方 (最左), 递归渲染支持无限层级 */}
      {replies.length > 0 && (
        <div className="mt-2 pl-3 border-l-2 border-[#eee]">
          {replies.map(r => (
            <CommentItem
              key={r.id}
              comment={r}
              repliesByParent={repliesByParent}
              currentUser={currentUser}
              onReply={onReply}
              onDelete={onDelete}
              submitting={submitting}
              canReplyTo={canReplyTo}
            />
          ))}
        </div>
      )}

      {/* 自定义确认弹窗 (替代原生 confirm, 避免浏览器策略直接放行) */}
      {confirmOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/30" onClick={() => setConfirmOpen(false)}>
          <div className="bg-white rounded-lg shadow-lg p-4 max-w-xs w-full mx-4" onClick={e => e.stopPropagation()}>
            <p className="text-sm text-[#333] mb-4">确定删除这条评论吗？</p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setConfirmOpen(false)}
                className="px-3 py-1.5 text-xs text-[#666] border border-[#d4d4d4] rounded-md hover:bg-[#f5f5f5]"
              >
                取消
              </button>
              <button
                onClick={() => {
                  setConfirmOpen(false);
                  onDelete(comment.id);
                }}
                className="px-3 py-1.5 text-xs bg-[#ff4d4f] text-white rounded-md hover:bg-[#d43d35]"
              >
                确定
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// --- 滚轮选择器 (简洁列表 + 上下箭头 + 滚轮) ---
function WheelPicker({
  items,
  value,
  onChange,
  onClose,
}: {
  items: (string | number)[];
  value: string | number;
  onChange: (val: string | number) => void;
  onClose: () => void;
}) {
  const ITEM_H = 28; // 每项高度
  const VISIBLE = 5; // 可见项数
  const containerH = ITEM_H * VISIBLE;
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startY: number; startOffset: number } | null>(null);
  const [offset, setOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const currentIndex = items.findIndex(it => String(it) === String(value));
  const safeIndex = currentIndex >= 0 ? currentIndex : 0;

  // 初始化偏移
  useEffect(() => {
    setOffset(-safeIndex * ITEM_H);
  }, [safeIndex]);

  // 滚轮事件
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dir = e.deltaY > 0 ? 1 : -1;
      const newIndex = Math.max(0, Math.min(items.length - 1, safeIndex + dir));
      if (newIndex !== safeIndex) {
        onChange(items[newIndex]);
        setOffset(-newIndex * ITEM_H);
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [safeIndex, items, onChange]);

  // 鼠标拖动
  const handleMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsDragging(true);
    dragRef.current = { startY: e.clientY, startOffset: offset };
  };

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (e: MouseEvent) => {
      if (!dragRef.current) return;
      const delta = e.clientY - dragRef.current.startY;
      let newOffset = dragRef.current.startOffset + delta;
      newOffset = Math.max(-(items.length - 1) * ITEM_H, Math.min(0, newOffset));
      setOffset(newOffset);
    };
    const handleUp = () => {
      setIsDragging(false);
      if (dragRef.current) {
        const newIndex = Math.round(-offset / ITEM_H);
        const clamped = Math.max(0, Math.min(items.length - 1, newIndex));
        if (clamped !== safeIndex) {
          onChange(items[clamped]);
        }
        setOffset(-clamped * ITEM_H);
      }
      dragRef.current = null;
    };
    document.addEventListener('mousemove', handleMove);
    document.addEventListener('mouseup', handleUp);
    return () => {
      document.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseup', handleUp);
    };
  }, [isDragging, offset, items, safeIndex, onChange]);

  // 上下箭头切换
  const goUp = () => {
    const newIndex = Math.max(0, safeIndex - 1);
    if (newIndex !== safeIndex) {
      onChange(items[newIndex]);
      setOffset(-newIndex * ITEM_H);
    }
  };
  const goDown = () => {
    const newIndex = Math.min(items.length - 1, safeIndex + 1);
    if (newIndex !== safeIndex) {
      onChange(items[newIndex]);
      setOffset(-newIndex * ITEM_H);
    }
  };

  // 简洁下拉式滚轮选择器 (黑字, 无3D效果, 带上下箭头)
  return (
    <div
      className="absolute top-full left-0 mt-1 bg-white border border-[#e3e3e3] rounded shadow-lg z-[999] overflow-hidden"
      style={{ width: 80 }}
      onClick={e => e.stopPropagation()}
    >
      {/* 上箭头 */}
      <button
        onClick={goUp}
        disabled={safeIndex === 0}
        className="w-full flex items-center justify-center py-0.5 hover:bg-[#edf4ff] disabled:opacity-30 disabled:hover:bg-white border-b border-[#f0f0f0]"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M3 6L5 4L7 6" stroke="#666" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
      {/* 滚轮列表容器 */}
      <div
        ref={listRef}
        className="relative overflow-hidden cursor-grab select-none"
        style={{
          height: containerH,
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
        onMouseDown={handleMouseDown}
      >
        {/* 上下渐变遮罩 */}
        <div className="absolute top-0 left-0 right-0 h-1/3 bg-gradient-to-b from-white to-transparent z-10 pointer-events-none" />
        <div className="absolute bottom-0 left-0 right-0 h-1/3 bg-gradient-to-t from-white to-transparent z-10 pointer-events-none" />
        {/* 中间选中线 */}
        <div
          className="absolute left-0 right-0 border-y border-[#5b8bfa]/40 bg-[#edf4ff]/60 pointer-events-none z-20"
          style={{ top: containerH / 2 - ITEM_H / 2, height: ITEM_H }}
        />
        {/* 年份列表 (纯黑字, 无3D旋转) */}
        <div
          className="absolute left-0 right-0"
          style={{
            transform: `translateY(${offset + containerH / 2 - ITEM_H / 2}px)`,
            transition: isDragging ? 'none' : 'transform 0.2s ease-out',
          }}
        >
          {items.map((item, i) => {
            const distance = i - safeIndex;
            const absDist = Math.abs(distance);
            const opacity = Math.max(0.3, 1 - absDist * 0.2);
            return (
              <div
                key={i}
                className="absolute left-0 right-0 flex items-center justify-center"
                style={{
                  top: i * ITEM_H,
                  height: ITEM_H,
                  opacity,
                  fontSize: distance === 0 ? '13px' : '12px',
                  fontWeight: distance === 0 ? 600 : 400,
                  color: distance === 0 ? '#5b8bfa' : '#333',
                }}
              >
                {item}
              </div>
            );
          })}
        </div>
      </div>
      {/* 下箭头 */}
      <button
        onClick={goDown}
        disabled={safeIndex === items.length - 1}
        className="w-full flex items-center justify-center py-0.5 hover:bg-[#edf4ff] disabled:opacity-30 disabled:hover:bg-white border-t border-[#f0f0f0]"
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none"><path d="M3 4L5 6L7 4" stroke="#666" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/></svg>
      </button>
    </div>
  );
}

// --- 年份+季度选择器 (年份滚轮选择, 季度下拉选择) ---
function YearQuarterPicker({
  currentYearLabel,
  currentQuarterLabel,
  availableYears,
  isCurrentFuture,
  isCurrentPast,
  canEditFuture,
  onSwitchYear,
  onSwitchQuarter,
  yearDropdownOpen,
  quarterDropdownOpen,
  setYearDropdownOpen,
  setQuarterDropdownOpen,
}: {
  currentYearLabel: string;
  currentQuarterLabel: string;
  availableYears: number[];
  isCurrentFuture: boolean;
  isCurrentPast: boolean;
  canEditFuture: boolean | undefined;
  onSwitchYear: (year: number) => void;
  onSwitchQuarter: (quarter: string) => void;
  yearDropdownOpen: boolean;
  quarterDropdownOpen: boolean;
  setYearDropdownOpen: (open: boolean) => void;
  setQuarterDropdownOpen: (open: boolean) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const dropdownOpen = yearDropdownOpen || quarterDropdownOpen;

  // 点击外部关闭下拉 (使用 mousedown 避免拦截点击事件)
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (containerRef.current && !containerRef.current.contains(target)) {
        setYearDropdownOpen(false);
        setQuarterDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [dropdownOpen, setYearDropdownOpen, setQuarterDropdownOpen]);

  return (
    <div className="flex items-center gap-2 ml-1" ref={containerRef}>
      {/* 合并框: 年份和季度分开点击, 但框不分离 */}
      <div className="relative flex items-center bg-white border border-[#d4d4d4] rounded overflow-visible">
        {/* 年份点击区 */}
        <div
          className="flex items-center gap-1 px-3 py-1.5 cursor-pointer hover:bg-[#f5f5f5]"
          onClick={() => { setYearDropdownOpen(!yearDropdownOpen); setQuarterDropdownOpen(false); }}
          title="点击选择年份"
        >
          <span className="text-sm text-[#333] font-medium">{currentYearLabel}年</span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            className={`transition-transform ${yearDropdownOpen ? 'rotate-180' : ''}`}
          >
            <path d="M3 4L5 6L7 4" stroke="#666" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        {/* 分隔线 */}
        <div className="w-px h-4 bg-[#d4d4d4]" />
        {/* 季度点击区 */}
        <div
          className="flex items-center gap-1 px-3 py-1.5 cursor-pointer hover:bg-[#f5f5f5]"
          onClick={() => { setQuarterDropdownOpen(!quarterDropdownOpen); setYearDropdownOpen(false); }}
          title="点击选择季度"
        >
          <span className="text-sm text-[#333] font-medium">{currentQuarterLabel}季度目标</span>
          <svg
            width="10"
            height="10"
            viewBox="0 0 10 10"
            fill="none"
            className={`transition-transform ${quarterDropdownOpen ? 'rotate-180' : ''}`}
          >
            <path d="M3 4L5 6L7 4" stroke="#666" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>

        {/* 年份下拉面板: 仅年份滚轮 */}
        {yearDropdownOpen && (
          <div
            className="absolute top-full left-0 mt-1 bg-white border border-[#e3e3e3] rounded shadow-lg z-[999]"
            onClick={e => e.stopPropagation()}
          >
            <WheelPicker
              items={availableYears}
              value={Number(currentYearLabel)}
              onChange={(val) => onSwitchYear(Number(val))}
              onClose={() => setYearDropdownOpen(false)}
            />
          </div>
        )}

        {/* 季度下拉面板: 仅季度列表 */}
        {quarterDropdownOpen && (
          <div
            className="absolute top-full right-0 mt-1 bg-white border border-[#e3e3e3] rounded shadow-lg z-[999] min-w-[100px] py-1"
            onClick={e => e.stopPropagation()}
          >
            {['Q1', 'Q2', 'Q3', 'Q4'].map(q => (
              <div
                key={q}
                onClick={() => { onSwitchQuarter(q); }}
                className={`px-3 py-1.5 text-xs cursor-pointer hover:bg-[#edf4ff] flex items-center justify-between ${q === currentQuarterLabel ? 'text-[#5b8bfa] font-medium bg-[#edf4ff]' : 'text-[#333]'}`}
              >
                <span>{q}季度</span>
                {q === currentQuarterLabel && (
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none"><path d="M2 6L5 9L10 3" stroke="#5b8bfa" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      {/* 未来/过去季度提示 */}
      {isCurrentFuture && (
        <span className="text-[10px] text-[#f5a623]">
          {canEditFuture ? '(未来·可编辑)' : '(未来·只读)'}
        </span>
      )}
      {isCurrentPast && (
        <span className="text-[10px] text-[#999]">
          {canEditFuture ? '(历史·可编辑)' : '(历史·只读)'}
        </span>
      )}
    </div>
  );
}

// --- 新增子节点弹窗 ---
function AddChildModal({ parentNode, onClose, onSave }: { parentNode: SelectedNode; onClose: () => void; onSave: (name: string) => void }) {
  const [name, setName] = useState('');
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-white rounded-lg p-5 w-[400px] shadow-xl" onClick={e => e.stopPropagation()}>
        <h3 className="text-base font-medium text-[#333] mb-1">新增子节点</h3>
        <p className="text-xs text-[#999] mb-3">在「{parentNode.label}」下新增</p>
        <input
          autoFocus
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => { if (e.key === 'Enter' && name.trim()) onSave(name); if (e.key === 'Escape') onClose(); }}
          className="w-full px-3 py-2 text-sm border border-[#d4d4d4] rounded focus:outline-none focus:border-[#5b8bfa] mb-4"
          placeholder="新节点名称"
        />
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="px-3 py-1.5 text-xs border border-[#d4d4d4] rounded text-[#666] hover:bg-[#f5f5f5]">取消</button>
          <button onClick={() => name.trim() && onSave(name)} className="px-3 py-1.5 text-xs bg-[#5b8bfa] text-white rounded hover:bg-[#4a7aea]">新增</button>
        </div>
      </div>
    </div>
  );
}

// --- Main Page ---
export default function MindmapPage({
  deptId,
  userId,
  userName,
  userAvatar,
  currentUser,
  canEdit,
  initialData,
}: {
  deptId?: number;
  userId?: number;
  userName?: string;
  userAvatar?: string | null;
  currentUser?: User;
  canEdit?: boolean;
  initialData?: MindmapData;
}) {
  const [data, setData] = useState<MindmapData | null>(initialData || null);
  // 数据历史栈 (用于撤销/重做数据操作: 编辑、新增、删除)
  const [dataHistory, setDataHistory] = useState<{
    past: MindmapData[];
    future: MindmapData[];
  }>({ past: [], future: [] });

  // 带历史记录的 setData (用于用户主动修改数据的操作)
  const setDataWithHistory = useCallback((newData: MindmapData | null) => {
    setDataHistory(prev => {
      if (!data) return prev;
      const past = [...prev.past, data];
      if (past.length > 50) past.shift();
      return { past, future: [] };
    });
    setData(newData);
  }, [data]);

  // 撤销数据操作
  const undoData = useCallback(() => {
    setDataHistory(prev => {
      if (prev.past.length === 0) return prev;
      const prevData = prev.past[prev.past.length - 1];
      const newPast = prev.past.slice(0, -1);
      // 把当前 data 推入 future (使用 ref 获取最新 data)
      const newFuture = data ? [data, ...prev.future] : prev.future;
      setData(prevData);
      return { past: newPast, future: newFuture };
    });
  }, [data]);

  // 重做数据操作
  const redoData = useCallback(() => {
    setDataHistory(prev => {
      if (prev.future.length === 0) return prev;
      const [nextData, ...restFuture] = prev.future;
      const newPast = data ? [...prev.past, data] : prev.past;
      setData(nextData);
      return { past: newPast, future: restFuture };
    });
  }, [data]);

  const canUndoData = dataHistory.past.length > 0;
  const canRedoData = dataHistory.future.length > 0;
  const [loading, setLoading] = useState(!initialData);
  const currentDeptId = deptId || 1;
  const isUserMindmap = Boolean(userId && userName);
  const [selectedNode, setSelectedNode] = useState<SelectedNode | null>(null);
  const [addingChildTo, setAddingChildTo] = useState<SelectedNode | null>(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [leftPanelCollapsed, setLeftPanelCollapsed] = useState(false);
  const [rightPanelCollapsed, setRightPanelCollapsed] = useState(false);
  // 重新选择节点时自动展开右侧详情面板 (不受收缩状态影响)
  // 点击收缩按钮不会改变 selectedNode, 所以不会误触发; 重新点击节点(含取消再选中)会展开
  useEffect(() => {
    if (selectedNode) {
      setRightPanelCollapsed(false);
    }
  }, [selectedNode]);

  // 季度目标讨论群状态
  const [chatOpen, setChatOpen] = useState(false);
  const chatOpenRef = useRef(false);
  useEffect(() => { chatOpenRef.current = chatOpen; }, [chatOpen]);
  const [chatGroup, setChatGroup] = useState<ChatGroup | null>(null);
  const [chatMyRole, setChatMyRole] = useState<'admin' | 'member'>('member');
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  // 加载全员群信息 (不依赖具体脑图, 全公司共用一个群)
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/chat/group');
        const json = await res.json();
        if (!cancelled && json.success) {
          setChatGroup(json.data.group);
          setChatMyRole(json.data.myRole);
          // 仅在聊天面板关闭时更新未读数 (打开时由 handleOpenChat 清零, 避免被轮询覆盖)
          if (!chatOpenRef.current) {
            setChatUnreadCount(json.data.unreadCount || 0);
          }
        }
      } catch (err) {
        console.error('加载讨论群失败:', err);
      }
    };
    load();
    // 每 5 秒轮询一次未读消息数 (聊天面板未打开时)
    const timer = setInterval(load, 5000);
    return () => { cancelled = true; clearInterval(timer); };
  }, []);

  // 标记已读 (更新服务器 last_read_at = NOW())
  const markChatRead = () => {
    if (!chatGroup?.id) return;
    fetch('/api/chat/group', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'mark_read', group_id: chatGroup.id }),
    }).catch(err => console.error('标记已读失败:', err));
  };

  // 打开聊天时标记已读
  const handleOpenChat = () => {
    setChatOpen(true);
    setChatUnreadCount(0);
    markChatRead();
  };

  // 关闭聊天时再次标记已读 (覆盖面板打开期间收到的新消息)
  const handleCloseChat = () => {
    setChatOpen(false);
    markChatRead();
  };
  // 缩放和平移状态 (提升到主组件, 浮动按钮在主组件渲染)
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [quarterDropdownOpen, setQuarterDropdownOpen] = useState(false);
  const [yearDropdownOpen, setYearDropdownOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<number | undefined>(undefined);
  const [showNewQuarter, setShowNewQuarter] = useState(false);
  const [newQuarterYear, setNewQuarterYear] = useState(new Date().getFullYear());
  const [newQuarter, setNewQuarter] = useState('Q1');

  // 当前时间
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  const currentQuarter = `Q${Math.ceil(currentMonth / 3)}`;

  // 判断某个季度是否是未来 (超过当前时间)
  const isFutureQuarter = (year: number, quarter: string) => {
    if (year > currentYear) return true;
    if (year < currentYear) return false;
    const qNum = parseInt(quarter.replace('Q', ''));
    const currentQNum = parseInt(currentQuarter.replace('Q', ''));
    return qNum > currentQNum;
  };

  // 判断某个季度是否是过去 (早于当前时间)
  const isPastQuarter = (year: number, quarter: string) => {
    if (year < currentYear) return true;
    if (year > currentYear) return false;
    const qNum = parseInt(quarter.replace('Q', ''));
    const currentQNum = parseInt(currentQuarter.replace('Q', ''));
    return qNum < currentQNum;
  };

  // 判断当前用户是否可以编辑未来/过去季度 (只有老板/管理员可以)
  const canEditFuture = currentUser?.position === 'boss' || currentUser?.is_admin;

  // 当前选中的季度是否是未来/过去
  const currentGoal = data?.quarterlyGoals?.find(g => g.id === (selectedGoalId || data.currentGoal?.id));
  const isCurrentFuture = currentGoal ? isFutureQuarter(currentGoal.goal_year, currentGoal.quarter) : false;
  const isCurrentPast = currentGoal ? isPastQuarter(currentGoal.goal_year, currentGoal.quarter) : false;
  // 非当前季度的编辑权限: 只有老板/管理员可以编辑过去和未来的季度
  const editable = Boolean(canEdit) &&
    (!isCurrentFuture || canEditFuture) &&
    (!isCurrentPast || canEditFuture);

  // 从 quarterlyGoals 提取已存在的季度列表 (按年份+季度分组)
  const availableQuarters = useMemo(() => {
    if (!data?.quarterlyGoals) return [];
    const map = new Map<string, { year: number; quarter: string; goalId: number; name: string }>();
    // 优先选择 department_id 匹配的目标 (与 getMindmapData 逻辑一致), 避免选到公司级目标或重复的模版目标
    const sortedGoals = [...data.quarterlyGoals].sort((a, b) => {
      const aMatch = a.department_id === currentDeptId ? 0 : 1;
      const bMatch = b.department_id === currentDeptId ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;
      return a.id - b.id;
    });
    sortedGoals.forEach(g => {
      const key = `${g.goal_year}-${g.quarter}`;
      if (!map.has(key)) {
        map.set(key, { year: g.goal_year, quarter: g.quarter, goalId: g.id, name: g.name });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.year - a.year || b.quarter.localeCompare(a.quarter));
  }, [data?.quarterlyGoals, currentDeptId]);

  // 当前选中的季度显示文本
  const currentYearLabel = currentGoal ? `${currentGoal.goal_year}` : `${currentYear}`;
  const currentQuarterLabel = currentGoal ? currentGoal.quarter : currentQuarter;

  // 可选年份列表 (大范围, 像时钟一样可一直滚动)
  const availableYears = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear - 50; y <= currentYear + 50; y++) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  // 切换年份 (查找该年份当前季度的目标, 没有则创建) - 不关闭下拉框, 用户点击外部才关闭
  const handleSwitchYear = async (year: number) => {
    const existing = availableQuarters.find(q => q.year === year && q.quarter === currentQuarterLabel);
    if (existing) {
      handleSwitchGoal(existing.goalId);
      return;
    }
    // 没有则创建新的季度目标
    setLoading(true);
    try {
      const res = await fetch('/api/quarterly-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year,
          quarter: currentQuarterLabel,
          department_id: currentDeptId,
          user_id: userId || undefined,
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.id) {
        const mindmapRes = await fetch(`/api/mindmap?department_id=${currentDeptId}${userId ? `&user_id=${userId}` : ''}&goal_id=${json.data.id}`);
        const mindmapJson = await mindmapRes.json();
        if (mindmapJson.success) {
          setData(mindmapJson.data);
          setSelectedGoalId(json.data.id);
        }
      }
    } catch (err) {
      console.error('Failed to switch year:', err);
    } finally {
      setLoading(false);
    }
  };

  // 切换季度
  const handleSwitchQuarter = async (quarter: string) => {
    setQuarterDropdownOpen(false);
    const existing = availableQuarters.find(q => q.year === Number(currentYearLabel) && q.quarter === quarter);
    if (existing) {
      handleSwitchGoal(existing.goalId);
      return;
    }
    // 没有则创建新的季度目标
    setLoading(true);
    try {
      const res = await fetch('/api/quarterly-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: Number(currentYearLabel),
          quarter,
          department_id: currentDeptId,
          user_id: userId || undefined,
        }),
      });
      const json = await res.json();
      if (!json.success) {
        console.error('切换季度失败:', json.error);
        alert(`切换季度失败: ${json.error || '未知错误'}`);
        return;
      }
      if (json.data?.id) {
        const mindmapRes = await fetch(`/api/mindmap?department_id=${currentDeptId}${userId ? `&user_id=${userId}` : ''}&goal_id=${json.data.id}`);
        const mindmapJson = await mindmapRes.json();
        if (mindmapJson.success) {
          setData(mindmapJson.data);
          setSelectedGoalId(json.data.id);
        }
      }
    } catch (err) {
      console.error('Failed to switch quarter:', err);
    } finally {
      setLoading(false);
    }
  };

  // 切换季度目标
  const handleSwitchGoal = async (goalId: number) => {
    setQuarterDropdownOpen(false);
    if (goalId === selectedGoalId) return;
    setSelectedGoalId(goalId);
    setLoading(true);
    try {
      const url = `/api/mindmap?department_id=${currentDeptId}${userId ? `&user_id=${userId}` : ''}&goal_id=${goalId}&skip_template=true`;
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        console.error('切换季度目标失败:', json.error);
        alert(`切换失败: ${json.error || '未知错误'}`);
      }
    } catch (err) {
      console.error('Failed to switch goal:', err);
      alert('网络错误, 切换失败');
    } finally {
      setLoading(false);
    }
  };

  // 新建季度目标
  const handleCreateQuarter = async () => {
    setShowNewQuarter(false);
    setQuarterDropdownOpen(false);
    setLoading(true);
    try {
      const res = await fetch('/api/quarterly-goals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          year: newQuarterYear,
          quarter: newQuarter,
          department_id: currentDeptId,
          user_id: userId || undefined,
        }),
      });
      const json = await res.json();
      if (json.success && json.data?.id) {
        // 切换到新建的季度
        const mindmapRes = await fetch(`/api/mindmap?department_id=${currentDeptId}${userId ? `&user_id=${userId}` : ''}&goal_id=${json.data.id}`);
        const mindmapJson = await mindmapRes.json();
        if (mindmapJson.success) {
          setData(mindmapJson.data);
          setSelectedGoalId(json.data.id);
        }
      }
    } catch (err) {
      console.error('Failed to create quarter:', err);
    } finally {
      setLoading(false);
    }
  };

  // 首次加载: 使用 initialData 或从 API 拉取
  // 使用 ref 避免服务端 revalidate 后 initialData 引用变化覆盖客户端本地编辑
  const initRef = useRef(false);
  useEffect(() => {
    if (initRef.current) return;
    initRef.current = true;
    if (initialData) { setData(initialData); setLoading(false); return; }
    let cancelled = false;
    setLoading(true);
    fetch(`/api/mindmap?department_id=${currentDeptId}&user_id=${userId || ''}`)
      .then(res => res.json())
      .then(json => { if (!cancelled && json.success) setData(json.data); })
      .catch(err => console.error('Failed to fetch mindmap:', err))
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [currentDeptId, userId, initialData]);

  // 点击外部关闭下拉 (由 YearQuarterPicker 内部处理, 此处不再重复)

  // 更新 L0 根节点简要要点 (调用 API 持久化 + 本地更新)
  const handleUpdateRootBrief = async (briefPoints: string[]) => {
    if (!data?.currentGoal) return;
    const goalId = data.currentGoal.id;
    try {
      await fetch('/api/quarterly-goals', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: goalId, brief_points: briefPoints }),
      });
      setData({
        ...data,
        currentGoal: { ...data.currentGoal, brief_points: JSON.stringify(briefPoints) },
      });
    } catch (err) {
      console.error('保存简要要点失败:', err);
    }
  };

  // 编辑节点保存(调用 API 持久化 + 本地更新)
  const handleEditSave = async (node: SelectedNode, newLabel: string) => {
    if (!data || !editable) return;
    const nodeType = node.type;
    // root 节点不支持编辑名称(它是部门+季度目标组合)
    if (nodeType === 'root') {
      return;
    }
    try {
      // L4 内容节点: API 类型映射为 goal/question, 更新 content 字段
      const apiType = nodeType === 'goal_content' ? 'goal' : nodeType === 'question_content' ? 'question' : nodeType;
      const body: Record<string, unknown> = { type: apiType, id: node.id, userId };
      if (nodeType === 'goal_content' || nodeType === 'question_content') {
        body.content = newLabel;
      } else {
        body.name = newLabel;
      }
      const res = await fetch('/api/mindmap', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!json.success) {
        console.error('更新节点失败:', json.error);
        alert(`更新节点失败: ${json.error || '未知错误'}`);
        return;
      }
    } catch (err) {
      console.error('更新节点失败:', err);
      alert('网络错误, 更新节点失败');
      return;
    }
    // 更新本地数据
    const newData = { ...data };
    if (nodeType === 'project') {
      newData.projects = newData.projects.map(p =>
        p.id === node.id ? { ...p, name: newLabel } : p
      );
    } else if (nodeType === 'dimension' && node.projectId) {
      newData.projects = newData.projects.map(p =>
        p.id === node.projectId
          ? { ...p, dimensions: p.dimensions.map(d => d.id === node.id ? { ...d, name: newLabel } : d) }
          : p
      );
    } else if (nodeType === 'goal' && node.projectId && node.dimensionId) {
      // L3 目标: 内联编辑更新 name
      newData.projects = newData.projects.map(p =>
        p.id === node.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === node.dimensionId
                ? { ...d, goals: d.goals.map(g => g.id === node.id ? { ...g, name: newLabel } : g) }
                : d
            ) }
          : p
      );
    } else if (nodeType === 'question' && node.projectId && node.dimensionId) {
      // L3 核心问题: 内联编辑更新 name
      newData.projects = newData.projects.map(p =>
        p.id === node.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === node.dimensionId
                ? { ...d, questions: d.questions.map(q => q.id === Number(node.id) ? { ...q, name: newLabel } : q) }
                : d
            ) }
          : p
      );
    } else if (nodeType === 'goal_content' && node.projectId && node.dimensionId) {
      // L4 目标内容: 内联编辑更新 content
      newData.projects = newData.projects.map(p =>
        p.id === node.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === node.dimensionId
                ? { ...d, goals: d.goals.map(g => g.id === node.id ? { ...g, content: newLabel } : g) }
                : d
            ) }
          : p
      );
    } else if (nodeType === 'question_content' && node.projectId && node.dimensionId) {
      // L4 核心问题内容: 内联编辑更新 content
      newData.projects = newData.projects.map(p =>
        p.id === node.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === node.dimensionId
                ? { ...d, questions: d.questions.map(q => q.id === Number(node.id) ? { ...q, content: newLabel } : q) }
                : d
            ) }
          : p
      );
    }
    setDataWithHistory(newData);
  };

  // 新增子节点(调用 API 持久化, 使用返回的真实 ID)
  const handleAddChild = async (name: string, parentNodeOverride?: SelectedNode) => {
    const parentNode = parentNodeOverride || addingChildTo;
    if (!parentNode || !data || !editable) return;
    setAddingChildTo(null);

    // 确定新增类型和上下文
    let type: 'project' | 'dimension' | 'goal' | 'question' | null = null;
    let projectId: number | undefined;
    let dimensionId: number | undefined;
    let parentId: number | undefined;

    if (parentNode.type === 'root') {
      // root 下新增项目
      type = 'project';
    } else if (parentNode.type === 'project') {
      // project 下新增维度
      type = 'dimension';
      projectId = parentNode.projectId;
    } else if (parentNode.type === 'dimension') {
      // dimension 下新增目标 (默认 goal, 用户可后续添加 question)
      type = 'goal';
      projectId = parentNode.projectId;
      dimensionId = parentNode.dimensionId;
    } else if (parentNode.type === 'goal' || parentNode.type === 'goal_content') {
      // goal 节点下新增子节点 (同为 goal 类型)
      type = 'goal';
      projectId = parentNode.projectId;
      dimensionId = parentNode.dimensionId;
      parentId = typeof parentNode.id === 'number' ? parentNode.id : undefined;
    } else if (parentNode.type === 'question' || parentNode.type === 'question_content') {
      // question 节点下新增子节点 (同为 question 类型)
      type = 'question';
      projectId = parentNode.projectId;
      dimensionId = parentNode.dimensionId;
      parentId = typeof parentNode.id === 'number' ? parentNode.id : undefined;
    } else {
      return;
    }

    try {
      const res = await fetch('/api/mindmap', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type,
          name,
          projectId,
          dimensionId,
          parentId,
          quarterlyGoalId: data.currentGoal?.id,
          departmentId: currentDeptId,
          userId,
        }),
      });
      const json = await res.json();
      if (!json.success || !json.data?.id) {
        console.error('新增节点失败:', json.error);
        return;
      }
      const newId = json.data.id as number;

      // 更新本地数据 (递归添加子节点)
      const newData = { ...data };
      if (type === 'project') {
        const goalId = data.currentGoal?.id;
        if (goalId) {
          newData.projects = [...newData.projects, {
            id: newId,
            name,
            progress: 0,
            color: '#2ec4b6',
            quarterly_goal_id: goalId,
            department_id: currentDeptId,
            sort_order: newData.projects.length,
            dimensions: [],
          }];
        }
      } else if (type === 'dimension' && projectId) {
        newData.projects = newData.projects.map(p =>
          p.id === projectId
            ? { ...p, dimensions: [...p.dimensions, { id: newId, name, project_id: p.id, sort_order: p.dimensions.length, goals: [], questions: [] }] }
            : p
        );
      } else if ((type === 'goal' || type === 'question') && projectId && dimensionId) {
        // 递归添加子节点到 goal/question 树
        const addChildToTree = <T extends { id: number; children?: T[] }>(nodes: T[], parentId: number | undefined, newNode: T): T[] => {
          if (!parentId) {
            // 添加到顶层
            return [...nodes, newNode];
          }
          // 递归查找父节点
          return nodes.map(n => {
            if (n.id === parentId) {
              return { ...n, children: [...(n.children || []), newNode] };
            }
            if (n.children && n.children.length > 0) {
              return { ...n, children: addChildToTree(n.children, parentId, newNode) };
            }
            return n;
          });
        };

        const newNode = {
          id: newId,
          dimension_id: dimensionId,
          parent_id: parentId || null,
          name,
          content: name,
          sort_order: 0,
          children: [],
        };

        newData.projects = newData.projects.map(p =>
          p.id === projectId
            ? {
                ...p,
                dimensions: p.dimensions.map(d => {
                  if (d.id !== dimensionId) return d;
                  if (type === 'goal') {
                    return { ...d, goals: addChildToTree(d.goals, parentId, newNode) };
                  } else {
                    return { ...d, questions: addChildToTree(d.questions, parentId, newNode) };
                  }
                })
              }
            : p
        );
      }
      setDataWithHistory(newData);
    } catch (err) {
      console.error('新增节点失败:', err);
    }
  };

  // L4 节点标题实时更新 (立即更新本地树 data, 不走防抖, 不进历史栈)
  // 用于 L4 textarea 输入时脑图节点立即同步 (与双击内联编辑同样机制)
  const handleUpdateNodeTitle = useCallback((newTitle: string) => {
    if (!data || !selectedNode) return;
    if (selectedNode.type !== 'goal_content' && selectedNode.type !== 'question_content') return;
    if (!selectedNode.projectId || !selectedNode.dimensionId) return;
    const newData = { ...data };
    // L4 节点在 children 树里, 用递归更新 (不能直接 goals.map, L4 不是根节点)
    newData.projects = data.projects.map(p =>
      p.id === selectedNode.projectId
        ? { ...p, dimensions: p.dimensions.map(d => {
            if (d.id !== selectedNode.dimensionId) return d;
            if (selectedNode.type === 'goal_content') {
              return { ...d, goals: updateNodeContentInTree(d.goals, Number(selectedNode.id), newTitle) };
            } else {
              return { ...d, questions: updateNodeContentInTree(d.questions, Number(selectedNode.id), newTitle) };
            }
          }) }
        : p
    );
    setData(newData);
  }, [data, selectedNode]);

  // 保存详情(调用 API 持久化 + 本地更新)
  const handleSaveDetail = async (title: string, content: string, progress: number) => {
    if (!data || !selectedNode || !editable) return;
    // 确定详情面板的 target_type 和 target_id
    let targetType: string;
    let targetId: number;
    if (selectedNode.type === 'root') {
      if (!data.currentGoal) return;
      targetType = 'quarter';
      targetId = data.currentGoal.id;
    } else {
      targetType = selectedNode.type;
      targetId = Number(selectedNode.id);
    }

    // 先本地更新, 再异步持久化
    const newData = { ...data };
    if (selectedNode.type === 'root') {
      // root 节点: 只更新详情面板, 进度由项目动态计算
      newData.detailPanel = { ...data.detailPanel, title, content, progress } as DetailPanel;
    } else if (selectedNode.type === 'project') {
      newData.projects = data.projects.map(p =>
        p.id === selectedNode.id ? { ...p, name: title, progress } : p
      );
      // 重新计算 root 进度
      if (data.currentGoal) {
        const avgProgress = newData.projects.length > 0
          ? Math.round(newData.projects.reduce((sum, p) => sum + (p.progress || 0), 0) / newData.projects.length)
          : 0;
        newData.currentGoal = { ...data.currentGoal, progress: avgProgress };
      }
    } else if (selectedNode.type === 'dimension' && selectedNode.projectId) {
      // 维度: 更新名称
      newData.projects = data.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.map(d => d.id === selectedNode.id ? { ...d, name: title } : d) }
          : p
      );
    } else if (selectedNode.type === 'goal' && selectedNode.projectId && selectedNode.dimensionId) {
      // L3 目标节点: 只更新 name
      newData.projects = data.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === selectedNode.dimensionId
                ? { ...d, goals: d.goals.map(g => g.id === selectedNode.id ? { ...g, name: title } : g) }
                : d
            ) }
          : p
      );
    } else if (selectedNode.type === 'question' && selectedNode.projectId && selectedNode.dimensionId) {
      // L3 核心问题节点: 只更新 name
      newData.projects = data.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === selectedNode.dimensionId
                ? { ...d, questions: d.questions.map(q => q.id === selectedNode.id ? { ...q, name: title } : q) }
                : d
            ) }
          : p
      );
    } else if (selectedNode.type === 'goal_content' && selectedNode.projectId && selectedNode.dimensionId) {
      // L4 目标内容节点: data 已由 handleUpdateNodeTitle 实时更新, 此处跳过本地更新, 仅做 API 持久化
      try {
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'goal', id: selectedNode.id, content: title, userId }),
        });
      } catch (err) {
        console.error('保存 L4 goal_content 失败:', err);
      }
      return;
    } else if (selectedNode.type === 'question_content' && selectedNode.projectId && selectedNode.dimensionId) {
      // L4 核心问题内容节点: 同上
      try {
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'question', id: selectedNode.id, content: title, userId }),
        });
      } catch (err) {
        console.error('保存 L4 question_content 失败:', err);
      }
      return;
    }
    setDataWithHistory(newData);

    // 异步调用 API 持久化
    try {
      // 1. 保存详情面板 (content 字段)
      await fetch('/api/detail-panels', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target_type: targetType, target_id: targetId, title, content, progress, department_id: currentDeptId, user_id: userId }),
      });
      // 2. 同步更新节点名称/内容
      if (selectedNode.type === 'project') {
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'project', id: selectedNode.id, name: title, progress, userId }),
        });
      } else if (selectedNode.type === 'dimension') {
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'dimension', id: selectedNode.id, name: title, userId }),
        });
      } else if (selectedNode.type === 'goal') {
        // L3 目标: 只更新 name
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'goal', id: selectedNode.id, name: title, userId }),
        });
      } else if (selectedNode.type === 'question') {
        // L3 核心问题: 只更新 name
        await fetch('/api/mindmap', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ type: 'question', id: selectedNode.id, name: title, userId }),
        });
      }
      // 注: goal_content / question_content 的 API 持久化已在前面 early return 前完成
    } catch (err) {
      console.error('保存详情失败:', err);
    }
  };

  // 删除选中节点(调用 API 持久化 + 本地更新)
  const handleDeleteNode = useCallback(async () => {
    if (!selectedNode || !data || !editable) return;
    const nodeType = selectedNode.type;
    if (nodeType === 'root') return; // root 不允许删除

    const nodeId = Number(selectedNode.id);
    const snapshot = data; // 保留快照用于失败回滚
    // 先本地删除, 再异步持久化
    const newData = { ...data };

    // 递归删除树中的节点 (支持任意层级)
    const removeFromTree = <T extends { id: number; children?: T[] }>(nodes: T[], id: number): T[] => {
      return nodes
        .filter(n => n.id !== id)
        .map(n => ({
          ...n,
          children: n.children ? removeFromTree(n.children, id) : undefined,
        }));
    };

    if (nodeType === 'project') {
      newData.projects = newData.projects.filter(p => p.id !== selectedNode.id);
    } else if (nodeType === 'dimension' && selectedNode.projectId) {
      newData.projects = newData.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.filter(d => d.id !== selectedNode.id) }
          : p
      );
    } else if ((nodeType === 'goal' || nodeType === 'goal_content') && selectedNode.projectId && selectedNode.dimensionId) {
      newData.projects = newData.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === selectedNode.dimensionId
                ? { ...d, goals: removeFromTree(d.goals, nodeId) }
                : d
            ) }
          : p
      );
    } else if ((nodeType === 'question' || nodeType === 'question_content') && selectedNode.projectId && selectedNode.dimensionId) {
      newData.projects = newData.projects.map(p =>
        p.id === selectedNode.projectId
          ? { ...p, dimensions: p.dimensions.map(d =>
              d.id === selectedNode.dimensionId
                ? { ...d, questions: removeFromTree(d.questions, nodeId) }
                : d
            ) }
          : p
      );
    }
    setDataWithHistory(newData);
    setSelectedNode(null);

    // 异步调用 API 持久化 (goal_content/question_content 统一映射为 goal/question)
    const apiType = nodeType === 'goal_content' ? 'goal' : nodeType === 'question_content' ? 'question' : nodeType;
    try {
      const res = await fetch(`/api/mindmap?type=${apiType}&id=${nodeId}&userId=${userId || ''}`, { method: 'DELETE' });
      const json = await res.json();
      if (!json.success) {
        console.error('删除节点失败, 回滚本地状态:', json.error);
        setData(snapshot); // 回滚
      }
    } catch (err) {
      console.error('删除节点失败, 回滚本地状态:', err);
      setData(snapshot); // 回滚
    }
  }, [selectedNode, data, editable, userId]);

  // 监听 Delete/Backspace 键删除节点
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        // 不在输入框中时才响应
        const tag = (e.target as HTMLElement).tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement).isContentEditable) return;
        e.preventDefault();
        handleDeleteNode();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleDeleteNode]);

  if (loading || !data) {
    return (
      <div className="h-screen flex">
        <Sidebar />
        <Loading />
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      {!fullscreen && <Sidebar />}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar - 全屏时隐藏 */}
        {!fullscreen && (
          <header className="h-[52px] bg-white border-b border-[#e3e3e3] flex items-center justify-between px-5 shrink-0 relative z-[60]">
            <div className="flex items-center gap-3">
              <svg width="22" height="22" viewBox="0 0 22 22" fill="none">
                <rect x="1" y="1" width="20" height="20" rx="4" fill="#5b8bfa"/>
                <circle cx="11" cy="11" r="3" stroke="white" strokeWidth="1.5"/>
                <line x1="11" y1="4" x2="11" y2="8" stroke="white" strokeWidth="1.2"/>
                <line x1="11" y1="14" x2="11" y2="18" stroke="white" strokeWidth="1.2"/>
                <line x1="4" y1="11" x2="8" y2="11" stroke="white" strokeWidth="1.2"/>
                <line x1="14" y1="11" x2="18" y2="11" stroke="white" strokeWidth="1.2"/>
              </svg>
              <span className="font-medium text-[#333] text-sm">{isUserMindmap ? `个人脑图 - ${userName}` : '公司脑图'}</span>
              {/* 年份+季度选择器 - 同一个框内, 年份滚轮选择, 季度下拉选择 */}
              <YearQuarterPicker
                currentYearLabel={currentYearLabel}
                currentQuarterLabel={currentQuarterLabel}
                availableYears={availableYears}
                isCurrentFuture={isCurrentFuture}
                isCurrentPast={isCurrentPast}
                canEditFuture={canEditFuture}
                onSwitchYear={handleSwitchYear}
                onSwitchQuarter={handleSwitchQuarter}
                yearDropdownOpen={yearDropdownOpen}
                quarterDropdownOpen={quarterDropdownOpen}
                setYearDropdownOpen={setYearDropdownOpen}
                setQuarterDropdownOpen={setQuarterDropdownOpen}
              />
            </div>
            <div className="flex items-center gap-3">
              {currentUser && (
                <Avatar name={currentUser.alias} avatarUrl={currentUser.avatar_url} size={28} />
              )}
            </div>
          </header>
        )}

        {/* Three-column layout */}
        <div className="flex-1 flex overflow-hidden relative">
          {!fullscreen && !leftPanelCollapsed && (
            <OrgTreePanel
              data={data}
              selectedNode={selectedNode}
              canEdit={editable}
              currentUser={currentUser}
              highlightUserId={userId}
              currentQuarterLabel={currentQuarterLabel}
              onCollapse={() => setLeftPanelCollapsed(true)}
              onOpenChat={handleOpenChat}
              chatUnreadCount={chatUnreadCount}
              chatOpen={chatOpen}
              chatPanel={chatOpen && chatGroup && currentUser ? (
                <ChatPanel
                  group={chatGroup}
                  myRole={chatMyRole}
                  currentUser={currentUser}
                  onClose={handleCloseChat}
                />
              ) : null}
              onAddChild={(node) => {
                // L4(depth=1) 下新增=L5实现画面, L5(depth=2) 下新增=L6进度, 这两类节点不需要命名
                if (node.depth === 1) {
                  handleAddChild('实现画面', node);
                } else if (node.depth === 2) {
                  handleAddChild('进度', node);
                } else {
                  setAddingChildTo(node);
                }
              }}
            />
          )}
          {/* 左侧面板收缩后的展开按钮 */}
          {!fullscreen && leftPanelCollapsed && (
            <button
              onClick={() => setLeftPanelCollapsed(false)}
              className="group relative w-6 h-16 self-center bg-[#5b8bfa] border border-[#5b8bfa] border-l-0 rounded-r-md flex items-center justify-center hover:bg-[#4a7aea] shadow-sm shrink-0"
              aria-label="展开组织结构面板"
            >
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                <path d="M2 1L6 5L2 9" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                <path d="M8 1L12 5L8 9" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
              <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 bg-black text-white text-[11px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">展开</span>
            </button>
          )}
          <MindmapCanvas
            data={data}
            deptId={currentDeptId}
            userName={userName}
            userAvatar={userAvatar}
            currentUser={currentUser}
            selectedNode={selectedNode}
            onSelectNode={setSelectedNode}
            onEditNode={handleEditSave}
            canEdit={editable}
            fullscreen={fullscreen}
            onToggleFullscreen={() => setFullscreen(f => !f)}
            scale={scale}
            pan={pan}
            setScale={setScale}
            setPan={setPan}
            onUndo={undoData}
            onRedo={redoData}
            canUndoData={canUndoData}
            canRedoData={canRedoData}
            currentQuarterLabel={currentQuarterLabel}
            currentYearLabel={currentYearLabel}
            onUpdateRootBrief={handleUpdateRootBrief}
          />
          {/* 右侧面板收缩后的展开按钮 */}
          {!fullscreen && rightPanelCollapsed && (
            <button
              onClick={() => setRightPanelCollapsed(false)}
              className="group relative w-6 h-16 self-center bg-[#5b8bfa] border border-[#5b8bfa] border-r-0 rounded-l-md flex items-center justify-center hover:bg-[#4a7aea] shadow-sm shrink-0"
              aria-label="展开详情面板"
            >
              <svg width="14" height="10" viewBox="0 0 14 10" fill="none">
                <path d="M2 1L6 5L2 9" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
                <path d="M8 1L12 5L8 9" stroke="white" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
              </svg>
              <span className="absolute left-1/2 -translate-x-1/2 top-full mt-1 px-2 py-1 bg-black text-white text-[11px] rounded whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-50">展开</span>
            </button>
          )}
          {selectedNode && !rightPanelCollapsed && (
            <DetailPanel
              data={data}
              selectedNode={selectedNode}
              onSaveDetail={handleSaveDetail}
              onUpdateTitle={handleUpdateNodeTitle}
              onAddComment={(comment) => setData({ ...data!, comments: [...data!.comments, comment] })}
              onDeleteComment={(commentId) => setData({ ...data!, comments: data!.comments.filter(c => c.id !== commentId) })}
              canEdit={editable}
              currentUser={currentUser}
              onCollapse={() => setRightPanelCollapsed(true)}
              goalYear={currentGoal?.goal_year}
              goalQuarter={currentGoal?.quarter}
            />
          )}
        </div>
      </div>

      {/* 新增子节点弹窗 */}
      {addingChildTo && (
        <AddChildModal
          parentNode={addingChildTo}
          onClose={() => setAddingChildTo(null)}
          onSave={handleAddChild}
        />
      )}
    </div>
  );
}
