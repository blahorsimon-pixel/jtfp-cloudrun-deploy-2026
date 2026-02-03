/**
 * Properties Repository - 房源仓储 (MySQL)
 */

import { pool } from '../../db/mysql';
import { RowDataPacket, ResultSetHeader } from 'mysql2';

export interface Property {
  id: number;
  // 基本信息
  auction_time?: string;
  bidding_phase?: string;
  community_name: string;
  detail_address?: string;
  building_area?: string;
  house_type?: string;
  floor_info?: string;
  building_year?: string;
  decoration_status?: string;
  property_status?: string;
  holding_years?: string;
  property_type?: string;
  orientation?: string;
  // 价格信息
  starting_price?: string;
  starting_unit_price?: string;
  auction_platform?: string;
  auction_deposit?: string;
  price_increment?: string;
  evaluation_total_price?: string;
  evaluation_unit_price?: string;
  // 贷款信息
  loan_70_percent?: string;
  loan_80_percent?: string;
  loan_85_percent?: string;
  // 市场信息
  market_total_price?: string;
  market_unit_price?: string;
  school_district?: string;
  business_circle?: string;
  profit_space?: string;
  // 授权与税费
  auth_code?: string;
  deed_tax_rate?: string;
  deed_tax_amount?: string;
  vat_rate?: string;
  vat_amount?: string;
  income_tax_rate?: string;
  income_tax_amount?: string;
  // 客户信息
  customer_name?: string;
  customer_phone?: string;
  customer_survey_brief?: string;
  assigned_salesman?: string;
  unionID?: string;
  openID?: string;
  // 商城字段
  title?: string;
  price_cent?: number;
  cover_url?: string;
  images?: string;
  description?: string;
  status?: number;
  is_featured?: number;
  sort_order?: number;
  stock?: number;
  module_config?: string | object;
  category_id?: number;
  // 时间戳
  created_at?: string;
  updated_at?: string;
}

export interface ListQuery {
  page?: number;
  pageSize?: number;
  communityName?: string;
  customerPhone?: string;
  authCode?: string;
  startAt?: string;
  endAt?: string;
  keyword?: string;
  categoryId?: number;
  status?: number;
}

/**
 * 获取房源列表（分页）
 */
export async function list(query: ListQuery): Promise<{ total: number; properties: Property[] }> {
  const conditions: string[] = ['1=1'];
  const params: any[] = [];
  
  if (query.communityName) {
    conditions.push('community_name LIKE ?');
    params.push(`%${query.communityName}%`);
  }
  if (query.customerPhone) {
    conditions.push('customer_phone LIKE ?');
    params.push(`%${query.customerPhone}%`);
  }
  if (query.authCode) {
    conditions.push('auth_code LIKE ?');
    params.push(`%${query.authCode}%`);
  }
  if (query.startAt) {
    conditions.push('created_at >= ?');
    params.push(query.startAt);
  }
  if (query.endAt) {
    conditions.push('created_at <= ?');
    params.push(query.endAt);
  }
  if (query.keyword) {
    conditions.push('(community_name LIKE ? OR detail_address LIKE ? OR customer_phone LIKE ?)');
    params.push(`%${query.keyword}%`, `%${query.keyword}%`, `%${query.keyword}%`);
  }
  if (query.categoryId && query.categoryId > 0) {
    conditions.push('category_id = ?');
    params.push(query.categoryId);
  }
  if (query.status !== undefined) {
    conditions.push('status = ?');
    params.push(query.status);
  }
  
  const whereClause = conditions.join(' AND ');
  
  // 获取总数
  const [countResult] = await pool.query<RowDataPacket[]>(
    `SELECT COUNT(*) as total FROM properties WHERE ${whereClause}`,
    params
  );
  const total = countResult[0].total;
  
  // 分页查询
  const page = query.page || 1;
  const pageSize = Math.min(query.pageSize || 20, 100);
  const offset = (page - 1) * pageSize;
  
  const [rows] = await pool.query<RowDataPacket[]>(
    `SELECT * FROM properties WHERE ${whereClause} 
     ORDER BY is_featured DESC, sort_order DESC, created_at DESC 
     LIMIT ? OFFSET ?`,
    [...params, pageSize, offset]
  );
  
  return { total, properties: rows as Property[] };
}

/**
 * 获取商城房源列表（只显示上架的）
 */
export async function listMall(query: ListQuery): Promise<{ total: number; list: any[] }> {
  const result = await list({ ...query, status: 1 });
  
  const listData = result.properties.map(row => ({
    id: row.id,
    title: row.title || `${row.community_name || ''} ${row.house_type || ''}`.trim() || '房源',
    community_name: row.community_name,
    subtitle: row.detail_address || '',
    price_cent: Number(row.price_cent || 0),
    cover_url: row.cover_url,
    building_area: row.building_area,
    floor_info: row.floor_info,
    house_type: row.house_type,
    starting_price: row.starting_price,
    market_total_price: row.market_total_price,
    evaluation_total_price: row.evaluation_total_price,
    school_district: row.school_district,
    business_circle: row.business_circle,
    auction_time: row.auction_time,
    bidding_phase: row.bidding_phase,
    profit_space: row.profit_space,
    stock: Number(row.stock || 1),
    is_featured: Number(row.is_featured || 0),
    created_at: row.created_at,
  }));
  
  return { total: result.total, list: listData };
}

/**
 * 根据 ID 获取房源
 */
export async function findById(id: number): Promise<Property | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM properties WHERE id = ?',
    [id]
  );
  return rows.length > 0 ? (rows[0] as Property) : null;
}

/**
 * 获取商城房源详情（只返回上架的）
 */
export async function findMallById(id: number): Promise<any | null> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT * FROM properties WHERE id = ? AND status = 1',
    [id]
  );
  
  if (rows.length === 0) return null;
  const row = rows[0] as Property;
  
  // 处理 images 字段
  let images: string[] = [];
  if (row.images) {
    if (typeof row.images === 'string') {
      try {
        images = JSON.parse(row.images);
      } catch {
        images = row.images.split(',').map(s => s.trim()).filter(Boolean);
      }
    }
  }
  
  // 处理 module_config - 包含所有可配置模块
  let moduleConfig = {
    tabs: [
      { key: 'property', name: '房源', visible: true, order: 1 },
      { key: 'auction', name: '拍卖', visible: true, order: 2 },
      { key: 'loan', name: '金融', visible: true, order: 3 },
      { key: 'tax', name: '税费', visible: true, order: 4 },
      { key: 'location', name: '区域', visible: true, order: 5 },
      { key: 'customer', name: '尽调', visible: true, order: 6 }
    ]
  };
  if (row.module_config) {
    try {
      const savedConfig = typeof row.module_config === 'string' 
        ? JSON.parse(row.module_config) 
        : row.module_config as any;
      // 合并保存的配置到默认配置
      if (savedConfig.tabs) {
        moduleConfig.tabs = moduleConfig.tabs.map(defaultTab => {
          const savedTab = savedConfig.tabs.find((t: any) => t.key === defaultTab.key);
          return savedTab ? { ...defaultTab, ...savedTab } : defaultTab;
        });
      }
    } catch {}
  }
  
  return {
    id: row.id,
    title: row.title || `${row.community_name || ''} ${row.house_type || ''}`.trim() || '房源',
    price_cent: Number(row.price_cent || 0),
    cover_url: row.cover_url,
    images,
    description: row.description,
    stock: Number(row.stock || 1),
    community_name: row.community_name,
    house_type: row.house_type,
    building_area: row.building_area,
    floor_info: row.floor_info,
    building_year: row.building_year,
    decoration_status: row.decoration_status,
    property_status: row.property_status,
    property_type: row.property_type,
    detail_address: row.detail_address,
    school_district: row.school_district,
    business_circle: row.business_circle,
    starting_price: row.starting_price,
    starting_unit_price: row.starting_unit_price,
    evaluation_total_price: row.evaluation_total_price,
    evaluation_unit_price: row.evaluation_unit_price,
    market_total_price: row.market_total_price,
    market_unit_price: row.market_unit_price,
    loan_70_percent: row.loan_70_percent,
    loan_80_percent: row.loan_80_percent,
    loan_85_percent: row.loan_85_percent,
    profit_space: row.profit_space,
    auction_time: row.auction_time,
    bidding_phase: row.bidding_phase,
    auction_platform: row.auction_platform,
    auction_deposit: row.auction_deposit,
    deed_tax_rate: row.deed_tax_rate,
    deed_tax_amount: row.deed_tax_amount,
    vat_rate: row.vat_rate,
    vat_amount: row.vat_amount,
    income_tax_rate: row.income_tax_rate,
    income_tax_amount: row.income_tax_amount,
    // 客户信息
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    customer_survey_brief: row.customer_survey_brief,
    assigned_salesman: row.assigned_salesman,
    // 拍卖信息补充
    price_increment: row.price_increment,
    // 模块配置
    module_config: moduleConfig,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

/**
 * 创建房源
 */
export async function create(data: Partial<Property>): Promise<Property> {
  const fields = [
    'community_name', 'detail_address', 'building_area', 'house_type', 'floor_info',
    'building_year', 'decoration_status', 'property_status', 'holding_years', 'property_type',
    'orientation', 'auction_time', 'bidding_phase', 'auction_platform', 'auction_deposit',
    'price_increment', 'starting_price', 'starting_unit_price', 'evaluation_total_price',
    'evaluation_unit_price', 'loan_70_percent', 'loan_80_percent', 'loan_85_percent',
    'market_total_price', 'market_unit_price', 'school_district', 'business_circle',
    'profit_space', 'auth_code', 'deed_tax_rate', 'deed_tax_amount', 'vat_rate',
    'vat_amount', 'income_tax_rate', 'income_tax_amount', 'customer_name', 'customer_phone',
    'customer_survey_brief', 'assigned_salesman', 'unionID', 'openID', 'title',
    'price_cent', 'cover_url', 'images', 'description', 'status', 'is_featured',
    'sort_order', 'stock', 'module_config', 'category_id'
  ];
  
  const presentFields: string[] = [];
  const values: any[] = [];
  
  for (const field of fields) {
    if ((data as any)[field] !== undefined) {
      presentFields.push(field);
      let value = (data as any)[field];
      // 处理对象类型字段
      if (field === 'module_config' && typeof value === 'object') {
        value = JSON.stringify(value);
      }
      values.push(value);
    }
  }
  
  // 添加默认值
  if (!presentFields.includes('status')) {
    presentFields.push('status');
    values.push(data.status ?? 0);
  }
  if (!presentFields.includes('is_featured')) {
    presentFields.push('is_featured');
    values.push(data.is_featured ?? 0);
  }
  if (!presentFields.includes('sort_order')) {
    presentFields.push('sort_order');
    values.push(data.sort_order ?? 0);
  }
  if (!presentFields.includes('stock')) {
    presentFields.push('stock');
    values.push(data.stock ?? 1);
  }
  if (!presentFields.includes('price_cent')) {
    presentFields.push('price_cent');
    values.push(data.price_cent ?? 0);
  }
  
  const placeholders = presentFields.map(() => '?').join(', ');
  const sql = `INSERT INTO properties (${presentFields.join(', ')}) VALUES (${placeholders})`;
  
  const [result] = await pool.query<ResultSetHeader>(sql, values);
  
  const created = await findById(result.insertId);
  return created!;
}

/**
 * 更新房源
 */
export async function update(id: number, data: Partial<Property>): Promise<boolean> {
  const updates: string[] = [];
  const values: any[] = [];
  
  const fields = [
    'community_name', 'detail_address', 'building_area', 'house_type', 'floor_info',
    'building_year', 'decoration_status', 'property_status', 'holding_years', 'property_type',
    'orientation', 'auction_time', 'bidding_phase', 'auction_platform', 'auction_deposit',
    'price_increment', 'starting_price', 'starting_unit_price', 'evaluation_total_price',
    'evaluation_unit_price', 'loan_70_percent', 'loan_80_percent', 'loan_85_percent',
    'market_total_price', 'market_unit_price', 'school_district', 'business_circle',
    'profit_space', 'auth_code', 'deed_tax_rate', 'deed_tax_amount', 'vat_rate',
    'vat_amount', 'income_tax_rate', 'income_tax_amount', 'customer_name', 'customer_phone',
    'customer_survey_brief', 'assigned_salesman', 'unionID', 'openID', 'title',
    'price_cent', 'cover_url', 'images', 'description', 'status', 'is_featured',
    'sort_order', 'stock', 'module_config', 'category_id'
  ];
  
  for (const field of fields) {
    if ((data as any)[field] !== undefined) {
      updates.push(`${field} = ?`);
      let value = (data as any)[field];
      if (field === 'module_config' && typeof value === 'object') {
        value = JSON.stringify(value);
      }
      values.push(value);
    }
  }
  
  if (updates.length === 0) {
    return false;
  }
  
  updates.push('updated_at = NOW()');
  values.push(id);
  
  const [result] = await pool.query<ResultSetHeader>(
    `UPDATE properties SET ${updates.join(', ')} WHERE id = ?`,
    values
  );
  
  return result.affectedRows > 0;
}

/**
 * 删除房源
 */
export async function remove(id: number): Promise<boolean> {
  const [result] = await pool.query<ResultSetHeader>(
    'DELETE FROM properties WHERE id = ?',
    [id]
  );
  return result.affectedRows > 0;
}

/**
 * 批量插入（用于导入）
 */
export async function bulkInsert(rows: Partial<Property>[]): Promise<number> {
  let count = 0;
  for (const row of rows) {
    await create(row);
    count++;
  }
  return count;
}

/**
 * 获取所有小区名称（用于自动补全）
 */
export async function getCommunityNames(): Promise<string[]> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT DISTINCT community_name FROM properties WHERE community_name IS NOT NULL ORDER BY community_name'
  );
  return rows.map(r => r.community_name);
}

/**
 * 根据分类 ID 检查是否有房源
 */
export async function existsByCategoryId(categoryId: number): Promise<boolean> {
  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT 1 FROM properties WHERE category_id = ? LIMIT 1',
    [categoryId]
  );
  return rows.length > 0;
}
