import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const JobListPage = () => {
  const [jobs, setJobs] = useState([]);
  const token = localStorage.getItem("token");

  // ✅ Fetch jobs
  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/jobs");
        const data = await res.json();
        setJobs(data);
      } catch (err) {
        console.error("Error fetching jobs:", err);
      }
    };
    fetchJobs();
  }, []);

  // ✅ Delete job
  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;

    try {
      const res = await fetch(`http://localhost:5000/api/jobs/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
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

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-blue-700 mb-6 text-center">
            All Posted Jobs
          </h2>

          {jobs.length === 0 ? (
            <p className="text-center text-gray-600">No jobs posted yet.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {jobs.map((job) => (
                <div
                  key={job._id}
                  className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition"
                >
                  <h3 className="text-xl font-semibold text-gray-800">
                    {job.title}
                  </h3>
                  <p className="text-gray-600">
                    <strong>Department:</strong> {job.department}
                  </p>
                  <p className="text-gray-600">
                    <strong>Location:</strong> {job.location}
                  </p>
                  <p className="text-gray-600">
                    <strong>Experience:</strong> {job.experience}
                  </p>
                  <p className="text-gray-600">
                    <strong>Skills:</strong>{" "}
                    {Array.isArray(job.skills) ? job.skills.join(", ") : job.skills}
                  </p>
                  <p className="text-gray-600">
                    <strong>Personality:</strong> {job.personality}
                  </p>

                  {/* ✅ Action buttons */}
                  <div className="mt-4 flex gap-4">
                    <button
                      className="bg-red-500 text-white px-4 py-2 rounded-md hover:bg-red-600 transition"
                      onClick={() => handleDelete(job._id)}
                    >
                      Delete
                    </button>
                    <button
                      className="bg-yellow-500 text-white px-4 py-2 rounded-md hover:bg-yellow-600 transition"
                      onClick={() => alert("Edit functionality coming soon!")}
                    >
                      Edit
                    </button>
                  </div>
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

export default JobListPage;
