/**
 * 房源 API 服务
 */
const { get } = require('../utils/request');

/**
 * 获取房源列表
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.pageSize - 每页数量
 * @param {string} params.keyword - 搜索关键词
 * @param {number} params.categoryId - 分类ID
 */
function getPropertyList(params = {}) {
  return get('/properties/mall', params);
}

/**
 * 获取房源分类列表
 */
function getCategories() {
  return get('/properties/mall/categories');
}

/**
 * 获取房源详情
 * @param {number} id - 房源ID
 */
function getPropertyDetail(id) {
  return get(`/properties/mall/${id}`);
}

module.exports = {
  getPropertyList,
  getCategories,
  getPropertyDetail,
};
