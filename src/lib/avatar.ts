/**
 * 头像工具函数 - 用于生成基于花名的初始头像
 */

/**
 * 预定义的柔和配色方案
 * 每个配色包含背景色和文字色
 */
const AVATAR_COLORS = [
  { bg: '#5b8bfa', text: '#ffffff' }, // 品牌蓝
  { bg: '#2ec4b6', text: '#ffffff' }, // 青绿
  { bg: '#f5a623', text: '#ffffff' }, // 橙黄
  { bg: '#e91e63', text: '#ffffff' }, // 玫红
  { bg: '#9c27b0', text: '#ffffff' }, // 紫色
  { bg: '#3f51b5', text: '#ffffff' }, // 靛蓝
  { bg: '#00bcd4', text: '#ffffff' }, // 青色
  { bg: '#4caf50', text: '#ffffff' }, // 绿色
  { bg: '#ff9800', text: '#ffffff' }, // 橙色
  { bg: '#795548', text: '#ffffff' }, // 棕色
  { bg: '#607d8b', text: '#ffffff' }, // 蓝灰
  { bg: '#f06292', text: '#ffffff' }, // 粉红
];

/**
 * 根据花名生成稳定的配色方案
 * 使用花名 hashCode 取模, 确保同一花名始终返回相同配色
 */
export function getAvatarColor(name: string): { bg: string; text: string } {
  if (!name) return AVATAR_COLORS[0];
  // 简单的字符串 hash 函数
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = ((hash << 5) - hash) + name.charCodeAt(i);
    hash = hash & hash; // 转为 32 位整数
  }
  const index = Math.abs(hash) % AVATAR_COLORS.length;
  return AVATAR_COLORS[index];
}

/**
 * 获取花名首字(支持中英文)
 */
export function getAvatarInitial(name: string): string {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
}

/**
 * 头像显示组件的 props
 */
export interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}
