# 项目上下文

## 项目概览
企业管理平台 - 基于 Sketch 设计稿还原的 Web 应用，包含脑图/OKR、消息、个人中心三大模块。

### 版本技术栈
- **Framework**: Next.js 16 (App Router)
- **Core**: React 19
- **Language**: TypeScript 5
- **UI 组件**: shadcn/ui (基于 Radix UI)
- **Styling**: Tailwind CSS 4

## 目录结构
```
├── public/                 # 静态资源
├── src/
│   ├── app/                # 页面路由
│   │   ├── mindmap/        # 脑图/OKR 页面
│   │   ├── messages/       # 消息页面
│   │   ├── profile/        # 个人中心页面
│   │   ├── globals.css     # 全局样式
│   │   ├── layout.tsx      # 根布局
│   │   └── page.tsx        # 首页(重定向到脑图)
│   ├── components/         # 公共组件
│   │   ├── Sidebar.tsx     # 侧边栏导航
│   │   └── ui/             # shadcn/ui 组件
│   ├── hooks/
│   ├── lib/
│   └── server.ts
├── DESIGN.md               # 设计规范
├── AGENTS.md               # 本文件
├── next.config.ts
├── package.json
└── tsconfig.json
```

## 包管理规范
- **仅允许使用 pnpm**，严禁 npm 或 yarn

## 开发规范
- TypeScript strict 模式
- 禁止隐式 any
- 组件需标注 'use client'（使用 hooks/事件时）
- 使用 `useEffect + useState` 处理客户端动态内容

## 设计规范（摘要）
- 侧边栏：129px 宽，#454f5a 深灰蓝底
- 品牌蓝：#5b8bfa / #2a82e4
- 文字主色：#454f5a
- 详见 DESIGN.md
