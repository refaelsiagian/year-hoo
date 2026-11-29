"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { products } from "@/lib/products";
import {
  ALL_TOPICS,
  PUBLIC_TOPICS,
  CommunityPost,
  CommunityProfile,
  PostTopic,
  formatPostTime,
} from "@/lib/community";

const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024; // 3 MB

export default function CommunityClient() {
  const searchParams = useSearchParams();
  const quoteParam = searchParams.get("quote");
  const authError = searchParams.get("error");

  const supabase = useMemo(() => createClient(), []);
  const supabaseReady = isSupabaseConfigured();

  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<CommunityProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(supabaseReady);

  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(supabaseReady);
  const [activeFilter, setActiveFilter] = useState<"Semua" | PostTopic>("Semua");

  // Form state
  const [topic, setTopic] = useState<PostTopic>("Cerita");
  const [content, setContent] = useState("");
  const [quotedProductId, setQuotedProductId] = useState<number | "">(() => {
    if (!quoteParam) return "";
    const parsed = Number(quoteParam);
    return products.some((p) => p.id === parsed) ? parsed : "";
  });
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "error" | "success"; text: string } | null>(
    authError === "auth_failed"
      ? { type: "error", text: "Login Google gagal atau dibatalkan. Silakan coba lagi." }
      : null
  );

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const loadPosts = useCallback(async (withLoading = true) => {
    if (!supabase) {
      return;
    }

    if (withLoading) {
      setPostsLoading(true);
    }
    const { data, error } = await supabase
      .from("posts")
      .select(
        "id, user_id, topic, content, image_url, quoted_product_id, created_at, profiles(id, full_name, avatar_url, role)"
      )
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      setFeedback({ type: "error", text: `Gagal memuat postingan komunitas: ${error.message}` });
    } else if (data) {
      const normalized: CommunityPost[] = data.map((row) => {
        const rawProfile = Array.isArray(row.profiles) ? row.profiles[0] : row.profiles;
        return {
          ...row,
          profiles: (rawProfile as CommunityProfile | null) ?? null,
        };
      });
      setPosts(normalized);
    }
    setPostsLoading(false);
  }, [supabase]);

  const loadProfile = useCallback(
    async (currentUser: User | null) => {
      if (!supabase || !currentUser) {
        setProfile(null);
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("id, full_name, avatar_url, role")
        .eq("id", currentUser.id)
        .single();

      if (data) {
        setProfile(data as CommunityProfile);
      }
    },
    [supabase]
  );

  useEffect(() => {
    if (!supabase) {
      return;
    }

    let isMounted = true;

    supabase.auth.getUser().then(({ data }) => {
      if (!isMounted) return;
      const currentUser = data.user ?? null;
      setUser(currentUser);
      loadProfile(currentUser);
      setAuthLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      const currentUser = session?.user ?? null;
      setUser(currentUser);
      loadProfile(currentUser);
    });

    Promise.resolve().then(() => {
      if (isMounted) {
        loadPosts(false);
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [supabase, loadProfile, loadPosts]);

  useEffect(() => {
    return () => {
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const handleGoogleLogin = async () => {
    if (!supabase) return;
    setFeedback(null);
    const redirectTo = `${window.location.origin}/auth/callback?next=/community`;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo },
    });
    if (error) {
      setFeedback({ type: "error", text: "Tidak dapat memulai login Google." });
    }
  };

  const handleLogout = async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setFeedback({ type: "error", text: "File harus berupa gambar (JPG, PNG, atau WebP)." });
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setFeedback({ type: "error", text: "Ukuran foto maksimal 3 MB." });
      return;
    }

    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
    setFeedback(null);
  };

  const clearImage = () => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(null);
    setImagePreview(null);
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !user) return;

    const trimmed = content.trim();
    if (!trimmed) {
      setFeedback({ type: "error", text: "Tuliskan cerita, hobi, atau pesanmu dulu ya!" });
      return;
    }

    setSubmitting(true);
    setFeedback(null);

    let uploadedImageUrl: string | null = null;

    try {
      if (imageFile) {
        const ext = imageFile.name.split(".").pop()?.toLowerCase() || "png";
        const filePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from("community-images")
          .upload(filePath, imageFile, { upsert: false });

        if (uploadError) {
          throw new Error("Gagal mengunggah foto. Pastikan bucket storage sudah aktif.");
        }

        const { data: publicUrlData } = supabase.storage
          .from("community-images")
          .getPublicUrl(filePath);
        uploadedImageUrl = publicUrlData.publicUrl;
      }

      const { error: insertError } = await supabase.from("posts").insert({
        user_id: user.id,
        topic,
        content: trimmed,
        image_url: uploadedImageUrl,
        quoted_product_id: quotedProductId === "" ? null : quotedProductId,
      });

      if (insertError) {
        throw new Error("Gagal memublikasikan postingan. Coba lagi sebentar.");
      }

      setContent("");
      setQuotedProductId("");
      clearImage();
      setFeedback({ type: "success", text: "Postinganmu berhasil dibagikan ke komunitas!" });
      await loadPosts();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Terjadi kesalahan saat memposting.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!supabase || !user) return;
    const { error } = await supabase.from("posts").delete().eq("id", postId);
    if (error) {
      setFeedback({ type: "error", text: "Gagal menghapus postingan." });
      return;
    }
    setPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  const isAdmin = profile?.role === "admin";
  const availableTopics = isAdmin ? ALL_TOPICS : PUBLIC_TOPICS;
  const filteredPosts =
    activeFilter === "Semua" ? posts : posts.filter((p) => p.topic === activeFilter);
  const selectedQuotedProduct =
    quotedProductId !== "" ? products.find((p) => p.id === quotedProductId) : undefined;

  return (
    <div className="flex flex-col min-h-screen w-full text-gray-800">
      {/* Navigation */}
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 shadow-md backdrop-blur-md border-b border-gray-200 py-3"
            : "glass border-b border-white/20 py-4"
        }`}
      >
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

          <nav className="hidden md:flex items-center gap-8 font-medium">
            <Link href="/" className="hover:text-primary transition-colors">
              Home
            </Link>
            <Link href="/catalog" className="hover:text-primary transition-colors">
              Katalog
            </Link>
            <Link href="/community" className="text-primary transition-colors">
              Komunitas
            </Link>
            <Link href="/how-it-works" className="hover:text-primary transition-colors">
              Cara Pesan
            </Link>
          </nav>

          <div className="flex items-center gap-4">
            <Link
              href="/how-it-works"
              className="hidden sm:inline-block bg-primary hover:bg-primary-dark text-white px-6 py-2.5 rounded-full font-bold transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5"
            >
              Pesan Custom
            </Link>

            <button
              className="md:hidden p-2 text-gray-600 hover:text-primary transition-colors"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              aria-label="Toggle Menu"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
                className="w-6 h-6"
              >
                {isMobileMenuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
                )}
              </svg>
            </button>
          </div>
        </div>

        {isMobileMenuOpen && (
          <div className="md:hidden absolute top-full left-0 right-0 bg-white/95 backdrop-blur-md border-b border-gray-200 shadow-lg py-4 px-4 flex flex-col gap-4 font-medium text-center">
            <Link href="/" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-primary">
              Home
            </Link>
            <Link href="/catalog" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-primary">
              Katalog
            </Link>
            <Link href="/community" onClick={() => setIsMobileMenuOpen(false)} className="py-2 text-primary">
              Komunitas
            </Link>
            <Link href="/how-it-works" onClick={() => setIsMobileMenuOpen(false)} className="py-2 hover:text-primary">
              Cara Pesan
            </Link>
          </div>
        )}
      </header>

      <main className="flex-grow pt-28 sm:pt-32 pb-16 px-4 sm:px-6 w-full max-w-4xl mx-auto space-y-8">
        {/* Hero Header */}
        <div className="text-center space-y-3">
          <div className="inline-block glass px-5 py-1.5 rounded-full text-primary font-bold text-xs sm:text-sm border-primary/20">
            💬 Ruang Komunitas Year!hoo
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-gray-900">
            Cerita, Hobi & Showcase
          </h1>
          <p className="text-gray-600 max-w-2xl mx-auto text-sm sm:text-base">
            Bagikan kesukaanmu, hasil cetak atau setup jurnal tabletmu, ceritakan hobimu, dan kutip produk favoritmu bareng teman-teman dan Admin Year!hoo.
          </p>
        </div>

        {/* Notice if Supabase is not configured yet */}
        {!supabaseReady && (
          <div className="glass border-2 border-amber-300/70 bg-amber-50/70 rounded-2xl p-5 text-sm text-amber-900 space-y-1">
            <p className="font-bold">⚠️ Konfigurasi Supabase belum diisi</p>
            <p>
              Untuk mengaktifkan login Google, upload foto, dan feed komunitas secara live, isi{" "}
              <code className="px-1.5 py-0.5 bg-white/80 rounded font-mono text-xs">.env.local</code>{" "}
              mengikuti panduan di <code className="px-1.5 py-0.5 bg-white/80 rounded font-mono text-xs">COMMUNITY_SETUP.md</code>.
            </p>
          </div>
        )}

        {/* Feedback Alert */}
        {feedback && (
          <div
            className={`rounded-2xl px-5 py-3.5 text-sm font-medium border ${
              feedback.type === "error"
                ? "bg-red-50/90 border-red-200 text-red-700"
                : "bg-emerald-50/90 border-emerald-200 text-emerald-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        {/* Composer / Auth Card */}
        <section className="glass rounded-3xl p-6 sm:p-8 shadow-lg space-y-5">
          {authLoading ? (
            <div className="text-center py-6 text-gray-500 text-sm">Memeriksa sesi login...</div>
          ) : !user ? (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
              <div className="space-y-1">
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">
                  Ikut berbagi di Komunitas Year!hoo
                </h2>
                <p className="text-sm text-gray-600">
                  Siapa saja bisa membaca postingan. Masuk 1 klik dengan Google untuk mulai posting, upload foto, atau mengutip produk.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={!supabaseReady}
                className="shrink-0 inline-flex items-center gap-3 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-gray-800 font-bold px-6 py-3 rounded-full shadow-md border border-gray-200 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                  />
                </svg>
                Masuk dengan Google
              </button>
            </div>
          ) : (
            <form onSubmit={handleCreatePost} className="space-y-4">
              {/* Logged in user header */}
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-gray-200/70">
                <div className="flex items-center gap-3">
                  {profile?.avatar_url ? (
                    <img
                      src={profile.avatar_url}
                      alt={profile.full_name || "User"}
                      className="w-10 h-10 rounded-full object-cover border border-primary/30"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                      {(profile?.full_name || user.email || "Y")[0].toUpperCase()}
                    </div>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900">
                        {profile?.full_name || user.email}
                      </span>
                      {isAdmin && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold bg-primary text-white shadow-sm">
                          ✓ Admin Year!hoo
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500">Bagikan cerita, hobi, atau hasil karyamu</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-xs font-semibold text-gray-500 hover:text-red-600 px-3 py-1.5 rounded-full hover:bg-white/60 transition-colors cursor-pointer"
                >
                  Keluar
                </button>
              </div>

              {/* Topic pills */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-gray-500 mr-1">Topik:</span>
                {availableTopics.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTopic(t)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all cursor-pointer ${
                      topic === t
                        ? "bg-primary text-white shadow-sm"
                        : "bg-white/70 text-gray-600 hover:bg-white"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Textarea */}
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                rows={4}
                maxLength={1500}
                placeholder="Lagi suka karakter apa, hobi journaling, atau mau pamer hasil cetak planner-mu? Tulis di sini..."
                className="w-full rounded-2xl bg-white/80 border border-gray-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none p-4 text-sm sm:text-base text-gray-800 placeholder:text-gray-400 resize-y"
              />

              {/* Quote Product Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Kutip Produk (Opsional)
                  </label>
                  <select
                    value={quotedProductId}
                    onChange={(e) =>
                      setQuotedProductId(e.target.value ? Number(e.target.value) : "")
                    }
                    className="w-full rounded-xl bg-white/80 border border-gray-200 px-3 py-2.5 text-sm text-gray-700 outline-none focus:border-primary"
                  >
                    <option value="">-- Tidak mengutip produk --</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.icon} {p.name} ({p.category})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-600 mb-1">
                    Upload Foto (Opsional, maks 3 MB)
                  </label>
                  <label className="flex items-center justify-center gap-2 w-full rounded-xl bg-white/80 hover:bg-white border border-dashed border-primary/40 px-3 py-2.5 text-sm font-semibold text-primary cursor-pointer transition-colors">
                    <span>📷 {imageFile ? imageFile.name : "Pilih Foto"}</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Selected Quoted Product Preview */}
              {selectedQuotedProduct && (
                <div className="flex items-center justify-between gap-3 bg-white/70 border border-primary/20 rounded-2xl p-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={selectedQuotedProduct.image || "/logo-2.svg"}
                      alt={selectedQuotedProduct.name}
                      className="w-12 h-12 rounded-xl object-cover shrink-0 bg-cream"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-primary">{selectedQuotedProduct.category}</p>
                      <p className="text-sm font-bold text-gray-900 truncate">
                        {selectedQuotedProduct.name}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setQuotedProductId("")}
                    className="text-xs text-gray-400 hover:text-red-500 font-semibold px-2 py-1 cursor-pointer"
                  >
                    Hapus
                  </button>
                </div>
              )}

              {/* Image Preview */}
              {imagePreview && (
                <div className="relative inline-block">
                  <img
                    src={imagePreview}
                    alt="Preview upload"
                    className="max-h-60 rounded-2xl border border-gray-200 object-cover"
                  />
                  <button
                    type="button"
                    onClick={clearImage}
                    className="absolute top-2 right-2 bg-gray-900/75 hover:bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full cursor-pointer"
                  >
                    ✕ Hapus Foto
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-2">
                <span className="text-xs text-gray-400">{content.length}/1500 karakter</span>
                <button
                  type="submit"
                  disabled={submitting || !content.trim()}
                  className="bg-primary hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold px-6 py-2.5 rounded-full shadow-md transition-all cursor-pointer"
                >
                  {submitting ? "Mengirim..." : "Posting Sekarang"}
                </button>
              </div>
            </form>
          )}
        </section>

        {/* Filter Bar */}
        <div className="flex flex-wrap items-center gap-2 justify-center sm:justify-start">
          {(["Semua", ...ALL_TOPICS] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setActiveFilter(filter)}
              className={`px-4 py-2 rounded-full text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                activeFilter === filter
                  ? "bg-primary text-white shadow-md"
                  : "glass text-gray-700 hover:bg-white/70"
              }`}
            >
              {filter}
            </button>
          ))}
        </div>

        {/* Feed */}
        <section className="space-y-5">
          {postsLoading ? (
            <div className="glass rounded-3xl p-10 text-center text-gray-500">
              Memuat cerita komunitas...
            </div>
          ) : filteredPosts.length === 0 ? (
            <div className="glass rounded-3xl p-10 text-center space-y-2">
              <p className="text-3xl">✨</p>
              <p className="font-bold text-gray-800">Belum ada postingan di kategori ini</p>
              <p className="text-sm text-gray-500">
                Jadilah yang pertama berbagi cerita, hobi, atau hasil planner-mu!
              </p>
            </div>
          ) : (
            filteredPosts.map((post) => {
              const postAuthorIsAdmin = post.profiles?.role === "admin";
              const canDelete = Boolean(user && (user.id === post.user_id || isAdmin));
              const quotedProduct = post.quoted_product_id
                ? products.find((p) => p.id === post.quoted_product_id)
                : undefined;

              return (
                <article
                  key={post.id}
                  className={`glass rounded-3xl p-5 sm:p-7 space-y-4 transition-all ${
                    postAuthorIsAdmin ? "border-2 border-primary/40 bg-white/60" : ""
                  }`}
                >
                  {/* Post Header */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {post.profiles?.avatar_url ? (
                        <img
                          src={post.profiles.avatar_url}
                          alt={post.profiles.full_name || "Member"}
                          className="w-11 h-11 rounded-full object-cover border border-primary/20"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-primary/15 text-primary font-bold flex items-center justify-center">
                          {(post.profiles?.full_name || "Y")[0].toUpperCase()}
                        </div>
                      )}

                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-gray-900">
                            {post.profiles?.full_name || "Sahabat Year!hoo"}
                          </span>
                          {postAuthorIsAdmin && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-primary text-white">
                              ✓ Admin Year!hoo
                            </span>
                          )}
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white/80 text-primary border border-primary/20">
                            {post.topic}
                          </span>
                        </div>
                        <p className="text-xs text-gray-500">{formatPostTime(post.created_at)}</p>
                      </div>
                    </div>

                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        className="text-xs font-semibold text-gray-400 hover:text-red-600 px-2.5 py-1 rounded-full hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        Hapus
                      </button>
                    )}
                  </div>

                  {/* Post Content */}
                  <p className="text-gray-800 text-sm sm:text-base whitespace-pre-line leading-relaxed">
                    {post.content}
                  </p>

                  {/* Post Image */}
                  {post.image_url && (
                    <div className="overflow-hidden rounded-2xl border border-white/60 bg-white/40">
                      <img
                        src={post.image_url}
                        alt="Foto postingan komunitas"
                        className="w-full max-h-[460px] object-cover"
                      />
                    </div>
                  )}

                  {/* Quoted Product Card */}
                  {quotedProduct && (
                    <Link
                      href={`/catalog/${quotedProduct.id}`}
                      className="flex items-center justify-between gap-4 bg-white/75 hover:bg-white border border-primary/20 rounded-2xl p-3.5 transition-all group shadow-sm"
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <img
                          src={quotedProduct.image || "/logo-2.svg"}
                          alt={quotedProduct.name}
                          className="w-14 h-14 rounded-xl object-cover shrink-0 bg-cream"
                        />
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold text-primary uppercase tracking-wide">
                            Produk Dikutip • {quotedProduct.category}
                          </p>
                          <p className="font-bold text-gray-900 truncate group-hover:text-primary transition-colors">
                            {quotedProduct.name}
                          </p>
                          <p className="text-xs font-semibold text-gray-500">
                            Rp {quotedProduct.price.toLocaleString("id-ID")}
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-primary group-hover:translate-x-0.5 transition-transform">
                        Lihat →
                      </span>
                    </Link>
                  )}
                </article>
              );
            })
          )}
        </section>
      </main>

      {/* Footer */}
      <footer className="glass border-t border-white/40 py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row justify-between items-center gap-4 text-sm text-gray-500">
          <div className="flex items-center gap-2">
            <Image src="/logo-2.svg" alt="Year!hoo" width={28} height={28} />
            <span className="font-bold text-gray-800">Year!hoo</span>
            <span>© {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-6">
            <Link href="/catalog" className="hover:text-primary transition-colors">
              Katalog
            </Link>
            <Link href="/how-it-works" className="hover:text-primary transition-colors">
              Cara Pesan
            </Link>
            <Link href="/terms" className="hover:text-primary transition-colors">
              Syarat & Ketentuan
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
