import mysql from 'mysql2/promise';
import type { ResultSetHeader } from 'mysql2';

/**
 * MySQL 数据库连接池
 * 后端所有 API 路由通过此模块访问数据库，保证前后端分离
 */
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '123456',
  database: process.env.DB_NAME || 'company_mindmap',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
});

export default pool;

/** 执行查询并返回行数据 */
export async function query<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const [rows] = await pool.execute(sql, params as (string | number | boolean | null)[]);
  return rows as T[];
}

/** 执行查询并返回单行 */
export async function queryOne<T = Record<string, unknown>>(
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

/**
 * 执行 INSERT/UPDATE/DELETE 并返回 insertId 和 affectedRows
 * 解决 LAST_INSERT_ID() 跨连接不可靠的问题
 */
export async function executeInsert(
  sql: string,
  params: unknown[] = []
): Promise<{ insertId: number; affectedRows: number }> {
  const [result] = await pool.execute(sql, params as (string | number | boolean | null)[]);
  const header = result as ResultSetHeader;
  return { insertId: header.insertId, affectedRows: header.affectedRows };
}
