'use client';

import Sidebar from '@/components/Sidebar';
import { useState, useEffect } from 'react';
import type { Message } from '@/lib/types';

export default function MessagesPage({ initialMessages }: { initialMessages?: Message[] }) {
  const [activeTab, setActiveTab] = useState<'unread' | 'read'>('unread');
  const [selectedMsg, setSelectedMsg] = useState<Message | null>(null);
  const [messages, setMessages] = useState<Message[]>(initialMessages || []);
  const [loading, setLoading] = useState(!initialMessages);
  const [searchText, setSearchText] = useState('');

  useEffect(() => {
    if (initialMessages) {
      setMessages(initialMessages);
      setLoading(false);
      return;
    }
    fetch('/api/messages')
      .then(res => res.json())
      .then(json => {
        if (json.success) {
          setMessages(json.data);
        }
      })
      .catch(err => console.error('Failed to fetch messages:', err))
      .finally(() => setLoading(false));
  }, [initialMessages]);

  const filteredMessages = messages.filter(m => {
    if (m.category !== activeTab) return false;
    if (searchText) {
      const q = searchText.toLowerCase();
      return (m.title || '').toLowerCase().includes(q) || (m.preview || '').toLowerCase().includes(q) || (m.content || '').toLowerCase().includes(q);
    }
    return true;
  });
  const unreadCount = messages.filter(m => m.category === 'unread').length;

  // 点击消息: 选中并标记为已读
  const handleSelectMessage = async (msg: Message) => {
    if (selectedMsg?.id === msg.id) {
      setSelectedMsg(null);
      return;
    }
    setSelectedMsg(msg);
    // 如果是未读消息, 调用 API 标记为已读
    if (msg.category === 'unread' || !msg.read_status) {
      try {
        const res = await fetch(`/api/messages/${msg.id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ read_status: true }),
        });
        const json = await res.json();
        if (json.success && json.data) {
          const updated = json.data as Message;
          setMessages(prev => prev.map(m => m.id === updated.id ? updated : m));
        }
      } catch (err) {
        console.error('标记已读失败:', err);
      }
    }
  };

  // 标记为未读
  const handleMarkUnread = async (msg: Message) => {
    try {
      const res = await fetch(`/api/messages/${msg.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ read_status: false }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        const updated = json.data as Message;
        setMessages(prev => prev.map(m => m.id === updated.id ? updated : m));
        setSelectedMsg(null);
      }
    } catch (err) {
      console.error('标记未读失败:', err);
    }
  };

  // 删除消息
  const handleDeleteMessage = async (msg: Message) => {
    if (!confirm('确定要删除这条消息吗？')) return;
    try {
      const res = await fetch(`/api/messages/${msg.id}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setMessages(prev => prev.filter(m => m.id !== msg.id));
        if (selectedMsg?.id === msg.id) setSelectedMsg(null);
      } else {
        console.error('删除消息失败:', json.error);
      }
    } catch (err) {
      console.error('删除消息失败:', err);
    }
  };

  if (loading) {
    return (
      <div className="h-screen flex">
        <Sidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="inline-block w-8 h-8 border-2 border-[#5b8bfa] border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm text-[#999]">加载消息...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex">
      <Sidebar />
      {/* Left: Category Panel */}
      <div className="w-[180px] bg-white border-r border-[#e3e3e3] flex flex-col shrink-0">
        <div className="px-4 pt-6 pb-2">
          <h2 className="text-[20px] font-semibold text-[#454f5a]">消息</h2>
          <p className="text-[12px] text-[#808080] mt-1">通知</p>
        </div>
        <div className="px-2 mt-2">
          <button
            onClick={() => { setActiveTab('unread'); setSelectedMsg(null); }}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-[14px] text-left ${
              activeTab === 'unread' ? 'bg-[#f2f7ff] text-[#2a82e4]' : 'text-[#454f5a] hover:bg-[#f4f5f8]'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            未读
            {unreadCount > 0 && (
              <span className="ml-auto bg-[#f5322e] text-white text-[11px] rounded-full w-[18px] h-[18px] flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            onClick={() => { setActiveTab('read'); setSelectedMsg(null); }}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-md text-[14px] text-left mt-1 ${
              activeTab === 'read' ? 'bg-[#f2f7ff] text-[#2a82e4]' : 'text-[#454f5a] hover:bg-[#f4f5f8]'
            }`}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M2 4h12M2 8h12M2 12h12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
            已读
          </button>
        </div>
      </div>

      {/* 消息列表 */}
      <div className={`${selectedMsg ? 'w-[340px]' : 'flex-1'} bg-white flex flex-col shrink-0 border-r border-[#e3e3e3]`}>
        <div className="px-4 py-3 flex items-center justify-between border-b border-[#e3e3e3]">
          <div className="flex items-center gap-2">
            <span className="text-[16px] font-semibold text-[#454f5a]">{activeTab === 'unread' ? '未读' : '已读'}</span>
            {activeTab === 'unread' && unreadCount > 0 && (
              <span className="bg-[#f5322e] text-white text-[11px] rounded-full px-1.5 py-0.5">{unreadCount}</span>
            )}
          </div>
          <div className="relative">
            <input
              type="text"
              value={searchText}
              onChange={e => setSearchText(e.target.value)}
              placeholder="搜索通知内容"
              className="w-[160px] h-[30px] pl-8 pr-2 text-[12px] rounded-md border border-[#d4d4d4] bg-[#f4f5f8] focus:outline-none focus:border-[#2a82e4]"
            />
            <svg className="absolute left-2 top-1/2 -translate-y-1/2" width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle cx="6" cy="6" r="4.5" stroke="#808080" strokeWidth="1.2"/>
              <path d="M9.5 9.5L13 13" stroke="#808080" strokeWidth="1.2" strokeLinecap="round"/>
            </svg>
          </div>
        </div>
        <div className="flex-1 overflow-auto">
          {filteredMessages.length === 0 && (
            <div className="flex items-center justify-center h-32 text-sm text-[#999]">
              {searchText ? '没有匹配的消息' : '暂无消息'}
            </div>
          )}
          {filteredMessages.map(msg => (
            <div
              key={msg.id}
              onClick={() => handleSelectMessage(msg)}
              className={`group px-5 py-3 border-b border-[#e3e3e3] cursor-pointer hover:bg-[#f4f5f8] transition-colors ${
                selectedMsg?.id === msg.id ? 'bg-[#f2f7ff]' : ''
              }`}
            >
              <div className="flex items-start gap-2">
                {!msg.read_status && <div className="w-2 h-2 rounded-full bg-[#2a82e4] mt-1.5 shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
                      <path d="M2 3h10v6H2z" stroke="#2a82e4" strokeWidth="1.2"/>
                      <path d="M5 11h4M7 9v2" stroke="#2a82e4" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                    <span className="text-[14px] text-[#454f5a] font-medium truncate">{msg.title}</span>
                  </div>
                  <p className="text-[12px] text-[#808080] mt-1 truncate">{msg.preview}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-[12px] text-[#808080]">{msg.time_label}</span>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleDeleteMessage(msg); }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-[#ffe6e6] rounded transition-opacity"
                    title="删除"
                  >
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                      <path d="M3 4h8M5 4V3h4v1M5 4v7h4V4" stroke="#f5322e" strokeWidth="1.2" strokeLinecap="round"/>
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 消息详情 - 全屏右侧面板 */}
      {selectedMsg && (
        <div className="flex-1 bg-white flex flex-col min-w-0">
          {/* 详情头部 */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#e3e3e3]">
            <div className="flex items-center gap-3">
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                <path d="M2 4h16v10H2z" stroke="#2a82e4" strokeWidth="1.5"/>
                <path d="M6 16h8M10 14v2" stroke="#2a82e4" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
              <span className="text-[18px] font-semibold text-[#454f5a]">{selectedMsg.title}</span>
            </div>
            <button
              onClick={() => setSelectedMsg(null)}
              className="p-1.5 hover:bg-[#f5f5f5] rounded-md"
            >
              <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
                <path d="M4 4L14 14M14 4L4 14" stroke="#999" strokeWidth="1.5" strokeLinecap="round"/>
              </svg>
            </button>
          </div>
          {/* 详情内容 */}
          <div className="flex-1 overflow-auto px-8 py-6">
            <div className="max-w-[680px]">
              <div className="flex items-center gap-2 mb-4">
                <span className="px-2 py-0.5 bg-[#e8f7ff] text-[#2a82e4] text-[11px] rounded-full">
                  {selectedMsg.category === 'unread' ? '未读' : '已读'}
                </span>
                <span className="text-[12px] text-[#aaa]">{selectedMsg.time_label}</span>
              </div>
              <p className="text-[15px] text-[#454f5a] leading-[1.8]">{selectedMsg.content || selectedMsg.preview}</p>
            </div>
          </div>
          {/* 详情底部 */}
          <div className="px-6 py-3 border-t border-[#e3e3e3] flex items-center justify-between">
            <button
              onClick={() => handleMarkUnread(selectedMsg)}
              className="px-4 py-2 text-[13px] border border-[#d4d4d4] text-[#666] rounded-md hover:bg-[#f5f5f5]"
            >
              标记未读
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleDeleteMessage(selectedMsg)}
                className="px-4 py-2 text-[13px] border border-[#f5322e] text-[#f5322e] rounded-md hover:bg-[#ffe6e6]"
              >
                删除
              </button>
              <button
                onClick={() => setSelectedMsg(null)}
                className="px-5 py-2 text-[13px] bg-[#5b8bfa] text-white rounded-md hover:bg-[#4a7aea]"
              >
                关闭
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
