import { useState, useEffect } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import axios from "axios";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import DashboardMahasiswa from "./pages/DashboardMahasiswa";
import DashboardAdmin from "./pages/DashboardAdmin";
import DashboardDosen from "./pages/DashboardDosen";
import Ujian from "./pages/Ujian";
import HasilUjian from "./pages/HasilUjian";
import { Toaster } from "./components/ui/sonner";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

export const axiosInstance = axios.create({
  baseURL: API,
});

// Add token to requests
axiosInstance.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (token) {
      axiosInstance
        .get("/auth/me")
        .then((res) => {
          setUser(res.data);
          setLoading(false);
        })
        .catch(() => {
          localStorage.removeItem("token");
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-slate-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="App">
      <Toaster position="top-right" />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={user ? <Navigate to="/dashboard" /> : <Landing />} />
          <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login setUser={setUser} />} />
          <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
          <Route
            path="/dashboard"
            element={
              !user ? (
                <Navigate to="/login" />
              ) : user.role === "mahasiswa" ? (
                <DashboardMahasiswa user={user} onLogout={handleLogout} setUser={setUser} />
              ) : user.role === "admin" ? (
                <DashboardAdmin user={user} onLogout={handleLogout} />
              ) : (
                <DashboardDosen user={user} onLogout={handleLogout} />
              )
            }
          />
          <Route
            path="/ujian/:ujianId"
            element={!user || user.role !== "mahasiswa" ? <Navigate to="/login" /> : <Ujian user={user} />}
          />
          <Route
            path="/hasil-ujian"
            element={!user || user.role !== "mahasiswa" ? <Navigate to="/login" /> : <HasilUjian user={user} />}
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;