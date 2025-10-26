// pages/admin/schedule/schedule.js
Page({
  data: {
    scheduleName: '',
    timeSlots: [],
    days: ['周一', '周二', '周三', '周四', '周五'],
    periods: [
      { period: 1, start: '08:00', end: '08:40' },
      { period: 2, start: '08:45', end: '09:25' },
      { period: 3, start: '09:35', end: '10:15' },
      { period: 4, start: '10:20', end: '11:00' },
      { period: 5, start: '11:05', end: '11:45' },
      { period: 6, start: '12:45', end: '13:25' },
      { period: 7, start: '13:30', end: '14:10' },
      { period: 8, start: '14:15', end: '14:55' },
      { period: 9, start: '15:00', end: '15:40' },
      { period: 10, start: '15:45', end: '16:25' }
    ],
    requiredCourses: [],
    blocks: ['block1', 'block2', 'block3', 'block4', 'block5'],
    typeOptions: [
      { name: '空课', value: 'free' },
      { name: '必修课', value: 'required' },
      { name: '选修课', value: 'elective' }
    ],
    currentEditSlot: null,
    showEditModal: false,
    typeIndex: 0,
    requiredCourseIndex: 0,
    blockIndex: 0,
    existingSchedules: [],
    selectedScheduleId: '',
    selectedScheduleIndex: 0,
    selectedScheduleName: '选择排课计划',
    showDebug: true
  },
  // 刷新课程列表
  refreshCourses() {
    console.log('手动刷新课程列表');
    wx.showLoading({
      title: '刷新中...',
    });
    
    this.loadCourses();
    
    // 延迟隐藏加载提示，确保用户看到反馈
    setTimeout(() => {
      wx.hideLoading();
      wx.showToast({
        title: '刷新完成',
        icon: 'success'
      });
    }, 1000);
  },

  // 切换调试信息显示
  toggleDebug() {
    this.setData({
      showDebug: !this.data.showDebug
    });
  },

  // 从云数据库加载课程列表 - 最终版本
  loadCourses() {
    wx.showLoading({
      title: '加载课程中...',
    });

    console.log('开始加载课程数据...');

    // 先尝试从云数据库加载
    if (wx.cloud) {
      const db = wx.cloud.database();
      db.collection('courses').get({
        success: (res) => {
          wx.hideLoading();
          console.log('从云数据库加载课程成功，数量:', res.data.length);
          console.log('课程详情:', res.data);
          
          const requiredCourses = res.data.filter(course => course.type === 'required');
          console.log('必修课列表:', requiredCourses);
          
          this.setData({
            requiredCourses: requiredCourses
          });
          
          // 如果必修课为空，显示提示
          if (requiredCourses.length === 0) {
            wx.showModal({
              title: '提示',
              content: '未找到必修课程，请在课程管理页面添加必修课',
              showCancel: false
            });
          }
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('从云数据库加载课程失败:', err);
          // 使用本地存储作为后备
          this.loadCoursesFromLocal();
        }
      });
    } else {
      // 如果没有云开发，使用本地存储
      this.loadCoursesFromLocal();
    }
  },

  loadCoursesFromLocal() {
    try {
      const courses = wx.getStorageSync('courses') || [];
      console.log('从本地存储加载课程，数量:', courses.length);
      console.log('本地存储课程详情:', courses);
      
      const requiredCourses = courses.filter(course => course.type === 'required');
      console.log('本地存储必修课列表:', requiredCourses);
      
      this.setData({
        requiredCourses: requiredCourses
      });
      wx.hideLoading();
      
      // 如果必修课为空，显示提示
      if (requiredCourses.length === 0) {
        wx.showModal({
          title: '提示',
          content: '未找到必修课程，请在课程管理页面添加必修课',
          showCancel: false
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('从本地存储加载课程失败:', error);
      // 使用模拟数据作为最后手段
      this.setData({
        requiredCourses: [
          { _id: '1', name: '高等数学', type: 'required', teacher: '张老师' },
          { _id: '2', name: '大学英语', type: 'required', teacher: '李老师' },
          { _id: '3', name: '计算机基础', type: 'required', teacher: '王老师' }
        ]
      });
    }
  },

  onLoad() {
    console.log('排课管理页面加载');
    if (!this.checkLogin()) {
      return;
    }
    this.loadCourses();
    this.loadSchedules();
    this.initTimeSlots();
  },

  onShow() {
    console.log('排课管理页面显示');
    this.checkLogin();
    // 每次显示页面时重新加载课程，确保看到最新数据
    this.checkCoursesUpdate();
    this.loadCourses();
  },

  checkCoursesUpdate() {
    const coursesUpdated = wx.getStorageSync('coursesUpdated');
    if (coursesUpdated) {
      console.log('检测到课程数据已更新，重新加载课程');
      this.loadCourses();
      // 清除更新标志
      wx.removeStorageSync('coursesUpdated');
    } else {
      // 如果没有更新标志，也重新加载课程以确保数据最新
      this.loadCourses();
    }
  },
  // 检查登录状态
  checkLogin() {
    try {
      const userInfo = wx.getStorageSync('userInfo');
      console.log('检查登录状态，用户信息:', userInfo);
      
      if (!userInfo) {
        console.log('未找到用户信息，跳转到登录页');
        wx.showToast({
          title: '请先登录',
          icon: 'none'
        });
        wx.redirectTo({
          url: '/pages/login/login'
        });
        return false;
      }
      
      if (userInfo.role !== 'admin') {
        console.log('用户角色不是管理员，跳转到登录页');
        wx.showToast({
          title: '无权限访问',
          icon: 'none'
        });
        wx.redirectTo({
          url: '/pages/login/login'
        });
        return false;
      }
      
      console.log('登录状态检查通过');
      return true;
    } catch (error) {
      console.error('检查登录状态时出错:', error);
      wx.redirectTo({
        url: '/pages/login/login'
      });
      return false;
    }
  },

  // 从云数据库加载课程列表
// 在 schedule.js 的 loadCourses 方法中，确保使用真实数据
/*
loadCourses() {
  wx.showLoading({
    title: '加载课程中...',
  });

  console.log('开始加载课程数据...');

  // 先尝试从云数据库加载
  if (wx.cloud) {
    const db = wx.cloud.database();
    db.collection('courses').get({
      success: (res) => {
        wx.hideLoading();
        console.log('从云数据库加载课程成功，数量:', res.data.length);
        console.log('课程详情:', res.data);
        
        const requiredCourses = res.data.filter(course => course.type === 'required');
        console.log('必修课列表:', requiredCourses);
        
        this.setData({
          requiredCourses: requiredCourses
        });
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('从云数据库加载课程失败:', err);
        // 使用本地存储作为后备
        this.loadCoursesFromLocal();
      }
    });
  } else {
    // 如果没有云开发，使用本地存储
    this.loadCoursesFromLocal();
  }
},

// 从本地存储加载课程 - 增强版本
loadCoursesFromLocal() {
  try {
    const courses = wx.getStorageSync('courses') || [];
    console.log('从本地存储加载课程，数量:', courses.length);
    console.log('本地存储课程详情:', courses);
    
    const requiredCourses = courses.filter(course => course.type === 'required');
    console.log('本地存储必修课列表:', requiredCourses);
    
    this.setData({
      requiredCourses: requiredCourses
    });
    wx.hideLoading();
  } catch (error) {
    wx.hideLoading();
    console.error('从本地存储加载课程失败:', error);
    // 使用模拟数据作为最后手段
    this.setData({
      requiredCourses: [
        { _id: '1', name: '高等数学', type: 'required', teacher: '张老师' },
        { _id: '2', name: '大学英语', type: 'required', teacher: '李老师' },
        { _id: '3', name: '计算机基础', type: 'required', teacher: '王老师' }
      ]
    });
  }
},
*/
  // 加载现有的排课计划
  loadSchedules() {
    // 先尝试使用云数据库
    if (wx.cloud) {
      const db = wx.cloud.database();
      db.collection('schedules').get({
        success: (res) => {
          console.log('加载排课计划成功:', res.data);
          this.setData({
            existingSchedules: res.data
          });
        },
        fail: (err) => {
          console.error('加载排课计划失败:', err);
          // 使用本地存储作为后备
          try {
            const schedules = wx.getStorageSync('schedules') || [];
            this.setData({
              existingSchedules: schedules
            });
          } catch (error) {
            console.error('从本地存储加载排课计划失败:', error);
          }
        }
      });
    } else {
      // 如果没有云开发，使用本地存储
      try {
        const schedules = wx.getStorageSync('schedules') || [];
        this.setData({
          existingSchedules: schedules
        });
      } catch (error) {
        console.error('从本地存储加载排课计划失败:', error);
      }
    }
  },

  // 选择现有排课计划
  onScheduleSelect(e) {
    const index = parseInt(e.detail.value);
    const schedule = this.data.existingSchedules[index];
    
    if (schedule) {
      this.setData({
        selectedScheduleIndex: index,
        selectedScheduleName: schedule.name
      });
      this.loadScheduleData(schedule._id || schedule.id);
    } else {
      this.initTimeSlots();
      this.setData({ 
        scheduleName: '',
        selectedScheduleId: '',
        selectedScheduleName: '选择排课计划'
      });
    }
  },

  // 加载选中的排课计划数据
  loadScheduleData(scheduleId) {
    wx.showLoading({
      title: '加载排课计划中...',
    });

    // 先尝试从云数据库加载
    if (wx.cloud && scheduleId) {
      const db = wx.cloud.database();
      db.collection('schedules').doc(scheduleId).get({
        success: (res) => {
          wx.hideLoading();
          console.log('加载排课计划数据成功:', res.data);
          this.setScheduleData(res.data);
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('从云数据库加载排课计划数据失败:', err);
          // 尝试从本地存储加载
          this.loadScheduleFromLocal(scheduleId);
        }
      });
    } else {
      // 从本地存储加载
      this.loadScheduleFromLocal(scheduleId);
    }
  },

  // 从本地存储加载排课计划
  loadScheduleFromLocal(scheduleId) {
    try {
      const schedules = wx.getStorageSync('schedules') || [];
      const schedule = schedules.find(s => (s._id === scheduleId) || (s.id === scheduleId));
      
      if (schedule) {
        this.setScheduleData(schedule);
      } else {
        wx.hideLoading();
        wx.showToast({
          title: '加载排课计划失败',
          icon: 'none'
        });
      }
    } catch (error) {
      wx.hideLoading();
      console.error('从本地存储加载排课计划失败:', error);
      wx.showToast({
        title: '加载排课计划失败',
        icon: 'none'
      });
    }
  },

  // 设置排课计划数据
  setScheduleData(schedule) {
    wx.hideLoading();
    console.log('设置排课计划数据:', schedule);
    
    // 将一维的timeSlots数组转换为二维数组
    const timeSlots = [];
    for (let day = 0; day < 5; day++) {
      const daySlots = [];
      for (let period = 0; period < 10; period++) {
        const slot = schedule.timeSlots.find(s => s.day === day + 1 && s.period === period + 1);
        if (slot) {
          daySlots.push(slot);
        } else {
          daySlots.push({
            day: day + 1,
            period: period + 1,
            type: 'free',
            courseId: '',
            block: '',
            startTime: this.data.periods[period].start,
            endTime: this.data.periods[period].end
          });
        }
      }
      timeSlots.push(daySlots);
    }

    this.setData({
      scheduleName: schedule.name,
      timeSlots: timeSlots,
      selectedScheduleId: schedule._id || schedule.id
    });
  },

  // 退出登录
  logout() {
    wx.showModal({
      title: '确认退出',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          wx.removeStorageSync('userInfo');
          wx.redirectTo({
            url: '/pages/login/login'
          });
        }
      }
    });
  },

  // 输入排课计划名称
  onScheduleNameInput(e) {
    this.setData({
      scheduleName: e.detail.value
    });
  },

  // 初始化时间段数据
  initTimeSlots() {
    console.log('初始化时间段数据');
    const timeSlots = [];
    
    // 创建5天（周一到周五）
    for (let day = 0; day < 5; day++) {
      const daySlots = [];
      
      // 创建10个时段
      for (let period = 0; period < 10; period++) {
        daySlots.push({
          day: day + 1,
          period: period + 1,
          type: 'free',
          courseId: '',
          block: '',
          startTime: this.data.periods[period].start,
          endTime: this.data.periods[period].end
        });
      }
      
      timeSlots.push(daySlots);
    }
    
    console.log('初始化后的timeSlots:', timeSlots);
    this.setData({ 
      timeSlots,
      selectedScheduleId: '',
      selectedScheduleName: '选择排课计划'
    });
  },

  // 编辑时间段
  editTimeSlot(e) {
    const { day, period } = e.currentTarget.dataset;
    console.log('编辑时间段:', day, period);
    
    const slot = this.data.timeSlots[day - 1][period - 1];
    console.log('当前时间段数据:', slot);
    
    let typeIndex = 0;
    let requiredCourseIndex = 0;
    let blockIndex = 0;

    // 根据当前类型设置索引
    if (slot.type === 'required') {
      typeIndex = 1;
      requiredCourseIndex = this.data.requiredCourses.findIndex(c => c._id === slot.courseId);
    } else if (slot.type === 'elective') {
      typeIndex = 2;
      blockIndex = this.data.blocks.indexOf(slot.block);
    }

    this.setData({
      currentEditSlot: { ...slot },
      showEditModal: true,
      typeIndex: typeIndex,
      requiredCourseIndex: Math.max(0, requiredCourseIndex),
      blockIndex: Math.max(0, blockIndex)
    });
  },

  // 隐藏编辑弹窗
  hideEditModal() {
    this.setData({
      showEditModal: false,
      currentEditSlot: null
    });
  },

  // 阻止弹窗内容点击事件冒泡
  stopPropagation(e) {
    // 空函数，用于阻止事件冒泡
  },

  // 课程类型改变
  onTypeChange(e) {
    const typeIndex = parseInt(e.detail.value);
    console.log('课程类型改变:', typeIndex);
    
    this.setData({
      typeIndex: typeIndex
    });
  },

  // 必修课程改变
  onRequiredCourseChange(e) {
    const requiredCourseIndex = parseInt(e.detail.value);
    console.log('必修课程改变:', requiredCourseIndex);
    
    this.setData({
      requiredCourseIndex: requiredCourseIndex
    });
  },

  // Block改变
  onBlockChange(e) {
    const blockIndex = parseInt(e.detail.value);
    console.log('Block改变:', blockIndex);
    
    this.setData({
      blockIndex: blockIndex
    });
  },

  // 保存时间段
  saveTimeSlot() {
    const { currentEditSlot, typeIndex, requiredCourseIndex, blockIndex, timeSlots } = this.data;
    const type = this.data.typeOptions[typeIndex].value;

    console.log('保存时间段:', currentEditSlot, type);

    const updatedSlot = {
      ...currentEditSlot,
      type: type
    };

    // 根据类型设置相应的字段
    if (type === 'required') {
      const selectedCourse = this.data.requiredCourses[requiredCourseIndex];
      updatedSlot.courseId = selectedCourse ? selectedCourse._id : '';
      updatedSlot.block = '';
      console.log('设置为必修课:', selectedCourse);
    } else if (type === 'elective') {
      updatedSlot.block = this.data.blocks[blockIndex];
      updatedSlot.courseId = '';
      console.log('设置为选修课Block:', updatedSlot.block);
    } else {
      updatedSlot.courseId = '';
      updatedSlot.block = '';
      console.log('设置为空课');
    }

    // 更新时间段数据
    timeSlots[currentEditSlot.day - 1][currentEditSlot.period - 1] = updatedSlot;

    this.setData({
      timeSlots: timeSlots,
      showEditModal: false,
      currentEditSlot: null
    });

    wx.showToast({
      title: '保存成功',
      icon: 'success'
    });
  },

  // 保存排课计划到云数据库
  saveSchedule() {
    if (!this.data.scheduleName) {
      wx.showToast({
        title: '请输入排课计划名称',
        icon: 'none'
      });
      return;
    }

    const allSlots = this.data.timeSlots.flat();
    const schedule = {
      name: this.data.scheduleName,
      timeSlots: allSlots,
      createdAt: new Date(),
      creator: 'admin',
      isActive: true
    };

    console.log('保存排课计划:', schedule);

    wx.showLoading({
      title: '保存中...',
    });

    // 先尝试保存到云数据库
    if (wx.cloud) {
      const db = wx.cloud.database();
      
      if (this.data.selectedScheduleId) {
        // 更新现有排课计划
        db.collection('schedules').doc(this.data.selectedScheduleId).update({
          data: schedule,
          success: (res) => {
            wx.hideLoading();
            console.log('更新排课计划成功:', res);
            wx.showToast({
              title: '更新成功',
              icon: 'success',
              duration: 2000
            });
            this.loadSchedules();
          },
          fail: (err) => {
            wx.hideLoading();
            console.error('更新排课计划失败:', err);
            // 尝试保存到本地存储
            this.saveScheduleToLocal(schedule);
          }
        });
      } else {
        // 创建新排课计划
        db.collection('schedules').add({
          data: schedule,
          success: (res) => {
            wx.hideLoading();
            console.log('保存排课计划成功:', res);
            wx.showToast({
              title: '保存成功',
              icon: 'success',
              duration: 2000
            });
            
            // 清空表单并重新加载排课计划列表
            this.setData({
              scheduleName: '',
              selectedScheduleId: res._id
            });
            this.loadSchedules();
          },
          fail: (err) => {
            wx.hideLoading();
            console.error('保存排课计划失败:', err);
            // 尝试保存到本地存储
            this.saveScheduleToLocal(schedule);
          }
        });
      }
    } else {
      // 直接保存到本地存储
      this.saveScheduleToLocal(schedule);
    }
  },

  // 保存排课计划到本地存储
  saveScheduleToLocal(schedule) {
    try {
      const schedules = wx.getStorageSync('schedules') || [];
      
      if (this.data.selectedScheduleId) {
        // 更新现有排课计划
        const index = schedules.findIndex(s => (s._id === this.data.selectedScheduleId) || (s.id === this.data.selectedScheduleId));
        if (index !== -1) {
          schedules[index] = { ...schedules[index], ...schedule };
        }
      } else {
        // 创建新排课计划
        schedule._id = Date.now().toString();
        schedules.push(schedule);
      }
      
      wx.setStorageSync('schedules', schedules);
      wx.hideLoading();
      wx.showToast({
        title: '保存成功',
        icon: 'success',
        duration: 2000
      });
      
      // 清空表单并重新加载排课计划列表
      this.setData({
        scheduleName: ''
      });
      this.loadSchedules();
      
    } catch (error) {
      wx.hideLoading();
      console.error('保存排课计划到本地存储失败:', error);
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  }
});