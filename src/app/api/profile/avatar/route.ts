import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUserFromRequest } from '@/lib/session';
import pool from '@/lib/db';
import { writeFile, mkdir, readdir, unlink } from 'fs/promises';
import path from 'path';

const ALLOWED_EXTS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

export async function POST(request: NextRequest) {
  const currentUser = await getCurrentUserFromRequest(request);
  if (!currentUser) {
    return NextResponse.json({ success: false, error: '未登录' }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get('avatar') as File;

    if (!file) {
      return NextResponse.json({ success: false, error: '请选择图片文件' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: '只能上传图片文件' }, { status: 400 });
    }

    if (file.size > 2 * 1024 * 1024) {
      return NextResponse.json({ success: false, error: '图片大小不能超过 2MB' }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // 扩展名白名单校验，防止上传 svg/html 等
    const rawExt = (file.name.split('.').pop() || '').toLowerCase();
    const ext = ALLOWED_EXTS.has(rawExt) ? rawExt : 'jpg';
    const timestamp = Date.now();
    const filename = `avatar_${timestamp}.${ext}`;

    // 每用户独立上传文件夹
    const userDir = path.join(process.cwd(), 'public', 'uploads', 'users', String(currentUser.id));
    await mkdir(userDir, { recursive: true });

    // 清理旧头像文件
    try {
      const oldFiles = await readdir(userDir);
      await Promise.all(
        oldFiles
          .filter(f => f.startsWith('avatar_'))
          .map(f => unlink(path.join(userDir, f)).catch(() => {}))
      );
    } catch {
      // 忽略清理失败
    }

    const filepath = path.join(userDir, filename);
    await writeFile(filepath, buffer);

    // 存储路径 + 缓存破坏参数
    const avatarUrl = `/uploads/users/${currentUser.id}/${filename}?v=${timestamp}`;

    await pool.execute('UPDATE users SET avatar_url = ? WHERE id = ?', [avatarUrl, currentUser.id]);

    return NextResponse.json({
      success: true,
      data: { avatar_url: avatarUrl },
    });
  } catch (error) {
    console.error('Upload avatar error:', error);
    return NextResponse.json({ success: false, error: '上传失败' }, { status: 500 });
  }
}
