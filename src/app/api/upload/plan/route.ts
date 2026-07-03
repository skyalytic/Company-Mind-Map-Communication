import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/session';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';

const ALLOWED_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'zip', 'rar']);
const MAX_SIZE = 50 * 1024 * 1024; // 50MB

// 确保使用 Node.js runtime 处理文件上传 (非 edge)
export const runtime = 'nodejs';
export const maxDuration = 60;
// 禁用 body 大小限制 (Next.js 16 App Router)
export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const currentUser = await getCurrentUserFromRequest(request);
  if (!currentUser) {
    return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('plan') as File;
    const targetType = formData.get('target_type') as string;
    const targetId = formData.get('target_id') as string;

    if (!file) {
      return NextResponse.json({ success: false, error: '请选择文件' }, { status: 400 });
    }

    if (file.size > MAX_SIZE) {
      return NextResponse.json({ success: false, error: '文件大小不能超过 10MB' }, { status: 400 });
    }

    const rawExt = (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTS.has(rawExt)) {
      return NextResponse.json({ success: false, error: `不支持的文件类型: .${rawExt}` }, { status: 400 });
    }
    const ext = rawExt;
    const timestamp = Date.now();
    // 保留原始文件名中的扩展名, 中文/特殊字符替换为下划线
    const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9._-]/g, '_') || 'file';
    const safeName = `${timestamp}_${baseName}.${ext}`;

    // 按节点独立文件夹
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'weekly', targetType || 'goal', String(targetId || '0'));
    await mkdir(uploadDir, { recursive: true });

    const filepath = path.join(uploadDir, safeName);
    const buffer = Buffer.from(await file.arrayBuffer());
    await writeFile(filepath, buffer);

    const planUrl = `/uploads/weekly/${targetType}/${targetId}/${safeName}`;

    return NextResponse.json({
      success: true,
      data: { plan_url: planUrl, filename: file.name },
    });
  } catch (error) {
    console.error('Upload plan error:', error);
    return NextResponse.json({ success: false, error: `上传失败: ${error instanceof Error ? error.message : '未知错误'}` }, { status: 500 });
  }
}
