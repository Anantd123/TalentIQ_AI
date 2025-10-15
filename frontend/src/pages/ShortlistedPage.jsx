// src/pages/ShortlistedPage.jsx
import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

/**
 * ShortlistedPage - dedicated page for viewing AI shortlisted candidates
 * - shows all shortlisted profiles for the currently selected job (from localStorage or selection)
 * - checkboxes allow selecting up to 2 candidates
 * - Compare button (enabled when 2 selected) shows side-by-side comparison
 * - Actions: Open Resume, Send Email, Remove
 */
const ShortlistedPage = () => {
  const [jobId, setJobId] = useState(localStorage.getItem("selectedJobId") || "");
  const [jobs, setJobs] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState([]); // selected resumes to compare (max 2)
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/jobs");
        if (!res.ok) return;
        const data = await res.json();
        setJobs(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Fetch jobs error:", err);
      }
    };
    fetchJobs();
  }, []);

  useEffect(() => {
    if (jobId) {
      localStorage.setItem("selectedJobId", jobId);
      loadShortlist(jobId);
    } else {
      setItems([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobId]);

  const loadShortlist = async (jid) => {
    setLoading(true);
    setMessage("");
    try {
      const res = await fetch(`http://localhost:5000/api/match/${jid}`);
      const data = await res.json();
      if (!res.ok) {
        console.error("Shortlist fetch failed:", data);
        setMessage(data.message || "Failed to fetch shortlist");
        setItems([]);
        setLoading(false);
        return;
      }

      // normalize to items array
      let arr = [];
      if (data.shortlist && Array.isArray(data.shortlist.items)) arr = data.shortlist.items;
      else if (Array.isArray(data.shortlisted)) arr = data.shortlisted;
      else if (Array.isArray(data.items)) arr = data.items;
      else if (Array.isArray(data)) arr = data; // fallback

      // normalize each to item wrapper { _id, resume, score }
      const normalized = arr.map((it, idx) => {
        if (!it) return { _id: `item-${idx}`, resume: {}, score: 0 };
        if (it.resume || it.score !== undefined) return it;
        if (it._id && (it.filePath || it.skills)) return { _id: it._id, resume: it, score: it.score || 0 };
        return { _id: it._id || `item-${idx}`, resume: it, score: it.score || 0 };
      });

      setItems(normalized);
    } catch (err) {
      console.error("Shortlist load error:", err);
      setMessage("Network/server error while loading shortlist");
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleSelect = (it) => {
    // item 'it' expected to be { _id, resume, score }
    setSelected((prev) => {
      const exists = prev.find((p) => p._id === it._id);
      if (exists) return prev.filter((p) => p._id !== it._id);
      if (prev.length >= 2) {
        // replace oldest
        return [prev[1], it];
      }
      return [...prev, it];
    });
  };

  const openResume = (filePath) => {
    if (!filePath) return alert("Resume not available");
    const url = `http://localhost:5000/${filePath.replace(/^\/+/, "").replace(/\\/g, "/")}`;
    window.open(url, "_blank");
  };

  const sendEmail = (email, name) => {
    if (!email) return alert("No email available");
    const subject = `Interview Invitation`;
    const body = `Hi ${name || ""},%0D%0A%0D%0AWe would like to invite you for an interview.%0D%0A%0D%0ABest regards.`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${body}`;
  };

  const handleRemove = async (resumeId) => {
    if (!jobId) return alert("Please select a job first");
    if (!window.confirm("Remove this candidate from shortlist?")) return;
    try {
      const res = await fetch(`http://localhost:5000/api/match/${jobId}/${resumeId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) return alert(data.message || "Failed to remove");
      // refresh list
      loadShortlist(jobId);
    } catch (err) {
      console.error("Remove error:", err);
      alert("Network/server error while removing");
    }
  };

  const compareTwo = () => {
    if (selected.length !== 2) return alert("Select exactly 2 candidates to compare");
    // UI renders comparison below
  };

  const displayName = (resume) => {
    if (!resume) return "Unknown Candidate";
    return (resume.candidate && resume.candidate.name) || resume.candidateName || resume.fileName || "Unknown Candidate";
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6 pb-12">
        <div className="max-w-6xl mx-auto bg-white p-8 rounded-xl shadow">
          <h2 className="text-2xl font-bold text-blue-700 mb-4 text-center">Shortlisted Candidates (Dedicated Page)</h2>

          <div className="flex items-center justify-center gap-4 mb-6">
            <label className="font-medium">Job:</label>
            <select value={jobId} onChange={(e) => setJobId(e.target.value)} className="border rounded px-3 py-2">
              <option value="">-- Select Job --</option>
              {jobs.map((j) => (
                <option key={j._id} value={j._id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="text-center py-12">Loading shortlisted candidates...</div>
          ) : items.length === 0 ? (
            <div className="text-center text-gray-600 py-12">
              {jobId ? "No shortlisted candidates yet." : "Please select a job to load shortlisted profiles."}
            </div>
          ) : (
            <>
              <div className="mb-4 text-right">
                <button
                  onClick={compareTwo}
                  className={`px-4 py-2 rounded ${selected.length === 2 ? "bg-indigo-600 text-white" : "bg-gray-200 text-gray-700 cursor-not-allowed"}`}
                  disabled={selected.length !== 2}
                >
                  Compare ({selected.length}/2)
                </button>
              </div>

              <div className="grid gap-4">
                {items.map((it, idx) => {
                  const resume = it.resume || {};
                  const keyId = it._id || (resume && resume._id) || `item-${idx}`;
                  const isSelected = !!selected.find((s) => s._id === keyId);
                  return (
                    <div key={keyId} className="border rounded p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <div className="text-lg font-semibold">{displayName(resume)}</div>
                        <div className="text-sm text-gray-600">Score: {Math.round((it.score ?? 0) * 10) / 10}%</div>
                        <div className="text-sm mt-2"><strong>Skills:</strong> {(resume.skills || []).join(", ") || "—"}</div>
                        <div className="text-sm mt-1"><strong>Projects:</strong> {(resume.projects || []).slice(0,3).join(" — ") || "—"}</div>
                      </div>

                      <div className="flex items-center gap-3 mt-4 sm:mt-0">
                        <label className="flex items-center gap-2">
                          <input type="checkbox" checked={isSelected} onChange={() => toggleSelect({ _id: keyId, ...it })} />
                          <span className="text-sm">Select</span>
                        </label>

                        <button onClick={() => openResume(resume.filePath)} className="px-3 py-2 bg-blue-600 text-white rounded">Open Resume</button>

                        <button onClick={() => sendEmail(resume.candidate?.email || "", displayName(resume))} className="px-3 py-2 bg-green-600 text-white rounded">Send Email</button>

                        <button onClick={() => handleRemove(resume._id || keyId)} className="px-3 py-2 bg-red-500 text-white rounded">Remove</button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* comparison panel */}
              {selected.length === 2 && (
                <div className="mt-6 border rounded p-4 bg-gray-50">
                  <h4 className="font-semibold mb-3">Comparison</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {selected.map((s) => {
                      const r = s.resume || s;
                      return (
                        <div key={s._id} className="border rounded p-3">
                          <div className="font-bold">{displayName(r)}</div>
                          <div className="text-sm mt-2"><strong>Score:</strong> {s.score ?? 0}%</div>
                          <div className="text-sm mt-2"><strong>Skills:</strong> {(r.skills || []).join(", ") || "—"}</div>
                          <div className="text-sm mt-2"><strong>Projects:</strong> {(r.projects || []).slice(0,5).join(" — ") || "—"}</div>
                          <div className="text-sm mt-2"><strong>Experience:</strong> {r.experienceYears ?? "—"}</div>
                          <div className="mt-3">
                            <button onClick={() => openResume(r.filePath)} className="px-3 py-2 bg-blue-600 text-white rounded">Open Resume</button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
      <Footer />
    </>
  );
};

export default ShortlistedPage;
