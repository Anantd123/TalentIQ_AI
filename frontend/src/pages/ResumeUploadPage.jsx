// src/pages/ResumeUploadPage.jsx
import React, { useState, useRef, useEffect } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Upload, FileText, Trash2, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ResumeUploadPage = () => {
  const [resumes, setResumes] = useState([]);
  const [message, setMessage] = useState("");
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState("");
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch("http://localhost:5000/api/jobs");
        const data = await res.json();
        const jobArray = Array.isArray(data) ? data : (data.jobs || []);
        if (Array.isArray(jobArray) && jobArray.length > 0) {
          setJobs(jobArray);
          const initial = jobArray[0]._id;
          setSelectedJobId(initial);
          localStorage.setItem("selectedJobId", initial);
        } else {
          setJobs([]);
        }
      } catch (err) {
        console.error("Load jobs error:", err);
      }
    })();
  }, []);

  const handleBrowseClick = () => fileInputRef.current.click();

  const handleFileChange = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;

    const user = JSON.parse(localStorage.getItem("user") || "null");
    const token = localStorage.getItem("token");

    if (!user || !user._id) {
      setMessage("❌ User not found. Please login again.");
      return;
    }

    for (const file of files) {
      const formData = new FormData();
      formData.append("resume", file);
      formData.append("candidate", user._id);

      try {
        const res = await fetch("http://localhost:5000/api/resumes", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const data = await res.json();

        let added = [];
        if (data) {
          if (Array.isArray(data.resumes)) added = data.resumes;
          else if (data.resume) added = [data.resume];
          else if (Array.isArray(data)) added = data;
          else if (data.parsed) added = [data.parsed];
          else if (data.saved || data.savedResumes) {
            added = Array.isArray(data.saved) ? data.saved : (Array.isArray(data.savedResumes) ? data.savedResumes : []);
          } else if (data.resumesUploaded && Array.isArray(data.resumesUploaded)) {
            added = data.resumesUploaded;
          }
        }

        if (res.ok) {
          const normalized = added.map((a, i) => {
            if (!a) return null;
            return {
              _id: a._id || a.resumeId || (a._doc && a._doc._id) || `uploaded_${Date.now()}_${i}`,
              filePath: a.filePath || a.originalFilename || file.name,
              candidateName: a.candidateName || a.name || "",
              ...a,
            };
          }).filter(Boolean);

          if (normalized.length === 0) {
            const fallback = {
              _id: `uploaded_${Date.now()}`,
              filePath: file.name,
              candidateName: "",
            };
            setResumes((prev) => [...prev, fallback]);
          } else {
            setResumes((prev) => [...prev, ...normalized]);
          }

          setMessage(`✅ "${file.name}" uploaded successfully.`);
        } else {
          setMessage(`❌ ${data.message || "Upload failed"}`);
        }
      } catch (err) {
        console.error("Upload error:", err);
        setMessage("❌ Network error while uploading.");
      }
    }

    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const deleteResume = async (id) => {
    try {
      const res = await fetch(`http://localhost:5000/api/resumes/${id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok) {
        setResumes((prev) => prev.filter((r) => r._id !== id));
      } else {
        setMessage(data.message || "Delete failed");
      }
    } catch (err) {
      console.error("Delete error:", err);
      setMessage("❌ Network error while deleting.");
    }
  };

  const onJobChange = (val) => {
    setSelectedJobId(val);
    localStorage.setItem("selectedJobId", val);
  };

  // Run AI shortlisting — store latest shortlisted result to localStorage before navigating
  const runShortlist = async () => {
    try {
      const jobIdToUse = selectedJobId || localStorage.getItem("selectedJobId");
      if (!jobIdToUse) {
        setMessage("❌ No job selected for matching. Please select or post a job first.");
        return;
      }

      setMessage("Running AI shortlisting...");
      const res = await fetch("http://localhost:5000/api/match/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobId: jobIdToUse }),
      });

      const data = await res.json().catch(() => null);
      console.log("Shortlist response raw:", data);

      if (res.ok) {
        // prefer data.shortlisted but tolerate many shapes
        const shortlistArr = Array.isArray(data.shortlisted)
          ? data.shortlisted
          : (Array.isArray(data) ? data : (Array.isArray(data?.data) ? data.data : []));

        // persist latest shortlisting in localStorage for immediate UI use
        try {
          localStorage.setItem("lastRunShortlist", JSON.stringify(shortlistArr || []));
        } catch (e) {
          console.warn("Could not write lastRunShortlist to localStorage", e);
        }

        const count = Array.isArray(shortlistArr) ? shortlistArr.length : 0;
        setMessage(`✅ Shortlisting complete! ${count} candidate(s) shortlisted. Redirecting...`);
        localStorage.setItem("selectedJobId", jobIdToUse);

        // Navigate to matching page and pass shortlisted via navigation state too
        setTimeout(() => {
          navigate("/matching", { state: { shortlisted: shortlistArr || [] } });
        }, 400);
      } else {
        setMessage(`❌ ${data?.message || "Shortlisting failed"}`);
      }
    } catch (err) {
      console.error("Shortlist error:", err);
      setMessage("❌ Request failed. Check backend server logs.");
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-purple-100 pt-28 px-6">
        <div className="max-w-6xl mx-auto bg-white/90 backdrop-blur-xl shadow-2xl rounded-2xl overflow-hidden border border-gray-200 hover:shadow-blue-200 transition-all duration-500">
          <div className="bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 text-white p-8 text-center">
            <h2 className="text-4xl font-extrabold tracking-wide drop-shadow-md">
              Resume Upload & AI Shortlisting
            </h2>
            <p className="mt-3 text-sm opacity-90">
              Upload candidate resumes and let AI find your top matches instantly.
            </p>
          </div>

          <div className="p-8">
            {message && (
              <p className={`mb-5 text-center font-medium ${message.startsWith("✅") ? "text-green-600" : "text-red-500"}`}>
                {message}
              </p>
            )}

            <div className="flex flex-col sm:flex-row items-center justify-center gap-6 mb-10">
              <div className="w-full sm:w-1/3">
                <label className="block mb-2 font-semibold text-gray-700">Select Job</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => onJobChange(e.target.value)}
                  className="w-full border rounded-lg px-4 py-2 text-gray-700 focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm"
                >
                  {jobs.length === 0 ? <option>No jobs available</option> : jobs.map((job) => (
                    <option key={job._id} value={job._id}>{job.title}</option>
                  ))}
                </select>
              </div>

              <div className="w-full sm:w-1/3 text-center">
                <input type="file" accept=".pdf,.doc,.docx" ref={fileInputRef} className="hidden" multiple onChange={handleFileChange} />
                <button onClick={handleBrowseClick} className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-indigo-600 hover:scale-105 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg transition-all w-full">
                  <Upload className="h-5 w-5" /> Upload Resumes
                </button>
              </div>

              <div className="w-full sm:w-1/3 text-center">
                <button onClick={runShortlist} className="flex items-center justify-center gap-2 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold px-6 py-3 rounded-xl shadow-lg hover:scale-105 transition-all w-full">
                  <Users className="h-5 w-5" /> Run AI Shortlisting
                </button>
              </div>
            </div>

            {resumes.length > 0 && (
              <div className="mt-6">
                <h3 className="text-2xl font-bold mb-3 text-gray-800 border-b pb-2">Uploaded Files</h3>
                <div className="overflow-x-auto">
                  <table className="min-w-full border-collapse bg-white rounded-lg shadow-md">
                    <thead className="bg-gradient-to-r from-blue-600 to-purple-600 text-white text-left">
                      <tr>
                        <th className="p-3">File Name</th>
                        <th className="p-3">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumes.map((r, idx) => (
                        <tr key={r._id || idx} className="hover:bg-gray-50 transition-all">
                          <td className="p-3 border-b flex items-center gap-2">
                            <FileText className="text-blue-600 h-5 w-5" />
                            {r.filePath ? r.filePath.split("\\").pop().split("/").pop() : r._id}
                          </td>
                          <td className="p-3 border-b">
                            <button onClick={() => deleteResume(r._id)} className="flex items-center gap-1 text-red-600 hover:text-red-800 transition">
                              <Trash2 className="h-4 w-4" /> Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {resumes.length === 0 && (
              <div className="text-center py-10 text-gray-600">
                <p className="text-lg font-medium">No resumes uploaded yet. Start by uploading candidate resumes!</p>
              </div>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ResumeUploadPage;
