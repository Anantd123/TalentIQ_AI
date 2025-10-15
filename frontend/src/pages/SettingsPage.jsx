// src/pages/SettingsPage.jsx
import React, { useEffect, useState } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";

const API_BASE = process.env.REACT_APP_API_BASE || "http://localhost:5000";
const KEY = "global";

const defaultSettings = {
  email: {
    host: "",
    port: 465,
    secure: true,
    user: "",
    pass: "",
    from: "",
  },
  interviewDefaults: {
    durationMinutes: 30,
    bufferMinutes: 15,
    defaultMethod: "Google Meet",
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  },
  notifications: {
    notifyOnShortlist: true,
    digestHour: 9,
    remindBeforeMinutes: 60,
  },
  automation: {
    minScoreToAutoShortlist: 40,
    maxCompare: 5
  },
  branding: {
    companyName: "TalentIQ",
    emailSignature: "Regards,\nTalentIQ HR",
    logoUrl: ""
  },
  retention: {
    resumeDays: 365
  }
};

const SettingsPage = () => {
  const [settings, setSettings] = useState(defaultSettings);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetchSettings();
    // eslint-disable-next-line
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings/${KEY}`);
      if (!res.ok) { setLoading(false); return; }
      const data = await res.json().catch(() => null);
      if (data && data.setting) setSettings({ ...defaultSettings, ...data.setting });
    } catch (e) {
      console.warn("fetchSettings", e);
    } finally { setLoading(false); }
  };

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch(`${API_BASE}/api/settings/${KEY}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ value: settings, updatedBy: "HR UI" }),
      });
      const d = await res.json().catch(() => null);
      if (res.ok) {
        setMsg("Settings saved");
        setTimeout(() => setMsg(""), 2500);
      } else {
        setMsg(d?.message || "Failed to save");
      }
    } catch (e) {
      console.error("save settings", e);
      setMsg("Failed to save settings");
    } finally {
      setSaving(false);
    }
  };

  const update = (path, val) => {
    setSettings(prev => {
      const next = JSON.parse(JSON.stringify(prev));
      const keys = path.split(".");
      let o = next;
      for (let i=0;i<keys.length-1;i++){
        if (!o[keys[i]]) o[keys[i]] = {};
        o = o[keys[i]];
      }
      o[keys[keys.length-1]] = val;
      return next;
    });
  };

  return (
    <>
      <Navbar />
      <div className="min-h-screen px-6 py-20 bg-white text-gray-800">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-4">Settings</h1>

          <section className="mb-6 bg-white p-6 rounded shadow">
            <h2 className="font-semibold mb-2">Email / SMTP</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input className="p-2 border rounded" placeholder="SMTP Host" value={settings.email.host || ""} onChange={e => update("email.host", e.target.value)} />
              <input className="p-2 border rounded" placeholder="Port" value={settings.email.port || 465} onChange={e => update("email.port", Number(e.target.value))} />
              <input className="p-2 border rounded" placeholder="User" value={settings.email.user || ""} onChange={e => update("email.user", e.target.value)} />
              <input className="p-2 border rounded" placeholder="Pass (sensitive)" type="password" value={settings.email.pass || ""} onChange={e => update("email.pass", e.target.value)} />
              <input className="p-2 border rounded col-span-full" placeholder="From (e.g. TalentIQ HR <noreply@...>)" value={settings.email.from || ""} onChange={e => update("email.from", e.target.value)} />
            </div>
          </section>

          <section className="mb-6 bg-white p-6 rounded shadow">
            <h2 className="font-semibold mb-2">Interview Defaults</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input className="p-2 border rounded" placeholder="Duration (minutes)" type="number" value={settings.interviewDefaults.durationMinutes} onChange={e => update("interviewDefaults.durationMinutes", Number(e.target.value))} />
              <input className="p-2 border rounded" placeholder="Buffer (minutes)" type="number" value={settings.interviewDefaults.bufferMinutes} onChange={e => update("interviewDefaults.bufferMinutes", Number(e.target.value))} />
              <input className="p-2 border rounded" placeholder="Timezone" value={settings.interviewDefaults.timezone} onChange={e => update("interviewDefaults.timezone", e.target.value)} />
            </div>
          </section>

          <section className="mb-6 bg-white p-6 rounded shadow">
            <h2 className="font-semibold mb-2">Automation & Shortlisting</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="flex items-center gap-2"><input type="number" className="p-2 border rounded" value={settings.automation.minScoreToAutoShortlist} onChange={e => update("automation.minScoreToAutoShortlist", Number(e.target.value))} /> <span>Min score to auto-shortlist</span></label>
              <label className="flex items-center gap-2"><input type="number" className="p-2 border rounded" value={settings.automation.maxCompare} onChange={e => update("automation.maxCompare", Number(e.target.value))} /> <span>Max compare</span></label>
            </div>
          </section>

          <section className="mb-6 bg-white p-6 rounded shadow">
            <h2 className="font-semibold mb-2">Branding</h2>
            <input className="p-2 border rounded w-full mb-2" placeholder="Company Name" value={settings.branding.companyName} onChange={e => update("branding.companyName", e.target.value)} />
            <textarea className="p-2 border rounded w-full" rows={4} placeholder="Email signature" value={settings.branding.emailSignature} onChange={e => update("branding.emailSignature", e.target.value)} />
          </section>

          <div className="flex gap-3">
            <button className="bg-blue-600 text-white px-4 py-2 rounded" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save Settings"}</button>
            <button className="bg-gray-100 px-4 py-2 rounded" onClick={fetchSettings}>Reload</button>
            {msg && <div className="text-sm text-gray-600 pt-2">{msg}</div>}
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
};

export default SettingsPage;
