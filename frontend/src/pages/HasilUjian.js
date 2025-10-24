import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { axiosInstance } from "../App";
import { toast } from "sonner";
import { ArrowLeft, Award, MessageCircle, Send } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";

export default function HasilUjian({ user }) {
  const navigate = useNavigate();
  const [hasilList, setHasilList] = useState([]);
  const [selectedHasil, setSelectedHasil] = useState(null);
  const [feedbackDialog, setFeedbackDialog] = useState(false);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadHasil();
  }, []);

  const loadHasil = async () => {
    try {
      const res = await axiosInstance.get("/hasil-ujian/mahasiswa");
      setHasilList(res.data);
    } catch (error) {
      toast.error("Gagal memuat hasil ujian");
    } finally {
      setLoading(false);
    }
  };

  const handleSendReply = async (e) => {
    e.preventDefault();
    try {
      await axiosInstance.post("/feedback/reply", {
        feedback_id: selectedHasil.feedback.id,
        pesan: replyText,
      });
      toast.success("Balasan berhasil dikirim");
      setReplyText("");
      setFeedbackDialog(false);
      loadHasil();
    } catch (error) {
      toast.error("Gagal mengirim balasan");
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
              <p className="text-xs text-slate-600">Hasil Ujian</p>
            </div>
          </div>
          <Button variant="outline" onClick={() => navigate("/dashboard")} className="border-blue-600 text-blue-600" data-testid="back-btn">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Kembali ke Dashboard
          </Button>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8" data-testid="hasil-ujian-page">
        <Card className="glassmorphism mb-8">
          <CardHeader>
            <CardTitle className="flex items-center text-blue-900">
              <Award className="w-5 h-5 mr-2" />
              Riwayat Hasil Ujian
            </CardTitle>
            <CardDescription>Total ujian yang sudah dikerjakan: {hasilList.length}</CardDescription>
          </CardHeader>
        </Card>

        {hasilList.length === 0 ? (
          <Card className="glassmorphism">
            <CardContent className="py-16">
              <div className="text-center text-slate-600">
                <Award className="w-16 h-16 mx-auto mb-4 text-slate-400" />
                <p className="text-lg">Belum ada hasil ujian</p>
                <p className="text-sm mt-2">Silakan kerjakan ujian yang tersedia di dashboard</p>
                <Button onClick={() => navigate("/dashboard")} className="mt-6 bg-blue-600 hover:bg-blue-700">
                  Ke Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-6">
            {hasilList.map((hasil) => (
              <Card key={hasil.id} className="glassmorphism hover:shadow-lg transition-shadow" data-testid={`hasil-card-${hasil.id}`}>
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <CardTitle className="text-blue-900">{hasil.ujian_judul}</CardTitle>
                      <CardDescription className="mt-2">
                        Dikumpulkan: {new Date(hasil.submitted_at).toLocaleString('id-ID', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      {hasil.nilai !== null ? (
                        <div>
                          <p className="text-sm text-slate-600 mb-1">Nilai</p>
                          <p className="text-4xl font-bold text-green-600" data-testid={`nilai-${hasil.id}`}>{hasil.nilai.toFixed(2)}</p>
                          <p className="text-sm text-slate-600 mt-1">
                            {hasil.nilai >= 80 ? "Sangat Baik" : hasil.nilai >= 70 ? "Baik" : hasil.nilai >= 60 ? "Cukup" : "Perlu Perbaikan"}
                          </p>
                        </div>
                      ) : (
                        <div className="p-4 bg-amber-50 rounded-lg">
                          <p className="text-amber-600 font-medium">Menunggu Penilaian</p>
                          <p className="text-xs text-amber-600 mt-1">Dosen sedang menilai essay</p>
                        </div>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {/* Feedback Section */}
                  {hasil.feedback ? (
                    <div className="mt-4 p-4 bg-blue-50 rounded-lg" data-testid={`feedback-section-${hasil.id}`}>
                      <div className="flex items-start space-x-3">
                        <div className="p-2 bg-blue-600 rounded-full">
                          <MessageCircle className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1">
                          <div className="flex justify-between items-start mb-2">
                            <div>
                              <p className="font-semibold text-blue-900">{hasil.feedback.dosen_nama}</p>
                              <p className="text-xs text-slate-600">
                                {new Date(hasil.feedback.created_at).toLocaleDateString('id-ID')}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="border-blue-600 text-blue-600"
                              onClick={() => {
                                setSelectedHasil(hasil);
                                setFeedbackDialog(true);
                              }}
                              data-testid={`reply-btn-${hasil.id}`}
                            >
                              <Send className="w-4 h-4 mr-2" />
                              Balas
                            </Button>
                          </div>
                          <p className="text-slate-700 leading-relaxed">{hasil.feedback.pesan}</p>

                          {/* Replies */}
                          {hasil.feedback.replies && hasil.feedback.replies.length > 0 && (
                            <div className="mt-4 space-y-3 pl-4 border-l-2 border-blue-300">
                              {hasil.feedback.replies.map((reply) => (
                                <div key={reply.id} className="bg-white p-3 rounded-lg">
                                  <div className="flex justify-between items-start mb-1">
                                    <p className="font-medium text-sm text-blue-900">{reply.user_nama}</p>
                                    <p className="text-xs text-slate-500">
                                      {new Date(reply.created_at).toLocaleDateString('id-ID')}
                                    </p>
                                  </div>
                                  <p className="text-sm text-slate-700">{reply.pesan}</p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mt-4 p-4 bg-slate-50 rounded-lg text-center">
                      <p className="text-slate-600 text-sm">Belum ada feedback dari dosen</p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Reply Dialog */}
      <Dialog open={feedbackDialog} onOpenChange={setFeedbackDialog}>
        <DialogContent data-testid="reply-dialog">
          <DialogHeader>
            <DialogTitle>Balas Feedback</DialogTitle>
          </DialogHeader>
          {selectedHasil && (
            <div className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-sm font-medium text-slate-700">Feedback dari {selectedHasil.feedback.dosen_nama}:</p>
                <p className="text-sm text-slate-600 mt-1">{selectedHasil.feedback.pesan}</p>
              </div>
              <form onSubmit={handleSendReply} className="space-y-4">
                <div className="space-y-2">
                  <Label>Balasan Anda</Label>
                  <Textarea
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    rows={5}
                    required
                    placeholder="Tulis balasan Anda..."
                    data-testid="reply-input"
                  />
                </div>
                <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700" data-testid="send-reply-btn">
                  <Send className="w-4 h-4 mr-2" />
                  Kirim Balasan
                </Button>
              </form>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}