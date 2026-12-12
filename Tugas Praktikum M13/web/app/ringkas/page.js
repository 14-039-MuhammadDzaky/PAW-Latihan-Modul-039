"use client";

import { useRef, useState } from "react";

// TODO 3: textarea, tombol Ringkas (mati saat memuat), teks status dengan perkiraan waktu,
//         tombol Batalkan (AbortController), hasil berlabel "Dibuat AI" yang bisa diedit, pesan galat untuk 502
export default function Ringkas() {
  const [teks, setTeks] = useState("");
  const [memuat, setMemuat] = useState(false);
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState(null); // { poin: string[], kategori: string }
  const abortRef = useRef(null);

  async function handleRingkas(e) {
    e.preventDefault();
    setGalat("");
    setHasil(null);

    const controller = new AbortController();
    abortRef.current = controller;
    setMemuat(true);

    try {
      const res = await fetch("http://127.0.0.1:8000/ringkas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ teks }),
        signal: controller.signal,
      });

      if (res.status === 502) {
        throw new Error("Layanan AI sedang bermasalah atau gagal memvalidasi respons (502 Bad Gateway).");
      }
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.detail?.[0]?.msg || errData.detail || `Terjadi kesalahan (${res.status})`);
      }

      const data = await res.json();
      setHasil({
        poin: Array.isArray(data.poin) ? data.poin : [],
        kategori: data.kategori || "umum",
      });
    } catch (err) {
      if (err.name === "AbortError") {
        setGalat("Permintaan ringkasan dibatalkan oleh pengguna.");
      } else if (err instanceof TypeError) {
        setGalat("Gagal terhubung ke server FastAPI. Pastikan server backend sedang berjalan.");
      } else {
        setGalat(err.message || "Terjadi galat saat memproses ringkasan.");
      }
    } finally {
      setMemuat(false);
      abortRef.current = null;
    }
  }

  function handleBatalkan() {
    if (abortRef.current) {
      abortRef.current.abort();
    }
  }

  function handleUbahPoin(index, nilaiBaru) {
    setHasil((prev) => {
      if (!prev) return prev;
      const poinBaru = [...prev.poin];
      poinBaru[index] = nilaiBaru;
      return { ...prev, poin: poinBaru };
    });
  }

  return (
    <main style={{ maxWidth: 680, margin: "2rem auto", padding: "0 1rem", fontFamily: "sans-serif" }}>
      <h1>Ringkas pengumuman</h1>

      <form onSubmit={handleRingkas}>
        <label htmlFor="teks-pengumuman" style={{ display: "block", marginBottom: 8, fontWeight: 600 }}>
          Teks Pengumuman (50 – 4900 karakter)
        </label>
        <textarea
          id="teks-pengumuman"
          rows={6}
          value={teks}
          onChange={(e) => setTeks(e.target.value)}
          placeholder="Tempelkan teks pengumuman minimal 50 karakter di sini..."
          disabled={memuat}
          style={{ width: "100%", padding: 10, borderRadius: 6, border: "1px solid #ccc", marginBottom: 12 }}
        />

        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <button
            type="submit"
            disabled={memuat || teks.trim().length < 50}
            style={{ padding: "8px 16px", cursor: memuat ? "not-allowed" : "pointer" }}
          >
            {memuat ? "Meringkas..." : "Ringkas"}
          </button>

          {memuat && (
            <button
              type="button"
              onClick={handleBatalkan}
              style={{ padding: "8px 16px", backgroundColor: "#fee2e2", color: "#991b1b", border: "1px solid #fca5a5", borderRadius: 4, cursor: "pointer" }}
            >
              Batalkan
            </button>
          )}
        </div>
      </form>

      {memuat && (
        <p role="status" style={{ marginTop: 12, color: "#1d4ed8" }}>
          Sedang memproses ringkasan dengan AI... Perkiraan waktu tunggu sekitar 3–10 detik.
        </p>
      )}

      {galat && (
        <div role="alert" style={{ marginTop: 16, padding: 12, backgroundColor: "#fef2f2", border: "1px solid #f87171", color: "#991b1b", borderRadius: 6 }}>
          <strong>Galat:</strong> {galat}
        </div>
      )}

      {hasil && (
        <section style={{ marginTop: 20, padding: 16, border: "1px solid #cbd5e1", borderRadius: 8, backgroundColor: "#f8fafc" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
            <span style={{ backgroundColor: "#dbeafe", color: "#1e40af", padding: "3px 10px", borderRadius: 999, fontSize: 12, fontWeight: 700 }}>
              Dibuat AI
            </span>
            <span style={{ fontSize: 13, color: "#475569" }}>
              Kategori: <strong>{hasil.kategori}</strong>
            </span>
          </div>

          <p style={{ fontSize: 13, color: "#475569", marginBottom: 8 }}>
            Hasil ringkasan di bawah ini dapat Anda sunting secara langsung sebelum digunakan:
          </p>

          {hasil.poin.map((item, idx) => (
            <div key={idx} style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, fontWeight: 600, display: "block", marginBottom: 4 }}>
                Poin {idx + 1}
              </label>
              <input
                type="text"
                value={item}
                onChange={(e) => handleUbahPoin(idx, e.target.value)}
                style={{ width: "100%", padding: 8, borderRadius: 4, border: "1px solid #94a3b8" }}
              />
            </div>
          ))}
        </section>
      )}
    </main>
  );
}