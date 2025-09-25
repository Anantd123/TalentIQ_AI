// frontend/src/pages/MatchingPage.jsx
import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const MatchingPage = () => {
  const [shortlisted, setShortlisted] = useState([]);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchShortlisted = async () => {
      try {
        // ✅ Replace with actual jobId from your job listing
        const jobId = localStorage.getItem("jobId"); 
        if (!jobId) {
          setMessage("❌ No job selected for matching.");
          return;
        }

        const res = await fetch(`http://localhost:5000/api/match/${jobId}`);
        const data = await res.json();

        if (res.ok) {
          setShortlisted(data.shortlisted);
        } else {
          setMessage(`❌ ${data.message}`);
        }
      } catch (err) {
        console.error("Error fetching matches:", err);
        setMessage("❌ Failed to fetch shortlisted candidates.");
      }
    };

    fetchShortlisted();
  }, []);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="max-w-5xl mx-auto bg-white shadow-xl rounded-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white p-6 text-center">
            <h2 className="text-3xl font-bold">Shortlisted Candidates</h2>
            <p className="mt-1 text-sm opacity-90">Based on job skills match</p>
          </div>

          <div className="p-8">
            {message && (
              <p className="text-center mb-4 text-sm font-medium text-red-500">
                {message}
              </p>
            )}

            {shortlisted.length > 0 ? (
              <table className="w-full border-collapse">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 border-b text-left">Candidate</th>
                    <th className="p-3 border-b text-left">Match Score</th>
                    <th className="p-3 border-b text-left">Suggestion</th>
                  </tr>
                </thead>
                <tbody>
                  {shortlisted.map((c, idx) => (
                    <tr key={idx} className="hover:bg-gray-50">
                      <td className="p-3 border-b">{c.name}</td>
                      <td className="p-3 border-b">{c.score}%</td>
                      <td
                        className={`p-3 border-b font-semibold ${
                          c.suggestion.includes("Call")
                            ? "text-green-600"
                            : "text-red-500"
                        }`}
                      >
                        {c.suggestion}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-center text-gray-500">
                No shortlisted candidates yet.
              </p>
            )}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default MatchingPage;
