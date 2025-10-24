import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { BookOpen, Clock, Award, LogOut, User, FileText } from "lucide-react";

const PROGRAM_STUDI = [
  "S1 Ilmu Administrasi Negara",
  "S1 Bisnis Digital",
  "S1 Ilmu Pertanian",
  "S1 Peternakan",
  "S1 Kimia",
  "S1 Teknologi Informasi",
  "S2 Magister Administrasi Publik",
];

export default function DashboardMahasiswa({ user, onLogout, setUser }) {
  const navigate = useNavigate();
  const [ujianList, setUjianList] = useState([]);
  const [hasilUjian, setHasilUjian] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editDialog, setEditDialog] = useState(false);
  const [editData, setEditData] = useState({
    nim: user.nim || "",
    nama_lengkap: user.nama_lengkap || "",
    program_studi: user.program_studi || "",
    password: "",
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ujianRes, hasilRes] = await Promise.all([
        axiosInstance.get("/ujian"),
        axiosInstance.get("/hasil-ujian/mahasiswa"),
      ]);
      setUjianList(ujianRes.data);
      setHasilUjian(hasilRes.data);
    } catch (error) {
      toast.error("Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    try {
      const updateData = { ...editData };
      if (!updateData.password) {
        delete updateData.password;
      }
      await axiosInstance.put(`/users/mahasiswa/${user.id}`, updateData);
      toast.success("Profil berhasil diperbarui");
      
      // Update user state
      const meRes = await axiosInstance.get("/auth/me");
      setUser(meRes.data);
      
      setEditDialog(false);
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal memperbarui profil");
    }
  };

  const isUjianAvailable = (ujian) => {
    const now = new Date();
    const start = new Date(ujian.tanggal_mulai);
    const end = new Date(ujian.tanggal_selesai);
    return now >= start && now <= end && ujian.status === "terbuka";
  };

  const hasSubmittedUjian = (ujianId) => {
    return hasilUjian.some((h) => h.ujian_id === ujianId);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <img
              src="https://iili.io/KgEBP7s.png"
              alt="Logo"
              className="h-14 w-14 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-blue-900">UNIVERSITAS WASKITA DHARMA</h1>
              <p className="text-xs text-slate-600">Values of Knowledge Skills & Attitude</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <Dialog open={editDialog} onOpenChange={setEditDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50" data-testid="edit-profile-btn">
                  <User className="w-4 h-4 mr-2" />
                  Edit Profil
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="edit-profile-dialog">
                <DialogHeader>
                  <DialogTitle>Edit Profil</DialogTitle>
                  <DialogDescription>Perbarui informasi akun Anda</DialogDescription>
                </DialogHeader>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                  <div className="space-y-2">
                    <Label>NIM</Label>
                    <Input
                      value={editData.nim}
                      onChange={(e) => setEditData({ ...editData, nim: e.target.value })}
                      required
                      data-testid="edit-nim-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Nama Lengkap</Label>
                    <Input
                      value={editData.nama_lengkap}
                      onChange={(e) => setEditData({ ...editData, nama_lengkap: e.target.value })}
                      required
                      data-testid="edit-name-input"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Program Studi</Label>
                    <Select
                      value={editData.program_studi}
                      onValueChange={(value) => setEditData({ ...editData, program_studi: value })}
                    >
                      <SelectTrigger data-testid="edit-prodi-select">
                        <SelectValue />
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
                    <Label>Password Baru (kosongkan jika tidak ingin mengubah)</Label>
                    <Input
                      type="password"
                      value={editData.password}
                      onChange={(e) => setEditData({ ...editData, password: e.target.value })}
                      placeholder="Kosongkan jika tidak ingin mengubah"
                      data-testid="edit-password-input"
                    />
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="save-profile-btn">
                    Simpan
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
            <Button
              variant="outline"
              className="border-red-600 text-red-600 hover:bg-red-50"
              onClick={onLogout}
              data-testid="logout-btn"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8" data-testid="mahasiswa-dashboard">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <Card className="glassmorphism border-blue-200">
            <CardHeader>
              <CardTitle className="text-2xl text-blue-900">Selamat Datang, {user.nama_lengkap}!</CardTitle>
              <CardDescription>
                NIM: {user.nim} | Program Studi: {user.program_studi}
              </CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <Card className="glassmorphism hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-blue-100 rounded-full">
                  <BookOpen className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Ujian Tersedia</p>
                  <p className="text-2xl font-bold text-blue-900">{ujianList.filter(u => isUjianAvailable(u) && !hasSubmittedUjian(u.id)).length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glassmorphism hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-green-100 rounded-full">
                  <Award className="w-6 h-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Ujian Selesai</p>
                  <p className="text-2xl font-bold text-green-900">{hasilUjian.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="glassmorphism hover:shadow-lg transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-purple-100 rounded-full">
                  <Clock className="w-6 h-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-slate-600">Total Ujian</p>
                  <p className="text-2xl font-bold text-purple-900">{ujianList.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Ujian List */}
        <Card className="glassmorphism mb-8">
          <CardHeader>
            <CardTitle className="flex items-center text-blue-900">
              <BookOpen className="w-5 h-5 mr-2" />
              Daftar Ujian
            </CardTitle>
          </CardHeader>
          <CardContent>
            {ujianList.length === 0 ? (
              <p className="text-center text-slate-600 py-8">Belum ada ujian tersedia</p>
            ) : (
              <div className="space-y-4">
                {ujianList.map((ujian) => {
                  const available = isUjianAvailable(ujian);
                  const submitted = hasSubmittedUjian(ujian.id);
                  
                  return (
                    <div
                      key={ujian.id}
                      className="border border-slate-200 rounded-lg p-4 hover:shadow-md transition-shadow bg-white"
                      data-testid={`ujian-item-${ujian.id}`}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg text-blue-900">{ujian.judul}</h3>
                          <p className="text-sm text-slate-600 mt-1">{ujian.deskripsi}</p>
                          <div className="flex flex-wrap gap-4 mt-3 text-sm">
                            <span className="text-slate-600">
                              <Clock className="w-4 h-4 inline mr-1" />
                              {ujian.durasi_menit} menit
                            </span>
                            <span className="text-slate-600">
                              Mulai: {new Date(ujian.tanggal_mulai).toLocaleString('id-ID')}
                            </span>
                            <span className="text-slate-600">
                              Selesai: {new Date(ujian.tanggal_selesai).toLocaleString('id-ID')}
                            </span>
                          </div>
                          <div className="mt-2">
                            {submitted ? (
                              <span className="inline-block px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm">
                                Sudah dikerjakan
                              </span>
                            ) : available ? (
                              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm">
                                Tersedia
                              </span>
                            ) : (
                              <span className="inline-block px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-sm">
                                {ujian.status === "tertutup" ? "Tertutup" : "Belum dimulai"}
                              </span>
                            )}
                          </div>
                        </div>
                        <div>
                          {available && !submitted && (
                            <Button
                              className="bg-blue-600 hover:bg-blue-700 text-white"
                              onClick={() => navigate(`/ujian/${ujian.id}`)}
                              data-testid={`start-ujian-btn-${ujian.id}`}
                            >
                              Mulai Ujian
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Hasil Ujian */}
        <Card className="glassmorphism">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle className="flex items-center text-blue-900">
                <FileText className="w-5 h-5 mr-2" />
                Hasil Ujian
              </CardTitle>
              <Button
                variant="outline"
                onClick={() => navigate("/hasil-ujian")}
                className="border-blue-600 text-blue-600 hover:bg-blue-50"
                data-testid="view-hasil-btn"
              >
                Lihat Detail
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {hasilUjian.length === 0 ? (
              <p className="text-center text-slate-600 py-8">Belum ada hasil ujian</p>
            ) : (
              <div className="space-y-3">
                {hasilUjian.slice(0, 5).map((hasil) => (
                  <div
                    key={hasil.id}
                    className="flex justify-between items-center p-3 border border-slate-200 rounded-lg bg-white"
                    data-testid={`hasil-item-${hasil.id}`}
                  >
                    <div>
                      <p className="font-medium text-blue-900">{hasil.ujian_judul}</p>
                      <p className="text-sm text-slate-600">
                        {new Date(hasil.submitted_at).toLocaleDateString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      {hasil.nilai !== null ? (
                        <p className="text-2xl font-bold text-green-600">{hasil.nilai.toFixed(2)}</p>
                      ) : (
                        <p className="text-sm text-amber-600">Menunggu penilaian</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}