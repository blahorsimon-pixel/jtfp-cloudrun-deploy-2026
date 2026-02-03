/**
 * 我的 - 会员中心
 */
Page({
  data: {
    loading: false,
    loggedIn: false,
    user: null,
    displayName: '未登录',
    avatarText: 'U',
    // 会员信息
    memberInfo: {
      phone: '',
      carPlate: '',
      level: 1,
      levelName: '普通会员',
      benefits: [
        '专属房源推荐',
        '优先看房预约',
        '一对一专属顾问'
      ]
    }
  },

  onLoad() {
    this.loadMemberInfo();
  },

  onShow() {
    // 设置自定义 tabBar 选中状态
    if (typeof this.getTabBar === 'function' && this.getTabBar()) {
      this.getTabBar().setData({ selected: 1 });
    }
    this.refreshUser();
  },

  async refreshUser() {
    this.setData({ loading: true });
    try {
      const app = getApp();
      const res = await app.ensureLogin();
      const user = res.user || null;
      const nickname = user && user.nickname ? String(user.nickname) : '';
      const displayName = nickname ? nickname : user ? `用户#${user.id}` : '已登录';
      const avatarText = nickname ? nickname.slice(0, 1) : 'U';
      
      // 同步会员信息中的手机号
      const memberInfo = this.data.memberInfo;
      if (user && user.phone) {
        memberInfo.phone = user.phone;
      }
      
      this.setData({ 
        loggedIn: true, 
        user, 
        displayName, 
        avatarText, 
        memberInfo,
        loading: false 
      });
    } catch (e) {
      this.setData({ 
        loggedIn: false, 
        user: null, 
        displayName: '未登录', 
        avatarText: 'U', 
        loading: false 
      });
    }
  },

  /**
   * 加载会员信息
   */
  loadMemberInfo() {
    try {
      const savedMemberInfo = wx.getStorageSync('memberInfo');
      if (savedMemberInfo) {
        this.setData({
          memberInfo: {
            ...this.data.memberInfo,
            ...savedMemberInfo
          }
        });
      }
    } catch (e) {
      console.error('加载会员信息失败:', e);
    }
  },

  /**
   * 保存会员信息
   */
  saveMemberInfo() {
    try {
      wx.setStorageSync('memberInfo', this.data.memberInfo);
    } catch (e) {
      console.error('保存会员信息失败:', e);
    }
  },

  /**
   * 编辑会员信息
   */
  editMemberInfo(e) {
    const field = e.currentTarget.dataset.field;
    const memberInfo = this.data.memberInfo;
    
    if (field === 'phone') {
      // 绑定手机号
      wx.showModal({
        title: '绑定手机号',
        editable: true,
        placeholderText: '请输入手机号码',
        content: memberInfo.phone || '',
        success: (res) => {
          if (res.confirm && res.content) {
            const phone = res.content.trim();
            // 简单验证手机号格式
            if (!/^1[3-9]\d{9}$/.test(phone)) {
              wx.showToast({ title: '手机号格式不正确', icon: 'none' });
              return;
            }
            memberInfo.phone = phone;
            this.setData({ memberInfo });
            this.saveMemberInfo();
            wx.showToast({ title: '绑定成功', icon: 'success' });
          }
        }
      });
    } else if (field === 'carPlate') {
      // 添加/修改车牌号
      wx.showModal({
        title: '设置车牌号',
        editable: true,
        placeholderText: '请输入车牌号码，如：浙A12345',
        content: memberInfo.carPlate || '',
        success: (res) => {
          if (res.confirm && res.content) {
            const carPlate = res.content.trim().toUpperCase();
            // 简单验证车牌号格式
            if (carPlate.length < 7) {
              wx.showToast({ title: '车牌号格式不正确', icon: 'none' });
              return;
            }
            memberInfo.carPlate = carPlate;
            this.setData({ memberInfo });
            this.saveMemberInfo();
            wx.showToast({ title: '设置成功', icon: 'success' });
          }
        }
      });
    }
  },

  logout() {
    const app = getApp();
    app.logout();
    wx.showToast({ title: '已退出', icon: 'success' });
    this.setData({ 
      loggedIn: false, 
      user: null,
      displayName: '未登录',
      avatarText: 'U'
    });
  },

  clearLocal() {
    wx.showModal({
      title: '清理缓存',
      content: '将清空本地会员信息缓存，是否继续？',
      success: (res) => {
        if (!res.confirm) return;
        wx.removeStorageSync('memberInfo');
        this.setData({
          memberInfo: {
            phone: '',
            carPlate: '',
            level: 1,
            levelName: '普通会员',
            benefits: [
              '专属房源推荐',
              '优先看房预约',
              '一对一专属顾问'
            ]
          }
        });
        wx.showToast({ title: '已清理', icon: 'success' });
      },
    });
  },

  /**
   * 转发分享
   */
  onShareAppMessage() {
    return {
      title: '小傅甄选 · 会员中心',
      path: '/pages/index/index',
    };
  },

  /**
   * 分享到朋友圈
   */
  onShareTimeline() {
    return {
      title: '小傅甄选 · 会员中心',
    };
  },
});
