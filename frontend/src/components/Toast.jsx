// src/components/Toast.jsx
import React from "react";

/**
 * Simple toast used by DashboardPage
 * - auto-dismiss handled by caller
 */

const Toast = ({ message }) => {
  if (!message) return null;
  return (
    <div className="fixed bottom-6 right-6 z-50">
      <div className="bg-black/80 text-white px-4 py-2 rounded-lg shadow-lg">
        <div className="text-sm">{message}</div>
      </div>
    </div>
  );
};

export default Toast;
