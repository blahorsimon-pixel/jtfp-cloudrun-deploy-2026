/**
 * 自定义 tabBar 组件
 */
Component({
  data: {
    selected: 0,
    color: '#999999',
    selectedColor: '#A6192E',
    backgroundColor: '#ffffff',
    list: [
      {
        pagePath: '/pages/index/index',
        text: '房源',
        iconPath: '/assets/images/tab-home.png',
        selectedIconPath: '/assets/images/tab-home-active.png'
      },
      {
        pagePath: '/pages/profile/index',
        text: '我的',
        iconPath: '/assets/images/tab-profile.png',
        selectedIconPath: '/assets/images/tab-profile-active.png'
      }
    ]
  },

  attached() {
    // 设置当前选中的 tab
    const pages = getCurrentPages();
    const currentPage = pages[pages.length - 1];
    const url = currentPage.route;
    
    const selectedIndex = this.data.list.findIndex(item => {
      return item.pagePath === '/' + url;
    });
    
    if (selectedIndex !== -1) {
      this.setData({
        selected: selectedIndex
      });
    }
  },

  methods: {
    switchTab(e) {
      const data = e.currentTarget.dataset;
      const url = data.path;
      const index = data.index;
      
      this.setData({
        selected: index
      });
      
      wx.switchTab({
        url: url
      });
    }
  }
});
