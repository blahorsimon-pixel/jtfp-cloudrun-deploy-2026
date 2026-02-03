/**
 * 房源首页
 */
const { getPropertyList, getCategories } = require('../../services/property');
const { normalizeImageUrl } = require('../../utils/url');

Page({
  data: {
    // 房源列表
    properties: [],
    // 分类列表
    categories: [],
    // 当前选中的分类
    activeCategoryId: undefined,
    // 搜索关键词
    keyword: '',
    // 加载状态
    loading: false,
    // 是否已加载完
    finished: false,
    // 当前页码
    page: 1,
    pageSize: 20,
  },

  onLoad() {
    this.loadCategories();
    this.loadProperties();
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 0 });
    }
  },

  // 下拉刷新
  onPullDownRefresh() {
    this.setData({
      page: 1,
      finished: false,
      properties: []
    });
    this.loadProperties().finally(() => {
      wx.stopPullDownRefresh();
    });
  },

  // 上拉加载更多
  onReachBottom() {
    if (this.data.loading || this.data.finished) return;
    this.setData({
      page: this.data.page + 1
    });
    this.loadProperties(true);
  },

  // 加载分类
  async loadCategories() {
    try {
      const res = await getCategories();
      this.setData({
        categories: res.categories || []
      });
    } catch (e) {
      console.error('加载分类失败:', e);
    }
  },

  // 加载房源列表
  async loadProperties(isLoadMore = false) {
    if (this.data.loading) return;
    
    this.setData({ loading: true });
    try {
      const res = await getPropertyList({
        page: this.data.page,
        pageSize: this.data.pageSize,
        keyword: this.data.keyword,
        categoryId: this.data.activeCategoryId
      });

      const newList = res.list || [];
      const properties = isLoadMore 
        ? [...this.data.properties, ...newList]
        : newList;

      // 规范化图片URL
      const normalizedProperties = properties.map(p => ({
        ...p,
        cover_url: normalizeImageUrl(p.cover_url)
      }));

      this.setData({
        properties: normalizedProperties,
        loading: false,
        finished: properties.length >= (res.total || 0) || newList.length < this.data.pageSize
      });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
      console.error('加载房源失败:', e);
    }
  },

  // 搜索输入
  onSearchInput(e) {
    this.setData({
      keyword: e.detail.value
    });
  },

  // 搜索
  onSearch() {
    this.setData({
      page: 1,
      finished: false,
      properties: []
    });
    this.loadProperties();
  },

  // 清除搜索
  onSearchClear() {
    this.setData({
      keyword: '',
      page: 1,
      finished: false,
      properties: []
    });
    this.loadProperties();
  },

  // 选择分类
  onSelectCategory(e) {
    const { id } = e.detail;
    const activeCategoryId = this.data.activeCategoryId === id ? undefined : id;
    
    this.setData({
      activeCategoryId,
      page: 1,
      finished: false,
      properties: []
    });
    this.loadProperties();
  },

  /**
   * 转发分享
   */
  onShareAppMessage() {
    return {
      title: '小傅甄选 · 严选房源',
      path: '/pages/index/index',
    };
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '小傅甄选 · 严选房源',
    };
  },
});
