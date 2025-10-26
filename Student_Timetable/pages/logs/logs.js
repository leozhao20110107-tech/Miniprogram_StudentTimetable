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
    console.log('管理员登录尝试:', adminUsername);

    if (!adminUsername || !adminPassword) {
      wx.showToast({
        title: '请输入用户名和密码',
        icon: 'none'
      });
      return;
    }

    // 模拟管理员验证
    if (adminUsername === 'admin' && adminPassword === 'admin123') {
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
    wx.setStorageSync('userInfo', userInfo);
    this.redirectToRolePage(userInfo.role);
  },

  // 根据角色跳转到对应页面
  redirectToRolePage(role) {
    console.log('根据角色跳转:', role);
    if (role === 'admin') {
      wx.redirectTo({
        url: '/pages/admin/schedule/schedule'
      });
    } else if (role === 'student') {
      wx.redirectTo({
        url: '/pages/student/timetable/timetable'
      });
    }
  }
});