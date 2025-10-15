import React, { useEffect, useState } from "react";
import { useParams, useLocation, useNavigate, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const MAX_SELECT = 5;

const CandidateProfilePage = () => {
  const { id: routeId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const compareListFromState = location.state?.compareList || null;
  const candidateIdFromState = location.state?.candidateId || null;

  const [compareList, setCompareList] = useState([]);
  const [checkedMap, setCheckedMap] = useState({});
  const [candidate, setCandidate] = useState(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [jobTitle, setJobTitle] = useState("");

  // Load job title for context
  useEffect(() => {
    const selectedJobId = localStorage.getItem("selectedJobId");
    if (!selectedJobId) return;
    (async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/jobs/${encodeURIComponent(selectedJobId)}`);
        if (!res.ok) return;
        const data = await res.json().catch(() => null);
        if (!data) return;
        setJobTitle(data.title || (data.job && data.job.title) || "");
      } catch {
        /* ignore */
      }
    })();
  }, []);

  useEffect(() => {
    if (Array.isArray(compareListFromState) && compareListFromState.length > 0) {
      const normalized = compareListFromState.map((c, i) => ({
        _id: c._id || c.resumeId || `cand_${i}_${Math.random().toString(36).slice(2, 8)}`,
        resumeId: c.resumeId || null,
        candidateName: c.candidateName || c.name || "Unknown Candidate",
        email: c.email || "",
        filePath: c.filePath || "",
        score: Number(c.score || 0),
        skills: Array.isArray(c.skills) ? c.skills : (c.skills ? [c.skills] : []),
        projects: Array.isArray(c.projects) ? c.projects : (c.projects ? [c.projects] : []),
        ...c,
      }));
      setCompareList(normalized);
      const map = {};
      normalized.forEach((n) => { map[n._id] = false; });
      setCheckedMap(map);
      setCandidate(null);
      return;
    }

    const stored = localStorage.getItem("compareList");
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCompareList(parsed);
          const map = {};
          parsed.forEach((n) => { map[n._id || n.resumeId || `${n.candidateName}`] = false; });
          setCheckedMap(map);
          setCandidate(null);
          return;
        }
      } catch {}
    }

    const effectiveId = routeId || candidateIdFromState;
    if (!effectiveId) {
      setMessage("❌ No candidate selected. Open a candidate from Matching or Candidates page.");
      setCandidate(null);
      setCompareList([]);
      return;
    }

    const fetchCandidate = async () => {
      setLoading(true);
      try {
        const res = await fetch(`http://localhost:5000/api/candidates/${encodeURIComponent(effectiveId)}`);
        const data = await res.json();
        if (!res.ok) {
          setMessage(data.message || "Failed to load candidate");
          setCandidate(null);
        } else {
          setCandidate(data?.candidate || data);
          setCompareList([]);
        }
      } catch (err) {
        console.error("Error fetching candidate:", err);
        setMessage("Failed to load candidate profile. Check backend.");
        setCandidate(null);
      } finally {
        setLoading(false);
      }
    };

    fetchCandidate();
  }, [routeId, candidateIdFromState, compareListFromState]);

  const buildResumeUrl = (filePath) =>
    filePath ? (filePath.startsWith("http") ? filePath : `http://localhost:5000/${filePath.replace(/^\/+/, "")}`) : null;

  const toggleCompare = (item) => {
    const id = item._id;
    const existing = compareList.find((c) => c._id === id);
    let updated;
    if (existing) {
      updated = compareList.filter((c) => c._id !== id);
    } else {
      updated = [...compareList, item];
    }
    setCompareList(updated);
    localStorage.setItem("compareList", JSON.stringify(updated));
    setCheckedMap((prev) => {
      const copy = { ...prev };
      if (!existing) copy[id] = false;
      else delete copy[id];
      return copy;
    });
  };

  const openResume = (filePath) => {
    const url = buildResumeUrl(filePath);
    if (!url) return alert("No resume available");
    window.open(url, "_blank");
  };

  const onCheckboxToggle = (id) => {
    setCheckedMap((prev) => {
      const currentlyChecked = Object.values(prev).filter(Boolean).length;
      const isChecked = !!prev[id];
      if (!isChecked && currentlyChecked >= MAX_SELECT) {
        alert(`You can select up to ${MAX_SELECT} candidates only.`);
        return prev;
      }
      return { ...prev, [id]: !isChecked };
    });
  };

  const proceedWithSelected = () => {
    const selectedIds = Object.entries(checkedMap).filter(([, v]) => v).map(([k]) => k);
    if (selectedIds.length === 0) {
      alert("Please check at least one candidate to proceed.");
      return;
    }
    const selectedCandidates = compareList.filter((c) => selectedIds.includes(c._id || c.resumeId || `${c.candidateName}`));
    navigate("/compare", { state: { compareList: selectedCandidates } });
  };

  if (Array.isArray(compareList) && compareList.length > 0) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen px-6 py-20 bg-white text-gray-800">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl font-bold text-blue-600 mb-2">Compare Candidates</h1>
            {jobTitle && <p className="text-sm text-gray-600 mb-2">Shortlisted from: <strong>{jobTitle}</strong></p>}
            <p className="text-gray-600 mb-6">Selected candidates ({compareList.length}) — check up to {MAX_SELECT} candidates then click Proceed</p>

            <div className="grid grid-cols-1 gap-6">
              {compareList.map((c, idx) => {
                const id = c._id || c.resumeId || `${c.candidateName}-${idx}`;
                const isChecked = !!checkedMap[id];
                return (
                  <div
                    key={id}
                    className="bg-white p-6 rounded-xl shadow-md flex flex-col md:flex-row md:items-center md:justify-between gap-4"
                  >
                    <div>
                      <h2 className="text-xl font-semibold mb-1">
                        {c.candidateName || c.name || "Unknown Candidate"}
                      </h2>
                      <p className="text-sm text-gray-500 mb-1">
                        Email: {c.email || "—"}
                      </p>
                      <p className="text-sm text-gray-500 mb-2">
                        Score: {Number(c.score || 0).toFixed(1)}%
                      </p>
                      <p className="text-gray-600 mb-2">
                        <strong>Skills:</strong>{" "}
                        {Array.isArray(c.skills) ? c.skills.join(", ") : "—"}
                      </p>
                      <p className="text-gray-600 mb-2">
                        <strong>Projects:</strong>{" "}
                        {Array.isArray(c.projects)
                          ? c.projects.join(" — ")
                          : "—"}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => onCheckboxToggle(id)}
                          className="h-4 w-4"
                        />
                        <span className="text-sm">Select</span>
                      </label>

                      <button
                        onClick={() => openResume(c.filePath)}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md"
                      >
                        Open Resume
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="text-center mt-8 flex flex-col md:flex-row justify-center gap-4">
              <button
                onClick={proceedWithSelected}
                className="bg-indigo-600 text-white px-6 py-3 rounded-xl shadow-lg"
              >
                Proceed with selected
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem("compareList");
                  setCompareList([]);
                  setCheckedMap({});
                  navigate("/matching");
                }}
                className="bg-gray-100 px-6 py-3 rounded-xl"
              >
                Done
              </button>
            </div>
          </div>
        </div>
        <Footer />
      </>
    );
  }

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen pt-28 px-6 text-center">
          <h2 className="text-2xl font-semibold text-gray-600 mt-20">
            Loading candidate...
          </h2>
        </div>
        <Footer />
      </>
    );
  }

  if (message && !candidate) {
    return (
      <>
        <Navbar />
        <div className="min-h-screen pt-28 px-6 text-center">
          <h2 className="text-2xl font-semibold text-red-600 mt-20">{message}</h2>
          <Link
            to="/matching"
            className="px-4 py-2 bg-blue-600 text-white rounded-md mt-6 inline-block"
          >
            Go to Matching
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen pt-28 px-6 text-center">
        <h2 className="text-2xl font-semibold text-gray-600 mt-20">
          Candidate not found.
        </h2>
        <Link
          to="/matching"
          className="px-4 py-2 bg-blue-600 text-white rounded-md mt-6 inline-block"
        >
          Go to Matching
        </Link>
      </div>
      <Footer />
    </>
  );
};

export default CandidateProfilePage;
