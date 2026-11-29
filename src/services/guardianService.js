import axiosInstance from "../api/axiosInstance";
import endpoints from "../api/endpoints";

const guardianService = {
  getProfile: async () => {
    const res = await axiosInstance.get(endpoints.guardian.profile);
    return res.data;
  },

  updateProfile: async (payload) => {
    const res = await axiosInstance.put(endpoints.guardian.profile, payload);
    return res.data;
  },

  changePassword: async (payload) => {
    const res = await axiosInstance.put(endpoints.guardian.changePassword, payload);
    return res.data;
  },

  getOverview: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.overview, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  getSubjects: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.subjects, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  getRoutine: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.routine, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  getExamSchedule: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.examSchedule, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  getExamResults: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.examResults, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  getAttendance: async (studentId, month) => {
    const res = await axiosInstance.get(endpoints.guardian.attendance, {
      params: {
        ...(studentId ? { student_id: studentId } : {}),
        ...(month ? { month } : {}),
      },
    });
    return res.data;
  },

  getFees: async (studentId = "all") => {
    const res = await axiosInstance.get(endpoints.guardian.fees, {
      params: { student_id: studentId },
    });
    return res.data;
  },

  getLeaveApplications: async (studentId = "all") => {
    const res = await axiosInstance.get(endpoints.guardian.leaveApplications, {
      params: { student_id: studentId },
    });
    return res.data;
  },

  createLeaveApplication: async (payload) => {
    const res = await axiosInstance.post(endpoints.guardian.leaveApplications, payload);
    return res.data;
  },

  deleteLeaveApplication: async (id) => {
    const res = await axiosInstance.delete(endpoints.guardian.deleteLeaveApplication(id));
    return res.data;
  },

  getNotices: async () => {
    const res = await axiosInstance.get(endpoints.guardian.notices);
    return res.data;
  },

  getCommunication: async (studentId) => {
    const res = await axiosInstance.get(endpoints.guardian.communication, {
      params: studentId ? { student_id: studentId } : {},
    });
    return res.data;
  },

  sendMessage: async (payload) => {
    const res = await axiosInstance.post(endpoints.guardian.communication, payload);
    return res.data;
  },
};

export default guardianService;
