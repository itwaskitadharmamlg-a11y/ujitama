import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BookOpen, Clock, Award, Users } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-slate-100">
      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <img
              src="https://iili.io/KgEBP7s.png"
              alt="Logo Universitas Waskita Dharma"
              className="h-14 w-14 object-contain"
            />
            <div>
              <h1 className="text-xl font-bold text-blue-900">UNIVERSITAS WASKITA DHARMA</h1>
              <p className="text-xs text-slate-600">Values of Knowledge Skills & Attitude</p>
            </div>
          </div>
          <div className="flex space-x-3">
            <Link to="/login">
              <Button variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50" data-testid="header-login-btn">
                Login
              </Button>
            </Link>
            <Link to="/register">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white" data-testid="header-register-btn">
                Daftar
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-16 md:py-24">
        <div className="text-center max-w-4xl mx-auto animate-fade-in">
          <div className="mb-8 animate-float">
            <div className="inline-block p-4 bg-blue-100 rounded-full">
              <BookOpen className="w-16 h-16 text-blue-600" />
            </div>
          </div>
          <h2 className="text-4xl md:text-5xl lg:text-6xl font-bold text-blue-900 mb-6">
            Sistem Ujian Online
          </h2>
          <p className="text-base md:text-lg text-slate-600 mb-8 leading-relaxed">
            Selamat datang di platform ujian online Universitas Waskita Dharma. 
            Sistem yang dirancang untuk memberikan pengalaman ujian yang profesional, 
            aman, dan mudah digunakan.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <Link to="/login">
              <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white px-8" data-testid="hero-login-btn">
                Login Mahasiswa
              </Button>
            </Link>
            <Link to="/register">
              <Button size="lg" variant="outline" className="border-blue-600 text-blue-600 hover:bg-blue-50 px-8" data-testid="hero-register-btn">
                Daftar Akun Baru
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glassmorphism rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
              <Clock className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-blue-900 mb-3">Waktu Real-time</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Timer otomatis dengan auto-save untuk memastikan jawaban Anda tersimpan dengan aman
            </p>
          </div>

          <div className="glassmorphism rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
              <Award className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-blue-900 mb-3">Hasil Instan</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Dapatkan nilai ujian pilihan ganda secara otomatis setelah submit
            </p>
          </div>

          <div className="glassmorphism rounded-2xl p-8 text-center hover:shadow-xl transition-all duration-300 transform hover:-translate-y-2">
            <div className="inline-block p-4 bg-blue-100 rounded-full mb-4">
              <Users className="w-8 h-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-semibold text-blue-900 mb-3">Feedback Dosen</h3>
            <p className="text-slate-600 text-sm leading-relaxed">
              Komunikasi dua arah dengan dosen untuk mendapatkan masukan atas hasil ujian
            </p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-blue-900 text-white py-8 mt-16">
        <div className="container mx-auto px-4 text-center">
          <p className="text-sm">© 2025 Sistem Ujian Universitas Waskita Dharma</p>
        </div>
      </footer>
    </div>
  );
}