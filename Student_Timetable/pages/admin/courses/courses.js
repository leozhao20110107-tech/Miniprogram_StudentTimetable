// pages/admin/courses/courses.js
Page({
  data: {
    loading: true,
    courses: [],
    filteredCourses: [],
    searchKeyword: '',
    filterIndex: 0,
    filterOptions: ['全部课程', '必修课', '选修课'],
    stats: {
      total: 0,
      required: 0,
      elective: 0
    },
    showAddModal: false,
    editingCourse: null,
    formData: {
      name: '',
      type: 'required',
      block: '',
      teacher: '',
      credit: 2,
      location: '',
      description: ''
    },
    blocks: ['block1', 'block2', 'block3', 'block4', 'block5'],
    blockIndex: 0
  },

  onLoad() {
    console.log('课程管理页面加载');
    if (!this.checkLogin()) {
      return;
    }
    this.loadCourses();
  },

  onShow() {
    this.checkLogin();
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
  loadCourses() {
    wx.showLoading({
      title: '加载课程中...',
    });

    // 先尝试从云数据库加载
    if (wx.cloud) {
      const db = wx.cloud.database();
      db.collection('courses').orderBy('createdAt', 'desc').get({
        success: (res) => {
          wx.hideLoading();
          console.log('加载课程成功:', res.data);
          this.processCourses(res.data);
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('加载课程失败:', err);
          // 使用模拟数据作为后备
          this.loadMockCourses();
        }
      });
    } else {
      // 如果没有云开发，使用本地存储
      wx.hideLoading();
      this.loadCoursesFromLocal();
    }
  },

  // 处理课程数据
  processCourses(courses) {
    // 计算统计信息
    const stats = {
      total: courses.length,
      required: courses.filter(course => course.type === 'required').length,
      elective: courses.filter(course => course.type === 'elective').length
    };

    this.setData({
      courses: courses,
      filteredCourses: courses,
      stats: stats,
      loading: false
    });

    // 保存到本地存储作为备份
    try {
      wx.setStorageSync('courses', courses);
    } catch (error) {
      console.error('保存课程到本地存储失败:', error);
    }
  },

  // 从本地存储加载课程
  loadCoursesFromLocal() {
    try {
      const courses = wx.getStorageSync('courses') || [];
      if (courses.length > 0) {
        this.processCourses(courses);
      } else {
        // 如果本地存储也没有数据，使用模拟数据
        this.loadMockCourses();
      }
    } catch (error) {
      console.error('从本地存储加载课程失败:', error);
      this.loadMockCourses();
    }
  },

  // 加载模拟课程数据
  loadMockCourses() {
    const mockCourses = [
      // 必修课
      { 
        _id: '1', 
        name: '高等数学', 
        type: 'required', 
        teacher: '张老师', 
        credit: 4, 
        location: '教学楼A101',
        description: '大学基础数学课程，涵盖微积分、线性代数等内容',
        createdAt: new Date()
      },
      { 
        _id: '2', 
        name: '大学英语', 
        type: 'required', 
        teacher: '李老师', 
        credit: 3, 
        location: '教学楼B201',
        description: '英语听说读写综合训练',
        createdAt: new Date()
      },
      { 
        _id: '3', 
        name: '计算机基础', 
        type: 'required', 
        teacher: '王老师', 
        credit: 3, 
        location: '实验楼102',
        description: '计算机基础知识与编程入门',
        createdAt: new Date()
      },

      // Block 1 选修课
      { 
        _id: '4', 
        name: '艺术鉴赏', 
        type: 'elective', 
        block: 'block1', 
        teacher: '陈老师', 
        credit: 2, 
        location: '艺术楼301',
        description: '欣赏和分析各种艺术形式',
        createdAt: new Date()
      },
      { 
        _id: '5', 
        name: '音乐基础', 
        type: 'elective', 
        block: 'block1', 
        teacher: '周老师', 
        credit: 2, 
        location: '音乐厅',
        description: '音乐理论与基础演奏',
        createdAt: new Date()
      },

      // Block 2 选修课
      { 
        _id: '6', 
        name: '编程实践', 
        type: 'elective', 
        block: 'block2', 
        teacher: '孙老师', 
        credit: 3, 
        location: '实验楼201',
        description: '实际编程项目开发',
        createdAt: new Date()
      },
      { 
        _id: '7', 
        name: '网页设计', 
        type: 'elective', 
        block: 'block2', 
        teacher: '钱老师', 
        credit: 2, 
        location: '计算机房',
        description: '前端开发与网页设计',
        createdAt: new Date()
      }
    ];

    this.processCourses(mockCourses);
  },

  // 搜索输入
  onSearchInput(e) {
    const keyword = e.detail.value;
    this.setData({
      searchKeyword: keyword
    });
    this.filterCourses();
  },

  // 筛选改变
  onFilterChange(e) {
    const filterIndex = parseInt(e.detail.value);
    this.setData({
      filterIndex: filterIndex
    });
    this.filterCourses();
  },

  // 筛选课程
  filterCourses() {
    const { courses, searchKeyword, filterIndex } = this.data;
    
    let filtered = courses;

    // 按搜索关键词筛选
    if (searchKeyword) {
      filtered = filtered.filter(course => 
        course.name.includes(searchKeyword) || 
        (course.teacher && course.teacher.includes(searchKeyword))
      );
    }

    // 按类型筛选
    if (filterIndex === 1) {
      filtered = filtered.filter(course => course.type === 'required');
    } else if (filterIndex === 2) {
      filtered = filtered.filter(course => course.type === 'elective');
    }

    this.setData({
      filteredCourses: filtered
    });
  },

  // 显示添加课程弹窗
  showAddModal() {
    this.setData({
      showAddModal: true,
      editingCourse: null,
      formData: {
        name: '',
        type: 'required',
        block: '',
        teacher: '',
        credit: 2,
        location: '',
        description: ''
      },
      blockIndex: 0
    });
  },

  // 隐藏添加课程弹窗
  hideAddModal() {
    this.setData({
      showAddModal: false
    });
  },

  // 阻止弹窗内容点击事件冒泡
  stopPropagation(e) {
    // 空函数，用于阻止事件冒泡
  },

  // 表单输入处理
  onNameInput(e) {
    this.setData({
      'formData.name': e.detail.value
    });
  },

  onTeacherInput(e) {
    this.setData({
      'formData.teacher': e.detail.value
    });
  },

  onCreditInput(e) {
    this.setData({
      'formData.credit': parseInt(e.detail.value) || 2
    });
  },

  onLocationInput(e) {
    this.setData({
      'formData.location': e.detail.value
    });
  },

  onDescriptionInput(e) {
    this.setData({
      'formData.description': e.detail.value
    });
  },

  onTypeChange(e) {
    const type = e.detail.value;
    this.setData({
      'formData.type': type
    });
  },

  onBlockChange(e) {
    const blockIndex = parseInt(e.detail.value);
    this.setData({
      blockIndex: blockIndex,
      'formData.block': this.data.blocks[blockIndex]
    });
  },

  // 编辑课程
  editCourse(e) {
    const courseId = e.currentTarget.dataset.id;
    const course = this.data.courses.find(c => c._id === courseId);
    
    if (course) {
      const blockIndex = course.type === 'elective' ? this.data.blocks.indexOf(course.block) : 0;
      
      this.setData({
        showAddModal: true,
        editingCourse: course,
        formData: { ...course },
        blockIndex: Math.max(0, blockIndex)
      });
    }
  },

  // 保存课程
  saveCourse() {
    const { formData, editingCourse } = this.data;
    
    // 表单验证
    if (!formData.name.trim()) {
      wx.showToast({
        title: '请输入课程名称',
        icon: 'none'
      });
      return;
    }

    if (formData.type === 'elective' && !formData.block) {
      wx.showToast({
        title: '请选择所属Block',
        icon: 'none'
      });
      return;
    }

    wx.showLoading({
      title: '保存中...',
    });

    // 准备课程数据
    const courseData = {
      name: formData.name.trim(),
      type: formData.type,
      teacher: formData.teacher.trim(),
      credit: formData.credit || 2,
      location: formData.location.trim(),
      description: formData.description.trim()
    };

    // 如果是选修课，添加block信息
    if (formData.type === 'elective') {
      courseData.block = formData.block;
    } else {
      courseData.block = '';
    }

    // 先尝试保存到云数据库
    if (wx.cloud) {
      this.saveCourseToCloud(courseData, editingCourse);
    } else {
      // 保存到本地存储
      this.saveCourseToLocal(courseData, editingCourse);
    }
  },

  // 保存课程到云数据库
  saveCourseToCloud(courseData, editingCourse) {
    const db = wx.cloud.database();
    
    if (editingCourse) {
      // 更新现有课程
      db.collection('courses').doc(editingCourse._id).update({
        data: courseData,
        success: () => {
          wx.hideLoading();
          this.handleSaveSuccess('更新成功');
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('更新课程失败:', err);
          // 尝试保存到本地存储
          this.saveCourseToLocal(courseData, editingCourse);
        }
      });
    } else {
      // 创建新课程
      db.collection('courses').add({
        data: {
          ...courseData,
          createdAt: new Date()
        },
        success: (res) => {
          wx.hideLoading();
          console.log('创建课程成功:', res);
          this.handleSaveSuccess('添加成功');
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('创建课程失败:', err);
          // 尝试保存到本地存储
          this.saveCourseToLocal(courseData, editingCourse);
        }
      });
    }
  },

  // 保存课程到本地存储
  saveCourseToLocal(courseData, editingCourse) {
    try {
      const courses = [...this.data.courses];
      
      if (editingCourse) {
        // 更新现有课程
        const index = courses.findIndex(c => c._id === editingCourse._id);
        if (index !== -1) {
          courses[index] = { ...editingCourse, ...courseData };
        }
      } else {
        // 创建新课程
        const newCourse = {
          ...courseData,
          _id: Date.now().toString(),
          createdAt: new Date()
        };
        courses.unshift(newCourse);
      }
      
      wx.setStorageSync('courses', courses);
      wx.hideLoading();
      this.handleSaveSuccess(editingCourse ? '更新成功' : '添加成功');
      
    } catch (error) {
      wx.hideLoading();
      console.error('保存课程到本地存储失败:', error);
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  },

  // 处理保存成功
  handleSaveSuccess(message) {
    wx.showToast({
      title: message,
      icon: 'success',
      duration: 2000
    });

    // 重新加载课程列表
    this.loadCourses();
    this.hideAddModal();
  },

  // 删除课程
  deleteCourse(e) {
    const courseId = e.currentTarget.dataset.id;
    const course = this.data.courses.find(c => c._id === courseId);
    
    if (!course) return;

    wx.showModal({
      title: '确认删除',
      content: `确定要删除课程"${course.name}"吗？此操作不可恢复。`,
      success: (res) => {
        if (res.confirm) {
          this.confirmDeleteCourse(courseId);
        }
      }
    });
  },

  // 确认删除课程
  confirmDeleteCourse(courseId) {
    wx.showLoading({
      title: '删除中...',
    });

    // 先尝试从云数据库删除
    if (wx.cloud) {
      const db = wx.cloud.database();
      db.collection('courses').doc(courseId).remove({
        success: () => {
          wx.hideLoading();
          this.handleDeleteSuccess();
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('删除课程失败:', err);
          // 尝试从本地存储删除
          this.deleteCourseFromLocal(courseId);
        }
      });
    } else {
      // 从本地存储删除
      this.deleteCourseFromLocal(courseId);
    }
  },

  // 从本地存储删除课程
  deleteCourseFromLocal(courseId) {
    try {
      const courses = this.data.courses.filter(c => c._id !== courseId);
      wx.setStorageSync('courses', courses);
      wx.hideLoading();
      this.handleDeleteSuccess();
    } catch (error) {
      wx.hideLoading();
      console.error('从本地存储删除课程失败:', error);
      wx.showToast({
        title: '删除失败',
        icon: 'none'
      });
    }
  },

  // 处理删除成功
  handleDeleteSuccess() {
    wx.showToast({
      title: '删除成功',
      icon: 'success',
      duration: 2000
    });

    // 重新加载课程列表
    this.loadCourses();
  },
  saveCourseToCloud(courseData, editingCourse) {
    const db = wx.cloud.database();
    
    if (editingCourse) {
      // 更新现有课程
      db.collection('courses').doc(editingCourse._id).update({
        data: courseData,
        success: () => {
          wx.hideLoading();
          console.log('更新课程成功，触发数据同步');
          this.handleSaveSuccess('更新成功');
          // 触发全局数据更新，通知其他页面
          this.triggerGlobalDataUpdate();
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('更新课程失败:', err);
          // 尝试保存到本地存储
          this.saveCourseToLocal(courseData, editingCourse);
        }
      });
    } else {
      // 创建新课程
      db.collection('courses').add({
        data: {
          ...courseData,
          createdAt: new Date()
        },
        success: (res) => {
          wx.hideLoading();
          console.log('创建课程成功，触发数据同步:', res);
          this.handleSaveSuccess('添加成功');
          // 触发全局数据更新，通知其他页面
          this.triggerGlobalDataUpdate();
        },
        fail: (err) => {
          wx.hideLoading();
          console.error('创建课程失败:', err);
          // 尝试保存到本地存储
          this.saveCourseToLocal(courseData, editingCourse);
        }
      });
    }
  },

  // 保存课程到本地存储 - 添加同步机制
  saveCourseToLocal(courseData, editingCourse) {
    try {
      const courses = [...this.data.courses];
      
      if (editingCourse) {
        // 更新现有课程
        const index = courses.findIndex(c => c._id === editingCourse._id);
        if (index !== -1) {
          courses[index] = { ...editingCourse, ...courseData };
        }
      } else {
        // 创建新课程
        const newCourse = {
          ...courseData,
          _id: Date.now().toString(),
          createdAt: new Date()
        };
        courses.unshift(newCourse);
      }
      
      wx.setStorageSync('courses', courses);
      wx.hideLoading();
      console.log('保存课程到本地存储成功，触发数据同步');
      this.handleSaveSuccess(editingCourse ? '更新成功' : '添加成功');
      
      // 触发全局数据更新，通知其他页面
      this.triggerGlobalDataUpdate();
      
    } catch (error) {
      wx.hideLoading();
      console.error('保存课程到本地存储失败:', error);
      wx.showToast({
        title: '保存失败',
        icon: 'none'
      });
    }
  },

  // 触发全局数据更新
  triggerGlobalDataUpdate() {
    // 设置一个全局标志，表示课程数据已更新
    wx.setStorageSync('coursesUpdated', true);
    console.log('设置课程数据更新标志');
    
    // 也可以使用事件总线机制，但小程序中简单使用存储标志即可
    // 其他页面可以在 onShow 中检查这个标志并重新加载数据
  },

});