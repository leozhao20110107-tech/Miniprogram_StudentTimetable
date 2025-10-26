// pages/student/timetable/timetable.js
Page({
  data: {
    timetableData: [],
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
    currentWeek: 1,
    loading: true,
    isEmpty: false,
    currentSchedule: null,
    showCourseModal: false,
    currentCourse: null,
    currentCourseTime: ''
  },



  showCourseDetail(e) {
    const { day, period, course } = e.currentTarget.dataset;
    
    // 获取课程数据
    const courses = this.data.timetableData[day][period];
    if (courses && courses.length > 0) {
      const courseData = courses[0];
      
      // 生成上课时间信息
      const dayNames = ['周一', '周二', '周三', '周四', '周五'];
      const timeSlot = this.data.periods[period];
      const courseTime = `${dayNames[day]} 第${period + 1}节 (${timeSlot.start}-${timeSlot.end})`;
      
      this.setData({
        showCourseModal: true,
        currentCourse: courseData,
        currentCourseTime: courseTime
      });
    }
  },
  
  // 隐藏课程详情
  hideCourseDetail() {
    this.setData({
      showCourseModal: false,
      currentCourse: null,
      currentCourseTime: ''
    });
  },
  
  // 阻止事件冒泡（用于弹窗）
  stopPropagation(e) {
    // 空函数，用于阻止事件冒泡
  },





  onLoad() {
    console.log('课程表页面加载');
    this.checkLogin();
    this.loadScheduleAndGenerateTimetable();
  },

  onShow() {
    console.log('课程表页面显示');
    this.checkLogin();
    // 重新生成课程表，以便获取最新的数据
    this.loadScheduleAndGenerateTimetable();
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

  // 上一周
  prevWeek() {
    if (this.data.currentWeek > 1) {
      this.setData({
        currentWeek: this.data.currentWeek - 1
      });
      this.loadScheduleAndGenerateTimetable();
    }
  },

  // 下一周
  nextWeek() {
    this.setData({
      currentWeek: this.data.currentWeek + 1
    });
    this.loadScheduleAndGenerateTimetable();
  },

  // 从云数据库加载排课计划并生成课程表
  loadScheduleAndGenerateTimetable() {
    console.log('加载排课计划并生成课程表');
    this.setData({ loading: true });

    // 从云数据库获取最新的排课计划
    const db = wx.cloud.database();
    db.collection('schedules').where({
      isActive: true
    }).orderBy('createdAt', 'desc').limit(1).get({
      success: (res) => {
        console.log('获取排课计划成功:', res);
        if (res.data.length > 0) {
          const schedule = res.data[0];
          this.setData({ currentSchedule: schedule });
          this.generateTimetableFromSchedule(schedule);
        } else {
          console.log('没有找到排课计划');
          this.setData({ 
            loading: false, 
            isEmpty: true 
          });
        }
      },
      fail: (err) => {
        console.error('获取排课计划失败:', err);
        this.setData({ 
          loading: false, 
          isEmpty: true 
        });
        wx.showToast({
          title: '加载课程表失败',
          icon: 'none'
        });
      }
    });
  },

  // 根据排课计划生成课程表
  generateTimetableFromSchedule(schedule) {
    console.log('根据排课计划生成课程表:', schedule);
    
    // 初始化空的5天×10时段的课程表
    const timetable = [];
    for (let i = 0; i < 5; i++) {
      const day = [];
      for (let j = 0; j < 10; j++) {
        day.push([]);
      }
      timetable.push(day);
    }

    // 获取学生选课信息
    const studentSelection = wx.getStorageSync('studentSelection');
    console.log('学生选课信息:', studentSelection);

    if (!studentSelection) {
      console.log('学生未选课，显示空课程表');
      this.setData({
        timetableData: timetable,
        loading: false,
        isEmpty: true
      });
      return;
    }

    // 加载课程详细信息
    this.loadCourseDetails(schedule, studentSelection, timetable);
  },

  // 加载课程详细信息
  loadCourseDetails(schedule, studentSelection, timetable) {
    const db = wx.cloud.database();
    
    // 获取所有课程ID
    const allCourseIds = [];
    if (studentSelection.requiredCourses) {
      allCourseIds.push(...studentSelection.requiredCourses);
    }
    if (studentSelection.electiveBlocks) {
      Object.values(studentSelection.electiveBlocks).forEach(courseId => {
        if (courseId) allCourseIds.push(courseId);
      });
    }

    if (allCourseIds.length === 0) {
      this.setData({
        timetableData: timetable,
        loading: false,
        isEmpty: true
      });
      return;
    }

    // 批量查询课程详情
    db.collection('courses').where({
      _id: db.command.in(allCourseIds)
    }).get({
      success: (res) => {
        console.log('获取课程详情成功:', res.data);
        const coursesMap = {};
        res.data.forEach(course => {
          coursesMap[course._id] = course;
        });

        // 根据排课计划和学生选课填充课程表
        this.fillTimetable(schedule, studentSelection, coursesMap, timetable);
      },
      fail: (err) => {
        console.error('获取课程详情失败:', err);
        this.setData({
          timetableData: timetable,
          loading: false,
          isEmpty: true
        });
      }
    });
  },

  // 填充课程表
  fillTimetable(schedule, studentSelection, coursesMap, timetable) {
    schedule.timeSlots.forEach(slot => {
      let course = null;
      
      if (slot.type === 'required') {
        // 检查学生是否选了这门必修课
        if (studentSelection.requiredCourses && studentSelection.requiredCourses.includes(slot.courseId)) {
          course = coursesMap[slot.courseId];
        }
      } else if (slot.type === 'elective') {
        // 检查学生在这个block选了哪门课
        if (studentSelection.electiveBlocks && studentSelection.electiveBlocks[slot.block]) {
          const courseId = studentSelection.electiveBlocks[slot.block];
          course = coursesMap[courseId];
        }
      }
      
      if (course) {
        // 添加到课程表
        timetable[slot.day - 1][slot.period - 1].push({
          name: course.name,
          teacher: course.teacher || '教师待定',
          type: course.type,
          location: course.location || '教室待定'
        });
      }
    });

    // 检查是否有数据
    const hasData = timetable.some(day => 
      day.some(period => period && period.length > 0)
    );

    this.setData({
      timetableData: timetable,
      loading: false,
      isEmpty: !hasData
    });

    console.log('生成的课程表数据:', timetable);
  },

  // 去选课页面
  goToSelect() {
    wx.navigateTo({
      url: '/pages/student/select/select'
    });
  },

  // 在 timetable.js 中添加或更新以下方法

// 从学生选课数据生成课程表
generateTimetableFromSelection(selection) {
  // 初始化空的5天×10时段的课程表
  const timetable = [];
  for (let i = 0; i < 5; i++) {
    const day = [];
    for (let j = 0; j < 10; j++) {
      day.push([]);
    }
    timetable.push(day);
  }

  // 获取排课计划
  const schedules = wx.getStorageSync('schedules') || [];
  const currentSchedule = schedules[0]; // 使用第一个排课计划
  
  if (currentSchedule && currentSchedule.timeSlots) {
    // 根据排课计划和学生选课填充课程表
    currentSchedule.timeSlots.forEach(slot => {
      let course = null;
      
      if (slot.type === 'required') {
        // 如果是必修课，检查学生是否选了这门课
        const requiredCourse = this.data.requiredCourses.find(c => c._id === slot.courseId);
        if (requiredCourse && selection.requiredCourses.includes(slot.courseId)) {
          course = requiredCourse;
        }
      } else if (slot.type === 'elective') {
        // 如果是选修课，检查学生在这个block选了哪门课
        const selectedCourseId = selection.electiveBlocks[slot.block];
        if (selectedCourseId && selectedCourseId !== 'none') {
          const electiveCourses = this.getAllElectiveCourses();
          course = electiveCourses.find(c => c._id === selectedCourseId);
        }
      }
      
      if (course) {
        // 添加到课程表
        timetable[slot.day - 1][slot.period - 1].push({
          name: course.name,
          teacher: course.teacher || '教师待定',
          type: course.type,
          location: course.location || '教室待定'
        });
      }
    });
  }

  return timetable;
},

// 获取所有选修课
getAllElectiveCourses() {
  return [
    ...this.data.block1Courses,
    ...this.data.block2Courses, 
    ...this.data.block3Courses,
    ...this.data.block4Courses,
    ...this.data.block5Courses
  ];
},
});