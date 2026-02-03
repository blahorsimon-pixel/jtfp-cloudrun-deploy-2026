/**
 * 房源详情页
 */
const { getPropertyDetail } = require('../../services/property');
const { normalizeImageUrl } = require('../../utils/url');

Page({
  data: {
    property: null,
    loading: true,
    // 当前轮播图索引
    currentSwipe: 0,
    // 当前Tab
    activeTab: 'property',
    // 当前Tab索引（用于swiper）
    currentTabIndex: 0,
    // 可见的Tab列表
    visibleTabs: [],
    // 总税费
    totalTax: '0',
    // 收藏状态
    isFavorite: false,
    // 所有图片
    allImages: [],
    // 轮播图片
    carouselImages: [],
    // 默认占位图
    fallbackImg: 'data:image/svg+xml;charset=UTF-8,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20width%3D%27750%27%20height%3D%27500%27%3E%3Crect%20width%3D%27100%25%27%20height%3D%27100%25%27%20fill%3D%27%23f5f5f5%27/%3E%3Ctext%20x%3D%2750%25%27%20y%3D%2750%25%27%20dominant-baseline%3D%27middle%27%20text-anchor%3D%27middle%27%20fill%3D%27%23999%27%20font-size%3D%2728%27%3E%E6%9A%82%E6%97%A0%E5%9B%BE%E7%89%87%3C%2Ftext%3E%3C%2Fsvg%3E'
  },

  onLoad(options) {
    const { id } = options;
    if (id) {
      this.loadDetail(id);
    }
  },

  // 加载详情
  async loadDetail(id) {
    this.setData({ loading: true });
    try {
      const res = await getPropertyDetail(id);
      const property = res.data || res.property;
      
      // 处理图片
      let images = [];
      if (property.images) {
        if (Array.isArray(property.images)) {
          images = property.images;
        } else if (typeof property.images === 'string') {
          try {
            images = JSON.parse(property.images);
          } catch (e) {
            console.error('解析图片失败:', e);
          }
        }
      }
      
      // 如果没有图片，使用封面
      if (images.length === 0 && property.cover_url) {
        images = [property.cover_url];
      }
      
      // 规范化图片URL
      const allImages = images.map(img => normalizeImageUrl(img));
      const carouselImages = allImages.slice(0, 5);

      // 计算衍生数据
      const startingPrice = Number(property.starting_price) || 0;
      const marketPrice = Number(property.market_total_price || property.evaluation_total_price) || 0;
      const area = Number(property.building_area) || 0;
      
      // 捡漏空间
      let profitSpace = 0;
      if (marketPrice > startingPrice) {
        profitSpace = (marketPrice - startingPrice).toFixed(2);
      }

      // 单价计算
      let marketUnitPrice = 0;
      let startingUnitPrice = 0;
      if (area > 0) {
        marketUnitPrice = (marketPrice / area * 10000).toFixed(0); // 元/平 -> 万/平? Usually displayed as 万 or 元. Screenshot says "6.02万", so it's Wan/m2? No, 6.02万/m2 is very high. 
        // Wait, 885.82万 / 147.12m2 = 6.02万/m2. Yes, it is Wan/m2.
        marketUnitPrice = (marketPrice / area).toFixed(2);
        startingUnitPrice = (startingPrice / area).toFixed(2);
      }

      // 扩展 property 对象
      const extendedProperty = {
        ...property,
        profit_space: profitSpace,
        market_unit_price: marketUnitPrice,
        starting_unit_price: startingUnitPrice,
        market_price_display: marketPrice.toFixed(2)
      };

      // 计算总税费
      const totalTax = (
        (Number(property.deed_tax_amount) || 0) +
        (Number(property.vat_amount) || 0) +
        (Number(property.income_tax_amount) || 0)
      ).toFixed(2);

      // 默认Tab配置
      const defaultTabs = [
        { key: 'property', name: '房源', visible: true, order: 1 },
        { key: 'auction', name: '拍卖', visible: true, order: 2 },
        { key: 'loan', name: '金融', visible: true, order: 3 },
        { key: 'tax', name: '税费', visible: true, order: 4 },
        { key: 'location', name: '区域', visible: true, order: 5 },
        { key: 'customer', name: '尽调', visible: true, order: 6 }
      ];

      // 合并后台配置
      let tabs = defaultTabs;
      if (property.module_config && property.module_config.tabs) {
        const configTabs = property.module_config.tabs;
        tabs = defaultTabs.map(dt => {
          const ct = configTabs.find(t => t.key === dt.key);
          return ct ? { ...dt, ...ct } : dt;
        });
      }

      // 过滤可见Tab并排序
      const visibleTabs = tabs
        .filter(tab => tab.visible)
        .sort((a, b) => a.order - b.order);
      
      // 设置默认Tab为第一个可见的
      let activeTab = 'property';
      if (visibleTabs.length > 0) {
        activeTab = visibleTabs[0].key;
      }

      this.setData({
        property: extendedProperty,
        allImages,
        carouselImages,
        visibleTabs,
        totalTax,
        activeTab,
        currentTabIndex: 0,
        loading: false
      });
    } catch (e) {
      this.setData({ loading: false });
      wx.showToast({ title: '加载失败', icon: 'none' });
      console.error('加载详情失败:', e);
    }
  },

  // 轮播图切换
  onSwipeChange(e) {
    this.setData({
      currentSwipe: e.detail.current
    });
  },

  // 预览图片
  onPreviewImage(e) {
    const { index } = e.currentTarget.dataset;
    wx.previewImage({
      urls: this.data.allImages,
      current: this.data.allImages[index || 0]
    });
  },

  // 切换Tab（点击）
  onTabChange(e) {
    const name = e.currentTarget.dataset.name;
    const index = e.currentTarget.dataset.index;
    if (name !== undefined && index !== undefined) {
      this.setData({
        activeTab: name,
        currentTabIndex: index
      });
    }
  },

  // 模块swiper滑动切换
  onModuleSwipeChange(e) {
    const { current, source } = e.detail;
    // 只处理用户滑动触发的切换（source为'touch'），避免与点击切换冲突
    if (source === 'touch' || source === '') {
      const { visibleTabs } = this.data;
      if (visibleTabs[current]) {
        this.setData({
          activeTab: visibleTabs[current].key,
          currentTabIndex: current
        });
      }
    }
  },

  // 返回
  onBack() {
    wx.navigateBack();
  },

  // 收藏
  onToggleFavorite() {
    const isFavorite = !this.data.isFavorite;
    this.setData({ isFavorite });
    wx.showToast({
      title: isFavorite ? '已加入收藏' : '已取消收藏',
      icon: 'none'
    });
  },

  // 分享
  onShare() {
    wx.showToast({ title: '分享功能开发中', icon: 'none' });
  },

  // 联系咨询
  onContact() {
    wx.makePhoneCall({
      phoneNumber: '13556851842'
    });
  },

  // 检查模块是否可见
  isModuleVisible(key) {
    const { visibleTabs } = this.data;
    return visibleTabs.some(t => t.key === key);
  },

  /**
   * 转发分享
   */
  onShareAppMessage() {
    const { property } = this.data;
    return {
      title: property ? property.community_name : '小傅甄选房源',
      path: `/pages/property-detail/index?id=${property ? property.id : ''}`,
    };
  }
});
