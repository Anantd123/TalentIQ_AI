import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

const CandidateProfilePage = () => {
  const { id } = useParams(); // candidate id from URL
  const [candidate, setCandidate] = useState(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const fetchCandidate = async () => {
      try {
        const res = await fetch(`http://localhost:5000/api/candidates/${id}`);
        const data = await res.json();

        if (res.ok) {
          setCandidate(data);
        } else {
          setMessage(`❌ ${data.message}`);
        }
      } catch (error) {
        console.error("Error fetching candidate:", error);
        setMessage("❌ Failed to load candidate profile.");
      }
    };

    fetchCandidate();
  }, [id]);

  if (message) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold text-red-600">{message}</h2>
      </div>
    );
  }

  if (!candidate) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-semibold text-gray-600">Loading...</h2>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="min-h-screen px-6 py-20 bg-white text-gray-800 max-w-3xl mx-auto">
        <h1 className="text-4xl font-bold text-blue-600 mb-4">{candidate.name}</h1>
        <p className="text-lg mb-4">{candidate.summary || "No summary available."}</p>

        {candidate.experience && candidate.experience.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-2">Experience</h2>
            <ul className="list-disc list-inside space-y-1">
              {candidate.experience.map((exp, index) => (
                <li key={index}>{exp}</li>
              ))}
            </ul>
          </div>
        )}

        {candidate.skills && candidate.skills.length > 0 && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-2">Skills</h2>
            <div className="flex flex-wrap gap-2">
              {candidate.skills.map((skill, index) => (
                <span key={index} className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm">
                  {skill}
                </span>
              ))}
            </div>
          </div>
        )}

        {candidate.personality && (
          <div className="mb-6">
            <h2 className="text-xl font-semibold mb-2">Personality Type</h2>
            <p className="text-gray-700">{candidate.personality}</p>
          </div>
        )}

        {candidate.projects && candidate.projects.length > 0 && (
          <div>
            <h2 className="text-xl font-semibold mb-2">Projects</h2>
            <ul className="list-disc list-inside space-y-1">
              {candidate.projects.map((proj, index) => (
                <li key={index}>{proj}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <Footer />
    </>
  );
};

export default CandidateProfilePage;
