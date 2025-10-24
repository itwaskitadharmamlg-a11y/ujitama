import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { Users, BookOpen, FileText, LogOut, Plus, Trash2, Edit, Download, Upload, GraduationCap } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";

const PROGRAM_STUDI = [
  "S1 Ilmu Administrasi Negara",
  "S1 Bisnis Digital",
  "S1 Ilmu Pertanian",
  "S1 Peternakan",
  "S1 Kimia",
  "S1 Teknologi Informasi",
  "S2 Magister Administrasi Publik",
];

export default function DashboardAdmin({ user, onLogout }) {
  const [mahasiswa, setMahasiswa] = useState([]);
  const [dosen, setDosen] = useState([]);
  const [kelas, setKelas] = useState([]);
  const [soal, setSoal] = useState([]);
  const [ujian, setUjian] = useState([]);
  const [loading, setLoading] = useState(true);

  // Dialog states
  const [dosenDialog, setDosenDialog] = useState(false);
  const [kelasDialog, setKelasDialog] = useState(false);
  const [soalDialog, setSoalDialog] = useState(false);
  const [ujianDialog, setUjianDialog] = useState(false);
  const [hasilDialog, setHasilDialog] = useState(false);
  const [feedbackDialog, setFeedbackDialog] = useState(false);

  // Form states
  const [dosenForm, setDosenForm] = useState({ username: "", nama_lengkap: "", password: "" });
  const [editingDosen, setEditingDosen] = useState(null);
  
  const [kelasForm, setKelasForm] = useState({ nama_kelas: "", program_studi: "", dosen_ids: [] });
  const [editingKelas, setEditingKelas] = useState(null);

  const [soalForm, setSoalForm] = useState({
    tipe: "pilihan_ganda",
    soal: "",
    opsi_a: "",
    opsi_b: "",
    opsi_c: "",
    opsi_d: "",
    jawaban_benar: "",
    bobot: 1,
  });
  const [editingSoal, setEditingSoal] = useState(null);

  const [ujianForm, setUjianForm] = useState({
    judul: "",
    kelas_id: "",
    deskripsi: "",
    durasi_menit: 60,
    tanggal_mulai: "",
    tanggal_selesai: "",
    soal_ids: [],
    status: "tertutup",
  });
  const [editingUjian, setEditingUjian] = useState(null);

  const [selectedUjian, setSelectedUjian] = useState(null);
  const [hasilUjian, setHasilUjian] = useState([]);
  
  const [selectedHasil, setSelectedHasil] = useState(null);
  const [feedbackText, setFeedbackText] = useState("");

  useEffect(() => {
    loadAllData();
  }, []);

  const loadAllData = async () => {
    try {
      const [mahasiswaRes, dosenRes, kelasRes, soalRes, ujianRes] = await Promise.all([
        axiosInstance.get("/users/mahasiswa"),
        axiosInstance.get("/users/dosen"),
        axiosInstance.get("/kelas"),
        axiosInstance.get("/soal"),
        axiosInstance.get("/ujian"),
      ]);
      setMahasiswa(mahasiswaRes.data);
      setDosen(dosenRes.data);
      setKelas(kelasRes.data);
      setSoal(soalRes.data);
      setUjian(ujianRes.data);
    } catch (error) {
      toast.error("Gagal memuat data");
    } finally {
      setLoading(false);
    }
  };

  // Dosen Management
  const handleSaveDosen = async (e) => {
    e.preventDefault();
    try {
      if (editingDosen) {
        await axiosInstance.put(`/users/dosen/${editingDosen.id}`, dosenForm);
        toast.success("Dosen berhasil diperbarui");
      } else {
        await axiosInstance.post("/users/dosen", dosenForm);
        toast.success("Dosen berhasil ditambahkan");
      }
      setDosenDialog(false);
      setDosenForm({ username: "", nama_lengkap: "", password: "" });
      setEditingDosen(null);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal menyimpan dosen");
    }
  };

  const handleDeleteDosen = async (id) => {
    try {
      await axiosInstance.delete(`/users/dosen/${id}`);
      toast.success("Dosen berhasil dihapus");
      loadAllData();
    } catch (error) {
      toast.error("Gagal menghapus dosen");
    }
  };

  const handleDeleteMahasiswa = async (id) => {
    try {
      await axiosInstance.delete(`/users/mahasiswa/${id}`);
      toast.success("Mahasiswa berhasil dihapus");
      loadAllData();
    } catch (error) {
      toast.error("Gagal menghapus mahasiswa");
    }
  };

  // Kelas Management
  const handleSaveKelas = async (e) => {
    e.preventDefault();
    try {
      if (editingKelas) {
        await axiosInstance.put(`/kelas/${editingKelas.id}`, kelasForm);
        toast.success("Kelas berhasil diperbarui");
      } else {
        await axiosInstance.post("/kelas", kelasForm);
        toast.success("Kelas berhasil ditambahkan");
      }
      setKelasDialog(false);
      setKelasForm({ nama_kelas: "", program_studi: "", dosen_ids: [] });
      setEditingKelas(null);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal menyimpan kelas");
    }
  };

  const handleDeleteKelas = async (id) => {
    try {
      await axiosInstance.delete(`/kelas/${id}`);
      toast.success("Kelas berhasil dihapus");
      loadAllData();
    } catch (error) {
      toast.error("Gagal menghapus kelas");
    }
  };

  // Soal Management
  const handleSaveSoal = async (e) => {
    e.preventDefault();
    try {
      if (editingSoal) {
        await axiosInstance.put(`/soal/${editingSoal.id}`, soalForm);
        toast.success("Soal berhasil diperbarui");
      } else {
        await axiosInstance.post("/soal", soalForm);
        toast.success("Soal berhasil ditambahkan");
      }
      setSoalDialog(false);
      setSoalForm({
        tipe: "pilihan_ganda",
        soal: "",
        opsi_a: "",
        opsi_b: "",
        opsi_c: "",
        opsi_d: "",
        jawaban_benar: "",
        bobot: 1,
      });
      setEditingSoal(null);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal menyimpan soal");
    }
  };

  const handleDeleteSoal = async (id) => {
    try {
      await axiosInstance.delete(`/soal/${id}`);
      toast.success("Soal berhasil dihapus");
      loadAllData();
    } catch (error) {
      toast.error("Gagal menghapus soal");
    }
  };

  // Ujian Management
  const handleSaveUjian = async (e) => {
    e.preventDefault();
    try {
      if (editingUjian) {
        await axiosInstance.put(`/ujian/${editingUjian.id}`, ujianForm);
        toast.success("Ujian berhasil diperbarui");
      } else {
        await axiosInstance.post("/ujian", ujianForm);
        toast.success("Ujian berhasil ditambahkan");
      }
      setUjianDialog(false);
      setUjianForm({
        judul: "",
        kelas_id: "",
        deskripsi: "",
        durasi_menit: 60,
        tanggal_mulai: "",
        tanggal_selesai: "",
        soal_ids: [],
        status: "tertutup",
      });
      setEditingUjian(null);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal menyimpan ujian");
    }
  };

  const handleToggleUjianStatus = async (ujianId, currentStatus) => {
    try {
      const newStatus = currentStatus === "terbuka" ? "tertutup" : "terbuka";
      await axiosInstance.put(`/ujian/${ujianId}/status`, { status: newStatus });
      toast.success(`Ujian berhasil di${newStatus === "terbuka" ? "buka" : "tutup"}`);
      loadAllData();
    } catch (error) {
      toast.error("Gagal mengubah status ujian");
    }
  };

  const handleDeleteUjian = async (id) => {
    try {
      await axiosInstance.delete(`/ujian/${id}`);
      toast.success("Ujian berhasil dihapus");
      loadAllData();
    } catch (error) {
      toast.error("Gagal menghapus ujian");
    }
  };

  const handleViewHasil = async (ujianId) => {
    try {
      const res = await axiosInstance.get(`/hasil-ujian/ujian/${ujianId}`);
      setHasilUjian(res.data);
      setSelectedUjian(ujianId);
      setHasilDialog(true);
    } catch (error) {
      toast.error("Gagal memuat hasil ujian");
    }
  };

  const handleDeleteHasil = async (hasilId) => {
    try {
      await axiosInstance.delete(`/hasil-ujian/${hasilId}`);
      toast.success("Hasil ujian berhasil dihapus");
      handleViewHasil(selectedUjian);
    } catch (error) {
      toast.error("Gagal menghapus hasil ujian");
    }
  };

  const handleExportHasil = async (ujianId) => {
    try {
      const res = await axiosInstance.get(`/hasil-ujian/export/${ujianId}`, {
        responseType: "blob",
      });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `hasil_ujian_${ujianId}.xlsx`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("File berhasil didownload");
    } catch (error) {
      toast.error("Gagal download file");
    }
  };

  const handleSendFeedback = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/feedback", {
        hasil_ujian_id: selectedHasil,
        pesan: feedbackText,
      });
      toast.success("Feedback berhasil dikirim");
      setFeedbackDialog(false);
      setFeedbackText("");
      setSelectedHasil(null);
    } catch (error) {
      toast.error("Gagal mengirim feedback");
    }
  };

  const handleDownloadTemplateSoal = async () => {
    try {
      const res = await axiosInstance.get("/template/soal", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "template_soal.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Template berhasil didownload");
    } catch (error) {
      toast.error("Gagal download template");
    }
  };

  const handleUploadSoal = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axiosInstance.post("/upload/soal", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data.message);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal upload soal");
    }
  };

  const handleDownloadTemplateUsers = async () => {
    try {
      const res = await axiosInstance.get("/template/users", { responseType: "blob" });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "template_users.xlsx");
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success("Template berhasil didownload");
    } catch (error) {
      toast.error("Gagal download template");
    }
  };

  const handleUploadUsers = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await axiosInstance.post("/upload/users", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      toast.success(res.data.message);
      loadAllData();
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal upload users");
    }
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
            <img src="https://iili.io/KgEBP7s.png" alt="Logo" className="h-14 w-14 object-contain" />
            <div>
              <h1 className="text-xl font-bold text-blue-900">UNIVERSITAS WASKITA DHARMA</h1>
              <p className="text-xs text-slate-600">Dashboard Administrator</p>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <span className="text-sm font-medium text-blue-900">{user.nama_lengkap}</span>
            <Button variant="outline" className="border-red-600 text-red-600 hover:bg-red-50" onClick={onLogout} data-testid="admin-logout-btn">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8" data-testid="admin-dashboard">
        <Tabs defaultValue="mahasiswa" className="space-y-6">
          <TabsList className="grid grid-cols-5 w-full max-w-3xl mx-auto">
            <TabsTrigger value="mahasiswa" data-testid="tab-mahasiswa">Mahasiswa</TabsTrigger>
            <TabsTrigger value="dosen" data-testid="tab-dosen">Dosen</TabsTrigger>
            <TabsTrigger value="kelas" data-testid="tab-kelas">Kelas</TabsTrigger>
            <TabsTrigger value="soal" data-testid="tab-soal">Soal</TabsTrigger>
            <TabsTrigger value="ujian" data-testid="tab-ujian">Ujian</TabsTrigger>
          </TabsList>

          {/* Mahasiswa Tab */}
          <TabsContent value="mahasiswa">
            <Card className="glassmorphism">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-blue-900">
                    <Users className="w-5 h-5 mr-2" />
                    Manajemen Mahasiswa ({mahasiswa.length})
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button onClick={handleDownloadTemplateUsers} variant="outline" className="border-blue-600 text-blue-600" data-testid="download-template-users-btn">
                      <Download className="w-4 h-4 mr-2" />
                      Template
                    </Button>
                    <Button
                      onClick={() => document.getElementById("upload-users").click()}
                      variant="outline"
                      className="border-green-600 text-green-600"
                      data-testid="upload-users-btn"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload
                    </Button>
                    <input
                      id="upload-users"
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={handleUploadUsers}
                    />
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2">
                    {mahasiswa.map((m) => (
                      <div key={m.id} className="flex justify-between items-center p-3 border rounded-lg bg-white" data-testid={`mahasiswa-item-${m.id}`}>
                        <div>
                          <p className="font-medium text-blue-900">{m.nama_lengkap}</p>
                          <p className="text-sm text-slate-600">
                            NIM: {m.nim} | {m.program_studi}
                          </p>
                        </div>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="border-red-600 text-red-600" data-testid={`delete-mahasiswa-${m.id}`}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Hapus Mahasiswa?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus {m.nama_lengkap}? Tindakan ini tidak dapat dibatalkan.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteMahasiswa(m.id)} className="bg-red-600 hover:bg-red-700">
                                Hapus
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Dosen Tab */}
          <TabsContent value="dosen">
            <Card className="glassmorphism">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-blue-900">
                    <GraduationCap className="w-5 h-5 mr-2" />
                    Manajemen Dosen ({dosen.length})
                  </CardTitle>
                  <Button
                    onClick={() => {
                      setEditingDosen(null);
                      setDosenForm({ username: "", nama_lengkap: "", password: "" });
                      setDosenDialog(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="add-dosen-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Dosen
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {dosen.map((d) => (
                    <div key={d.id} className="flex justify-between items-center p-3 border rounded-lg bg-white" data-testid={`dosen-item-${d.id}`}>
                      <div>
                        <p className="font-medium text-blue-900">{d.nama_lengkap}</p>
                        <p className="text-sm text-slate-600">Username: {d.username}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-blue-600 text-blue-600"
                          onClick={() => {
                            setEditingDosen(d);
                            setDosenForm({ username: d.username, nama_lengkap: d.nama_lengkap, password: "" });
                            setDosenDialog(true);
                          }}
                          data-testid={`edit-dosen-${d.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="border-red-600 text-red-600" data-testid={`delete-dosen-${d.id}`}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Hapus Dosen?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Apakah Anda yakin ingin menghapus {d.nama_lengkap}?
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteDosen(d.id)} className="bg-red-600 hover:bg-red-700">
                                Hapus
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Kelas Tab */}
          <TabsContent value="kelas">
            <Card className="glassmorphism">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-blue-900">
                    <BookOpen className="w-5 h-5 mr-2" />
                    Manajemen Kelas ({kelas.length})
                  </CardTitle>
                  <Button
                    onClick={() => {
                      setEditingKelas(null);
                      setKelasForm({ nama_kelas: "", program_studi: "", dosen_ids: [] });
                      setKelasDialog(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="add-kelas-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Kelas
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {kelas.map((k) => (
                    <div key={k.id} className="flex justify-between items-center p-3 border rounded-lg bg-white" data-testid={`kelas-item-${k.id}`}>
                      <div>
                        <p className="font-medium text-blue-900">{k.nama_kelas}</p>
                        <p className="text-sm text-slate-600">{k.program_studi}</p>
                        <p className="text-xs text-slate-500">Dosen: {k.dosen_ids.length} orang</p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          className="border-blue-600 text-blue-600"
                          onClick={() => {
                            setEditingKelas(k);
                            setKelasForm(k);
                            setKelasDialog(true);
                          }}
                          data-testid={`edit-kelas-${k.id}`}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="outline" size="sm" className="border-red-600 text-red-600">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Hapus Kelas?</AlertDialogTitle>
                              <AlertDialogDescription>Apakah Anda yakin ingin menghapus {k.nama_kelas}?</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Batal</AlertDialogCancel>
                              <AlertDialogAction onClick={() => handleDeleteKelas(k.id)} className="bg-red-600 hover:bg-red-700">
                                Hapus
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Soal Tab */}
          <TabsContent value="soal">
            <Card className="glassmorphism">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-blue-900">
                    <FileText className="w-5 h-5 mr-2" />
                    Manajemen Soal ({soal.length})
                  </CardTitle>
                  <div className="flex gap-2">
                    <Button onClick={handleDownloadTemplateSoal} variant="outline" className="border-blue-600 text-blue-600" data-testid="download-template-soal-btn">
                      <Download className="w-4 h-4 mr-2" />
                      Template
                    </Button>
                    <Button
                      onClick={() => document.getElementById("upload-soal").click()}
                      variant="outline"
                      className="border-green-600 text-green-600"
                      data-testid="upload-soal-btn"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      Upload
                    </Button>
                    <input
                      id="upload-soal"
                      type="file"
                      accept=".xlsx,.xls"
                      className="hidden"
                      onChange={handleUploadSoal}
                    />
                    <Button
                      onClick={() => {
                        setEditingSoal(null);
                        setSoalForm({
                          tipe: "pilihan_ganda",
                          soal: "",
                          opsi_a: "",
                          opsi_b: "",
                          opsi_c: "",
                          opsi_d: "",
                          jawaban_benar: "",
                          bobot: 1,
                        });
                        setSoalDialog(true);
                      }}
                      className="bg-blue-600 hover:bg-blue-700"
                      data-testid="add-soal-btn"
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      Tambah Soal
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-2">
                    {soal.map((s) => (
                      <div key={s.id} className="flex justify-between items-start p-3 border rounded-lg bg-white" data-testid={`soal-item-${s.id}`}>
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className={`px-2 py-1 text-xs rounded ${s.tipe === "pilihan_ganda" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}`}>
                              {s.tipe === "pilihan_ganda" ? "Pilihan Ganda" : "Essay"}
                            </span>
                            <span className="px-2 py-1 text-xs rounded bg-slate-100 text-slate-700">Bobot: {s.bobot}</span>
                          </div>
                          <p className="font-medium text-blue-900">{s.soal}</p>
                          {s.tipe === "pilihan_ganda" && (
                            <div className="mt-2 text-sm text-slate-600 grid grid-cols-2 gap-1">
                              <p>A. {s.opsi_a}</p>
                              <p>B. {s.opsi_b}</p>
                              <p>C. {s.opsi_c}</p>
                              <p>D. {s.opsi_d}</p>
                              <p className="col-span-2 text-green-600">Jawaban: {s.jawaban_benar}</p>
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-blue-600 text-blue-600"
                            onClick={() => {
                              setEditingSoal(s);
                              setSoalForm(s);
                              setSoalDialog(true);
                            }}
                            data-testid={`edit-soal-${s.id}`}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="border-red-600 text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Hapus Soal?</AlertDialogTitle>
                                <AlertDialogDescription>Apakah Anda yakin ingin menghapus soal ini?</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteSoal(s.id)} className="bg-red-600 hover:bg-red-700">
                                  Hapus
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Ujian Tab */}
          <TabsContent value="ujian">
            <Card className="glassmorphism">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle className="flex items-center text-blue-900">
                    <BookOpen className="w-5 h-5 mr-2" />
                    Manajemen Ujian ({ujian.length})
                  </CardTitle>
                  <Button
                    onClick={() => {
                      setEditingUjian(null);
                      setUjianForm({
                        judul: "",
                        kelas_id: "",
                        deskripsi: "",
                        durasi_menit: 60,
                        tanggal_mulai: "",
                        tanggal_selesai: "",
                        soal_ids: [],
                        status: "tertutup",
                      });
                      setUjianDialog(true);
                    }}
                    className="bg-blue-600 hover:bg-blue-700"
                    data-testid="add-ujian-btn"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Tambah Ujian
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[500px]">
                  <div className="space-y-3">
                    {ujian.map((u) => (
                      <div key={u.id} className="p-4 border rounded-lg bg-white" data-testid={`ujian-item-${u.id}`}>
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex-1">
                            <h3 className="font-semibold text-lg text-blue-900">{u.judul}</h3>
                            <p className="text-sm text-slate-600 mt-1">{u.deskripsi}</p>
                            <p className="text-sm text-slate-600 mt-1">Kelas: {u.kelas_nama}</p>
                            <div className="flex gap-3 mt-2 text-sm">
                              <span>Durasi: {u.durasi_menit} menit</span>
                              <span>Soal: {u.soal_ids.length}</span>
                              <span className={`px-2 py-1 rounded ${u.status === "terbuka" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"}`}>
                                {u.status === "terbuka" ? "Terbuka" : "Tertutup"}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2 flex-wrap">
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-blue-600 text-blue-600"
                            onClick={() => {
                              setEditingUjian(u);
                              setUjianForm(u);
                              setUjianDialog(true);
                            }}
                            data-testid={`edit-ujian-${u.id}`}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Edit
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className={u.status === "terbuka" ? "border-red-600 text-red-600" : "border-green-600 text-green-600"}
                            onClick={() => handleToggleUjianStatus(u.id, u.status)}
                            data-testid={`toggle-ujian-${u.id}`}
                          >
                            {u.status === "terbuka" ? "Tutup" : "Buka"}
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-purple-600 text-purple-600"
                            onClick={() => handleViewHasil(u.id)}
                            data-testid={`view-hasil-${u.id}`}
                          >
                            Lihat Hasil
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            className="border-blue-600 text-blue-600"
                            onClick={() => handleExportHasil(u.id)}
                            data-testid={`export-hasil-${u.id}`}
                          >
                            <Download className="w-4 h-4 mr-1" />
                            Export
                          </Button>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="outline" size="sm" className="border-red-600 text-red-600">
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>Hapus Ujian?</AlertDialogTitle>
                                <AlertDialogDescription>Apakah Anda yakin ingin menghapus {u.judul}?</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteUjian(u.id)} className="bg-red-600 hover:bg-red-700">
                                  Hapus
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs */}
      {/* Dosen Dialog */}
      <Dialog open={dosenDialog} onOpenChange={setDosenDialog}>
        <DialogContent data-testid="dosen-dialog">
          <DialogHeader>
            <DialogTitle>{editingDosen ? "Edit Dosen" : "Tambah Dosen"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveDosen} className="space-y-4">
            <div className="space-y-2">
              <Label>Username</Label>
              <Input
                value={dosenForm.username}
                onChange={(e) => setDosenForm({ ...dosenForm, username: e.target.value })}
                required
                data-testid="dosen-username-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Nama Lengkap</Label>
              <Input
                value={dosenForm.nama_lengkap}
                onChange={(e) => setDosenForm({ ...dosenForm, nama_lengkap: e.target.value })}
                required
                data-testid="dosen-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Password {editingDosen && "(kosongkan jika tidak ingin mengubah)"}</Label>
              <Input
                type="password"
                value={dosenForm.password}
                onChange={(e) => setDosenForm({ ...dosenForm, password: e.target.value })}
                required={!editingDosen}
                data-testid="dosen-password-input"
              />
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="save-dosen-btn">
              Simpan
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Kelas Dialog */}
      <Dialog open={kelasDialog} onOpenChange={setKelasDialog}>
        <DialogContent data-testid="kelas-dialog">
          <DialogHeader>
            <DialogTitle>{editingKelas ? "Edit Kelas" : "Tambah Kelas"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveKelas} className="space-y-4">
            <div className="space-y-2">
              <Label>Nama Kelas</Label>
              <Input
                value={kelasForm.nama_kelas}
                onChange={(e) => setKelasForm({ ...kelasForm, nama_kelas: e.target.value })}
                required
                data-testid="kelas-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Program Studi</Label>
              <Select
                value={kelasForm.program_studi}
                onValueChange={(value) => setKelasForm({ ...kelasForm, program_studi: value })}
                required
              >
                <SelectTrigger data-testid="kelas-prodi-select">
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
              <Label>Dosen (Pilih beberapa)</Label>
              <div className="border rounded-md p-3 max-h-40 overflow-y-auto space-y-2">
                {dosen.map((d) => (
                  <div key={d.id} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={kelasForm.dosen_ids.includes(d.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setKelasForm({ ...kelasForm, dosen_ids: [...kelasForm.dosen_ids, d.id] });
                        } else {
                          setKelasForm({ ...kelasForm, dosen_ids: kelasForm.dosen_ids.filter((id) => id !== d.id) });
                        }
                      }}
                      className="rounded"
                    />
                    <label className="text-sm">{d.nama_lengkap}</label>
                  </div>
                ))}
              </div>
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="save-kelas-btn">
              Simpan
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Soal Dialog */}
      <Dialog open={soalDialog} onOpenChange={setSoalDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="soal-dialog">
          <DialogHeader>
            <DialogTitle>{editingSoal ? "Edit Soal" : "Tambah Soal"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveSoal} className="space-y-4">
            <div className="space-y-2">
              <Label>Tipe Soal</Label>
              <Select
                value={soalForm.tipe}
                onValueChange={(value) => setSoalForm({ ...soalForm, tipe: value })}
                required
              >
                <SelectTrigger data-testid="soal-type-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="pilihan_ganda">Pilihan Ganda</SelectItem>
                  <SelectItem value="essay">Essay</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Soal</Label>
              <Textarea
                value={soalForm.soal}
                onChange={(e) => setSoalForm({ ...soalForm, soal: e.target.value })}
                required
                rows={3}
                data-testid="soal-question-input"
              />
            </div>
            {soalForm.tipe === "pilihan_ganda" && (
              <>
                <div className="space-y-2">
                  <Label>Opsi A</Label>
                  <Input
                    value={soalForm.opsi_a}
                    onChange={(e) => setSoalForm({ ...soalForm, opsi_a: e.target.value })}
                    required
                    data-testid="soal-option-a-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Opsi B</Label>
                  <Input
                    value={soalForm.opsi_b}
                    onChange={(e) => setSoalForm({ ...soalForm, opsi_b: e.target.value })}
                    required
                    data-testid="soal-option-b-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Opsi C</Label>
                  <Input
                    value={soalForm.opsi_c}
                    onChange={(e) => setSoalForm({ ...soalForm, opsi_c: e.target.value })}
                    required
                    data-testid="soal-option-c-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Opsi D</Label>
                  <Input
                    value={soalForm.opsi_d}
                    onChange={(e) => setSoalForm({ ...soalForm, opsi_d: e.target.value })}
                    required
                    data-testid="soal-option-d-input"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Jawaban Benar (A/B/C/D)</Label>
                  <Select
                    value={soalForm.jawaban_benar}
                    onValueChange={(value) => setSoalForm({ ...soalForm, jawaban_benar: value })}
                    required
                  >
                    <SelectTrigger data-testid="soal-answer-select">
                      <SelectValue placeholder="Pilih jawaban" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="A">A</SelectItem>
                      <SelectItem value="B">B</SelectItem>
                      <SelectItem value="C">C</SelectItem>
                      <SelectItem value="D">D</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </>
            )}
            <div className="space-y-2">
              <Label>Bobot (1-10)</Label>
              <Input
                type="number"
                min="1"
                max="10"
                value={soalForm.bobot}
                onChange={(e) => setSoalForm({ ...soalForm, bobot: parseInt(e.target.value) })}
                required
                data-testid="soal-weight-input"
              />
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="save-soal-btn">
              Simpan
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Ujian Dialog */}
      <Dialog open={ujianDialog} onOpenChange={setUjianDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto" data-testid="ujian-dialog">
          <DialogHeader>
            <DialogTitle>{editingUjian ? "Edit Ujian" : "Tambah Ujian"}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveUjian} className="space-y-4">
            <div className="space-y-2">
              <Label>Judul Ujian</Label>
              <Input
                value={ujianForm.judul}
                onChange={(e) => setUjianForm({ ...ujianForm, judul: e.target.value })}
                required
                data-testid="ujian-title-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Kelas</Label>
              <Select
                value={ujianForm.kelas_id}
                onValueChange={(value) => setUjianForm({ ...ujianForm, kelas_id: value })}
                required
              >
                <SelectTrigger data-testid="ujian-kelas-select">
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  {kelas.map((k) => (
                    <SelectItem key={k.id} value={k.id}>
                      {k.nama_kelas} - {k.program_studi}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Deskripsi</Label>
              <Textarea
                value={ujianForm.deskripsi}
                onChange={(e) => setUjianForm({ ...ujianForm, deskripsi: e.target.value })}
                rows={2}
                data-testid="ujian-description-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Durasi (menit)</Label>
              <Input
                type="number"
                min="1"
                value={ujianForm.durasi_menit}
                onChange={(e) => setUjianForm({ ...ujianForm, durasi_menit: parseInt(e.target.value) })}
                required
                data-testid="ujian-duration-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Tanggal Mulai</Label>
              <Input
                type="datetime-local"
                value={ujianForm.tanggal_mulai}
                onChange={(e) => setUjianForm({ ...ujianForm, tanggal_mulai: e.target.value })}
                required
                data-testid="ujian-start-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Tanggal Selesai</Label>
              <Input
                type="datetime-local"
                value={ujianForm.tanggal_selesai}
                onChange={(e) => setUjianForm({ ...ujianForm, tanggal_selesai: e.target.value })}
                required
                data-testid="ujian-end-input"
              />
            </div>
            <div className="space-y-2">
              <Label>Pilih Soal</Label>
              <ScrollArea className="border rounded-md p-3 h-40">
                <div className="space-y-2">
                  {soal.map((s) => (
                    <div key={s.id} className="flex items-start space-x-2">
                      <input
                        type="checkbox"
                        checked={ujianForm.soal_ids.includes(s.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setUjianForm({ ...ujianForm, soal_ids: [...ujianForm.soal_ids, s.id] });
                          } else {
                            setUjianForm({ ...ujianForm, soal_ids: ujianForm.soal_ids.filter((id) => id !== s.id) });
                          }
                        }}
                        className="mt-1 rounded"
                      />
                      <label className="text-sm flex-1">{s.soal}</label>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
            <div className="space-y-2">
              <Label>Status</Label>
              <Select
                value={ujianForm.status}
                onValueChange={(value) => setUjianForm({ ...ujianForm, status: value })}
                required
              >
                <SelectTrigger data-testid="ujian-status-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="tertutup">Tertutup</SelectItem>
                  <SelectItem value="terbuka">Terbuka</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="save-ujian-btn">
              Simpan
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Hasil Ujian Dialog */}
      <Dialog open={hasilDialog} onOpenChange={setHasilDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh]" data-testid="hasil-dialog">
          <DialogHeader>
            <DialogTitle>Hasil Ujian</DialogTitle>
            <DialogDescription>{hasilUjian.length} peserta</DialogDescription>
          </DialogHeader>
          <ScrollArea className="h-[500px]">
            <div className="space-y-3">
              {hasilUjian.map((h) => (
                <div key={h.id} className="p-4 border rounded-lg bg-white" data-testid={`hasil-detail-${h.id}`}>
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <p className="font-semibold text-blue-900">{h.mahasiswa_nama}</p>
                      <p className="text-sm text-slate-600">NIM: {h.mahasiswa_nim}</p>
                      <p className="text-sm text-slate-600">
                        Submit: {new Date(h.submitted_at).toLocaleString('id-ID')}
                      </p>
                    </div>
                    <div className="text-right">
                      {h.nilai !== null ? (
                        <p className="text-2xl font-bold text-green-600">{h.nilai.toFixed(2)}</p>
                      ) : (
                        <p className="text-amber-600">Perlu review</p>
                      )}
                    </div>
                  </div>
                  <div className="flex gap-2 mt-3">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-blue-600 text-blue-600"
                      onClick={() => {
                        setSelectedHasil(h.id);
                        setFeedbackDialog(true);
                      }}
                      data-testid={`feedback-btn-${h.id}`}
                    >
                      Beri Feedback
                    </Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="border-red-600 text-red-600">
                          <Trash2 className="w-4 h-4 mr-1" />
                          Hapus
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Hapus Hasil?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Mahasiswa dapat mengulang ujian setelah hasil dihapus.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Batal</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDeleteHasil(h.id)} className="bg-red-600 hover:bg-red-700">
                            Hapus
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        </DialogContent>
      </Dialog>

      {/* Feedback Dialog */}
      <Dialog open={feedbackDialog} onOpenChange={setFeedbackDialog}>
        <DialogContent data-testid="feedback-dialog">
          <DialogHeader>
            <DialogTitle>Beri Feedback</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSendFeedback} className="space-y-4">
            <div className="space-y-2">
              <Label>Pesan Feedback</Label>
              <Textarea
                value={feedbackText}
                onChange={(e) => setFeedbackText(e.target.value)}
                rows={5}
                required
                placeholder="Tuliskan feedback untuk mahasiswa..."
                data-testid="feedback-text-input"
              />
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="send-feedback-btn">
              Kirim Feedback
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
