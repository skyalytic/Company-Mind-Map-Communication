'use client';

import { useEffect, useRef, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';

function FileIcon({ name }: { name: string }) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf') {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#fee', color: '#f5222d' }}>
        PDF
      </span>
    );
  }
  if (['doc', 'docx'].includes(ext)) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#e8f0fe', color: '#2b579a' }}>
        W
      </span>
    );
  }
  if (['ppt', 'pptx'].includes(ext)) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#fff3e0', color: '#d24726' }}>
        P
      </span>
    );
  }
  if (['xls', 'xlsx'].includes(ext)) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#e8f5e9', color: '#217346' }}>
        X
      </span>
    );
  }
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[9px] font-bold" style={{ background: '#e3f2fd', color: '#1976d2' }}>
        IMG
      </span>
    );
  }
  if (ext === 'txt') {
    return (
      <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#f5f5f5', color: '#666' }}>
        TXT
      </span>
    );
  }
  return (
    <span className="inline-flex items-center justify-center w-6 h-6 rounded text-[10px] font-bold" style={{ background: '#f0f0f0', color: '#999' }}>
      F
    </span>
  );
}

function PreviewContent() {
  const searchParams = useSearchParams();
  const fileUrl = searchParams.get('url') || '';
  const fileName = searchParams.get('name') || fileUrl.split('/').pop() || '文件预览';
  const containerRef = useRef<HTMLDivElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [fileType, setFileType] = useState<'pdf' | 'docx' | 'image' | 'text' | 'other'>('other');
  const [zoom, setZoom] = useState(100);
  const [textContent, setTextContent] = useState('');

  const ext = (fileName.split('.').pop() || '').toLowerCase();

  useEffect(() => {
    if (ext === 'pdf') setFileType('pdf');
    else if (ext === 'docx' || ext === 'doc') setFileType('docx');
    else if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) setFileType('image');
    else if (ext === 'txt') setFileType('text');
    else setFileType('other');
  }, [ext]);

  // DOCX 渲染
  useEffect(() => {
    if (fileType !== 'docx' || !fileUrl || !containerRef.current) return;
    let cancelled = false;
    setLoading(true);
    setError('');

    fetch(fileUrl)
      .then(res => res.arrayBuffer())
      .then(async (buffer) => {
        if (cancelled) return;
        const { renderAsync } = await import('docx-preview');
        const container = containerRef.current;
        if (!container || cancelled) return;
        container.innerHTML = '';
        try {
          await renderAsync(buffer, container, undefined, {
            className: 'docx-preview',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: false,
            ignoreFonts: false,
            breakPages: true,
            ignoreLastRenderedPageBreak: true,
            experimental: false,
            trimXmlDeclaration: true,
          });
          if (!cancelled) setLoading(false);
        } catch (e) {
          if (!cancelled) {
            setError('文档加载失败');
            setLoading(false);
          }
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('文档加载失败');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [fileUrl, fileType]);

  // TXT 渲染
  useEffect(() => {
    if (fileType !== 'text' || !fileUrl) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    fetch(fileUrl)
      .then(res => res.text())
      .then(text => {
        if (!cancelled) {
          setTextContent(text);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setError('文本加载失败');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [fileUrl, fileType]);

  // PDF / 图片加载完成
  useEffect(() => {
    if (fileType === 'pdf' || fileType === 'image') {
      setLoading(false);
      setError('');
    }
  }, [fileType, fileUrl]);

  const handleDownload = () => {
    const a = document.createElement('a');
    a.href = fileUrl;
    a.download = fileName;
    a.click();
  };

  // 退出: 优先关闭标签页, 若无法关闭则返回上一页, 都不行则跳转首页
  const handleExit = () => {
    try {
      window.close();
    } catch (e) {}
    setTimeout(() => {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = '/';
      }
    }, 200);
  };

  const handleZoomOut = () => setZoom(z => Math.max(50, z - 25));
  const handleZoomIn = () => setZoom(z => Math.min(200, z + 25));

  return (
    <div className="h-screen w-screen flex flex-col bg-[#f3f4f6] overflow-hidden">
      {/* 顶部栏 */}
      <div className="h-[48px] bg-white border-b border-[#e5e7eb] flex items-center justify-between px-4 shrink-0 z-20">
        <div className="flex items-center gap-3">
          <button
            onClick={handleExit}
            className="flex items-center gap-1 text-sm text-[#666] hover:text-[#333] transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M10 3L5 8L10 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
            退出
          </button>
          <div className="flex items-center gap-2 pl-2 border-l border-[#eee]">
            <FileIcon name={fileName} />
            <span className="text-sm font-medium text-[#333]">{fileName}</span>
          </div>
        </div>
        <button
          onClick={handleDownload}
          className="flex items-center gap-1 px-3 py-1.5 text-sm bg-[#f5f5f5] hover:bg-[#eee] rounded transition-colors"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2V9M7 9L4 6M7 9L10 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 11V12H12V11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          下载
        </button>
      </div>

      {/* 主内容区 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 左侧缩略图/目录面板 */}
        <div className="w-[140px] bg-[#f8f9fa] border-r border-[#e5e7eb] flex flex-col shrink-0">
          <div className="h-8 flex items-center px-3 text-xs text-[#999] border-b border-[#eee]">
            缩略图
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-2">
            {fileType === 'pdf' ? (
              <div className="text-center py-4 text-xs text-[#999]">
                浏览器内置预览
              </div>
            ) : fileType === 'docx' ? (
              <div className="text-center py-4 text-xs text-[#999]">
                Word 文档
              </div>
            ) : fileType === 'image' ? (
              <div className="p-1 border-2 border-[#5b8bfa] rounded bg-white">
                <img src={fileUrl} alt="thumb" className="w-full h-auto" />
              </div>
            ) : fileType === 'text' ? (
              <div className="text-center py-4 text-xs text-[#999]">
                文本文件
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-[#999]">
                暂不支持缩略图
              </div>
            )}
          </div>
        </div>

        {/* 右侧预览区 */}
        <div className="flex-1 overflow-auto relative bg-[#f3f4f6]">
          {loading && (
            <div className="absolute inset-0 flex items-center justify-center z-10">
              <div className="text-sm text-[#999]">加载中...</div>
            </div>
          )}
          {error && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <p className="text-[#f5222d] text-sm mb-2">{error}</p>
                <button onClick={handleDownload} className="text-sm text-[#5b8bfa] hover:underline">
                  下载文件查看
                </button>
              </div>
            </div>
          )}

          {/* PDF 预览 - 使用浏览器内置 PDF 阅读器 */}
          {fileType === 'pdf' && (
            <div className="w-full h-full">
              <iframe
                src={fileUrl}
                className="w-full h-full border-0"
                title={fileName}
                onLoad={() => setLoading(false)}
                onError={() => { setError('PDF 加载失败'); setLoading(false); }}
              />
            </div>
          )}

          {/* DOCX 预览 */}
          {fileType === 'docx' && (
            <div className="flex justify-center p-6 min-h-full">
              <div
                ref={containerRef}
                className="docx-container bg-white shadow-md"
                style={{
                  maxWidth: '800px',
                  width: '100%',
                  minHeight: '100%',
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                }}
              />
            </div>
          )}

          {/* 图片预览 */}
          {fileType === 'image' && (
            <div className="flex items-center justify-center p-6 min-h-full">
              <img
                src={fileUrl}
                alt={fileName}
                className="max-w-full shadow-lg bg-white transition-transform"
                style={{ maxHeight: 'calc(100vh - 120px)', transform: `scale(${zoom / 100})` }}
              />
            </div>
          )}

          {/* 文本预览 */}
          {fileType === 'text' && (
            <div className="flex justify-center p-6 min-h-full">
              <pre
                className="bg-white shadow-md p-8 rounded text-sm text-[#333] whitespace-pre-wrap break-all font-mono"
                style={{
                  maxWidth: '900px',
                  width: '100%',
                  transform: `scale(${zoom / 100})`,
                  transformOrigin: 'top center',
                }}
              >
                {textContent}
              </pre>
            </div>
          )}

          {/* 其他文件类型 (PPT/Excel 等) - 提供下载 */}
          {fileType === 'other' && (
            <div className="flex items-center justify-center h-full">
              <div className="text-center bg-white p-8 rounded-lg shadow-sm">
                <FileIcon name={fileName} />
                <p className="text-sm text-[#666] mt-3 mb-1">{fileName}</p>
                <p className="text-xs text-[#999] mb-4">该文件类型暂不支持在线预览</p>
                <button onClick={handleDownload} className="px-4 py-2 text-sm bg-[#5b8bfa] text-white rounded-md hover:bg-[#4a7aea]">
                  下载文件
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 底部工具栏 */}
      <div className="h-[44px] bg-white border-t border-[#e5e7eb] flex items-center justify-center gap-2 px-4 shrink-0 z-20">
        <button
          onClick={handleZoomOut}
          disabled={zoom <= 50}
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] disabled:opacity-30 transition-colors"
          title="缩小"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7H11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <span className="text-xs text-[#666] w-14 text-center select-none">{zoom}%</span>
        <button
          onClick={handleZoomIn}
          disabled={zoom >= 200}
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] disabled:opacity-30 transition-colors"
          title="放大"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M3 7H11M7 3V11" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
          </svg>
        </button>
        <div className="w-px h-4 bg-[#e5e7eb] mx-1" />
        <button
          onClick={handleDownload}
          className="w-8 h-8 flex items-center justify-center rounded hover:bg-[#f0f0f0] transition-colors"
          title="下载"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M7 2V9M7 9L4 6M7 9L10 6" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M2 11V12H12V11" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

export default function PreviewPage() {
  return (
    <Suspense fallback={<div className="h-screen w-screen flex items-center justify-center text-[#999]">加载中...</div>}>
      <PreviewContent />
    </Suspense>
  );
}
