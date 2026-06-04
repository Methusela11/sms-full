import React, { useState, useEffect } from "react";
import {
  getSubjects,
  createSubject,
  updateSubject,
  deleteSubject,
  getClassStreams,
} from "../services/api";
import toast from "react-hot-toast";

const Subjects = () => {
  const [subjects, setSubjects] = useState([]);
  const [streams, setStreams] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSubject, setEditingSubject] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    code: "",
    description: "",
    class_streams: [],
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [subjectsRes, streamsRes] = await Promise.all([
        getSubjects(),
        getClassStreams(),
      ]);
      setSubjects(subjectsRes.data);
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
      if (editingSubject) {
        await updateSubject(editingSubject.id, formData);
        toast.success("Subject updated successfully");
      } else {
        await createSubject(formData);
        toast.success("Subject created successfully");
      }
      setIsModalOpen(false);
      resetForm();
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Operation failed");
    }
  };

  const handleEdit = (subject) => {
    setEditingSubject(subject);
    setFormData({
      name: subject.name,
      code: subject.code,
      description: subject.description || "",
      class_streams: subject.class_streams.map((cs) => cs.id),
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this subject?")) {
      try {
        await deleteSubject(id);
        toast.success("Subject deleted successfully");
        fetchData();
      } catch (error) {
        toast.error("Failed to delete subject");
      }
    }
  };

  const resetForm = () => {
    setEditingSubject(null);
    setFormData({
      name: "",
      code: "",
      description: "",
      class_streams: [],
    });
  };

  const handleClassStreamChange = (streamId) => {
    const updated = formData.class_streams.includes(streamId)
      ? formData.class_streams.filter((id) => id !== streamId)
      : [...formData.class_streams, streamId];
    setFormData({ ...formData, class_streams: updated });
  };

  if (loading) {
    return <div className="text-center py-10">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Subjects</h1>
        <button
          onClick={() => {
            resetForm();
            setIsModalOpen(true);
          }}
          className="btn-primary"
        >
          + Add Subject
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {subjects.map((subject) => (
          <div
            key={subject.id}
            className="card hover:shadow-lg transition-shadow"
          >
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-xl font-semibold text-gray-900">
                  {subject.name}
                </h3>
                <p className="text-sm text-gray-500">Code: {subject.code}</p>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => handleEdit(subject)}
                  className="text-blue-600 hover:text-blue-800"
                >
                  ✏️
                </button>
                <button
                  onClick={() => handleDelete(subject.id)}
                  className="text-red-600 hover:text-red-800"
                >
                  🗑️
                </button>
              </div>
            </div>
            {subject.description && (
              <p className="text-gray-600 text-sm mb-3">
                {subject.description}
              </p>
            )}
            <div className="mt-3">
              <p className="text-sm font-semibold text-gray-700 mb-2">
                Assigned to:
              </p>
              <div className="flex flex-wrap gap-2">
                {subject.class_streams?.map((stream) => (
                  <span
                    key={stream.id}
                    className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full"
                  >
                    {stream.name}
                  </span>
                ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-lg">
            <h2 className="text-2xl font-bold mb-4">
              {editingSubject ? "Edit Subject" : "Add New Subject"}
            </h2>
            <form onSubmit={handleSubmit}>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">Subject Name</label>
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
                <label className="block text-gray-700 mb-2">Subject Code</label>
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
                <label className="block text-gray-700 mb-2">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="input-field"
                  rows="3"
                />
              </div>
              <div className="mb-4">
                <label className="block text-gray-700 mb-2">
                  Assign to Class Streams
                </label>
                <div className="space-y-2 max-h-48 overflow-y-auto border rounded-lg p-3">
                  {streams.map((stream) => (
                    <label
                      key={stream.id}
                      className="flex items-center space-x-3"
                    >
                      <input
                        type="checkbox"
                        checked={formData.class_streams.includes(stream.id)}
                        onChange={() => handleClassStreamChange(stream.id)}
                        className="form-checkbox h-4 w-4 text-blue-600"
                      />
                      <span className="text-gray-700">{stream.name}</span>
                    </label>
                  ))}
                </div>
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
                  {editingSubject ? "Update" : "Create"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Subjects;
