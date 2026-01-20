"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { socket } from "../../../lib/socket";
import { BARTENDER_AVATAR, getAvatar, getCharacterLabel } from "../../../lib/avatars";

type Role = "speaker" | "listener";
type Character = "human" | "elf" | "dwarf" | null;

interface Profile {
  sessionId: string;
  username: string;
  role: Role;
  character: Character;
}

interface Message {
  id: string;
  from: string;
  username: string;
  character: Character;
  text: string;
  time: string;
  type?: "system";
}

interface Suggestion {
  id: string;
  username: string;
  text: string;
  time: string;
}

interface MatchPayload {
  roomId: string;
  me: Profile;
  partner: Profile;
}

const PROFILE_KEY = "meetio_profile";
const ACTIVE_ROOM_KEY = "meetio_active_room";
const LAST_SESSION_KEY = "anonbar_lastSession";

export default function RoomPage() {
  const router = useRouter();
  const params = useParams();
  const roomId = params.roomId as string;

  const [profile, setProfile] = useState<Profile>({
    sessionId: crypto.randomUUID(),
    username: "Anon",
    role: "speaker",
    character: "human"
  });
  const [partner, setPartner] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [messageInput, setMessageInput] = useState("");
  const [suggestionInput, setSuggestionInput] = useState("");
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [isAmbienceOn, setIsAmbienceOn] = useState(false);
  const [ambienceVolume, setAmbienceVolume] = useState(35);
  const quickSuggestions = [
    "Coba jelasin dari awal ya...",
    "Kalau boleh jujur, kamu pengin apa terjadi?",
    "Apa yang paling bikin kamu kepikiran?"
  ];

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    const storedProfile = localStorage.getItem(PROFILE_KEY);
    if (storedProfile) {
      try {
        const parsed = JSON.parse(storedProfile) as Profile;
        setProfile({
          sessionId: parsed.sessionId || crypto.randomUUID(),
          username: parsed.username || "Anon",
          role: parsed.role || "speaker",
          character: parsed.character || (parsed.role === "speaker" ? "human" : null)
        });
        setNameDraft(parsed.username || "Anon");
      } catch {
        return;
      }
    }

    const storedMatch = localStorage.getItem(ACTIVE_ROOM_KEY);
    if (storedMatch) {
      try {
        const parsed = JSON.parse(storedMatch) as MatchPayload;
        if (parsed.roomId === roomId) {
          setPartner(parsed.partner);
          setProfile(parsed.me);
          setNameDraft(parsed.me.username);
        }
      } catch {
        return;
      }
    }
  }, [roomId]);

  useEffect(() => {
    // Place the mp3 at web/public/audio/bar-ambience.mp3
    audioRef.current = new Audio("/audio/bar-ambience.mp3");
    audioRef.current.loop = true;

    const storedOn = localStorage.getItem("meetio_ambience_on");
    const storedVolume = localStorage.getItem("meetio_ambience_volume");
    if (storedOn) setIsAmbienceOn(storedOn === "true");
    if (storedVolume) setAmbienceVolume(Number(storedVolume));

    return () => {
      audioRef.current?.pause();
      audioRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = ambienceVolume / 100;
    localStorage.setItem("meetio_ambience_volume", String(ambienceVolume));

    if (isAmbienceOn) {
      audioRef.current.play().catch(() => null);
    } else {
      audioRef.current.pause();
    }
    localStorage.setItem("meetio_ambience_on", String(isAmbienceOn));
  }, [isAmbienceOn, ambienceVolume]);

  useEffect(() => {
    const handleMessage = (payload: { roomId: string; from: string; username: string; character: Character; text: string; ts: string }) => {
      if (payload.roomId !== roomId) return;
      const time = new Date(payload.ts).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setMessages((prev) => [
        ...prev,
        {
          id: `m-${payload.ts}-${payload.from}`,
          from: payload.from,
          username: payload.username,
          character: payload.character,
          text: payload.text,
          time,
          type: payload.from === "system" ? "system" : undefined
        }
      ]);
    };

    const handleSystemNotice = (payload: { text: string; ts: string }) => {
      const time = new Date(payload.ts).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-${payload.ts}-${Math.random()}`,
          from: "system",
          username: "system",
          character: null,
          text: payload.text,
          time,
          type: "system"
        }
      ]);
    };

    const handleSuggestion = (payload: { roomId: string; username: string; text: string; ts: string }) => {
      if (payload.roomId !== roomId) return;
      const time = new Date(payload.ts).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setSuggestions((prev) => [
        ...prev,
        {
          id: `s-${payload.ts}-${payload.username}`,
          username: payload.username,
          text: payload.text,
          time
        }
      ]);
    };

    const ensureAuth = () => {
      socket.emit("auth_session", {
        sessionId: profile.sessionId,
        username: profile.username,
        role: profile.role,
        character: profile.character
      });
    };

    const handleRoomEnded = (payload: { roomId: string; reason: string }) => {
      if (payload.roomId !== roomId) return;
      const reasonText = payload.reason === "speaker_left"
        ? "Pembicara telah keluar."
        : payload.reason === "listener_left"
          ? "Pendengar telah keluar."
          : "Koneksi terputus.";
      window.alert(`Ruang berakhir: ${reasonText}`);
      router.push("/");
    };

    const handleUsernameChanged = (payload: { username: string }) => {
      if (!payload.username) return;
      const time = new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
      setMessages((prev) => [
        ...prev,
        {
          id: `sys-name-${Date.now()}`,
          from: "system",
          username: "system",
          character: null,
          text: `User mengganti nama menjadi ${payload.username}`,
          time,
          type: "system"
        }
      ]);
    };

    socket.on("new_message", handleMessage);
    socket.on("system_notice", handleSystemNotice);
    socket.on("new_suggestion", handleSuggestion);
    socket.on("room_ended", handleRoomEnded);
    socket.on("username_changed", handleUsernameChanged);

    if (socket.connected) {
      ensureAuth();
    } else {
      socket.connect();
      socket.once("connect", ensureAuth);
    }

    return () => {
      socket.off("new_message", handleMessage);
      socket.off("system_notice", handleSystemNotice);
      socket.off("new_suggestion", handleSuggestion);
      socket.off("room_ended", handleRoomEnded);
      socket.off("username_changed", handleUsernameChanged);
    };
  }, [profile, roomId, partner, router]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSendMessage = (event: React.FormEvent) => {
    event.preventDefault();
    const text = messageInput.trim();
    if (!text) return;
    socket.emit("send_message", { roomId, text });
    setMessageInput("");
  };

  const handleSendSuggestion = (event: React.FormEvent) => {
    event.preventDefault();
    const text = suggestionInput.trim();
    if (!text) return;
    socket.emit("send_suggestion", { roomId, text });
    setSuggestionInput("");
  };

  const normalizeName = (raw: string) => raw.replace(/\s+/g, " ").trim();

  const validateName = (raw: string) => {
    const name = normalizeName(raw);
    if (name.length < 3 || name.length > 18) return null;
    if (!/^[\w ]+$/u.test(name)) return null;
    return name;
  };

  const handleSaveName = () => {
    const validName = validateName(nameDraft);
    if (!validName) {
      window.alert("Nama 3-18 karakter, hanya huruf/angka/spasi/underscore.");
      return;
    }
    const updated = { ...profile, username: validName };
    setProfile(updated);
    setNameDraft(validName);
    localStorage.setItem(PROFILE_KEY, JSON.stringify(updated));
    localStorage.setItem(LAST_SESSION_KEY, JSON.stringify(updated));
    socket.emit("change_username", { username: validName });
    setIsEditingName(false);
  };

  const handleExit = () => {
    socket.emit("leave_room", { roomId });
    if (audioRef.current) {
      audioRef.current.pause();
    }
    socket.disconnect();
    router.push("/");
  };

  const isListener = profile.role === "listener";

  const styles = {
    page: {
      minHeight: "100vh",
      background: "radial-gradient(circle at top, #2c1c12 0%, #0f0d0b 60%, #050505 100%)",
      color: "#f3eee7",
      display: "flex",
      flexDirection: "column" as const,
      fontFamily: "'Barlow', sans-serif"
    },
    header: {
      padding: "16px 24px",
      borderBottom: "1px solid rgba(255, 210, 140, 0.15)",
      display: "flex",
      alignItems: "center",
      justifyContent: "space-between",
      gap: "16px",
      background: "rgba(12, 10, 8, 0.9)"
    },
    title: {
      fontFamily: "'Fjalla One', sans-serif",
      fontSize: "28px",
      letterSpacing: "2px",
      margin: 0,
      textShadow: "0 0 10px rgba(255, 183, 77, 0.7), 0 0 30px rgba(255, 183, 77, 0.4)"
    },
    headerMeta: {
      color: "#c9b08a",
      fontSize: "13px",
      marginTop: "4px"
    },
    headerRight: {
      display: "flex",
      gap: "10px",
      alignItems: "center",
      flexWrap: "wrap" as const,
      justifyContent: "flex-end" as const
    },
    button: {
      padding: "10px 14px",
      borderRadius: "8px",
      border: "none",
      background: "linear-gradient(135deg, #ffb74d, #2e7d32)",
      color: "#1a120b",
      fontWeight: 700,
      cursor: "pointer"
    },
    exitButton: {
      background: "linear-gradient(135deg, #ef5350, #b71c1c)",
      color: "#fff"
    },
    main: {
      flex: 1,
      display: "grid",
      gridTemplateColumns: "2fr 1fr",
      gap: "16px",
      padding: "20px 24px"
    },
    panel: {
      background: "rgba(12, 10, 8, 0.85)",
      borderRadius: "16px",
      border: "1px solid rgba(255, 210, 140, 0.12)",
      display: "flex",
      flexDirection: "column" as const,
      minHeight: "0"
    },
    panelHeader: {
      padding: "14px 18px",
      borderBottom: "1px solid rgba(255, 210, 140, 0.1)",
      fontWeight: 600
    },
    messages: {
      flex: 1,
      padding: "18px",
      overflowY: "auto" as const,
      display: "flex",
      flexDirection: "column" as const,
      gap: "12px"
    },
    bubble: (isMine: boolean) => ({
      alignSelf: isMine ? "flex-end" : "flex-start",
      background: isMine ? "rgba(255, 183, 77, 0.2)" : "rgba(30, 26, 22, 0.9)",
      border: "1px solid rgba(255, 210, 140, 0.15)",
      padding: "10px 12px",
      borderRadius: "12px",
      maxWidth: "75%"
    }),
    bubbleName: {
      fontSize: "12px",
      color: "#f4c27d"
    },
    bubbleRow: {
      display: "flex",
      alignItems: "center",
      gap: "8px"
    },
    avatar: {
      fontSize: "18px",
      lineHeight: 1
    },
    badge: {
      fontSize: "10px",
      letterSpacing: "0.6px",
      padding: "2px 8px",
      borderRadius: "999px",
      border: "1px solid rgba(255, 210, 140, 0.3)",
      color: "#f3eee7",
      background: "rgba(255, 183, 77, 0.15)"
    },
    badgeBartender: {
      border: "1px solid rgba(124, 216, 255, 0.35)",
      background: "rgba(76, 168, 255, 0.15)"
    },
    characterLabel: {
      fontSize: "10px",
      color: "#d6c4aa"
    },
    bubbleText: {
      marginTop: "4px"
    },
    bubbleTime: {
      marginTop: "6px",
      fontSize: "11px",
      color: "#c9b08a"
    },
    form: {
      display: "flex",
      gap: "10px",
      padding: "12px 16px",
      borderTop: "1px solid rgba(255, 210, 140, 0.1)"
    },
    input: {
      flex: 1,
      padding: "10px",
      borderRadius: "10px",
      border: "1px solid rgba(255, 210, 140, 0.2)",
      background: "#1b1612",
      color: "#f3eee7"
    },
    helperText: {
      padding: "12px 16px",
      fontSize: "13px",
      color: "#c9b08a"
    },
    systemMessage: {
      padding: "10px 16px",
      fontSize: "13px",
      fontStyle: "italic",
      color: "rgba(243, 238, 231, 0.65)",
      alignSelf: "center"
    },
    suggestionCard: {
      background: "rgba(255, 255, 255, 0.04)",
      border: "1px solid rgba(255, 210, 140, 0.18)",
      borderRadius: "12px",
      padding: "12px 14px",
      boxShadow: "0 12px 20px rgba(0,0,0,0.2)"
    },
    suggestionMeta: {
      display: "flex",
      justifyContent: "space-between",
      fontSize: "12px",
      color: "#e1c39a"
    },
    suggestionText: {
      marginTop: "8px",
      lineHeight: 1.5
    },
    quickList: {
      display: "flex",
      flexWrap: "wrap" as const,
      gap: "8px",
      padding: "0 16px 12px"
    },
    quickButton: {
      borderRadius: "999px",
      padding: "8px 12px",
      border: "1px solid rgba(255, 210, 140, 0.3)",
      background: "rgba(24, 18, 12, 0.8)",
      color: "#f3eee7",
      fontSize: "12px",
      cursor: "pointer"
    },
    counterRow: {
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      padding: "0 16px 12px",
      fontSize: "12px",
      color: "#c9b08a"
    },
    noise: {
      position: "absolute" as const,
      inset: 0,
      backgroundImage: "linear-gradient(rgba(255,255,255,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.02) 1px, transparent 1px)",
      backgroundSize: "3px 3px",
      opacity: 0.15,
      mixBlendMode: "soft-light" as const,
      pointerEvents: "none" as const
    },
    ambienceControls: {
      display: "flex",
      alignItems: "center",
      gap: "10px"
    },
    slider: {
      width: "90px"
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow:wght@300;500;700&family=Fjalla+One&display=swap');
        @media (max-width: 900px) {
          .meetio-room-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes slowPulse {
          0% { background-position: 0% 50%; }
          50% { background-position: 100% 50%; }
          100% { background-position: 0% 50%; }
        }
      `}</style>
      <div style={{ ...styles.page, backgroundSize: "200% 200%", animation: "slowPulse 14s ease infinite" }}>
        <div style={styles.noise} />
        <header style={styles.header}>
          <div>
            <h1 style={styles.title}>meet.io 🍸</h1>
            <div style={styles.headerMeta}>
              <span style={styles.avatar}>
                {getAvatar(profile.role, profile.character)}
              </span>{" "}
              {profile.username} - {profile.role === "speaker" ? "Speaker" : "Bartender/Pendengar"}
              {profile.role === "speaker" && profile.character ? ` - ${getCharacterLabel(profile.character)}` : ""}
              {partner ? ` - Partner: ${partner.username}` : ""}
            </div>
          </div>
          <div style={styles.headerRight}>
            <div style={styles.ambienceControls}>
              <button
                type="button"
                style={styles.button}
                onClick={() => setIsAmbienceOn((prev) => !prev)}
              >
                🔊 Ambience: {isAmbienceOn ? "ON" : "OFF"}
              </button>
              <input
                type="range"
                min="0"
                max="100"
                value={ambienceVolume}
                onChange={(event) => setAmbienceVolume(Number(event.target.value))}
                style={styles.slider}
              />
            </div>
            {isEditingName ? (
              <>
                <input
                  style={styles.input}
                  value={nameDraft}
                  onChange={(event) => setNameDraft(event.target.value)}
                  placeholder="Nama baru"
                  maxLength={18}
                />
                <button type="button" style={styles.button} onClick={handleSaveName}>
                  Simpan
                </button>
                <button type="button" style={styles.button} onClick={() => setIsEditingName(false)}>
                  Batal
                </button>
              </>
            ) : (
              <button type="button" style={styles.button} onClick={() => setIsEditingName(true)}>
                Ganti Username
              </button>
            )}
            <button type="button" style={{ ...styles.button, ...styles.exitButton }} onClick={handleExit}>
              Keluar
            </button>
          </div>
        </header>
        <main style={styles.main} className="meetio-room-grid">
          <section style={styles.panel}>
            <div style={styles.panelHeader}>Obrolan Utama</div>
            <div style={styles.messages}>
              {messages.length === 0 ? (
                <div style={styles.helperText}>Belum ada pesan, mulai dulu ya.</div>
              ) : (
                messages.map((message) => (
                  message.type === "system" ? (
                    <div key={message.id} style={styles.systemMessage}>
                      {message.text}
                    </div>
                  ) : (
                    <div key={message.id} style={styles.bubble(message.from === socket.id)}>
                      <div style={styles.bubbleRow}>
                        <span style={styles.avatar}>
                          {message.character ? getAvatar("speaker", message.character) : BARTENDER_AVATAR}
                        </span>
                        <div style={styles.bubbleName}>
                          {message.username}
                        </div>
                        <span style={{ ...styles.badge, ...(message.character ? {} : styles.badgeBartender) }}>
                          {message.character ? "SPEAKER" : "BARTENDER"}
                        </span>
                        {message.character ? (
                          <span style={styles.characterLabel}>{getCharacterLabel(message.character)}</span>
                        ) : null}
                      </div>
                      <div style={styles.bubbleText}>{message.text}</div>
                      <div style={styles.bubbleTime}>{message.time}</div>
                    </div>
                  )
                ))
              )}
              <div ref={chatEndRef} />
            </div>
            <form style={styles.form} onSubmit={handleSendMessage}>
              <input
                style={styles.input}
                value={messageInput}
                onChange={(event) => setMessageInput(event.target.value)}
                placeholder="Tulis pesan..."
              />
              <button type="submit" style={styles.button}>Kirim</button>
            </form>
          </section>
          <section style={styles.panel}>
            <div style={styles.panelHeader}>💡 Saran dari Bartender</div>
            <div style={styles.messages}>
              {suggestions.length === 0 ? (
                <div style={styles.helperText}>Belum ada saran. Bartender bisa bantu dengan pertanyaan/arah obrolan.</div>
              ) : (
                suggestions.map((suggestion) => (
                  <div key={suggestion.id} style={styles.suggestionCard}>
                    <div style={styles.suggestionMeta}>
                      <span>{suggestion.username}</span>
                      <span>{suggestion.time}</span>
                    </div>
                    <div style={styles.suggestionText}>{suggestion.text}</div>
                  </div>
                ))
              )}
            </div>
            {isListener ? (
              <>
                <div style={{ padding: "0 16px 8px" }}>
                  <button
                    type="button"
                    style={styles.button}
                    onClick={() => socket.emit("request_question", { roomId })}
                  >
                    🎲 Tanya lagi
                  </button>
                </div>
                <div style={styles.quickList}>
                  {quickSuggestions.map((text) => (
                    <button
                      key={text}
                      type="button"
                      style={styles.quickButton}
                      onClick={() => setSuggestionInput(text)}
                    >
                      {text}
                    </button>
                  ))}
                </div>
                <form style={styles.form} onSubmit={handleSendSuggestion}>
                  <input
                    style={styles.input}
                    value={suggestionInput}
                    onChange={(event) => setSuggestionInput(event.target.value)}
                    placeholder="Bisikkan saran..."
                    maxLength={160}
                  />
                  <button type="submit" style={styles.button} disabled={!suggestionInput.trim()}>
                    Kirim
                  </button>
                </form>
                <div style={styles.counterRow}>
                  <span>Maks 160 karakter</span>
                  <span>{suggestionInput.length}/160</span>
                </div>
              </>
            ) : (
              <div style={styles.helperText}>Kamu sebagai speaker hanya bisa membaca saran.</div>
            )}
          </section>
        </main>
      </div>
    </>
  );
}
