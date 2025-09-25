import React, { useState, useRef } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Upload, FileText, Trash2, Users } from "lucide-react";
import { useNavigate } from "react-router-dom";

const ResumeUploadPage = () => {
  const [resumes, setResumes] = useState([]);
  const [message, setMessage] = useState("");
  const fileInputRef = useRef(null);
  const navigate = useNavigate();

  // ✅ Browse resumes
  const handleBrowseClick = () => {
    fileInputRef.current.click();
  };

  // ✅ Upload resumes (bulk)
  const handleFileChange = async (e) => {
    const files = e.target.files;
    if (!files.length) return;

    const user = JSON.parse(localStorage.getItem("user"));
    const token = localStorage.getItem("token");

    if (!user || !user._id) {
      setMessage("❌ User not found. Please login again.");
      return;
    }

    for (let file of files) {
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
        if (res.ok) {
          setResumes((prev) => [...prev, data.resume]);
          setMessage(`✅ "${file.name}" uploaded successfully.`);
        } else {
          setMessage(`❌ ${data.message}`);
        }
      } catch (error) {
        console.error("Upload error:", error);
        setMessage("❌ Something went wrong while uploading.");
      }
    }
  };

  // ✅ Delete resume
  const deleteResume = async (id) => {
    try {
      await fetch(`http://localhost:5000/api/resumes/${id}`, {
        method: "DELETE",
      });
      setResumes((prev) => prev.filter((resume) => resume._id !== id));
    } catch (err) {
      console.error("Delete error:", err);
    }
  };

  // ✅ Run AI Shortlisting
  const runShortlist = async () => {
    try {
      const res = await fetch("http://localhost:5000/api/match/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });

      const data = await res.json();
      if (res.ok) {
        // ✅ Save shortlisted data for Matching Page
        localStorage.setItem("shortlisted", JSON.stringify(data.shortlisted));

        alert("✅ Shortlisting complete! Redirecting to Matching Page.");
        navigate("/matching"); // redirect to MatchingPage
      } else {
        setMessage(`❌ ${data.message}`);
      }
    } catch (err) {
      console.error("Shortlist error:", err);
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 pt-28 px-6">
        <div className="max-w-5xl mx-auto bg-white shadow-2xl rounded-2xl overflow-hidden border border-gray-200">
          {/* Header */}
          <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-8 text-center">
            <h2 className="text-3xl font-extrabold tracking-wide">Upload Resumes</h2>
            <p className="mt-2 text-sm opacity-90">
              Upload resumes in <strong>PDF, DOC, or DOCX</strong> format
            </p>
          </div>

          <div className="p-8">
            {message && (
              <p className="text-center mb-4 text-sm font-medium text-red-500">
                {message}
              </p>
            )}

            {/* Upload Button */}
            <div className="text-center mb-8">
              <input
                type="file"
                ref={fileInputRef}
                className="hidden"
                accept=".pdf,.doc,.docx"
                multiple
                onChange={handleFileChange}
              />
              <button
                onClick={handleBrowseClick}
                className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-3 rounded-xl shadow-md transition mx-auto"
              >
                <Upload className="h-5 w-5" />
                Browse & Upload Resumes
              </button>
            </div>

            {/* Uploaded Resumes */}
            {resumes.length > 0 && (
              <>
                <h3 className="text-xl font-semibold mb-4 text-gray-800">
                  📂 Uploaded Resumes
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full border-collapse rounded-lg shadow-sm">
                    <thead className="bg-gray-100">
                      <tr>
                        <th className="p-3 border-b text-left">File</th>
                        <th className="p-3 border-b text-left">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {resumes.map((resume) => (
                        <tr
                          key={resume._id}
                          className="hover:bg-gray-50 transition"
                        >
                          <td className="p-3 border-b flex items-center gap-2">
                            <FileText className="text-blue-500 h-5 w-5" />
                            {resume.filePath.split("\\").pop()}
                          </td>
                          <td className="p-3 border-b">
                            <button
                              onClick={() => deleteResume(resume._id)}
                              className="flex items-center gap-1 text-red-500 hover:text-red-700"
                            >
                              <Trash2 className="h-4 w-4" />
                              Delete
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Shortlist Button */}
                <div className="text-center mt-8">
                  <button
                    onClick={runShortlist}
                    className="flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-8 py-3 rounded-xl shadow-lg hover:scale-105 transition mx-auto"
                  >
                    <Users className="h-5 w-5" />
                    Run AI Shortlisting
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ResumeUploadPage;
