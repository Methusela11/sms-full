import React, { useState, useEffect } from "react";
import {
  getStudents,
  getSubjects,
  getScores,
  createScore,
  updateScore,
  deleteScore,
  getClassStreams,
} from "../services/api";
import toast from "react-hot-toast";

const Scores = () => {
  const [students, setStudents] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [streams, setStreams] = useState([]);
  const [scores, setScores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedStudent, setSelectedStudent] = useState("");
  const [formData, setFormData] = useState({
    student: "",
    subject: "",
    assessment_type: "CA1",
    score: "",
    term: "Term 1",
    academic_year:
      new Date().getFullYear() + "-" + (new Date().getFullYear() + 1),
  });

  useEffect(() => {
    fetchData();
  }, [selectedClass]);

  const fetchData = async () => {
    try {
      const params = selectedClass ? { class_stream: selectedClass } : {};
      const [studentsRes, subjectsRes, scoresRes, streamsRes] =
        await Promise.all([
          getStudents(params),
          getSubjects(),
          getScores(),
          getClassStreams(),
        ]);
      setStudents(studentsRes.data);
      setSubjects(subjectsRes.data);
      setScores(scoresRes.data);
      setStreams(streamsRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await createScore(formData);
      toast.success("Score recorded successfully");
      resetForm();
      fetchData();
    } catch (error) {
      if (error.response?.status === 400) {
        toast.error(
          "Duplicate score entry! A score already exists for this student, subject, and assessment type.",
        );
      } else {
        toast.error("Failed to record score");
      }
    }
  };

  const resetForm = () => {
    setFormData({
      student: "",
      subject: "",
      assessment_type: "CA1",
      score: "",
      term: "Term 1",
      academic_year:
        new Date().getFullYear() + "-" + (new Date().getFullYear() + 1),
    });
    setSelectedStudent("");
    setSelectedSubject("");
  };

  const filteredScores = scores.filter((score) => {
    if (selectedClass && score.student?.class_stream !== selectedClass)
      return false;
    if (selectedSubject && score.subject !== selectedSubject) return false;
    return true;
  });

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">
          Student Assessment Scores
        </h1>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Record New Score</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-gray-700 mb-2">Student</label>
              <select
                value={formData.student}
                onChange={(e) =>
                  setFormData({ ...formData, student: e.target.value })
                }
                className="input-field"
                required
              >
                <option value="">Select Student</option>
                {students.map((student) => (
                  <option key={student.id} value={student.id}>
                    {student.admission_number} - {student.full_name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Subject</label>
              <select
                value={formData.subject}
                onChange={(e) =>
                  setFormData({ ...formData, subject: e.target.value })
                }
                className="input-field"
                required
              >
                <option value="">Select Subject</option>
                {subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>
                    {subject.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-gray-700 mb-2">
                Assessment Type
              </label>
              <select
                value={formData.assessment_type}
                onChange={(e) =>
                  setFormData({ ...formData, assessment_type: e.target.value })
                }
                className="input-field"
                required
              >
                <option value="CA1">Continuous Assessment 1</option>
                <option value="CA2">Continuous Assessment 2</option>
                <option value="CA3">Continuous Assessment 3</option>
                <option value="EXAM">Examination</option>
              </select>
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Score (0-100)</label>
              <input
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={formData.score}
                onChange={(e) =>
                  setFormData({ ...formData, score: e.target.value })
                }
                className="input-field"
                required
              />
            </div>
            <div>
              <label className="block text-gray-700 mb-2">Term</label>
              <select
                value={formData.term}
                onChange={(e) =>
                  setFormData({ ...formData, term: e.target.value })
                }
                className="input-field"
              >
                <option value="Term 1">Term 1</option>
                <option value="Term 2">Term 2</option>
                <option value="Term 3">Term 3</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end">
            <button type="submit" className="btn-primary">
              Record Score
            </button>
          </div>
        </form>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">View Scores</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-gray-700 mb-2">Filter by Class</label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field"
            >
              <option value="">All Classes</option>
              {streams.map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-gray-700 mb-2">
              Filter by Subject
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="input-field"
            >
              <option value="">All Subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Student
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Subject
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assessment
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Score
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Term
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredScores.map((score) => (
                <tr key={score.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {score.student_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {score.subject_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {score.assessment_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {score.score}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {score.term}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Scores;
