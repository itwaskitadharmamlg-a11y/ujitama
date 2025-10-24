import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { UserPlus } from "lucide-react";

const PROGRAM_STUDI = [
  "S1 Ilmu Administrasi Negara",
  "S1 Bisnis Digital",
  "S1 Ilmu Pertanian",
  "S1 Peternakan",
  "S1 Kimia",
  "S1 Teknologi Informasi",
  "S2 Magister Administrasi Publik",
];

export default function Register() {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    nim: "",
    nama_lengkap: "",
    program_studi: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      toast.error("Password tidak cocok");
      return;
    }

    if (formData.password.length < 6) {
      toast.error("Password minimal 6 karakter");
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword, ...registerData } = formData;
      await axiosInstance.post("/auth/register", registerData);
      toast.success("Registrasi berhasil! Silakan login.");
      navigate("/login");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Registrasi gagal");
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

        {/* Register Card */}
        <Card className="glassmorphism shadow-xl animate-fade-in" data-testid="register-card">
          <CardHeader className="text-center">
            <div className="inline-block p-3 bg-blue-100 rounded-full mb-3 mx-auto">
              <UserPlus className="w-6 h-6 text-blue-600" />
            </div>
            <CardTitle className="text-2xl text-blue-900">Daftar Akun Mahasiswa</CardTitle>
            <CardDescription>Buat akun baru untuk mengakses sistem ujian</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="nim">NIM</Label>
                <Input
                  id="nim"
                  data-testid="register-nim-input"
                  placeholder="Masukkan NIM"
                  value={formData.nim}
                  onChange={(e) => setFormData({ ...formData, nim: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="nama_lengkap">Nama Lengkap</Label>
                <Input
                  id="nama_lengkap"
                  data-testid="register-name-input"
                  placeholder="Masukkan nama lengkap"
                  value={formData.nama_lengkap}
                  onChange={(e) => setFormData({ ...formData, nama_lengkap: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="program_studi">Program Studi</Label>
                <Select
                  value={formData.program_studi}
                  onValueChange={(value) => setFormData({ ...formData, program_studi: value })}
                  required
                >
                  <SelectTrigger data-testid="register-prodi-select" className="border-slate-300 focus:border-blue-500">
                    <SelectValue placeholder="Pilih program studi" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROGRAM_STUDI.map((prodi) => (
                      <SelectItem key={prodi} value={prodi}>
                        {prodi}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  data-testid="register-password-input"
                  placeholder="Minimal 6 karakter"
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirmPassword">Konfirmasi Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  data-testid="register-confirm-password-input"
                  placeholder="Ulangi password"
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  required
                  className="border-slate-300 focus:border-blue-500"
                />
              </div>

              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                disabled={loading}
                data-testid="register-submit-btn"
              >
                {loading ? "Loading..." : "Daftar"}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm">
              <p className="text-slate-600">
                Sudah punya akun?{" "}
                <Link to="/login" className="text-blue-600 hover:underline font-medium">
                  Login di sini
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