import React, { useState, useEffect } from "react";
import { getClassStreams, getStudents, processResults } from "../services/api";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import toast from "react-hot-toast";

const Dashboard = () => {
  const [streams, setStreams] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingResults, setProcessingResults] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [streamsRes, studentsRes] = await Promise.all([
        getClassStreams(),
        getStudents(),
      ]);
      setStreams(streamsRes.data);
      setStudents(studentsRes.data);
    } catch (error) {
      toast.error("Failed to fetch data");
    } finally {
      setLoading(false);
    }
  };

  const handleProcessResults = async () => {
    setProcessingResults(true);
    try {
      const term = prompt("Enter term (e.g., Term 1):");
      const academicYear = prompt("Enter academic year (e.g., 2024-2025):");
      if (term && academicYear) {
        await processResults({ term, academic_year: academicYear });
        toast.success("Results processed successfully!");
      }
    } catch (error) {
      toast.error("Failed to process results");
    } finally {
      setProcessingResults(false);
    }
  };

  const totalStudents = students.length;
  const totalStreams = streams.length;
  const avgStudentsPerStream =
    totalStreams > 0 ? (totalStudents / totalStreams).toFixed(1) : 0;

  const stats = [
    { name: "Total Students", value: totalStudents, color: "bg-blue-500" },
    { name: "Total Class Streams", value: totalStreams, color: "bg-green-500" },
    {
      name: "Avg Students/Stream",
      value: avgStudentsPerStream,
      color: "bg-purple-500",
    },
  ];

  const streamData = streams.map((stream) => ({
    name: stream.name,
    students: stream.total_students || 0,
  }));

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8"];

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <button
          onClick={handleProcessResults}
          disabled={processingResults}
          className="btn-primary"
        >
          {processingResults ? "Processing..." : "Process Results"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {stats.map((stat, index) => (
          <div key={index} className="card">
            <div
              className={`${stat.color} w-12 h-12 rounded-lg flex items-center justify-center mb-4`}
            >
              <span className="text-white text-xl font-bold">📊</span>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
            <p className="text-gray-600 mt-1">{stat.name}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">
            Student Distribution by Class
          </h2>
          <BarChart width={500} height={300} data={streamData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Bar dataKey="students" fill="#8884d8" />
          </BarChart>
        </div>

        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Class Stream Overview</h2>
          <PieChart width={400} height={300}>
            <Pie
              data={streamData}
              cx={200}
              cy={150}
              labelLine={false}
              label={(entry) => entry.name}
              outerRadius={100}
              fill="#8884d8"
              dataKey="students"
            >
              {streamData.map((entry, index) => (
                <Cell
                  key={`cell-${index}`}
                  fill={COLORS[index % COLORS.length]}
                />
              ))}
            </Pie>
            <Tooltip />
          </PieChart>
        </div>
      </div>

      <div className="card">
        <h2 className="text-xl font-semibold mb-4">Recent Students</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Admission No.
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Class
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {students.slice(0, 5).map((student) => (
                <tr key={student.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.admission_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.full_name}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {student.class_stream_name}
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

export default Dashboard;
