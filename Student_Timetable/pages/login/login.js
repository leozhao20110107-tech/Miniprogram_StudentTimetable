// pages/login/login.js
Page({
  data: {
    showAdminLogin: false,
    adminUsername: '',
    adminPassword: ''
  },

  onLoad() {
    console.log('登录页面加载');
    // 检查是否已经登录
    const userInfo = wx.getStorageSync('userInfo');
    if (userInfo) {
      console.log('发现已登录用户，自动跳转:', userInfo);
      this.redirectToRolePage(userInfo.role);
    }
  },

  // 选择管理员角色
  loginAsAdmin() {
    console.log('选择管理员登录');
    this.setData({
      showAdminLogin: true
    });
  },

  // 选择学生角色
  loginAsStudent() {
    console.log('选择学生登录');
    const userInfo = {
      role: 'student',
      name: '学生用户',
      loginTime: new Date()
    };
    this.saveUserInfoAndRedirect(userInfo);
  },

  hideAdminLogin() {
    this.setData({
      showAdminLogin: false,
      adminUsername: '',
      adminPassword: ''
    });
  },

  onAdminUsernameInput(e) {
    this.setData({
      adminUsername: e.detail.value
    });
  },

  onAdminPasswordInput(e) {
    this.setData({
      adminPassword: e.detail.value
    });
  },

  // 提交管理员登录
  submitAdminLogin() {
    const { adminUsername, adminPassword } = this.data;
    console.log('管理员登录尝试:', adminUsername, adminPassword);

    if (!adminUsername || !adminPassword) {
      wx.showToast({
        title: '请输入用户名和密码',
        icon: 'none'
      });
      return;
    }

    // 模拟管理员验证
    if (adminUsername === 'admin' && adminPassword === 'admin123') {
      console.log('管理员登录成功');
      const userInfo = {
        role: 'admin',
        name: '管理员',
        username: adminUsername,
        loginTime: new Date()
      };
      this.saveUserInfoAndRedirect(userInfo);
    } else {
      wx.showToast({
        title: '用户名或密码错误',
        icon: 'none'
      });
    }
  },

  // 保存用户信息并跳转
  saveUserInfoAndRedirect(userInfo) {
    console.log('保存用户信息并跳转:', userInfo);
    
    // 保存用户信息到本地存储
    try {
      wx.setStorageSync('userInfo', userInfo);
      console.log('用户信息保存成功');
    } catch (error) {
      console.error('保存用户信息失败:', error);
    }
    
    // 跳转到对应页面
    this.redirectToRolePage(userInfo.role);
  },

  // 根据角色跳转到对应页面
  redirectToRolePage(role) {
    console.log('根据角色跳转:', role);
    
    // 添加延迟确保存储完成
    setTimeout(() => {
      if (role === 'admin') {
        console.log('跳转到排课管理页面');
        wx.reLaunch({
          url: '/pages/admin/schedule/schedule',
          success: () => {
            console.log('跳转成功');
          },
          fail: (error) => {
            console.error('跳转失败:', error);
            wx.showToast({
              title: '跳转失败，请重试',
              icon: 'none'
            });
          }
        });
      } else if (role === 'student') {
        console.log('跳转到课程表页面');
        wx.switchTab({
          url: '/pages/student/timetable/timetable',
          success: () => {
            console.log('跳转成功');
          },
          fail: (error) => {
            console.error('跳转失败:', error);
            wx.showToast({
              title: '跳转失败，请重试',
              icon: 'none'
            });
          }
        });
      }
    }, 100);
  }
});