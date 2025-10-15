// src/pages/ComparePage.jsx
import React, { useEffect, useState, useRef } from "react";
import { useLocation, Link } from "react-router-dom";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";

const ComparePage = () => {
  const location = useLocation();

  const [compareList, setCompareList] = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [jobTitlesById, setJobTitlesById] = useState({});
  const [commonJobTitle, setCommonJobTitle] = useState(null);
  const [sending, setSending] = useState(false);

  // Toast state
  const [toast, setToast] = useState({ visible: false, text: "", type: "info" });
  const toastTimerRef = useRef(null);

  useEffect(() => {
    const fromState = Array.isArray(location.state?.compareList)
      ? location.state.compareList
      : null;

    if (fromState && fromState.length > 0) {
      setCompareList(fromState);
      return;
    }

    try {
      const raw = localStorage.getItem("compareList");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setCompareList(parsed);
          return;
        }
      }
    } catch (e) {
      console.warn("Could not parse compareList from localStorage", e);
    }
  }, [location.state]);

  useEffect(() => {
    if (!Array.isArray(compareList) || compareList.length === 0) return;
    const jobTitles = new Set();
    compareList.forEach((c) => {
      const explicit = c.jobTitle || c.jobName || c.title;
      const jid = c.jobId || c.job;
      const fetched = jid ? jobTitlesById[String(jid)] : undefined;
      const title = explicit || fetched;
      if (title) jobTitles.add(title);
    });
    if (jobTitles.size === 1) {
      setCommonJobTitle(Array.from(jobTitles)[0]);
    } else {
      setCommonJobTitle(null);
    }
  }, [compareList, jobTitlesById]);

  const buildResumeUrl = (filePath) =>
    filePath ? (filePath.startsWith("http") ? filePath : `${API_BASE}/${filePath.replace(/^\/+/, "")}`) : null;

  const openResume = (filePath) => {
    const url = buildResumeUrl(filePath);
    if (!url) return alert("No resume available");
    window.open(url, "_blank");
  };

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const randomInt = (min, max) =>
    Math.floor(Math.random() * (max - min + 1)) + min;

  const randomFutureDateWithinDays = (days = 7) => {
    const now = new Date();
    const addDays = randomInt(1, days);
    const hour = randomInt(9, 17);
    const minute = [0, 15, 30, 45][randomInt(0, 3)];
    const d = new Date(now.getTime());
    d.setDate(now.getDate() + addDays);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  const formatFriendly = (d) =>
    d.toLocaleString(undefined, {
      weekday: "short",
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });

  const makeMeetLink = () => {
    const part = (len) =>
      Array.from({ length: len })
        .map(() => "abcdefghijklmnopqrstuvwxyz0123456789"[randomInt(0, 35)])
        .join("");
    return `https://meet.google.com/${part(3)}-${part(4)}-${part(3)}`;
  };

  const buildEmailDraft = (candidateName, jobTitleForEmail, interviewDate, meetLink) => {
    const para1 = `Dear ${candidateName},\n\nThank you for applying to the ${jobTitleForEmail}. We reviewed your profile and were impressed by your experience and the projects you have delivered. Your skills align well with what we are looking for.`;
    const para2 = `We would like to invite you for a short interview to discuss your background and fit for the role. Please join the interview on ${formatFriendly(interviewDate)} via the meeting link below.`;

    const textBody =
      `${para1}\n\n${para2}\n\nInterview details:\nDate & Time: ${formatFriendly(interviewDate)}\nMeeting link: ${meetLink}\n\nIf this time is not convenient, please reply with a few alternative slots.\n\nRegards,\nTalentIQ HR`;

    const htmlBody = `
      <p>Dear ${candidateName},</p>
      <p>Thank you for applying to the <strong>${jobTitleForEmail}</strong>. We reviewed your profile and were impressed by your experience and the projects you have delivered. Your skills align well with what we are looking for.</p>
      <p>We would like to invite you for a short interview to discuss your background and fit for the role. Please join the interview on <strong>${formatFriendly(interviewDate)}</strong> via the meeting link below.</p>
      <h4>Interview details</h4>
      <ul>
        <li><strong>Date & Time:</strong> ${formatFriendly(interviewDate)}</li>
        <li><strong>Meeting link:</strong> <a href="${meetLink}" target="_blank" rel="noopener noreferrer">${meetLink}</a></li>
      </ul>
      <p>If this time is not convenient, please reply with a few alternative slots.</p>
      <p>Regards,<br/>TalentIQ HR</p>
    `;

    return { textBody, htmlBody };
  };

  const showToast = (text, type = "info", duration = 3500) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast({ visible: true, text, type });
    toastTimerRef.current = setTimeout(() => {
      setToast({ visible: false, text: "", type: "info" });
      toastTimerRef.current = null;
    }, duration);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // SEND emails and persist interviews via backend.
  const sendEmail = async () => {
    if (selectedIds.size === 0) {
      showToast("Select at least one candidate to send email.", "warning");
      return;
    }

    const selected = compareList.filter((c, i) => {
      const id = c._id || c.resumeId || `${c.candidateName || "candidate"}-${i}`;
      return selectedIds.has(id);
    });

    if (selected.length === 0) {
      showToast("No candidates selected.", "warning");
      return;
    }

    if (!window.confirm(`Send personalized interview emails to ${selected.length} candidate(s)?`)) return;

    setSending(true);

    const results = [];
    for (const s of selected) {
      const email = (s.email || "").trim();
      if (!email) {
        results.push({ ok: false, email: null, reason: "No email address" });
        continue;
      }

      const interviewDate = randomFutureDateWithinDays(7);
      const meetLink = makeMeetLink();
      const jobTitleForEmail = commonJobTitle || s.jobTitle || s.jobName || "the applied role";
      const { textBody, htmlBody } = buildEmailDraft(s.candidateName || s.name || "Candidate", jobTitleForEmail, interviewDate, meetLink);
      const subject = `Interview Invitation — ${jobTitleForEmail}`;

      try {
        const res = await fetch(`${API_BASE}/api/email/send`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            recipients: [email],
            subject,
            body: textBody,
            htmlBody,
            interview: {
              candidateName: s.candidateName || s.name || "",
              candidateEmail: email,
              jobId: s.jobId || s.job || null,
              jobTitle: jobTitleForEmail || "",
              appliedRole: s.appliedRole || s.appliedRole || jobTitleForEmail || "",
              interviewDate: interviewDate.toISOString(),
              meetLink,
              notes: `Auto-created by HR from Compare page`,
            },
          }),
        });

        const data = await res.json().catch(() => null);

        if (!res.ok) {
          console.error("Email send failed for", email, data);
          results.push({ ok: false, email, status: res.status, data });
        } else {
          // On success, if backend returned persisted interview, dispatch event so dashboard updates immediately
          if (data && data.interviewSaved) {
            try {
              window.dispatchEvent(new CustomEvent("interview:created", { detail: data.interviewSaved }));
            } catch (e) {
              // ignore
            }
          }
          results.push({ ok: true, email, data });
        }
      } catch (err) {
        console.error("send error for", email, err);
        results.push({ ok: false, email, error: String(err) });
      }
    }

    setSending(false);

    const okCount = results.filter(r => r.ok).length;
    const failCount = results.length - okCount;

    if (okCount > 0) {
      showToast(`Emails sent: ${okCount}. Failed: ${failCount}.`, "success");
    } else {
      showToast(`Failed to send emails. Check server logs.`, "error");
    }

    // remove successfully-sent candidates from selection
    const newSelected = new Set(selectedIds);
    results.forEach(r => {
      if (r.ok && r.email) {
        const idx = compareList.findIndex((c) => (c.email || "").trim() === r.email);
        if (idx >= 0) {
          const id = compareList[idx]._id || compareList[idx].resumeId || `${compareList[idx].candidateName || "candidate"}-${idx}`;
          newSelected.delete(id);
        }
      }
    });
    setSelectedIds(newSelected);
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen px-6 py-20 bg-white text-gray-800">
        <div className="max-w-6xl mx-auto">
          <div className="mb-6 text-center">
            <h1 className="text-3xl font-bold text-blue-600">Compare Candidates</h1>

            {commonJobTitle && (
              <p className="text-lg text-gray-700 mt-1 font-medium">Job: {commonJobTitle}</p>
            )}

            <p className="text-sm text-gray-600 mt-1">
              {compareList.length > 0
                ? `${compareList.length} candidate${compareList.length === 1 ? "" : "s"} available`
                : "No candidates selected"}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6">
            {compareList.map((c, idx) => {
              const id = c._id || c.resumeId || `${c.candidateName || "candidate"}-${idx}`;
              const isSelected = selectedIds.has(id);

              return (
                <div
                  key={id}
                  onClick={() => toggleSelect(id)}
                  className={`bg-white p-6 rounded-xl shadow-md cursor-pointer transition-all ${isSelected ? "ring-2 ring-indigo-400 border-indigo-200" : "hover:shadow-lg"}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="pr-4">
                      <h2 className="text-xl font-semibold mb-1">{c.candidateName || c.name || "Unknown Candidate"}</h2>

                      {c.email && <p className="text-sm text-gray-500 mb-1">Email: {c.email}</p>}
                      <p className="text-sm text-gray-500 mb-2">Score: {Number(c.score || 0).toFixed(1)}%</p>
                      <p className="text-gray-600 mb-2"><strong>Skills:</strong> {Array.isArray(c.skills) ? c.skills.join(", ") : "—"}</p>
                      <p className="text-gray-600 mb-4"><strong>Projects:</strong> {Array.isArray(c.projects) ? c.projects.join(" — ") : "—"}</p>
                    </div>

                    <div className="flex flex-col gap-2 items-end">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          openResume(c.filePath);
                        }}
                        className="bg-blue-600 text-white px-4 py-2 rounded-md"
                      >
                        Open Resume
                      </button>

                      {isSelected && <div className="text-sm text-indigo-600 font-medium mt-1">Selected</div>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {selectedIds.size > 0 && (
            <div className="fixed bottom-6 left-0 right-0 flex justify-center pointer-events-none">
              <div className="pointer-events-auto bg-white/95 backdrop-blur-sm rounded-xl p-4 shadow-lg border border-gray-200">
                <div className="flex items-center gap-3">
                  <div className="text-sm text-gray-600">{selectedIds.size} candidate{selectedIds.size === 1 ? "" : "s"} selected</div>
                  <button onClick={sendEmail} className="px-4 py-2 bg-green-600 text-white rounded-md" disabled={sending}>
                    {sending ? "Sending..." : "Send Email"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {compareList.length === 0 && (
            <div className="text-center mt-10">
              <Link to="/matching" className="px-4 py-2 bg-blue-600 text-white rounded-md">Go to Matching</Link>
            </div>
          )}
        </div>
      </div>

      {/* Toast UI */}
      <div
        aria-live="polite"
        className="fixed inset-0 flex items-end px-4 py-6 pointer-events-none sm:p-6 sm:items-start"
        style={{ zIndex: 60 }}
      >
        <div className="w-full flex flex-col items-center space-y-4">
          {toast.visible && (
            <div
              className={`max-w-sm w-full bg-white shadow-lg rounded-lg pointer-events-auto ring-1 ring-black ring-opacity-5 overflow-hidden ${toast.type === "success" ? "border-green-200" : toast.type === "error" ? "border-red-200" : "border-gray-200"}`}
            >
              <div className="p-4">
                <p className={`text-sm ${toast.type === "error" ? "text-red-700" : toast.type === "success" ? "text-green-700" : "text-gray-800"}`}>
                  {toast.text}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </>
  );
};

export default ComparePage;
