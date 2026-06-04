import React, { useState, useEffect } from "react";
import {
  getClassStreams,
  createClassStream,
  updateClassStream,
  deleteClassStream,
} from "../services/api";
import toast from "react-hot-toast";

const ClassStreams = () => {
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStream, setEditingStream] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    capacity: 40,
  });

  useEffect(() => {
    fetchStreams();
  }, []);

  const fetchStreams = async () => {
    try {
      const response = await getClassStreams();
      setStreams(response.data);
    } catch (error) {
      toast.error("Failed to fetch class streams");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingStream) {
        await updateClassStream(editingStream.id, formData);
        toast.success("Class stream updated successfully");
      } else {
        await createClassStream(formData);
        toast.success("Class stream created successfully");
      }
      setIsModalOpen(false);
      resetForm();
      fetchStreams();
    } catch (error) {
      toast.error(error.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (stream) => {
    setEditingStream(stream);
    setFormData({
      name: stream.name,
      code: stream.code,
      capacity: stream.capacity,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this class stream?")) {
      try {
        await deleteClassStream(id);
        toast.success("Class stream deleted successfully");
        fetchStreams();
      } catch (error) {
        toast.error("Failed to delete class stream");
      }
    }
  };

  const resetForm = () => {
    setEditingStream(null);
    setFormData({
      name: "",
      code: "",
      capacity: 40,
    });
  };

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Class Streams</h1>
        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          + Add Class Stream
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {streams.map((stream) => (
          <div
            key={stream.id}
            className="card hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  {stream.name}
                </h3>
                <p className="text-sm text-gray-500">Code: {stream.code}</p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(stream)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(stream.id)}
                  className="text-red-600 hover:text-red-800"
                >
                  🗑️
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Total Students:</span>
                <span className="font-semibold">
                  {stream.total_students || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Capacity:</span>
                <span className="font-semibold">{stream.capacity}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">Avg Performance:</span>
                <span className="font-semibold">
                  {stream.average_performance
                    ? `${stream.average_performance.toFixed(1)}%`
                    : "N/A"}
                </span>
              </div>
            </div>
            <div className="mt-4 pt-4 border-t">
              <button
                onClick={() =>
                  (window.location.href = `/students?class=${stream.id}`)
                }
                className="text-blue-600 hover:text-blue-800 text-sm"
              >
                View Students →
              </button>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h2 className="text-2xl font-bold mb-4">
              {editingStream ? "Edit Class Stream" : "Add Class Stream"}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Stream Name</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="input-field"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Stream Code</label>
                <input
                  type="text"
                  value={formData.code}
                  onChange={(e) =>
                    setFormData({ ...formData, code: e.target.value })
                  }
                  className="input-field"
                  required
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Capacity</label>
                <input
                  type="number"
                  value={formData.capacity}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      capacity: parseInt(e.target.value),
                    })
                  }
                  className="input-field"
                  required
                />
              </div>
              <div className="flex justify-end space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    resetForm();
                  }}
                  className="btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  {editingStream ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ClassStreams;
