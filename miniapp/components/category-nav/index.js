/**
 * 房源分类导航组件
 */
Component({
  properties: {
    // 分类列表
    categories: {
      type: Array,
      value: []
    },
    // 当前选中的分类ID
    activeCategoryId: {
      type: Number,
      value: undefined
    }
  },

  methods: {
    // 选择分类
    onSelectCategory(e) {
      const { id } = e.currentTarget.dataset;
      this.triggerEvent('select', { id });
    }
  }
});
