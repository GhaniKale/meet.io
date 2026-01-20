"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Role = "speaker" | "listener";
type Character = "human" | "elf" | "dwarf";

interface Profile {
  sessionId: string;
  username: string;
  role: Role;
  character: Character | null;
}

const PROFILE_KEY = "meetio_profile";

export default function HomePage() {
  const router = useRouter();
  const [username, setUsername] = useState("Anon");
  const [role, setRole] = useState<Role>("speaker");
  const [character, setCharacter] = useState<Character>("human");
  const [sessionId, setSessionId] = useState("");

  useEffect(() => {
    const stored = localStorage.getItem(PROFILE_KEY);
    if (!stored) return;
    try {
      const parsed = JSON.parse(stored) as Profile;
      if (parsed.sessionId) {
        setSessionId(parsed.sessionId);
      }
      setUsername(parsed.username || "Anon");
      setRole(parsed.role || "speaker");
      if (parsed.character) setCharacter(parsed.character);
    } catch {
      return;
    }
  }, []);

  const handleStart = () => {
    const cleanName = username.trim() || "Anon";
    const activeSessionId = sessionId || crypto.randomUUID();
    const profile: Profile = {
      sessionId: activeSessionId,
      username: cleanName,
      role,
      character: role === "speaker" ? character : null
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    setSessionId(activeSessionId);

    const params = new URLSearchParams({
      username: cleanName,
      role,
      sessionId: activeSessionId
    });
    if (role === "speaker") params.set("character", character);
    router.push(`/matching?${params.toString()}`);
  };

  const styles = {
    page: {
      minHeight: "100vh",
      background: "radial-gradient(circle at top, #2c1c12 0%, #0f0d0b 55%, #050505 100%)",
      color: "#f3eee7",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      fontFamily: "'Barlow', sans-serif"
    },
    card: {
      width: "100%",
      maxWidth: "760px",
      background: "rgba(12, 12, 12, 0.85)",
      border: "1px solid rgba(255, 210, 140, 0.2)",
      borderRadius: "18px",
      padding: "32px",
      boxShadow: "0 24px 50px rgba(0,0,0,0.45)",
      position: "relative" as const,
      overflow: "hidden"
    },
    glow: {
      position: "absolute" as const,
      inset: "-40% -20% auto -20%",
      height: "60%",
      background: "radial-gradient(circle, rgba(255, 183, 77, 0.35), rgba(255, 183, 77, 0))",
      opacity: 0.8,
      pointerEvents: "none" as const
    },
    title: {
      fontFamily: "'Fjalla One', sans-serif",
      fontSize: "48px",
      margin: 0,
      letterSpacing: "2px",
      textShadow: "0 0 10px rgba(255, 183, 77, 0.7), 0 0 30px rgba(255, 183, 77, 0.4)"
    },
    subtitle: {
      margin: "6px 0 20px",
      color: "#d6c4aa"
    },
    section: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "18px",
      marginBottom: "18px"
    },
    label: {
      fontSize: "14px",
      letterSpacing: "1px",
      textTransform: "uppercase" as const,
      color: "#c9b08a"
    },
    input: {
      width: "100%",
      marginTop: "8px",
      padding: "12px",
      borderRadius: "10px",
      border: "1px solid rgba(255, 210, 140, 0.3)",
      background: "#1b1612",
      color: "#f3eee7"
    },
    roleRow: {
      display: "grid",
      gridTemplateColumns: "1fr 1fr",
      gap: "12px",
      marginTop: "8px"
    },
    roleButton: (active: boolean) => ({
      padding: "12px",
      borderRadius: "10px",
      border: active ? "1px solid #ffb74d" : "1px solid rgba(255, 210, 140, 0.2)",
      background: active ? "rgba(255, 183, 77, 0.15)" : "rgba(18, 18, 18, 0.7)",
      color: "#f3eee7",
      cursor: "pointer",
      textAlign: "left" as const
    }),
    select: {
      width: "100%",
      marginTop: "8px",
      padding: "12px",
      borderRadius: "10px",
      border: "1px solid rgba(255, 210, 140, 0.3)",
      background: "#1b1612",
      color: "#f3eee7"
    },
    actions: {
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      marginTop: "12px"
    },
    button: {
      flex: 1,
      padding: "14px 20px",
      borderRadius: "12px",
      border: "none",
      background: "linear-gradient(135deg, #ffb74d, #2e7d32)",
      color: "#1a120b",
      fontWeight: 700,
      cursor: "pointer",
      letterSpacing: "1px"
    },
    hint: {
      marginTop: "18px",
      color: "#bda88c",
      fontSize: "14px"
    },
    noise: {
      position: "absolute" as const,
      inset: 0,
      backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
      backgroundSize: "3px 3px",
      opacity: 0.15,
      mixBlendMode: "soft-light" as const,
      pointerEvents: "none" as const
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow:wght@300;500;700&family=Fjalla+One&display=swap');
        @media (max-width: 720px) {
          .meetio-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes slowPulse {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
      <main style={{ ...styles.page, backgroundSize: "200% 200%", animation: "slowPulse 14s ease infinite" }}>
        <section style={styles.card}>
          <div style={styles.glow} />
          <div style={styles.noise} />
          <h1 style={styles.title}>meet.io 🍸</h1>
          <p style={styles.subtitle}>Obrolan anonim dengan suasana bar yang hangat.</p>
          <div style={styles.section} className="meetio-grid">
            <div>
              <div style={styles.label}>Nama Panggilan</div>
              <input
                style={styles.input}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="Misal: Raka"
              />
            </div>
            <div>
              <div style={styles.label}>Peran</div>
              <div style={styles.roleRow}>
                <button type="button" style={styles.roleButton(role === "speaker")} onClick={() => setRole("speaker")}>
                  Speaker (mencari pendengar)
                </button>
                <button type="button" style={styles.roleButton(role === "listener")} onClick={() => setRole("listener")}>
                  Bartender / Pendengar (mencari pembicara)
                </button>
              </div>
            </div>
            <div>
              <div style={styles.label}>Karakter Speaker</div>
              <select
                style={styles.select}
                value={character}
                onChange={(event) => setCharacter(event.target.value as Character)}
                disabled={role !== "speaker"}
              >
                <option value="human">Manusia</option>
                <option value="elf">Peri</option>
                <option value="dwarf">Kurcaci</option>
              </select>
            </div>
            <div>
              <div style={styles.label}>Catatan</div>
              <div style={styles.hint}>Kamu bisa ganti nama kapan saja di ruang ngobrol.</div>
            </div>
          </div>
          <div style={styles.actions}>
            <button style={styles.button} onClick={handleStart}>
              Mulai Cari
            </button>
          </div>
        </section>
      </main>
    </>
  );
}
