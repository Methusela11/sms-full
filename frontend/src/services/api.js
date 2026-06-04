import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Class Streams
export const getClassStreams = () => api.get("/class-streams/");
export const createClassStream = (data) => api.post("/class-streams/", data);
export const updateClassStream = (id, data) =>
  api.put(`/class-streams/${id}/`, data);
export const deleteClassStream = (id) => api.delete(`/class-streams/${id}/`);
export const getClassStreamDetail = (id) => api.get(`/class-streams/${id}/`);

// Subjects
export const getSubjects = () => api.get("/subjects/");
export const createSubject = (data) => api.post("/subjects/", data);
export const updateSubject = (id, data) => api.put(`/subjects/${id}/`, data);
export const deleteSubject = (id) => api.delete(`/subjects/${id}/`);

// Students
export const getStudents = (params) => api.get("/students/", { params });
export const createStudent = (data) => api.post("/students/", data);
export const updateStudent = (id, data) => api.put(`/students/${id}/`, data);
export const deleteStudent = (id) => api.delete(`/students/${id}/`);

// Scores
export const getScores = () => api.get("/scores/");
export const createScore = (data) => api.post("/scores/", data);
export const updateScore = (id, data) => api.put(`/scores/${id}/`, data);
export const deleteScore = (id) => api.delete(`/scores/${id}/`);

// Results
export const processResults = (data) => api.post("/process-results/", data);
export const getClassPerformance = (params) =>
  api.get("/class-performance/", { params });
export const getReportCard = (studentId, term, academicYear) =>
  api.get(`/report-card/${studentId}/`, {
    params: { term, academicYear },
    responseType: "blob",
  });

// Grading Scales
export const getGradingScales = () => api.get("/grading-scales/");

export default api;
