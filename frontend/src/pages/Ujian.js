import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { Clock, ChevronLeft, ChevronRight, Send, AlertCircle } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

export default function Ujian({ user }) {
  const { ujianId } = useParams();
  const navigate = useNavigate();
  const [ujian, setUjian] = useState(null);
  const [soal, setSoal] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [jawaban, setJawaban] = useState({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showSubmitDialog, setShowSubmitDialog] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    loadUjian();
  }, [ujianId]);

  useEffect(() => {
    if (timeLeft > 0) {
      const timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            handleAutoSubmit();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [timeLeft]);

  // Auto-save every 30 seconds
  useEffect(() => {
    if (ujian) {
      const autoSave = setInterval(() => {
        localStorage.setItem(`ujian_${ujianId}`, JSON.stringify(jawaban));
      }, 30000);
      return () => clearInterval(autoSave);
    }
  }, [jawaban, ujianId, ujian]);

  const loadUjian = async () => {
    try {
      const res = await axiosInstance.get(`/ujian/${ujianId}`);
      setUjian(res.data);
      setSoal(res.data.soal || []);
      setTimeLeft(res.data.durasi_menit * 60);

      // Load saved answers
      const saved = localStorage.getItem(`ujian_${ujianId}`);
      if (saved) {
        setJawaban(JSON.parse(saved));
      }

      setLoading(false);
    } catch (error) {
      toast.error("Gagal memuat ujian");
      navigate("/dashboard");
    }
  };

  const handleAutoSubmit = async () => {
    toast.info("Waktu habis! Ujian akan otomatis dikumpulkan.");
    await handleSubmit();
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      await axiosInstance.post("/hasil-ujian/submit", {
        ujian_id: ujianId,
        jawaban: jawaban,
      });
      localStorage.removeItem(`ujian_${ujianId}`);
      toast.success("Ujian berhasil dikumpulkan!");
      navigate("/hasil-ujian");
    } catch (error) {
      toast.error(error.response?.data?.detail || "Gagal mengumpulkan ujian");
      setSubmitting(false);
    }
  };

  const formatTime = (seconds) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const progress = ((currentIndex + 1) / soal.length) * 100;
  const answeredCount = Object.keys(jawaban).length;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-slate-600">Memuat ujian...</p>
        </div>
      </div>
    );
  }

  const currentSoal = soal[currentIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100" data-testid="ujian-page">
      {/* Fixed Header */}
      <div className="fixed top-0 left-0 right-0 bg-white/90 backdrop-blur-md shadow-md z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-bold text-blue-900">{ujian.judul}</h1>
              <p className="text-sm text-slate-600">{user.nama_lengkap} - {user.nim}</p>
            </div>
            <div className="flex items-center space-x-6">
              <div className="text-center">
                <p className="text-sm text-slate-600">Waktu Tersisa</p>
                <p className={`text-2xl font-bold ${timeLeft < 300 ? "text-red-600" : "text-blue-900"}`} data-testid="timer">
                  <Clock className="w-5 h-5 inline mr-2" />
                  {formatTime(timeLeft)}
                </p>
              </div>
              <div className="text-center">
                <p className="text-sm text-slate-600">Soal Dijawab</p>
                <p className="text-2xl font-bold text-blue-900" data-testid="answered-count">
                  {answeredCount} / {soal.length}
                </p>
              </div>
            </div>
          </div>
          <Progress value={progress} className="mt-3 h-2" />
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 pt-32 pb-8">
        <Card className="glassmorphism max-w-4xl mx-auto" data-testid="soal-card">
          <CardHeader>
            <CardTitle className="flex justify-between items-center">
              <span>
                Soal {currentIndex + 1} dari {soal.length}
              </span>
              <span className={`text-sm px-3 py-1 rounded ${currentSoal.tipe === "pilihan_ganda" ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"}`}>
                {currentSoal.tipe === "pilihan_ganda" ? "Pilihan Ganda" : "Essay"}
              </span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Question */}
            <div className="p-4 bg-blue-50 rounded-lg">
              <p className="text-lg text-blue-900 leading-relaxed" data-testid="question-text">
                {currentSoal.soal}
              </p>
            </div>

            {/* Answer Section */}
            {currentSoal.tipe === "pilihan_ganda" ? (
              <RadioGroup
                value={jawaban[currentSoal.id] || ""}
                onValueChange={(value) => {
                  setJawaban({ ...jawaban, [currentSoal.id]: value });
                  localStorage.setItem(`ujian_${ujianId}`, JSON.stringify({ ...jawaban, [currentSoal.id]: value }));
                }}
                className="space-y-3"
                data-testid="mcq-options"
              >
                {["A", "B", "C", "D"].map((option) => {
                  const optionKey = `opsi_${option.toLowerCase()}`;
                  return (
                    <div key={option} className="flex items-center space-x-3 p-4 border-2 rounded-lg hover:bg-blue-50 transition-colors cursor-pointer">
                      <RadioGroupItem value={option} id={`option-${option}`} data-testid={`option-${option}`} />
                      <Label htmlFor={`option-${option}`} className="flex-1 cursor-pointer text-base">
                        <span className="font-semibold mr-2">{option}.</span>
                        {currentSoal[optionKey]}
                      </Label>
                    </div>
                  );
                })}
              </RadioGroup>
            ) : (
              <div className="space-y-2">
                <Label>Jawaban Essay</Label>
                <Textarea
                  value={jawaban[currentSoal.id] || ""}
                  onChange={(e) => {
                    setJawaban({ ...jawaban, [currentSoal.id]: e.target.value });
                    localStorage.setItem(`ujian_${ujianId}`, JSON.stringify({ ...jawaban, [currentSoal.id]: e.target.value }));
                  }}
                  rows={10}
                  placeholder="Tulis jawaban Anda di sini..."
                  className="text-base"
                  data-testid="essay-input"
                />
              </div>
            )}

            {/* Navigation */}
            <div className="flex justify-between items-center pt-6 border-t">
              <Button
                variant="outline"
                onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
                disabled={currentIndex === 0}
                className="border-blue-600 text-blue-600"
                data-testid="prev-btn"
              >
                <ChevronLeft className="w-4 h-4 mr-2" />
                Sebelumnya
              </Button>

              {currentIndex === soal.length - 1 ? (
                <Button
                  onClick={() => setShowSubmitDialog(true)}
                  className="bg-green-600 hover:bg-green-700 text-white"
                  data-testid="submit-btn"
                >
                  <Send className="w-4 h-4 mr-2" />
                  Kumpulkan Ujian
                </Button>
              ) : (
                <Button
                  onClick={() => setCurrentIndex(Math.min(soal.length - 1, currentIndex + 1))}
                  className="bg-blue-600 hover:bg-blue-700 text-white"
                  data-testid="next-btn"
                >
                  Berikutnya
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Question Navigator */}
        <Card className="glassmorphism max-w-4xl mx-auto mt-6">
          <CardHeader>
            <CardTitle className="text-base">Navigasi Soal</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-10 gap-2">
              {soal.map((s, index) => (
                <button
                  key={s.id}
                  onClick={() => setCurrentIndex(index)}
                  className={`w-full aspect-square rounded-lg font-medium transition-all ${
                    index === currentIndex
                      ? "bg-blue-600 text-white scale-110"
                      : jawaban[s.id]
                      ? "bg-green-100 text-green-700 border-2 border-green-600"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                  data-testid={`nav-soal-${index + 1}`}
                >
                  {index + 1}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submit Confirmation Dialog */}
      <AlertDialog open={showSubmitDialog} onOpenChange={setShowSubmitDialog}>
        <AlertDialogContent data-testid="submit-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center">
              <AlertCircle className="w-5 h-5 mr-2 text-amber-600" />
              Kumpulkan Ujian?
            </AlertDialogTitle>
            <AlertDialogDescription className="space-y-2">
              <p>Apakah Anda yakin ingin mengumpulkan ujian sekarang?</p>
              <p className="font-semibold">
                Soal dijawab: {answeredCount} dari {soal.length}
              </p>
              {answeredCount < soal.length && (
                <p className="text-red-600">Peringatan: Masih ada {soal.length - answeredCount} soal yang belum dijawab!</p>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="cancel-submit-btn">Periksa Lagi</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleSubmit}
              disabled={submitting}
              className="bg-green-600 hover:bg-green-700"
              data-testid="confirm-submit-btn"
            >
              {submitting ? "Mengumpulkan..." : "Ya, Kumpulkan"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}