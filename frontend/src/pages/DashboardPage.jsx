// src/pages/DashboardPage.jsx
import React, { useEffect, useState, useRef } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";
import Toast from "../components/Toast";

const POLL_MS = 30_000;
const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

const DashboardPage = () => {
  const [jobsCount, setJobsCount] = useState(null);
  const [resumesCount, setResumesCount] = useState(null);
  const [shortlistedCount, setShortlistedCount] = useState(null);
  const [upcomingInterviews, setUpcomingInterviews] = useState([]);
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);

  // toast is an object { text, type } or null
  const [toast, setToast] = useState(null);
  const pollRef = useRef(null);

  useEffect(() => {
    fetchSummary();
    pollRef.current = setInterval(fetchSummary, POLL_MS);

    // Listen for immediate interview creations from ComparePage
    const handler = (e) => {
      const iv = e?.detail;
      if (!iv) return;
      const interview = {
        ...iv,
        interviewDate: iv.interviewDate || iv.createdAt || new Date().toISOString(),
      };

      setUpcomingInterviews((prev) => {
        const exists = (prev || []).some(
          (p) =>
            (p._id && iv._id && String(p._id) === String(iv._id)) ||
            (p.candidateEmail === iv.candidateEmail && p.interviewDate === iv.interviewDate)
        );
        if (exists) return prev;
        const next = [interview, ...(prev || [])];
        return next.slice(0, 6);
      });

      setRecentActivity((prev) => {
        const text = `Interview scheduled: ${iv.candidateName || iv.candidateEmail}`;
        const meta = iv.interviewDate || new Date().toISOString();
        const next = [{ type: "interview", text, meta }, ...(prev || [])];
        return next.slice(0, 8);
      });

      showToast("Interview scheduled and saved", "success");
    };

    window.addEventListener("interview:created", handler);

    return () => {
      clearInterval(pollRef.current);
      window.removeEventListener("interview:created", handler);
    };
    // eslint-disable-next-line
  }, []);

  const showToast = (txt, type = "info") => {
    setToast({ text: txt, type });
    setTimeout(() => setToast(null), 3000);
  };

  async function fetchSummary() {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/dashboard/summary?days=7`);
      if (!res.ok) {
        showToast("Failed to load dashboard summary", "error");
        setLoading(false);
        return;
      }
      const data = await res.json().catch(() => null);
      if (!data) {
        showToast("Invalid dashboard response", "error");
        setLoading(false);
        return;
      }
      setJobsCount(data.jobsCount ?? 0);
      setResumesCount(data.resumesCount ?? 0);
      setShortlistedCount(data.shortlistsCount ?? data.shortlistsCount ?? 0);
      setUpcomingInterviews(
        Array.isArray(data.upcomingInterviews) ? data.upcomingInterviews.slice(0, 6) : []
      );
      setRecentActivity(Array.isArray(data.recentActivity) ? data.recentActivity.slice(0, 8) : []);
    } catch (err) {
      console.error("fetchSummary error:", err);
      showToast("Failed to refresh dashboard (check server).", "error");
    } finally {
      setLoading(false);
    }
  }

  // DELETE interview by id (button on each card)
  const deleteInterview = async (interviewId) => {
    if (!interviewId) {
      showToast("Cannot delete interview (missing id).", "error");
      return;
    }
    if (!window.confirm("Are you sure you want to cancel this interview? This will notify the system and remove it from upcoming interviews.")) return;

    try {
      const res = await fetch(`${API_BASE}/api/interviews/${encodeURIComponent(interviewId)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const body = await res.json().catch(() => null);
        console.error("deleteInterview failed:", body);
        showToast("Failed to cancel interview. Check server.", "error");
        return;
      }

      // remove locally
      setUpcomingInterviews((prev) => (prev || []).filter((iv) => String(iv._id) !== String(interviewId)));

      // append recent activity
      setRecentActivity((prev) => {
        const text = `Interview canceled (id: ${interviewId})`;
        const meta = new Date().toISOString();
        const next = [{ type: "interview_cancel", text, meta }, ...(prev || [])];
        return next.slice(0, 8);
      });

      showToast("Interview canceled", "success");
    } catch (err) {
      console.error("deleteInterview error:", err);
      showToast("Failed to cancel interview. Check server.", "error");
    }
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl sm:text-3xl font-bold text-blue-700 text-center mb-8">
            Welcome to Your Dashboard
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
            <StatCard title="Jobs Posted" value={loading ? "…" : (jobsCount != null ? jobsCount : "—")} />
            <StatCard title="Resumes Uploaded" value={loading ? "…" : (resumesCount != null ? resumesCount : "—")} />
            <StatCard title="Shortlisted Candidates" value={loading ? "…" : (shortlistedCount != null ? shortlistedCount : "—")} />
          </div>

          <div className="text-center mb-8">
            <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <Link to="/job-posting"><button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold px-6 py-2 rounded-xl shadow w-full sm:w-auto">Post Job</button></Link>
              <Link to="/resume-upload"><button className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2 rounded-xl shadow w-full sm:w-auto">Upload Resumes</button></Link>
              <Link to="/matching"><button className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold px-6 py-2 rounded-xl shadow w-full sm:w-auto">View Matching</button></Link>
              <Link to="/settings"><button className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold px-6 py-2 rounded-xl shadow w-full sm:w-auto">Settings</button></Link>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white p-6 rounded-xl shadow">
              <h3 className="text-lg font-semibold mb-3">Upcoming Interviews (next 7 days)</h3>
              {upcomingInterviews.length === 0 ? (
                <div className="text-sm text-gray-500">No interviews scheduled in the next 7 days.</div>
              ) : (
                <div className="space-y-3">
                  {upcomingInterviews.map((iv) => (
                    <div key={iv._id || (iv.candidateEmail + iv.interviewDate)} className="p-3 border rounded-md relative">
                      {iv._id && (
                        <button
                          onClick={() => deleteInterview(iv._id)}
                          title="Cancel interview"
                          className="absolute right-2 top-2 text-xs bg-red-100 hover:bg-red-200 text-red-700 rounded-full p-1"
                          aria-label={`Cancel interview ${iv.candidateName || iv.candidateEmail}`}
                        >
                          ✕
                        </button>
                      )}

                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-semibold">{iv.candidateName || iv.candidateEmail}</div>
                          <div className="text-sm text-gray-600">
                            <span className="font-medium">Applied role:</span> {iv.appliedRole || iv.jobTitle || "Not specified"}
                          </div>
                        </div>
                        <div className="text-sm text-gray-700">{iv.interviewDate ? new Date(iv.interviewDate).toLocaleString() : "—"}</div>
                      </div>
                      {iv.meetLink && <div className="mt-2 text-sm"><a href={iv.meetLink} target="_blank" rel="noreferrer" className="text-blue-600">{iv.meetLink}</a></div>}
                      {iv.notes && <div className="mt-2 text-xs text-gray-500">Notes: {iv.notes}</div>}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white p-6 rounded-xl shadow">
              <h3 className="text-lg font-semibold mb-3">Recent Activity</h3>
              {recentActivity.length === 0 ? (
                <div className="text-sm text-gray-500">No recent activity.</div>
              ) : (
                <ul className="space-y-3">
                  {recentActivity.map((r, idx) => (
                    <li key={idx} className="flex justify-between items-start">
                      <div>
                        <div className="text-sm text-gray-800">{r.text}</div>
                        {r.meta && <div className="text-xs text-gray-500">{new Date(r.meta).toLocaleString()}</div>}
                      </div>
                      <div className="text-xs text-gray-400">{r.type}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="mt-8 max-w-3xl mx-auto text-center text-sm text-gray-500">
            Data refreshes every 30 seconds.
          </div>
        </div>
      </div>

      <Footer />
      {/* Pass primitive values to Toast to avoid rendering objects */}
      <Toast message={toast ? toast.text : null} type={toast ? toast.type : undefined} />
    </>
  );
};

const StatCard = ({ title, value }) => (
  <div className="bg-white p-6 rounded-xl shadow text-center">
    <h4 className="text-md font-medium text-gray-600 mb-2">{title}</h4>
    <p className="text-2xl font-bold text-blue-600">{value}</p>
  </div>
);

export default DashboardPage;
