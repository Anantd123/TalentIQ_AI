// src/pages/MatchingPage.jsx
import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useNavigate, useSearchParams, useLocation } from "react-router-dom";

/**
 * MatchingPage - robust frontend that displays all returned shortlisted candidates.
 * Added: single "Refresh" button which clears all shortlists AND deletes all resumes from DB.
 * - Conservative: asks for confirmation, does best-effort deletion, and logs results.
 * - No UI layout changes other than adding the button near Compare.
 * NOTE: changed grid to single-column so candidates appear sequentially (one per row).
 */

const safeString = (v) => (v === undefined || v === null ? "" : String(v));
const normalizeCandidateName = (n) => {
  if (!n) return "Unknown Candidate";
  const s = String(n).trim();
  return s.replace(/^candidateName:\s*/i, "").trim() || "Unknown Candidate";
};

function toPlain(obj) {
  if (!obj) return {};
  if (obj._doc && typeof obj._doc === "object") return obj._doc;
  return obj;
}

const normalizeItem = (it, idx = 0) => {
  const obj = toPlain(it) || {};

  const source = {
    resumeId: obj.resumeId || undefined,
    candidateName: obj.candidateName || undefined,
    email: obj.email || undefined,
    filePath: obj.filePath || undefined,
    score: obj.score !== undefined ? obj.score : (obj.matchScore !== undefined ? obj.matchScore : 0),
    skills: Array.isArray(obj.skills) ? obj.skills : undefined,
    projects: Array.isArray(obj.projects) ? obj.projects : undefined,
    resume: obj.resume || undefined,
    raw: it,
  };

  if (source.resume && typeof source.resume === "object") {
    const r = toPlain(source.resume);
    source.resumeId = source.resumeId || (r._id || r.id) || undefined;
    source.candidateName = source.candidateName || r.candidateName || (r.candidate && r.candidate.name) || r.name || undefined;
    source.email = source.email || r.email || (r.candidate && r.candidate.email) || undefined;
    source.filePath = source.filePath || r.filePath || undefined;
    source.skills = source.skills || (Array.isArray(r.skills) ? r.skills : undefined);
    source.projects = source.projects || (Array.isArray(r.projects) ? r.projects : undefined);
  }

  let resumeId = source.resumeId ? safeString(source.resumeId) : undefined;
  if (!resumeId && obj._id) resumeId = safeString(obj._id);

  const candidateName = normalizeCandidateName(source.candidateName || "");
  const email = (source.email && String(source.email).trim()) || "";
  const filePath = source.filePath || "";
  const score = Number(source.score || 0);
  const skills = Array.isArray(source.skills) ? source.skills : [];
  const projects = Array.isArray(source.projects) ? source.projects : [];

  const uniqueKey = `${resumeId || "noResumeId"}__${idx}__${Math.random().toString(36).slice(2, 9)}`;

  return {
    _uiKey: uniqueKey,
    resumeId: resumeId || undefined,
    candidateName,
    email,
    filePath,
    score,
    skills,
    projects,
    raw: it,
  };
};

const compositeKeyFor = (item) => {
  const rid = item.resumeId ? String(item.resumeId) : "NO_RESUME_ID";
  const fp = item.filePath ? String(item.filePath) : "NO_FILE";
  const name = item.candidateName ? String(item.candidateName) : "NO_NAME";
  return `${rid}|${fp}|${name}`;
};

const MatchingPage = () => {
  const [shortlisted, setShortlisted] = useState([]);
  const [jobTitle, setJobTitle] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();

  const jobIdFromQuery = searchParams.get("jobId");
  const jobId = jobIdFromQuery || localStorage.getItem("selectedJobId");

  useEffect(() => {
    if (!jobId) {
      setMessage(
        "❌ No job selected for matching. Please select a job before running shortlisting."
      );
      setShortlisted([]);
      return;
    }
    fetchShortlist();
    fetchJobTitle();
    // eslint-disable-next-line
  }, [jobId, location.key]);

  const fetchJobTitle = async () => {
    try {
      if (!jobId) return;
      const res = await fetch(
        `http://localhost:5000/api/jobs/${encodeURIComponent(jobId)}`
      );
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      if (!data) return;
      setJobTitle(data.title || (data.job && data.job.title) || "");
    } catch (err) {
      // silent
    }
  };

  const fetchShortlist = async () => {
    setLoading(true);
    setMessage("");
    try {
      const jid = jobId || localStorage.getItem("selectedJobId");
      if (!jid) {
        setMessage(
          "❌ No job selected for matching. Please select a job before running shortlisting."
        );
        setShortlisted([]);
        setLoading(false);
        return;
      }

      // sources: navigation state -> localStorage -> persisted GET
      const navShortlisted = Array.isArray(location.state?.shortlisted) ? location.state.shortlisted : null;

      let storageShortlisted = null;
      try {
        const raw = localStorage.getItem("lastRunShortlist");
        storageShortlisted = raw ? JSON.parse(raw) : null;
      } catch (e) {
        storageShortlisted = null;
      }

      let persisted = null;
      try {
        const res = await fetch(`http://localhost:5000/api/match/${encodeURIComponent(jid)}`);
        persisted = await res.json().catch(() => null);
      } catch (e) {
        persisted = null;
      }

      let persistedArr = [];
      if (persisted) {
        if (Array.isArray(persisted.shortlisted)) persistedArr = persisted.shortlisted;
        else if (Array.isArray(persisted)) persistedArr = persisted;
        else if (persisted.shortlist && Array.isArray(persisted.shortlist.items)) persistedArr = persisted.shortlist.items;
        else persistedArr = [];
      }

      const merged = [];
      const seen = new Set();

      const pushArray = (arr) => {
        if (!Array.isArray(arr)) return;
        arr.forEach((rawItem, idx) => {
          const norm = normalizeItem(rawItem, idx);
          const key = compositeKeyFor(norm);
          if (!seen.has(key)) {
            seen.add(key);
            merged.push(norm);
          } else {
            const existingIndex = merged.findIndex(m => compositeKeyFor(m) === key);
            if (existingIndex >= 0) {
              if ((norm.score || 0) > (merged[existingIndex].score || 0)) {
                merged[existingIndex] = norm;
              }
            }
          }
        });
      };

      if (navShortlisted) pushArray(navShortlisted);
      if (storageShortlisted) pushArray(storageShortlisted);
      pushArray(persistedArr);

      merged.sort((a, b) => (Number(b.score || 0) - Number(a.score || 0)));

      console.debug("MatchingPage: merged shortlisted length:", merged.length);
      merged.forEach((m, i) => console.debug(`[merged][${i}]`, m.resumeId, m.candidateName, m.score));

      setShortlisted(merged);
      if (merged.length === 0) setMessage("No shortlisted candidates yet.");
      else setMessage("");
    } catch (err) {
      console.error("Shortlist fetch error:", err);
      setMessage("Failed to fetch shortlist. Check server.");
      setShortlisted([]);
    } finally {
      setLoading(false);
    }
  };

  const openResume = (filePath) => {
    if (!filePath) return alert("No resume file available.");
    const url = filePath.startsWith("http")
      ? filePath
      : `http://localhost:5000/${filePath.replace(/^\/+/, "")}`;
    window.open(url, "_blank");
  };

  const removeCandidate = async (resumeId) => {
    if (!jobId) return alert("No job selected");
    if (!window.confirm("Remove this candidate from shortlist?")) return;
    try {
      const res = await fetch(
        `http://localhost:5000/api/match/${encodeURIComponent(jobId)}/${encodeURIComponent(resumeId)}`,
        { method: "DELETE" }
      );
      try { await res.json(); } catch (e) { /* ignore */ }
      if (!res.ok) {
        alert("Remove failed");
        return;
      }
      await fetchShortlist();
    } catch (err) {
      console.error("Remove error:", err);
      alert("Remove failed. Check server.");
    }
  };

  // NEW: Refresh button handler — clears all shortlist docs and deletes all resumes.
  const refreshAndDeleteAll = async () => {
    const ok = window.confirm(
      "⚠️ This will DELETE ALL shortlists and ALL resumes from the database and clear local cache.\n\nAre you sure you want to proceed?"
    );
    if (!ok) return;

    setLoading(true);
    setMessage("Clearing shortlists and deleting all resumes — please wait...");

    const log = { shortlistsAttempted: 0, shortlistsDeleted: 0, resumesAttempted: 0, resumesDeleted: 0, errors: [] };

    try {
      // 1) Fetch all shortlists
      let allShortlists = [];
      try {
        const res = await fetch("http://localhost:5000/api/match");
        const data = await res.json().catch(() => null);
        if (data && Array.isArray(data.shortlisted)) allShortlists = data.shortlisted;
        else if (Array.isArray(data)) allShortlists = data;
      } catch (e) {
        console.warn("Could not fetch shortlists:", e);
        log.errors.push(`fetchShortlists:${e.message || e}`);
      }

      // Delete each shortlist entry (best-effort)
      const shortlistDeletes = (allShortlists || []).map((it) => {
        const job = it.jobId || it.job || (it.jobId && String(it.jobId)) || undefined;
        const resumeId = it.resumeId || (it.resume && (it.resume._id || it.resume.id)) || undefined;
        if (!job || !resumeId) {
          return Promise.resolve({ ok: false, reason: "missing job/resume id", job, resumeId });
        }
        log.shortlistsAttempted++;
        const url = `http://localhost:5000/api/match/${encodeURIComponent(String(job))}/${encodeURIComponent(String(resumeId))}`;
        return fetch(url, { method: "DELETE" })
          .then(async (r) => {
            const body = await r.json().catch(() => null);
            if (r.ok) { log.shortlistsDeleted++; return { ok: true, body }; }
            // try alternate endpoint (older route) as fallback
            try {
              const alt = `http://localhost:5000/api/match/${encodeURIComponent(String(job))}/item/${encodeURIComponent(String(resumeId))}`;
              const r2 = await fetch(alt, { method: "DELETE" });
              const b2 = await r2.json().catch(() => null);
              if (r2.ok) { log.shortlistsDeleted++; return { ok: true, body: b2 }; }
              return { ok: false, status: r.status || r2.status, body: body || b2 };
            } catch (e2) {
              log.errors.push(`deleteShortlistFallback:${e2.message || e2}`);
              return { ok: false, error: e2.message || e2 };
            }
          })
          .catch((err) => {
            log.errors.push(`deleteShortlist:${err.message || err}`);
            return { ok: false, error: err.message || err };
          });
      });

      await Promise.allSettled(shortlistDeletes);

      // 2) Fetch all resumes
      let allResumes = [];
      try {
        const res = await fetch("http://localhost:5000/api/resumes");
        const data = await res.json().catch(() => null);
        if (data && Array.isArray(data.resumes)) allResumes = data.resumes;
        else if (Array.isArray(data)) allResumes = data;
      } catch (e) {
        console.warn("Could not fetch resumes:", e);
        log.errors.push(`fetchResumes:${e.message || e}`);
      }

      // Delete each resume (best-effort)
      const resumeDeletes = (allResumes || []).map((r) => {
        const id = r._id || r.id;
        if (!id) {
          return Promise.resolve({ ok: false, reason: "missing id", id });
        }
        log.resumesAttempted++;
        const url = `http://localhost:5000/api/resumes/${encodeURIComponent(String(id))}`;
        return fetch(url, { method: "DELETE" })
          .then(async (resDel) => {
            const b = await resDel.json().catch(() => null);
            if (resDel.ok) { log.resumesDeleted++; return { ok: true, body: b }; }
            return { ok: false, status: resDel.status, body: b };
          })
          .catch((err) => {
            log.errors.push(`deleteResume:${err.message || err}`);
            return { ok: false, error: err.message || err };
          });
      });

      await Promise.allSettled(resumeDeletes);

      // 3) Clear localStorage keys we use
      try {
        localStorage.removeItem("lastRunShortlist");
        localStorage.removeItem("selectedJobId");
        localStorage.removeItem("compareList");
      } catch (e) {
        console.warn("localStorage clear failed:", e);
      }

      // update UI
      setShortlisted([]);
      setMessage(`Cleared shortlists (${log.shortlistsDeleted}/${log.shortlistsAttempted}) and deleted resumes (${log.resumesDeleted}/${log.resumesAttempted}).`);
      console.debug("Refresh log:", log);
    } catch (err) {
      console.error("refreshAndDeleteAll error:", err);
      setMessage("Failed to clear all data. Check server logs.");
    } finally {
      setLoading(false);
      // attempt to re-fetch persisted state (should be empty)
      setTimeout(() => fetchShortlist(), 400);
    }
  };

  // UPDATED: only include candidates whose score is NOT equal to 0 in compare list
  const handleCompare = () => {
    if (!shortlisted || shortlisted.length === 0) {
      alert("No shortlisted candidates to compare.");
      return;
    }

    const filtered = shortlisted.filter((c) => Number(c.score || 0) !== 0);

    if (!filtered || filtered.length === 0) {
      alert("No shortlisted candidates with non-zero score to compare.");
      return;
    }

    const toSave = filtered.map((c) => ({
      _id: c.resumeId || c._uiKey,
      resumeId: c.resumeId,
      candidateName: c.candidateName,
      email: c.email,
      filePath: c.filePath,
      score: c.score,
      skills: c.skills,
      projects: c.projects,
    }));

    localStorage.setItem("compareList", JSON.stringify(toSave));
    navigate("/candidate-profile", { state: { compareList: toSave } });
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-3xl font-bold text-blue-700 mb-4 text-center">
            Shortlisted Candidates
          </h2>
          <p className="text-center text-gray-600 mb-2">
            {jobTitle ? `Job: ${jobTitle}` : "Job: (unknown)"}{" "}
            {loading && <span>• Loading…</span>}
          </p>

          {shortlisted.length > 0 && (
            <div className="flex justify-center gap-3 mb-4">
              <button
                onClick={handleCompare}
                className="px-4 py-2 bg-indigo-600 text-white rounded"
              >
                Compare
              </button>

              {/* NEW Refresh button */}
              <button
                onClick={refreshAndDeleteAll}
                className="px-4 py-2 bg-red-600 text-white rounded"
                title="Deletes all shortlists & all resumes from the DB (destructive)"
              >
                Refresh (Clear all)
              </button>
            </div>
          )}

          {message && (
            <div className="text-center text-sm text-gray-600 mb-6">{message}</div>
          )}

          <div className="text-center text-sm text-gray-500 mb-6">
            Showing {shortlisted.length} candidate{shortlisted.length === 1 ? "" : "s"}
          </div>

          {/* Single-column grid: changed to always show one column so candidates are sequential */}
          <div className="grid grid-cols-1 gap-6 mb-6">
            {shortlisted.length === 0 && !loading && (
              <div className="col-span-full text-center text-gray-500 py-10">
                No shortlisted candidates to display.
              </div>
            )}

            {shortlisted.map((item) => (
              <div key={item._uiKey} className="bg-white p-6 rounded-xl shadow-md">
                <h3 className="text-xl font-semibold text-gray-800 mb-1">
                  {item.candidateName}
                </h3>
                {item.email && (
                  <div className="text-sm text-gray-500 mb-1">Email: {item.email}</div>
                )}
                <p className="text-sm text-gray-500 mb-2">
                  Score: {Number(item.score || 0).toFixed(1)}%
                </p>
                <p className="text-gray-600 mb-2">
                  <strong>Skills:</strong>{" "}
                  {item.skills && item.skills.length ? item.skills.join(", ") : "—"}
                </p>
                <p className="text-gray-600 mb-4">
                  <strong>Projects:</strong>{" "}
                  {item.projects && item.projects.length ? item.projects.join(" — ") : "—"}
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => openResume(item.filePath)}
                    className="bg-blue-600 text-white px-4 py-2 rounded-md"
                  >
                    Open Resume
                  </button>
                  <button
                    onClick={() => removeCandidate(item.resumeId || item._uiKey)}
                    className="bg-red-500 text-white px-4 py-2 rounded-md"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default MatchingPage;
