"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { socket } from "../../lib/socket";

type Role = "speaker" | "listener";
type Character = "human" | "elf" | "dwarf";

interface Profile {
  sessionId: string;
  username: string;
  role: Role;
  character: Character | null;
}

const PROFILE_KEY = "meetio_profile";
const ACTIVE_ROOM_KEY = "meetio_active_room";

export default function MatchingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Mencari pasangan...");

  useEffect(() => {
    const username = searchParams.get("username") || "Anon";
    const role = (searchParams.get("role") as Role) || "speaker";
    const character = (searchParams.get("character") as Character) || null;
    const sessionId = searchParams.get("sessionId") || crypto.randomUUID();

    const profile: Profile = {
      sessionId,
      username,
      role,
      character: role === "speaker" ? character || "human" : null
    };

    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));

    const handleStatus = (payload: { status: string }) => {
      setStatus(payload.status);
    };

    const handleMatched = (payload: { roomId: string; me: Profile; partner: Profile }) => {
      localStorage.setItem(ACTIVE_ROOM_KEY, JSON.stringify(payload));
      router.push(`/room/${payload.roomId}`);
    };

    const handleConnect = () => {
      socket.emit("auth_session", {
        sessionId,
        username,
        role,
        character: profile.character
      });
      socket.emit("find_match");
    };

    socket.on("matching_status", handleStatus);
    socket.on("matched", handleMatched);

    if (socket.connected) {
      handleConnect();
    } else {
      socket.connect();
      socket.once("connect", handleConnect);
    }

    return () => {
      socket.off("matching_status", handleStatus);
      socket.off("matched", handleMatched);
      socket.off("connect", handleConnect);
      socket.disconnect();
    };
  }, [router, searchParams]);

  const handleCancel = () => {
    setStatus("Dibatalkan.");
    socket.disconnect();
    router.push("/");
  };

  const styles = {
    container: {
      background: "radial-gradient(circle at top, #2b1d12 0%, #0b0a09 55%, #050505 100%)",
      color: "#f3eee7",
      minHeight: "100vh",
      display: "flex",
      flexDirection: "column" as const,
      alignItems: "center",
      justifyContent: "center",
      gap: "20px",
      fontFamily: "'Barlow', sans-serif"
    },
    title: {
      fontFamily: "'Fjalla One', sans-serif",
      fontSize: "36px",
      color: "#f3eee7",
      margin: 0
    },
    statusText: {
      fontSize: "16px",
      color: "#d6c4aa"
    },
    spinner: {
      border: "4px solid rgba(255, 255, 255, 0.1)",
      width: "40px",
      height: "40px",
      borderRadius: "50%",
      borderLeftColor: "#ffb74d",
      animation: "spin 1s ease infinite"
    },
    button: {
      padding: "12px 24px",
      borderRadius: "10px",
      border: "1px solid rgba(255, 210, 140, 0.3)",
      background: "rgba(18, 18, 18, 0.9)",
      color: "#f3eee7",
      cursor: "pointer"
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow:wght@300;500;700&family=Fjalla+One&display=swap');
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
      <div style={styles.container}>
        <h1 style={styles.title}>Mencari pasangan...</h1>
        <div style={styles.spinner} />
        <p style={styles.statusText}>{status}</p>
        <button style={styles.button} onClick={handleCancel}>
          Batal
        </button>
      </div>
    </>
  );
}
