/**
 * Categories Repository - 分类仓储 (MySQL)
 */

import { pool } from '../../db/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Category {
  id: number;
  name: string;
  icon?: string | null;
  sort_order: number;
  status: number;
  created_at?: string;
  updated_at?: string;
}

/**
 * 获取所有分类
 */
export async function list(): Promise<Category[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM categories ORDER BY sort_order DESC, id ASC'
  );
  return rows as Category[];
}

/**
 * 获取启用的分类（用于商城前端）
 */
export async function listEnabled(): Promise<Pick<Category, 'id' | 'name' | 'icon'>[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT id, name, icon FROM categories WHERE status = 1 ORDER BY sort_order DESC, id ASC'
  );
  return rows as Pick<Category, 'id' | 'name' | 'icon'>[];
}

/**
 * 根据 ID 获取分类
 */
export async function findById(id: number): Promise<Category | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM categories WHERE id = ?',
    [id]
  );
  return rows.length > 0 ? (rows[0] as Category) : null;
}

/**
 * 创建分类
 */
export async function create(data: { name: string; icon?: string; sort_order?: number; status?: number }): Promise<Category> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO categories (name, icon, sort_order, status) VALUES (?, ?, ?, ?)',
    [data.name, data.icon || null, data.sort_order || 0, data.status ?? 1]
  );
  
  const category = await findById(result.insertId);
  return category!;
}

/**
 * 更新分类
 */
export async function update(id: number, data: Partial<Category>): Promise<boolean> {
  // 构建动态更新语句
  const updates: string[] = [];
  const values: any[] = [];
  
  if (data.name !== undefined) {
    updates.push('name = ?');
    values.push(data.name);
  }
  if (data.icon !== undefined) {
    updates.push('icon = ?');
    values.push(data.icon);
  }
  if (data.sort_order !== undefined) {
    updates.push('sort_order = ?');
    values.push(data.sort_order);
  }
  if (data.status !== undefined) {
    updates.push('status = ?');
    values.push(data.status);
  }
  
  if (updates.length === 0) {
    return false;
  }
  
  updates.push('updated_at = NOW()');
  values.push(id);
  
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE categories SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
  
  return result.affectedRows > 0;
}

/**
 * 删除分类
 */
export async function remove(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM categories WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}
