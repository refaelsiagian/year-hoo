import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Kebijakan Privasi (Privacy Policy) | Year!hoo",
  description:
    "Kebijakan Privasi layanan website dan fitur Komunitas Year!hoo terkait penggunaan data akun Google, unggahan konten, dan perlindungan data pengguna.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="flex flex-col min-h-screen w-full text-gray-800">
      {/* Minimal Header without extra navbar links */}
      <header className="fixed top-0 left-0 right-0 z-50 glass border-b border-white/20 py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <Image src="/logo-2.svg" alt="Year!hoo Icon" width={40} height={40} className="object-contain" />
            <Image
              src="/logo-1.svg"
              alt="Year!hoo Text"
              width={140}
              height={40}
              className="object-contain hidden sm:block"
            />
          </Link>

          <Link
            href="/"
            className="text-sm font-bold text-primary hover:text-primary-dark transition-colors"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </header>

      <main className="flex-grow pt-28 sm:pt-32 pb-12 px-4 sm:px-6 w-full max-w-7xl mx-auto space-y-12">
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-block glass px-6 py-2 rounded-full text-primary font-bold text-sm mb-2 border-primary/20">
            🔒 Privasi &amp; Keamanan Data
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900">
            Kebijakan Privasi (Privacy Policy)
          </h1>
          <p className="text-gray-600 px-4">
            Kebijakan Privasi ini menjelaskan bagaimana <strong>Year!hoo</strong> mengumpulkan,
            menggunakan, dan melindungi informasi Anda saat menggunakan website serta fitur Komunitas Year!hoo.
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-8">
          <div className="glass p-8 sm:p-10 rounded-[2rem] space-y-6 relative overflow-hidden shadow-sm">
            <div className="absolute top-0 right-0 w-64 h-64 bg-primary/5 blur-[50px] rounded-full -translate-y-1/2 translate-x-1/2 z-[-1]"></div>

            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center text-lg">
                  👤
                </span>
                Informasi yang Kami Kumpulkan
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-600 leading-relaxed text-sm sm:text-base">
                <li>
                  <strong>Data Akun Google (OAuth):</strong> Saat Anda memilih masuk menggunakan
                  fitur <em>Masuk dengan Google</em> di halaman Komunitas, kami hanya menerima
                  informasi profil dasar berupa <strong>nama tampilan</strong>,{" "}
                  <strong>alamat email</strong>, dan <strong>foto profil (avatar)</strong>.
                </li>
                <li>
                  <strong>Konten yang Anda Bagikan:</strong> Teks cerita, topik, kutipan produk,
                  serta foto yang secara sukarela Anda unggah pada halaman Komunitas.
                </li>
                <li>
                  <strong>Cookie Sesi Autentikasi:</strong> Kami menggunakan cookie teknis untuk
                  menjaga status login Anda tetap aktif dan aman selama menggunakan situs.
                </li>
              </ul>
            </section>

            <div className="h-px w-full bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-blue-500/10 text-blue-600 flex items-center justify-center text-lg">
                  ⚙️
                </span>
                Cara Kami Menggunakan Informasi
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-600 leading-relaxed text-sm sm:text-base">
                <li>
                  Mengautentikasi akun Anda agar dapat membuat, mengelola, atau menghapus postingan
                  Anda sendiri di Komunitas Year!hoo.
                </li>
                <li>
                  Menampilkan nama dan foto profil Anda di samping postingan yang Anda bagikan di
                  feed Komunitas.
                </li>
                <li>
                  Menjaga keamanan komunitas, mencegah spam, serta melakukan moderasi terhadap konten
                  yang melanggar ketentuan.
                </li>
                <li>
                  Kami <strong>tidak pernah menjual, menyewakan, atau membagikan</strong> data pribadi
                  Anda kepada pihak ketiga untuk keperluan iklan atau pemasaran.
                </li>
              </ul>
            </section>

            <div className="h-px w-full bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-green-500/10 text-green-600 flex items-center justify-center text-lg">
                  🛡️
                </span>
                Penyimpanan Data &amp; Hak Pengguna
              </h2>
              <ul className="list-disc pl-6 space-y-2 text-gray-600 leading-relaxed text-sm sm:text-base">
                <li>
                  Data autentikasi, profil, postingan, dan gambar komunitas disimpan secara aman
                  menggunakan infrastruktur layanan <strong>Supabase</strong> dengan kontrol akses
                  berbasis peran (<em>Row Level Security</em>).
                </li>
                <li>
                  Anda berhak menghapus postingan Anda kapan saja langsung melalui tombol{" "}
                  <strong>Hapus</strong> pada postingan terkait di halaman Komunitas.
                </li>
                <li>
                  Anda dapat meminta penghapusan akun beserta seluruh data profil dan postingan Anda
                  dengan menghubungi admin kami.
                </li>
              </ul>
            </section>

            <div className="h-px w-full bg-gradient-to-r from-transparent via-gray-200 to-transparent"></div>

            <section className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-900 flex items-center gap-3">
                <span className="w-10 h-10 rounded-full bg-purple-500/10 text-purple-600 flex items-center justify-center text-lg">
                  ✉️
                </span>
                Kontak Kami
              </h2>
              <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
                Jika Anda memiliki pertanyaan mengenai Kebijakan Privasi ini atau ingin mengajukan
                permintaan penghapusan data, silakan hubungi Admin Year!hoo melalui{" "}
                <a
                  href="https://wa.me/6285380492753"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary font-bold hover:underline"
                >
                  WhatsApp Resmi Year!hoo
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>

      <footer className="glass border-t border-white/20 mt-16 sm:mt-24 py-8 sm:py-12">
        <div className="text-center text-sm text-gray-500 pt-6 px-4">
          © {new Date().getFullYear()} Year!hoo. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
