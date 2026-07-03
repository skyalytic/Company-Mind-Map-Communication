'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import Avatar from '@/components/Avatar';
import type { User, ChatGroup, ChatMessage, ChatGroupMember, Position } from '@/lib/types';

interface ChatPanelProps {
  group: ChatGroup;
  myRole: 'admin' | 'member';
  currentUser: User;
  onClose: () => void;
}

interface ChatMemberEx extends ChatGroupMember {
  alias: string;
  avatar_url: string | null;
  position: Position;
  department_id: number | null;
  department_name?: string;
}

interface ChatMessageEx extends ChatMessage {
  alias: string;
  avatar_url: string | null;
}

export default function ChatPanel({ group, myRole, currentUser, onClose }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessageEx[]>([]);
  const [members, setMembers] = useState<ChatMemberEx[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [input, setInput] = useState('');
  const [infoOpen, setInfoOpen] = useState(false);
  const [addPageOpen, setAddPageOpen] = useState(false);
  const [removePageOpen, setRemovePageOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(group.name);
  const bottomRef = useRef<HTMLDivElement>(null);
  // @提及: 输入 @ 时弹出成员选择
  const [mentionStart, setMentionStart] = useState(-1); // @ 在 input 中的位置
  const [mentionFilter, setMentionFilter] = useState(''); // @ 后的过滤文本
  const inputRef = useRef<HTMLInputElement>(null);

  // 是否可管理(加人/删人): 群admin 或 部门负责人(dept_head/hr_head)
  const isBoss = currentUser.position === 'boss' || currentUser.is_admin;
  const isDeptHead = currentUser.position === 'dept_head' || currentUser.position === 'hr_head';
  const canManage = myRole === 'admin' || isBoss || isDeptHead;

  // 加人范围: 老板/管理员=全公司; 部门负责人=当前部门
  const candidateUsers = isBoss
    ? allUsers
    : isDeptHead
      ? allUsers.filter(u => u.department_id === currentUser.department_id)
      : [];

  // 加载消息和成员
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const [msgRes, memRes] = await Promise.all([
          fetch(`/api/chat/messages?group_id=${group.id}`),
          fetch(`/api/chat/members?group_id=${group.id}`),
        ]);
        const msgJson = await msgRes.json();
        const memJson = await memRes.json();
        if (!cancelled) {
          if (msgJson.success) setMessages(msgJson.data || []);
          if (memJson.success) setMembers(memJson.data || []);
        }
      } catch (err) {
        console.error('加载聊天数据失败:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [group.id]);

  // 消息轮询: 每 3 秒拉取新消息 (实时同步其他客户端发送的消息)
  useEffect(() => {
    let cancelled = false;
    let lastMaxId = messages.length > 0 ? Math.max(...messages.map(m => m.id)) : 0;
    const poll = async () => {
      if (cancelled) return;
      try {
        const res = await fetch(`/api/chat/messages?group_id=${group.id}`);
        const json = await res.json();
        if (!cancelled && json.success && Array.isArray(json.data)) {
          const newMsgs: ChatMessageEx[] = json.data;
          const newMaxId = newMsgs.length > 0 ? Math.max(...newMsgs.map(m => m.id)) : 0;
          // 只在新增消息时更新 (避免无谓渲染)
          if (newMaxId > lastMaxId) {
            setMessages(newMsgs);
            lastMaxId = newMaxId;
          }
        }
      } catch (err) {
        // 静默失败, 不打断轮询
      }
    };
    const timer = setInterval(poll, 3000);
    return () => { cancelled = true; clearInterval(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group.id]);

  // 滚动到底部
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // 打开设置页时加载全部用户(用于加人)
  useEffect(() => {
    if (!infoOpen || !canManage) return;
    let cancelled = false;
    fetch('/api/users')
      .then(res => res.json())
      .then(json => {
        if (!cancelled && json.success) setAllUsers(json.data || []);
      })
      .catch(err => console.error('加载用户失败:', err));
    return () => { cancelled = true; };
  }, [infoOpen, canManage]);

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || sending) return;
    setSending(true);
    try {
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: group.id, content: text }),
      });
      const json = await res.json();
      if (json.success) {
        setMessages(prev => [...prev, json.data]);
        setInput('');
      }
    } catch (err) {
      console.error('发送消息失败:', err);
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const saveGroupName = async () => {
    const newName = nameInput.trim();
    if (!newName || newName === group.name) {
      setEditingName(false);
      return;
    }
    try {
      const res = await fetch('/api/chat/group', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: group.id, name: newName }),
      });
      const json = await res.json();
      if (json.success) {
        group.name = json.data.name;
        setNameInput(json.data.name);
      }
    } catch (err) {
      console.error('更新群名失败:', err);
    }
    setEditingName(false);
  };

  const addMember = async (userId: number) => {
    try {
      const res = await fetch('/api/chat/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: group.id, user_id: userId }),
      });
      const json = await res.json();
      if (json.success) {
        setMembers(prev => [...prev, json.data]);
      }
    } catch (err) {
      console.error('添加成员失败:', err);
    }
  };

  const removeMember = async (memberId: number) => {
    try {
      const res = await fetch(`/api/chat/members/${memberId}`, { method: 'DELETE' });
      if (res.ok) {
        setMembers(prev => prev.filter(m => m.id !== memberId));
      }
    } catch (err) {
      console.error('删除成员失败:', err);
    }
  };

  // 退出群聊 (普通成员)
  const leaveGroup = async () => {
    if (!window.confirm('确定退出群聊吗？')) return;
    try {
      const res = await fetch('/api/chat/group/leave', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ group_id: group.id }),
      });
      const json = await res.json();
      if (json.success) {
        onClose();
      } else {
        window.alert(json.error || '退出群聊失败');
      }
    } catch (err) {
      console.error('退出群聊失败:', err);
      window.alert('退出群聊失败');
    }
  };

  const isMe = (userId: number | null) => userId === currentUser.id;
  const memberIds = new Set(members.map(m => m.user_id));
  const nonMembers = candidateUsers.filter(u => !memberIds.has(u.id));
  // 移除页: 部门负责人只显示自己部门在群内的成员; 老板/管理员显示全部
  const removableMembers = isBoss
    ? members
    : isDeptHead
      ? members.filter(m => m.department_id === currentUser.department_id)
      : [];

  // @提及: 候选人列表 (排除自己)
  // - boss/admin: 可 @全体成员 + @任意群成员
  // - 普通成员: 可 @任意群成员
  const mentionOptions = useMemo(() => {
    const opts: { label: string; value: string; isAll?: boolean }[] = [];
    if (isBoss) {
      opts.push({ label: '所有人', value: '@所有人', isAll: true });
    }
    members
      .filter(m => m.user_id !== currentUser.id)
      .forEach(m => {
        opts.push({ label: m.alias, value: `@${m.alias}` });
      });
    if (!mentionFilter) return opts;
    return opts.filter(o => o.label.includes(mentionFilter));
  }, [members, isBoss, currentUser.id, mentionFilter]);

  // 输入变化时检测 @
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const caret = e.target.selectionStart ?? val.length;
    setInput(val);
    // 找到 caret 之前最近的 @
    const before = val.slice(0, caret);
    const atIdx = before.lastIndexOf('@');
    if (atIdx === -1) {
      setMentionStart(-1);
      setMentionFilter('');
      return;
    }
    // @ 必须紧跟在开头或空格之后
    const charBefore = atIdx > 0 ? before[atIdx - 1] : ' ';
    if (charBefore !== ' ' && atIdx !== 0) {
      setMentionStart(-1);
      setMentionFilter('');
      return;
    }
    // 取 @ 后到 caret 之间的文本作为过滤
    const filter = before.slice(atIdx + 1);
    // 不能包含空格 (空格会结束 @ 输入)
    if (filter.includes(' ')) {
      setMentionStart(-1);
      setMentionFilter('');
      return;
    }
    setMentionStart(atIdx);
    setMentionFilter(filter);
  };

  // 点击候选项插入 @alias
  const insertMention = (mention: string) => {
    if (mentionStart === -1) return;
    const before = input.slice(0, mentionStart);
    const after = input.slice(mentionStart + 1 + mentionFilter.length);
    const newVal = `${before}${mention} ${after}`;
    setInput(newVal);
    setMentionStart(-1);
    setMentionFilter('');
    // 让 input 重新获得焦点并定位光标
    setTimeout(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus();
      const pos = (before + mention + ' ').length;
      el.setSelectionRange(pos, pos);
    }, 0);
  };

  // 关闭 mention dropdown (延迟, 避免点击选项时先失焦导致 dropdown 消失)
  const handleInputBlur = () => {
    setTimeout(() => {
      setMentionStart(-1);
      setMentionFilter('');
    }, 150);
  };

  // 高亮消息内容中的 @mention
  const renderContent = (content: string) => {
    if (!content) return content;
    // 匹配 @所有人 或 @xxx (xxx为非空格连续字符)
    const parts = content.split(/(@所有人|@[^\s@]+)/g);
    return parts.map((p, i) => {
      if (/^@(所有人|[^\s@]+)$/.test(p)) {
        return <span key={i} className="text-[#5b8bfa] font-medium">{p}</span>;
      }
      return p;
    });
  };

  return (
    <div className="w-full h-full flex flex-col bg-white shrink-0 relative overflow-hidden">
      {/* Header */}
      <div className="h-[44px] border-b border-[#e3e3e3] flex items-center justify-between px-3 shrink-0 bg-white">
        <button onClick={onClose} className="p-1.5 -ml-1 text-[#5b8bfa]">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M10 3L5 7L10 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
        <span className="text-xs font-medium text-[#333] truncate flex-1 text-center">{group.name}</span>
        <button onClick={() => setInfoOpen(true)} className="p-1.5 -mr-1 text-[#999] hover:text-[#333]">
          {/* 横排三个点 */}
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <circle cx="3.5" cy="8" r="1.3" fill="currentColor"/>
            <circle cx="8" cy="8" r="1.3" fill="currentColor"/>
            <circle cx="12.5" cy="8" r="1.3" fill="currentColor"/>
          </svg>
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-3 py-3 bg-[#f7f7f7]">
        {loading ? (
          <div className="text-xs text-[#999] text-center py-10">加载中...</div>
        ) : messages.length === 0 ? (
          <div className="text-xs text-[#999] text-center py-10">暂无消息，发一条吧</div>
        ) : (
          <div className="space-y-3">
            {messages.map(msg => {
              // 格式化发送时间: 今天显示 HH:MM, 非今天显示 MM-DD HH:MM
              const msgDate = new Date(msg.created_at);
              const now = new Date();
              const isToday = msgDate.toDateString() === now.toDateString();
              const pad = (n: number) => String(n).padStart(2, '0');
              const timeLabel = isToday
                ? `${pad(msgDate.getHours())}:${pad(msgDate.getMinutes())}`
                : `${pad(msgDate.getMonth() + 1)}-${pad(msgDate.getDate())} ${pad(msgDate.getHours())}:${pad(msgDate.getMinutes())}`;
              return (
              <div key={msg.id} className={`flex gap-1.5 ${isMe(msg.user_id) ? 'flex-row-reverse' : ''}`}>
                <Avatar name={msg.alias || '未知'} avatarUrl={msg.avatar_url} size={30} />
                <div className={`max-w-[70%] flex flex-col ${isMe(msg.user_id) ? 'items-end' : 'items-start'}`}>
                  <span className="text-[10px] text-[#999] mb-0.5 px-1">{msg.alias}</span>
                  <div
                    className={`px-2.5 py-1.5 rounded-md text-xs leading-relaxed break-words ${
                      isMe(msg.user_id)
                        ? 'bg-[#95ec69] text-[#333] rounded-br-sm'
                        : 'bg-white text-[#333] rounded-bl-sm border border-[#f0f0f0]'
                    }`}
                  >
                    {renderContent(msg.content)}
                  </div>
                  <span className="text-[9px] text-[#bbb] mt-0.5 px-1">{timeLabel}</span>
                </div>
              </div>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <div className="p-2.5 border-t border-[#e3e3e3] flex gap-1.5 shrink-0 bg-white relative">
        {/* @提及 dropdown */}
        {mentionStart !== -1 && mentionOptions.length > 0 && (
          <div className="absolute bottom-full left-2.5 mb-1 w-40 max-h-48 overflow-y-auto bg-white border border-[#e3e3e3] rounded-md shadow-lg z-30">
            {mentionOptions.map(opt => (
              <button
                key={opt.value}
                onMouseDown={e => { e.preventDefault(); insertMention(opt.value); }}
                className="w-full flex items-center gap-2 px-2.5 py-1.5 hover:bg-[#f5f5f5] text-left"
              >
                {opt.isAll ? (
                  <div className="w-6 h-6 rounded bg-[#faad14] text-white text-[10px] flex items-center justify-center shrink-0">
                    All
                  </div>
                ) : (
                  <Avatar
                    name={opt.label}
                    avatarUrl={members.find(m => m.alias === opt.label)?.avatar_url || null}
                    size={24}
                  />
                )}
                <span className="text-xs text-[#333] truncate">{opt.label}</span>
              </button>
            ))}
          </div>
        )}
        <input
          ref={inputRef}
          value={input}
          onChange={handleInputChange}
          onKeyDown={handleKeyDown}
          onBlur={handleInputBlur}
          placeholder="输入消息, @ 提及成员"
          className="flex-1 text-xs h-8 px-2.5 border border-[#e3e3e3] rounded focus:outline-none focus:border-[#5b8bfa]"
        />
        <button
          onClick={sendMessage}
          disabled={!input.trim() || sending}
          className="w-8 h-8 flex items-center justify-center rounded bg-[#5b8bfa] text-white disabled:bg-[#d4d4d4] shrink-0"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M2 7L12 2L7 12L6 8L2 7Z" fill="currentColor"/>
          </svg>
        </button>
      </div>

      {/* 群信息设置页: 在栏内从右侧覆盖 */}
      <div
        className={`absolute inset-0 z-20 bg-white flex flex-col transition-transform duration-200 ${
          infoOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* 设置页 Header */}
        <div className="h-[44px] border-b border-[#e3e3e3] flex items-center justify-between px-3 shrink-0 bg-white">
          <button onClick={() => setInfoOpen(false)} className="p-1.5 -ml-1 text-[#5b8bfa]">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M4 3L9 7L4 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          <span className="text-xs font-medium text-[#333]">聊天信息</span>
          <div className="w-6" />
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* 成员区 */}
          <div className="p-3 border-b border-[#f0f0f0]">
            <div className="text-[11px] text-[#999] mb-2">群成员（{members.length}）</div>
            <div className="grid grid-cols-4 gap-2.5">
              {members.map(m => (
                <div key={m.id} className="flex flex-col items-center gap-1 relative">
                  <div className="relative">
                    <Avatar name={m.alias} avatarUrl={m.avatar_url} size={40} />
                    {m.role === 'admin' && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-[#faad14] rounded-full border border-white" />
                    )}
                  </div>
                  <span className="text-[10px] text-[#666] truncate w-full text-center">{m.alias}</span>
                </div>
              ))}
              {/* + 添加成员按钮: 仅 canManage 可见 */}
              {canManage && (
                <button
                  onClick={() => setAddPageOpen(true)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-10 h-10 rounded border border-dashed border-[#d4d4d4] flex items-center justify-center text-[#999]">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <line x1="8" y1="4" x2="8" y2="12" stroke="currentColor" strokeWidth="1.4"/>
                      <line x1="4" y1="8" x2="12" y2="8" stroke="currentColor" strokeWidth="1.4"/>
                    </svg>
                  </div>
                  <span className="text-[10px] text-[#666]">添加</span>
                </button>
              )}
              {/* - 移除成员按钮: 仅 canManage 可见 */}
              {canManage && (
                <button
                  onClick={() => setRemovePageOpen(true)}
                  className="flex flex-col items-center gap-1"
                >
                  <div className="w-10 h-10 rounded border border-dashed border-[#d4d4d4] flex items-center justify-center text-[#999]">
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <line x1="4" y1="8" x2="12" y2="8" stroke="currentColor" strokeWidth="1.4"/>
                    </svg>
                  </div>
                  <span className="text-[10px] text-[#666]">移除</span>
                </button>
              )}
            </div>
          </div>

          {/* 群聊名称 */}
          <div className="p-3 border-b border-[#f0f0f0]">
            <div className="text-[11px] text-[#999] mb-1.5">群聊名称</div>
            {myRole === 'admin' ? (
              editingName ? (
                <div className="flex gap-1.5">
                  <input
                    value={nameInput}
                    onChange={e => setNameInput(e.target.value)}
                    autoFocus
                    className="flex-1 text-xs h-7 px-2 border border-[#5b8bfa] rounded focus:outline-none"
                  />
                  <button onClick={saveGroupName} className="text-[11px] text-white bg-[#5b8bfa] px-2 rounded">保存</button>
                </div>
              ) : (
                <button
                  onClick={() => { setNameInput(group.name); setEditingName(true); }}
                  className="w-full flex items-center justify-between"
                >
                  <span className="text-xs text-[#333]">{group.name}</span>
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" className="text-[#ccc]">
                    <path d="M4 2L8 6L4 10" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                </button>
              )
            ) : (
              <span className="text-xs text-[#333]">{group.name}</span>
            )}
          </div>

          {/* 退出群聊（普通成员可退出） */}
          {myRole !== 'admin' && (
            <div className="p-3">
              <button
                onClick={leaveGroup}
                className="w-full py-2 text-xs text-[#ff4d4f] border border-[#ff4d4f] rounded"
              >
                退出群聊
              </button>
            </div>
          )}
        </div>

        {/* 添加成员页: 在设置页内从右侧覆盖 */}
        <div
          className={`absolute inset-0 z-30 bg-white flex flex-col transition-transform duration-200 ${
            addPageOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="h-[44px] border-b border-[#e3e3e3] flex items-center justify-between px-3 shrink-0 bg-white">
            <button onClick={() => setAddPageOpen(false)} className="p-1.5 -ml-1 text-[#5b8bfa]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 3L9 7L4 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <span className="text-xs font-medium text-[#333]">添加成员{isBoss ? '（全公司）' : '（本部门）'}</span>
            <div className="w-6" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {nonMembers.length === 0 ? (
              <div className="text-[11px] text-[#bbb] text-center py-10">
                {isBoss ? '所有用户已在群内' : '本部门所有成员已在群内'}
              </div>
            ) : (
              nonMembers.map(u => (
                <div key={u.id} className="flex items-center justify-between px-3 py-2 border-b border-[#f5f5f5]">
                  <div className="flex items-center gap-2">
                    <Avatar name={u.alias} avatarUrl={u.avatar_url} size={32} />
                    <div className="flex flex-col">
                      <span className="text-xs text-[#333]">{u.alias}</span>
                      {u.department_name && <span className="text-[10px] text-[#999]">{u.department_name}</span>}
                    </div>
                  </div>
                  <button
                    onClick={() => addMember(u.id)}
                    className="text-[11px] text-[#5b8bfa] px-2.5 py-1 border border-[#5b8bfa] rounded"
                  >
                    添加
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* 移除成员页: 在设置页内从右侧覆盖 */}
        <div
          className={`absolute inset-0 z-30 bg-white flex flex-col transition-transform duration-200 ${
            removePageOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="h-[44px] border-b border-[#e3e3e3] flex items-center justify-between px-3 shrink-0 bg-white">
            <button onClick={() => setRemovePageOpen(false)} className="p-1.5 -ml-1 text-[#5b8bfa]">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M4 3L9 7L4 11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
            <span className="text-xs font-medium text-[#333]">移除成员</span>
            <div className="w-6" />
          </div>
          <div className="flex-1 overflow-y-auto">
            {removableMembers.length === 0 ? (
              <div className="text-[11px] text-[#bbb] text-center py-10">暂无可移除成员</div>
            ) : (
              removableMembers.map(m => {
                const inGroup = members.some(mm => mm.id === m.id);
                const isSelf = m.user_id === currentUser.id;
                return (
                  <div key={m.id} className="flex items-center justify-between px-3 py-2 border-b border-[#f5f5f5]">
                    <div className="flex items-center gap-2">
                      <Avatar name={m.alias} avatarUrl={m.avatar_url} size={32} />
                      <div className="flex flex-col">
                        <span className="text-xs text-[#333]">{m.alias}{isSelf && '（我）'}</span>
                        {m.department_name && <span className="text-[10px] text-[#999]">{m.department_name}</span>}
                      </div>
                    </div>
                    {/* 圆圈打钩, 取消打钩移除 */}
                    <button
                      onClick={() => !isSelf && removeMember(m.id)}
                      disabled={isSelf}
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                        inGroup
                          ? 'bg-[#07c160] border-[#07c160] text-white'
                          : 'bg-white border-[#d4d4d4] text-transparent'
                      } ${isSelf ? 'opacity-40 cursor-not-allowed' : ''}`}
                    >
                      <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                        <path d="M2.5 6.5L5 9L9.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
