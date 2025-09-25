import React from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { Link } from "react-router-dom";

const HRDashboardPage = () => {
  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-gray-50 pt-28 px-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-bold text-blue-700 mb-6 text-center">
            HR Dashboard
          </h1>
          <p className="text-center text-gray-600 mb-10">
            Welcome back! Manage job postings, review resumes, and find the best candidates.
          </p>

          {/* Dashboard Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            <DashboardCard
              icon="📄"
              title="Job Postings"
              description="Create and manage job listings."
              link="/jobs"   // ✅ redirect to view jobs
            />
            <DashboardCard
              icon="📑"
              title="Resumes"
              description="View and review uploaded resumes."
              link="/resume-upload"
            />
            <DashboardCard
              icon="🤝"
              title="Matches"
              description="See AI-matched candidates."
              link="/matching"
            />
            <DashboardCard
              icon="👤"
              title="Candidates"
              description="View detailed candidate profiles."
              link="/candidate-profile"
            />
            <DashboardCard
              icon="📊"
              title="Analytics"
              description="Track hiring performance and stats."
              link="/dashboard"
            />
            <DashboardCard
              icon="⚙️"
              title="Settings"
              description="Manage your HR account preferences."
              link="/settings"
            />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

// ✅ Card component with navigation
const DashboardCard = ({ icon, title, description, link }) => (
  <Link
    to={link}
    className="bg-white p-6 rounded-xl shadow-md hover:shadow-lg transition transform hover:scale-105 duration-300 block"
  >
    <div className="text-4xl mb-4">{icon}</div>
    <h2 className="text-lg font-semibold mb-2">{title}</h2>
    <p className="text-gray-600">{description}</p>
  </Link>
);

export default HRDashboardPage;
