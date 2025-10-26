// app.js
App({
  onLaunch() {
    // 初始化云开发
    if (wx.cloud) {
      wx.cloud.init({
        env: 'cloudbase-8gnhvsng945fcbc4', // 替换为你的云环境ID
        traceUser: true
      });
    }

    // 获取用户信息
    this.getUserInfo();
  },

  globalData: {
    userInfo: null,
    isAdmin: false // 根据实际业务设置管理员权限
  },

  getUserInfo() {
    // 获取用户信息的逻辑
    wx.getSetting({
      success: res => {
        if (res.authSetting['scope.userInfo']) {
          wx.getUserInfo({
            success: res => {
              this.globalData.userInfo = res.userInfo;
            }
          });
        }
      }
    });
  }
});