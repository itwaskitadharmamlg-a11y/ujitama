import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { LogIn } from "lucide-react";

export default function Login({ setUser }) {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axiosInstance.post("/auth/login", formData);
      localStorage.setItem("token", response.data.token);
      setUser(response.data.user);
      toast.success("Login berhasil!");
      navigate("/dashboard");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Login gagal");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="text-center mb-8 animate-fade-in">
          <img
            src="https://iili.io/KgEBP7s.png"
            alt="Logo Universitas Waskita Dharma"
            className="h-20 w-20 mx-auto mb-4 object-contain"
          />
          <h1 className="text-2xl font-bold text-blue-900">UNIVERSITAS WASKITA DHARMA</h1>
          <p className="text-sm text-slate-600">Values of Knowledge Skills & Attitude</p>
        </div>

        {/* Login Card */}
        <Card className="glassmorphism shadow-xl animate-fade-in" data-testid="login-card">
          <CardHeader className="text-center">
            <div className="inline-block p-3 bg-blue-100 rounded-full mb-3 mx-auto">
              <LogIn className="w-6 h-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl text-blue-900">Login</CardTitle>
            <CardDescription>Masuk ke akun Anda untuk mengakses sistem ujian</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username">Username / NIM</Label>
                <Input
                  id="username"
                  data-testid="login-username-input"
                  placeholder="Masukkan username atau NIM"
                  value={formData.username}
                  onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="login-password-input"
                  placeholder="Masukkan password"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={loading}
                data-testid="login-submit-btn"
              >
                {loading ? "Loading..." : "Login"}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <p className="text-slate-600">
                Belum punya akun?{" "}
                <Link to="/register" className="text-blue-600 hover:underline font-medium">
                  Daftar di sini
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        <div className="mt-6 text-center">
          <Link to="/" className="text-sm text-slate-600 hover:text-blue-600">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}