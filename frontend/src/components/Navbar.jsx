import React from "react";
import { Link, useNavigate } from "react-router-dom";

const Navbar = () => {
  const navigate = useNavigate();
  const token = localStorage.getItem("token");

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  return (
    <nav className="bg-white fixed top-0 left-0 w-full shadow-sm z-50">
      <div className="max-w-7xl mx-auto px-6 py-4 flex justify-between items-center">
        <h1 className="text-xl font-bold text-primary">TalentIQ</h1>
        <div className="space-x-6 text-gray-700 font-medium">
          <Link to={token ? "/hr-dashboard" : "/"} className="hover:text-primary">Home</Link>

          {!token ? (
            <>
              <Link to="/login" className="hover:text-primary">Login</Link>
              <Link to="/signup" className="hover:text-primary">Signup</Link>
            </>
          ) : (
            <>
              <Link to="/job-posting" className="hover:text-primary">Post Job</Link>
              <Link to="/jobs" className="hover:text-primary">View Jobs</Link>
              <Link to="/resume-upload" className="hover:text-primary">Upload Resume</Link>
              <Link to="/matching" className="hover:text-primary">Matching</Link>
              <button onClick={handleLogout} className="bg-blue-600 text-white px-4 py-1 rounded hover:bg-blue-700 transition">Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
