import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const ViewJobsPage = () => {
  const [jobs, setJobs] = useState([]);
  const [editingJob, setEditingJob] = useState(null);
  const [editForm, setEditForm] = useState({});
  const token = localStorage.getItem("token");

  // ✅ Fetch jobs
  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/jobs");
      const data = await res.json();
      setJobs(data);
    } catch (err) {
      console.error("Error fetching jobs:", err);
    }
  };

  // ✅ Delete job
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/jobs/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.ok) {
        setJobs(jobs.filter((job) => job._id !== id));
        alert("Job deleted successfully!");
      } else {
        alert("Failed to delete job.");
      }
    } catch (err) {
      console.error("Error deleting job:", err);
    }
  };

  // ✅ Edit job - open form
  const handleEdit = (job) => {
    setEditingJob(job._id);
    setEditForm({
      title: job.title,
      department: job.department,
      location: job.location,
      experience: job.experience,
      skills: Array.isArray(job.skills) ? job.skills.join(", ") : job.skills,
      personality: job.personality,
    });
  };

  // ✅ Save updated job
  const handleSaveEdit = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/jobs/${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          ...editForm,
          skills: editForm.skills.split(",").map((s) => s.trim()),
        }),
      });

      if (res.ok) {
        alert("Job updated successfully!");
        setEditingJob(null);
        fetchJobs();
      } else {
        alert("Failed to update job.");
      }
    } catch (err) {
      console.error("Error updating job:", err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow">
          <h2 className="text-3xl font-bold text-blue-700 mb-6 text-center">
            📋 All Posted Jobs
          </h2>

          {jobs.length === 0 ? (
            <p className="text-center text-gray-500">No jobs posted yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {jobs.map((job) => (
                <div
                  key={job._id}
                  className="bg-white border rounded-lg shadow-md p-6 hover:shadow-lg transition"
                >
                  {editingJob === job._id ? (
                    <>
                      {/* ✅ Edit Form */}
                      <input
                        type="text"
                        value={editForm.title}
                        onChange={(e) =>
                          setEditForm({ ...editForm, title: e.target.value })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />
                      <input
                        type="text"
                        value={editForm.department}
                        onChange={(e) =>
                          setEditForm({ ...editForm, department: e.target.value })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />
                      <input
                        type="text"
                        value={editForm.location}
                        onChange={(e) =>
                          setEditForm({ ...editForm, location: e.target.value })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />
                      <input
                        type="text"
                        value={editForm.experience}
                        onChange={(e) =>
                          setEditForm({ ...editForm, experience: e.target.value })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />
                      <input
                        type="text"
                        value={editForm.skills}
                        onChange={(e) =>
                          setEditForm({ ...editForm, skills: e.target.value })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />
                      <input
                        type="text"
                        value={editForm.personality}
                        onChange={(e) =>
                          setEditForm({
                            ...editForm,
                            personality: e.target.value,
                          })
                        }
                        className="w-full border px-3 py-2 rounded mb-2"
                      />

                      <div className="flex gap-4 mt-2">
                        <button
                          onClick={() => handleSaveEdit(job._id)}
                          className="bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700"
                        >
                          Save
                        </button>
                        <button
                          onClick={() => setEditingJob(null)}
                          className="bg-gray-500 text-white px-4 py-2 rounded hover:bg-gray-600"
                        >
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      {/* ✅ Normal Job Card */}
                      <h3 className="text-xl font-semibold text-gray-800 mb-2">
                        {job.title}
                      </h3>
                      <p className="text-gray-600">
                        <strong>Department:</strong> {job.department || "—"}
                      </p>
                      <p className="text-gray-600">
                        <strong>Location:</strong> {job.location || "—"}
                      </p>
                      <p className="text-gray-600">
                        <strong>Experience:</strong> {job.experience || "—"}
                      </p>
                      <p className="text-gray-600">
                        <strong>Skills:</strong>{" "}
                        {Array.isArray(job.skills) && job.skills.length > 0
                          ? job.skills.join(", ")
                          : "—"}
                      </p>
                      <p className="text-gray-600">
                        <strong>Personality:</strong> {job.personality || "—"}
                      </p>
                      <p className="text-gray-600">
                        <strong>Company:</strong> {job.company || "TalentIQ"}
                      </p>

                      {/* ✅ Action Buttons */}
                      <div className="flex gap-4 mt-4">
                        <button
                          onClick={() => handleEdit(job)}
                          className="bg-yellow-500 text-white px-4 py-2 rounded hover:bg-yellow-600"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => handleDelete(job._id)}
                          className="bg-red-600 text-white px-4 py-2 rounded hover:bg-red-700"
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ViewJobsPage;
