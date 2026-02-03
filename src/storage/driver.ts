/**
 * Storage Driver - 存储驱动选择器
 * 
 * 当前只支持 MySQL 存储后端
 */

// 驱动类型
export type StorageDriver = 'mysql';

// 当前驱动（固定为 mysql）
export const currentDriver: StorageDriver = 'mysql';

// 是否使用文件存储（已废弃，始终为 false）
export const useFileStore = false;

// 是否使用 MySQL（始终为 true）
export const useMysql = true;

console.log(`[Storage] 使用存储驱动: ${currentDriver}`);

// 初始化存储（MySQL 不需要初始化默认数据）
export function initStorage(): void {
  // MySQL 存储不需要初始化
}
