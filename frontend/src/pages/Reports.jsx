import React, { useState, useEffect } from "react";
import {
  getClassStreams,
  getClassPerformance,
  getReportCard,
  processResults,
} from "../services/api";
import toast from "react-hot-toast";

const Reports = () => {
  const [streams, setStreams] = useState([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedTerm, setSelectedTerm] = useState("Term 1");
  const [selectedYear, setSelectedYear] = useState("2024-2025");
  const [performance, setPerformance] = useState([]);
  const [loading, setLoading] = useState(false);
  const [generatingReport, setGeneratingReport] = useState(false);

  useEffect(() => {
    fetchStreams();
  }, []);

  useEffect(() => {
    if (selectedClass) {
      fetchPerformance();
    }
  }, [selectedClass, selectedTerm, selectedYear]);

  const fetchStreams = async () => {
    try {
      const response = await getClassStreams();
      setStreams(response.data);
    } catch (error) {
      toast.error("Failed to fetch class streams");
    }
  };

  const fetchPerformance = async () => {
    setLoading(true);
    try {
      const response = await getClassPerformance({
        class_stream_id: selectedClass,
        term: selectedTerm,
        academic_year: selectedYear,
      });
      setPerformance(response.data);
    } catch (error) {
      toast.error("Failed to fetch performance data");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateReportCard = async (studentId) => {
    setGeneratingReport(true);
    try {
      const response = await getReportCard(
        studentId,
        selectedTerm,
        selectedYear,
      );
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `report_card_${studentId}_${selectedTerm}.pdf`,
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Report card downloaded successfully");
    } catch (error) {
      toast.error("Failed to generate report card");
    } finally {
      setGeneratingReport(false);
    }
  };

  const handleProcessResults = async () => {
    try {
      await processResults({
        term: selectedTerm,
        academic_year: selectedYear,
        class_stream_id: selectedClass,
      });
      toast.success("Results processed successfully!");
      fetchPerformance();
    } catch (error) {
      toast.error("Failed to process results");
    }
  };

  const getGradeColor = (grade) => {
    const colors = {
      A: "text-green-600",
      B: "text-blue-600",
      C: "text-yellow-600",
      D: "text-orange-600",
      E: "text-red-600",
      F: "text-red-800",
    };
    return colors[grade] || "text-gray-600";
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">
          Reports & Performance
        </h1>
        <button onClick={handleProcessResults} className="btn-primary">
          Process Results
        </button>
      </div>

      <div className="card">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div>
            <label className="block text-gray-700 mb-2">
              Select Class Stream
            </label>
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="input-field"
            >
              <option value="">Select Class</option>
              {streams.map((stream) => (
                <option key={stream.id} value={stream.id}>
                  {stream.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-gray-700 mb-2">Select Term</label>
            <select
              value={selectedTerm}
              onChange={(e) => setSelectedTerm(e.target.value)}
              className="input-field"
            >
              <option value="Term 1">Term 1</option>
              <option value="Term 2">Term 2</option>
              <option value="Term 3">Term 3</option>
            </select>
          </div>
          <div>
            <label className="block text-gray-700 mb-2">Academic Year</label>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="input-field"
            >
              <option value="2023-2024">2023-2024</option>
              <option value="2024-2025">2024-2025</option>
              <option value="2025-2026">2025-2026</option>
            </select>
          </div>
        </div>

        {selectedClass && (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full bg-white rounded-lg overflow-hidden">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Rank
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Admission No.
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Student Name
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Marks
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Average
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Grade
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {loading ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8">
                        Loading...
                      </td>
                    </tr>
                  ) : performance.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="text-center py-8">
                        No results found. Please process results first.
                      </td>
                    </tr>
                  ) : (
                    performance.map((result, index) => (
                      <tr key={result.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-gray-900">
                          {result.class_position || index + 1}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.student_admission}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.student_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.total_marks?.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {result.average_score?.toFixed(2)}%
                        </td>
                        <td
                          className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${getGradeColor(result.grade)}`}
                        >
                          {result.grade}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() =>
                              handleGenerateReportCard(result.student)
                            }
                            disabled={generatingReport}
                            className="text-blue-600 hover:text-blue-800"
                          >
                            Download Report Card
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {performance.length > 0 && (
              <div className="mt-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Class Summary
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Total Students</p>
                    <p className="text-xl font-bold">{performance.length}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Class Average</p>
                    <p className="text-xl font-bold">
                      {(
                        performance.reduce(
                          (sum, r) => sum + (r.average_score || 0),
                          0,
                        ) / performance.length
                      ).toFixed(1)}
                      %
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Highest Score</p>
                    <p className="text-xl font-bold text-green-600">
                      {Math.max(
                        ...performance.map((r) => r.average_score || 0),
                      ).toFixed(1)}
                      %
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Pass Rate</p>
                    <p className="text-xl font-bold text-blue-600">
                      {(
                        (performance.filter((r) => r.grade !== "F").length /
                          performance.length) *
                        100
                      ).toFixed(1)}
                      %
                    </p>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Reports;
