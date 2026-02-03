/**
 * 房源卡片组件
 */
Component({
  properties: {
    // 房源数据
    property: {
      type: Object,
      value: {},
      observer: function(newVal) {
        if (newVal) {
          this.calculateProfitSpace(newVal);
        }
      }
    }
  },

  data: {
    profitSpace: 0
  },

  lifetimes: {
    attached() {
      if (this.data.property) {
        this.calculateProfitSpace(this.data.property);
      }
    }
  },

  methods: {
    /**
     * 计算捡漏空间
     * 公式：捡漏空间 = 市场参考总价 - 起拍价
     * 优先使用 market_total_price，如果没有则回退到其他价格字段
     */
    calculateProfitSpace(property) {
      const startingPrice = Number(property.starting_price) || 0;
      // 市场参考总价：优先 market_total_price，回退到 evaluation_total_price
      const marketPrice = Number(property.market_total_price || property.evaluation_total_price) || 0;
      
      let profitSpace = 0;
      if (marketPrice > startingPrice && startingPrice > 0) {
        // 捡漏空间 = 市场参考总价 - 起拍价
        profitSpace = (marketPrice - startingPrice).toFixed(2);
      }
      
      this.setData({ profitSpace: Number(profitSpace) });
    },

    // 点击卡片
    onTap() {
      const { id } = this.data.property;
      if (id) {
        wx.navigateTo({
          url: `/pages/property-detail/index?id=${id}`
        });
      }
    },

    // 图片加载错误
    onImgError(e) {
      console.log('图片加载失败:', e);
    },

    // 获取状态文字
    getStatusText() {
      const { auction_time } = this.data.property;
      if (!auction_time) return '即将开拍';
      
      const auctionDate = new Date(auction_time);
      const now = new Date();
      return auctionDate > now ? '预告中' : '进行中';
    },

    // 获取状态样式类
    getStatusClass() {
      const { auction_time } = this.data.property;
      if (!auction_time) return 'status-upcoming';
      
      const auctionDate = new Date(auction_time);
      const now = new Date();
      return auctionDate > now ? 'status-upcoming' : 'status-ongoing';
    }
  }
});
