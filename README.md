# Company Mind Map Communication

Enterprise management platform featuring interactive mind maps, real-time messaging, and user profiles. Built with Next.js 16, React 19, and shadcn/ui.

## Features

- **Mind Map (OKR)** - Interactive SVG-based mind map with hierarchical nodes (quarterly goals > projects > dimensions > objectives > tasks), inline editing, progress tracking, weekly reporting, file uploads with preview, and collaborative comments
- **Messaging** - Real-time group chat with @mentions, file sharing, and read status tracking
- **User Profiles** - Role-based access control (boss, department head, HR, member, admin), avatar management, and department organization tree
- **Quarterly System** - Automatic quarter detection, read-only enforcement for past/future quarters, and per-quarter data isolation

## Tech Stack

| Category | Technology |
|---|---|
| Framework | Next.js 16 (App Router) |
| UI | React 19 + shadcn/ui (Radix UI) |
| Language | TypeScript 5 (strict mode) |
| Styling | Tailwind CSS 4 |
| Database | MariaDB (mysql2 connection pool) |
| Rendering | SVG + foreignObject for mind map canvas |
| Auth | HMAC-SHA256 signed cookies |

## Project Structure

```
src/
├── app/
│   ├── api/                    # REST API routes
│   │   ├── auth/              # Login, logout, session
│   │   ├── chat/              # Group chat, messages, members
│   │   ├── comments/          # Comments with reply threads
│   │   ├── mindmap/           # Mind map CRUD operations
│   │   ├── quarterly-goals/   # Quarterly goal management
│   │   ├── detail-panels/     # Node detail panels
│   │   ├── weekly-progress/   # Weekly progress reports
│   │   └── upload/plan/       # File upload (up to 50MB)
│   ├── mindmap/               # Mind map pages
│   ├── login/                 # Authentication
│   ├── preview/               # File preview (PDF, DOCX, images, TXT)
│   └── profile/               # User profiles
├── components/
│   ├── chat/ChatPanel.tsx     # Group chat component
│   ├── Sidebar.tsx            # Navigation sidebar
│   ├── Avatar.tsx             # User avatar
│   └── ui/                    # shadcn/ui components
├── lib/
│   ├── auth.ts                # Session management
│   ├── db.ts                  # Database connection pool
│   ├── permissions.ts         # Role-based access control
│   ├── queries.ts             # Database query functions
│   ├── session.ts             # Cookie session utilities
│   └── types.ts               # Shared TypeScript types
└── middleware.ts              # Auth middleware
```

## Getting Started

### Prerequisites

- Node.js 20+
- pnpm 9+
- MariaDB / MySQL 8+

### Installation

```bash
pnpm install
```

### Configuration

Create a `.env` file in the project root:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=company_mindmap
```

### Database Setup

```bash
mysql -u root -p < db/schema.sql
```

### Development

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
pnpm build
node dist/server.js
```

## Role-Based Access Control

| Role | Mind Map | Comments | Chat |
|---|---|---|---|
| Boss | Full access | All departments | All groups |
| Department Head | Own department | Own department | Own department |
| HR Head | Own department | Own department | Own department |
| Member | Own mind map only | Reply only (boss/head comments) | Own groups |
| Admin | Full access | All departments | All groups |

## Key Design Decisions

- **SVG Canvas** - Mind map rendered via SVG with `foreignObject` for HTML content (text areas, divs) enabling rich inline editing
- **Quarterly Isolation** - Each quarter has independent data (goals, projects, member duties, progress)
- **Dept Head = Department Mind Map** - Department heads' personal mind maps display department-level data
- **Past/Future Quarters** - Read-only for non-admin users; only current quarter is editable
- **File Preview** - PDF (browser iframe), DOCX (docx-preview), images, TXT supported; PPT/XLS show icon + download

## License

MIT
