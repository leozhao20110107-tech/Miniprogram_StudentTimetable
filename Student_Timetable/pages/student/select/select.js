// pages/student/select/select.js
Page({
  data: {
    loading: true,
    currentSemester: '2024年春季学期',
    requiredCourses: [],
    block1Courses: [],
    block2Courses: [],
    block3Courses: [],
    block4Courses: [],
    block5Courses: [],
    selectedCourses: {
      block1: '',
      block2: '',
      block3: '',
      block4: '',
      block5: ''
    },
    conflicts: [],
    currentSchedule: null
  },

  onLoad() {
    console.log('选课页面加载');
    this.checkLogin();
    this.loadCourses();
  },

  onShow() {
    console.log('选课页面显示');
    this.checkLogin();
    // 重新检查选课状态
    this.loadStudentSelection();
  },

  // 检查登录状态
  checkLogin() {
    const userInfo = wx.getStorageSync('userInfo');
    console.log('用户信息:', userInfo);
    
    if (!userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      wx.redirectTo({
        url: '/pages/login/login'
      });
      return false;
    }
    return true;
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

  // 从云数据库加载课程
// 在 select.js 的 loadCourses 方法中，确保使用真实数据
loadCourses() {
  wx.showLoading({
    title: '加载课程中...',
  });

  // 先尝试从云数据库加载
  if (wx.cloud) {
    const db = wx.cloud.database();
    db.collection('courses').get({
      success: (res) => {
        wx.hideLoading();
        console.log('加载课程成功:', res.data);
        this.processCourses(res.data);
        this.loadScheduleAndCheckConflicts();
      },
      fail: (err) => {
        wx.hideLoading();
        console.error('加载课程失败:', err);
        // 使用本地存储作为后备
        this.loadCoursesFromLocal();
      }
    });
  } else {
    // 使用本地存储
    this.loadCoursesFromLocal();
  }
},

// 从本地存储加载课程
loadCoursesFromLocal() {
  try {
    const courses = wx.getStorageSync('courses') || [];
    if (courses.length > 0) {
      this.processCourses(courses);
      this.loadScheduleAndCheckConflicts();
    } else {
      // 如果本地存储也没有数据，使用模拟数据
      this.loadMockCourses();
    }
  } catch (error) {
    console.error('从本地存储加载课程失败:', error);
    this.loadMockCourses();
  }
},
  // 处理课程数据
  processCourses(courses) {
    const requiredCourses = courses.filter(course => course.type === 'required');
    const block1Courses = courses.filter(course => course.type === 'elective' && course.block === 'block1');
    const block2Courses = courses.filter(course => course.type === 'elective' && course.block === 'block2');
    const block3Courses = courses.filter(course => course.type === 'elective' && course.block === 'block3');
    const block4Courses = courses.filter(course => course.type === 'elective' && course.block === 'block4');
    const block5Courses = courses.filter(course => course.type === 'elective' && course.block === 'block5');

    this.setData({
      requiredCourses,
      block1Courses,
      block2Courses,
      block3Courses,
      block4Courses,
      block5Courses,
      loading: false
    });

    console.log('课程数据分类完成:', {
      required: requiredCourses.length,
      block1: block1Courses.length,
      block2: block2Courses.length,
      block3: block3Courses.length,
      block4: block4Courses.length,
      block5: block5Courses.length
    });
  },

  // 加载模拟课程数据
  loadMockCourses() {
    const mockCourses = [
      // 必修课
      { _id: '1', name: '高等数学', type: 'required', teacher: '张老师', credit: 4 },
      { _id: '2', name: '大学英语', type: 'required', teacher: '李老师', credit: 3 },
      { _id: '3', name: '计算机基础', type: 'required', teacher: '王老师', credit: 3 },
      { _id: '4', name: '思想政治', type: 'required', teacher: '刘老师', credit: 2 },
      { _id: '5', name: '体育', type: 'required', teacher: '赵老师', credit: 1 },

      // Block 1 选修课
      { _id: '6', name: '艺术鉴赏', type: 'elective', block: 'block1', teacher: '陈老师', credit: 2 },
      { _id: '7', name: '音乐基础', type: 'elective', block: 'block1', teacher: '周老师', credit: 2 },
      { _id: '8', name: '美术创作', type: 'elective', block: 'block1', teacher: '吴老师', credit: 2 },

      // Block 2 选修课
      { _id: '9', name: '编程实践', type: 'elective', block: 'block2', teacher: '孙老师', credit: 3 },
      { _id: '10', name: '网页设计', type: 'elective', block: 'block2', teacher: '钱老师', credit: 2 },
      { _id: '11', name: '数据结构', type: 'elective', block: 'block2', teacher: '郑老师', credit: 3 },

      // Block 3 选修课
      { _id: '12', name: '经济学原理', type: 'elective', block: 'block3', teacher: '冯老师', credit: 2 },
      { _id: '13', name: '管理学基础', type: 'elective', block: 'block3', teacher: '陈老师', credit: 2 },
      { _id: '14', name: '市场营销', type: 'elective', block: 'block3', teacher: '卫老师', credit: 2 },

      // Block 4 选修课
      { _id: '15', name: '心理学导论', type: 'elective', block: 'block4', teacher: '蒋老师', credit: 2 },
      { _id: '16', name: '社会学基础', type: 'elective', block: 'block4', teacher: '沈老师', credit: 2 },
      { _id: '17', name: '教育心理学', type: 'elective', block: 'block4', teacher: '韩老师', credit: 2 },

      // Block 5 选修课
      { _id: '18', name: '环境科学', type: 'elective', block: 'block5', teacher: '杨老师', credit: 2 },
      { _id: '19', name: '生物技术', type: 'elective', block: 'block5', teacher: '朱老师', credit: 2 },
      { _id: '20', name: '化学实验', type: 'elective', block: 'block5', teacher: '秦老师', credit: 2 }
    ];

    this.processCourses(mockCourses);
  },

  // 加载排课计划并检查冲突
  loadScheduleAndCheckConflicts() {
    // 从云数据库获取最新的排课计划
    if (wx.cloud) {
      const db = wx.cloud.database();
      db.collection('schedules').where({
        isActive: true
      }).orderBy('createdAt', 'desc').limit(1).get({
        success: (res) => {
          console.log('获取排课计划成功:', res);
          if (res.data.length > 0) {
            this.setData({ currentSchedule: res.data[0] });
            this.loadStudentSelection();
          } else {
            console.log('没有找到排课计划');
            this.loadStudentSelection();
          }
        },
        fail: (err) => {
          console.error('获取排课计划失败:', err);
          this.loadStudentSelection();
        }
      });
    } else {
      this.loadStudentSelection();
    }
  },

  // 加载学生选课记录
  loadStudentSelection() {
    const studentSelection = wx.getStorageSync('studentSelection');
    if (studentSelection) {
      console.log('找到学生选课记录:', studentSelection);
      this.setData({
        selectedCourses: studentSelection.electiveBlocks || {
          block1: '',
          block2: '',
          block3: '',
          block4: '',
          block5: ''
        }
      });
      // 检查冲突
      this.checkConflicts();
    } else {
      console.log('没有找到学生选课记录');
    }
  },

  // Block 选择改变
  onBlock1Change(e) {
    this.setData({
      'selectedCourses.block1': e.detail.value
    });
    this.checkConflicts();
  },

  onBlock2Change(e) {
    this.setData({
      'selectedCourses.block2': e.detail.value
    });
    this.checkConflicts();
  },

  onBlock3Change(e) {
    this.setData({
      'selectedCourses.block3': e.detail.value
    });
    this.checkConflicts();
  },

  onBlock4Change(e) {
    this.setData({
      'selectedCourses.block4': e.detail.value
    });
    this.checkConflicts();
  },

  onBlock5Change(e) {
    this.setData({
      'selectedCourses.block5': e.detail.value
    });
    this.checkConflicts();
  },

  // 检查课程冲突
  checkConflicts() {
    const { selectedCourses, currentSchedule } = this.data;
    
    if (!currentSchedule) {
      console.log('没有排课计划，跳过冲突检查');
      this.setData({ conflicts: [] });
      return;
    }

    console.log('检查课程冲突，选课数据:', selectedCourses);

    // 获取所有选中的课程ID（不包括"不选"）
    const selectedCourseIds = Object.values(selectedCourses).filter(id => id && id !== 'none');
    
    if (selectedCourseIds.length === 0) {
      this.setData({ conflicts: [] });
      return;
    }

    // 按时间段检查冲突
    const timeSlotsMap = {};
    const conflicts = [];

    // 初始化时间段映射
    for (let day = 1; day <= 5; day++) {
      for (let period = 1; period <= 10; period++) {
        const key = `${day}-${period}`;
        timeSlotsMap[key] = [];
      }
    }

    // 填充时间段映射
    currentSchedule.timeSlots.forEach(slot => {
      const key = `${slot.day}-${slot.period}`;
      
      if (slot.type === 'required') {
        // 必修课 - 所有学生都要上
        timeSlotsMap[key].push({
          type: 'required',
          courseId: slot.courseId,
          block: null
        });
      } else if (slot.type === 'elective' && selectedCourses[slot.block] && selectedCourses[slot.block] !== 'none') {
        // 选修课 - 只有选择了该block课程的学生才上
        timeSlotsMap[key].push({
          type: 'elective',
          courseId: selectedCourses[slot.block],
          block: slot.block
        });
      }
    });

    // 检查冲突
    Object.keys(timeSlotsMap).forEach(timeKey => {
      const slots = timeSlotsMap[timeKey];
      if (slots.length > 1) {
        // 找到冲突，获取课程名称
        const conflictCourses = [];
        slots.forEach(slot => {
          let course = null;
          if (slot.type === 'required') {
            course = this.data.requiredCourses.find(c => c._id === slot.courseId);
          } else if (slot.type === 'elective') {
            const blockCourses = this.data[`${slot.block}Courses`];
            course = blockCourses.find(c => c._id === slot.courseId);
          }
          if (course) {
            conflictCourses.push(course.name);
          }
        });

        if (conflictCourses.length > 1) {
          const dayNames = ['周一', '周二', '周三', '周四', '周五'];
          const [day, period] = timeKey.split('-');
          const timeSlot = this.data.periods.find(p => p.period === parseInt(period));
          
          conflicts.push({
            time: `${dayNames[parseInt(day) - 1]} 第${period}节 (${timeSlot.start}-${timeSlot.end})`,
            courses: conflictCourses
          });
        }
      }
    });

    console.log('冲突检测结果:', conflicts);
    this.setData({ conflicts });
  },

  // 提交选课
  submitSelection() {
    const { selectedCourses, conflicts, currentSchedule } = this.data;

    if (conflicts.length > 0) {
      wx.showToast({
        title: '请先解决课程冲突',
        icon: 'none'
      });
      return;
    }

    // 获取学生信息
    const userInfo = wx.getStorageSync('userInfo');
    if (!userInfo) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      });
      return;
    }

    // 准备选课数据
    const selectionData = {
      studentId: userInfo.name || '匿名学生',
      scheduleId: currentSchedule ? currentSchedule._id : 'default',
      requiredCourses: this.data.requiredCourses.map(course => course._id), // 所有必修课
      electiveBlocks: selectedCourses,
      submittedAt: new Date(),
      semester: this.data.currentSemester
    };

    console.log('提交选课数据:', selectionData);

    // 保存到本地存储
    try {
      wx.setStorageSync('studentSelection', selectionData);
      
      wx.showToast({
        title: '选课成功',
        icon: 'success',
        duration: 2000
      });

      // 延迟跳转到课程表页面
      setTimeout(() => {
        wx.switchTab({
          url: '/pages/student/timetable/timetable'
        });
      }, 1500);

    } catch (error) {
      console.error('保存选课数据失败:', error);
      wx.showToast({
        title: '选课失败',
        icon: 'none'
      });
    }

    // 如果启用了云开发，同时保存到云数据库
    if (wx.cloud) {
      this.saveSelectionToCloud(selectionData);
    }
  },

  // 保存选课数据到云数据库
  saveSelectionToCloud(selectionData) {
    const db = wx.cloud.database();
    
    // 先检查是否已有选课记录
    db.collection('student_selections').where({
      studentId: selectionData.studentId,
      semester: selectionData.semester
    }).get({
      success: (res) => {
        if (res.data.length > 0) {
          // 更新现有记录
          const existingRecord = res.data[0];
          db.collection('student_selections').doc(existingRecord._id).update({
            data: selectionData,
            success: () => {
              console.log('更新选课记录成功');
            },
            fail: (err) => {
              console.error('更新选课记录失败:', err);
            }
          });
        } else {
          // 创建新记录
          db.collection('student_selections').add({
            data: selectionData,
            success: () => {
              console.log('保存选课记录到云数据库成功');
            },
            fail: (err) => {
              console.error('保存选课记录到云数据库失败:', err);
            }
          });
        }
      },
      fail: (err) => {
        console.error('查询选课记录失败:', err);
      }
    });
  }
});