import axiosInstance from '../api/axiosInstance';
import endpoints from '../api/endpoints';

const teacherService = {
  // Legacy / shared attendance endpoints
  getStudents: async () => {
    const response = await axiosInstance.get(endpoints.teacher.students);
    return response.data;
  },

  markAttendance: async (attendanceData) => {
    const response = await axiosInstance.post(endpoints.teacher.attendance, attendanceData);
    return response.data;
  },

  getStudentAttendance: async (params) => {
    const response = await axiosInstance.get(endpoints.teacher.attendanceReport, { params });
    return response.data;
  },

  // Dedicated Teacher v1 endpoints
  getOverview: async () => {
    const response = await axiosInstance.get(endpoints.teacher.overview);
    return response.data;
  },

  getProfile: async () => {
    const response = await axiosInstance.get(endpoints.teacher.profile);
    return response.data;
  },

  updateProfile: async (payload) => {
    const response = await axiosInstance.put(endpoints.teacher.profile, payload);
    return response.data;
  },

  changePassword: async (payload) => {
    const response = await axiosInstance.put(endpoints.teacher.changePassword, payload);
    return response.data;
  },

  getSchedule: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.schedule, { params });
    return response.data;
  },

  getSubjects: async () => {
    const response = await axiosInstance.get(endpoints.teacher.subjects);
    return response.data;
  },

  upsertSyllabus: async (payload) => {
    const response = await axiosInstance.put(endpoints.teacher.syllabus, payload);
    return response.data;
  },

  getDirectoryStudents: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.directoryStudents, { params });
    return response.data;
  },

  getStudentSummary: async (studentId) => {
    const response = await axiosInstance.get(endpoints.teacher.studentSummary(studentId));
    return response.data;
  },

  getMonthlyAttendanceReport: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.monthlyAttendanceReport, { params });
    return response.data;
  },

  getHomework: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.homework, { params });
    return response.data;
  },

  createHomework: async (payload) => {
    const response = await axiosInstance.post(endpoints.teacher.homework, payload);
    return response.data;
  },

  updateHomework: async (id, payload) => {
    const response = await axiosInstance.put(endpoints.teacher.homeworkById(id), payload);
    return response.data;
  },

  deleteHomework: async (id) => {
    const response = await axiosInstance.delete(endpoints.teacher.homeworkById(id));
    return response.data;
  },

  getHomeworkEvaluation: async (id) => {
    const response = await axiosInstance.get(endpoints.teacher.homeworkEvaluation(id));
    return response.data;
  },

  saveHomeworkEvaluation: async (id, evaluations) => {
    const response = await axiosInstance.put(endpoints.teacher.homeworkEvaluation(id), { evaluations });
    return response.data;
  },

  getExamSchedule: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.examSchedule, { params });
    return response.data;
  },

  getGradebook: async (params = {}) => {
    const response = await axiosInstance.get(endpoints.teacher.gradebook, { params });
    return response.data;
  },

  saveGradebook: async (payload) => {
    const response = await axiosInstance.post(endpoints.teacher.gradebookSave, payload);
    return response.data;
  },

  getLeaveApplications: async (status = "all") => {
    const response = await axiosInstance.get(endpoints.teacher.leaveApplications, {
      params: { status },
    });
    return response.data;
  },

  updateLeaveStatus: async (id, payload) => {
    const response = await axiosInstance.patch(endpoints.teacher.updateLeaveStatus(id), payload);
    return response.data;
  },

  getNotices: async () => {
    const response = await axiosInstance.get(endpoints.teacher.notices);
    return response.data;
  },

  getMessages: async () => {
    const response = await axiosInstance.get(endpoints.teacher.messages);
    return response.data;
  },

  sendMessage: async (payload) => {
    const response = await axiosInstance.post(endpoints.teacher.messages, payload);
    return response.data;
  },

  getSalary: async (year) => {
    const response = await axiosInstance.get(endpoints.teacher.salary, {
      params: year ? { year } : {},
    });
    return response.data;
  },
};

export default teacherService;
