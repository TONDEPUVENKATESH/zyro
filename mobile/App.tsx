
import React, { useEffect, useRef, useState } from "react";
import { View, Text, TextInput, Pressable, StyleSheet, Image, ScrollView, Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";

// PC Wi-Fi IP (server run ayye laptop). IP marithe ikkada marchu.
const API = "http://192.168.29.234:4000/api";
const C = { white:"#FFFFFF", off:"#FAFAFA", soft:"#F5F5F4", ink:"#111111", graphite:"#2B2B2B", silver:"#8A8A8A", line:"#E3E3E0", muted:"#666666" };

export default function App() {
  const [splash, setSplash] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [tab, setTab] = useState("Home");
  const [id, setId] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [otp, setOtp] = useState(["","","","","",""]);
  const [otpSent, setOtpSent] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [command, setCommand] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const [seconds, setSeconds] = useState(600);
  const [running, setRunning] = useState(false);
  const otpRefs = useRef<any[]>([]);

  useEffect(() => { const t = setTimeout(() => setSplash(false), 1400); return () => clearTimeout(t); }, []);
  useEffect(() => { AsyncStorage.getItem("zyro_user").then(v => { if (v) setUser(JSON.parse(v)); }); }, []);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setSeconds(s => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [running]);

  const identifier = id.trim();
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(identifier);
  const mobile = identifier.replace(/\D/g, "").replace(/^91(?=\d{10}$)/, "");
  const isMobile = /^\d{10}$/.test(mobile);

  async function post(path: string, body: any) {
    const res = await fetch(API + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Something went wrong");
    return data;
  }
  async function finish(data: any) {
    await AsyncStorage.setItem("zyro_token", data.token || "");
    await AsyncStorage.setItem("zyro_user", JSON.stringify(data.user));
    setUser(data.user);
    setLog(l => [`Signed in as ${data.user.name}`, ...l]);
  }
  async function login() {
    setNote("");
    if (!isEmail && !isMobile) return setNote("Enter a valid email or 10-digit mobile number.");
    setBusy(true);
    try {
      if (isEmail) {
        if (password.length < 6) return setNote("Password must be at least 6 characters.");
        await finish(await post("/auth/email", { email: identifier.toLowerCase(), password }));
      } else if (!otpSent) {
        const d = await post("/auth/otp/send", { mobile });
        setOtpSent(true);
        setNote(d.devOtp ? `OTP sent. Local test OTP: ${d.devOtp}` : "OTP sent to your mobile.");
      } else {
        if (otp.join("").length !== 6) return setNote("Enter the 6-digit OTP.");
        await finish(await post("/auth/otp/verify", { mobile, otp: otp.join("") }));
      }
    } catch (e: any) { setNote(e.message + " (Server run avuthunda? PC lo npm run dev:all)"); }
    finally { setBusy(false); }
  }
  async function guest() {
    const u = { name: "Guest", email: "", mobile: "" };
    await AsyncStorage.setItem("zyro_user", JSON.stringify(u));
    setUser(u);
  }
  async function signOut() { await AsyncStorage.multiRemove(["zyro_user", "zyro_token"]); setUser(null); setTab("Home"); }
  function runCommand() {
    if (!command.trim()) return;
    setLog(l => [`You: ${command}`, `Zyro: Done — ${command}`, ...l]);
    setCommand("");
  }
  const mmss = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  if (splash) return (
    <View style={s.splash}>
      <Image source={require("./assets/icon.webp")} style={s.splashIcon} />
      <Text style={s.splashTitle}>ZYRO</Text>
      <Text style={s.muted}>Say it. Zyro does it.</Text>
    </View>
  );

  if (!user) return (
    <ScrollView contentContainerStyle={s.loginWrap}>
      <Image source={require("./assets/icon.webp")} style={s.icon} />
      <Text style={s.h1}>Welcome to ZYRO</Text>
      <Text style={s.muted}>Say it. Zyro does it.</Text>
      <View style={s.card}>
        <Text style={s.label}>EMAIL OR MOBILE NUMBER</Text>
        <TextInput style={s.input} value={id} placeholder="you@example.com or 9876543210" placeholderTextColor={C.silver}
          autoCapitalize="none" keyboardType="email-address"
          onChangeText={v => { setId(v); setOtpSent(false); setOtp(["","","","","",""]); }} />
        {isEmail && (<>
          <Text style={s.label}>PASSWORD</Text>
          <View>
            <TextInput style={[s.input, { paddingRight: 64 }]} value={password} onChangeText={setPassword}
              placeholder="Enter your password" placeholderTextColor={C.silver} secureTextEntry={!showPw} />
            <Pressable style={s.eye} onPress={() => setShowPw(!showPw)}><Text style={s.eyeText}>{showPw ? "Hide" : "Show"}</Text></Pressable>
          </View>
        </>)}
        {isMobile && otpSent && (<>
          <Text style={s.label}>ENTER 6-DIGIT OTP</Text>
          <View style={s.otpRow}>
            {otp.map((d, i) => (
              <TextInput key={i} ref={r => (otpRefs.current[i] = r)} style={s.otpBox} value={d} maxLength={1} keyboardType="number-pad"
                onChangeText={v => { const digit = v.replace(/\D/g, "").slice(-1); const n = [...otp]; n[i] = digit; setOtp(n); if (digit && i < 5) otpRefs.current[i + 1]?.focus(); }} />
            ))}
          </View>
        </>)}
        {!!note && <Text style={s.note}>{note}</Text>}
        <Pressable style={s.primary} onPress={login}><Text style={s.primaryText}>{busy ? "Please wait..." : isMobile && !otpSent ? "Send OTP" : isMobile ? "Verify OTP" : "Continue"}</Text></Pressable>
        <Pressable style={s.ghost} onPress={guest}><Text style={s.ghostText}>Continue as Guest</Text></Pressable>
        <View style={s.orRow}><View style={s.orLine} /><Text style={s.muted}>OR</Text><View style={s.orLine} /></View>
        <Pressable style={s.ghost} onPress={() => Alert.alert("Gmail", "Gmail login ki Google Client ID kavali. Next step lo pedadham.")}><Text style={s.ghostText}>G  Continue with Gmail</Text></Pressable>
        <Pressable style={s.ghost} onPress={() => Alert.alert("Apple", "Apple sign-in ki Apple Developer account kavali.")}><Text style={s.ghostText}>Continue with Apple</Text></Pressable>
        <Text style={s.footer}>Official contact: zyronixlabs@gmail.com</Text>
      </View>
    </ScrollView>
  );

  return (
    <View style={s.main}>
      <View style={s.header}>
        <Image source={require("./assets/icon.webp")} style={s.headerIcon} />
        <View style={{ flex: 1 }}><Text style={s.brand}>ZYRO</Text><Text style={s.muted}>{user.name}</Text></View>
        <Pressable onPress={signOut}><Text style={s.signOut}>Sign out</Text></Pressable>
      </View>
      <ScrollView contentContainerStyle={s.body}>
        {tab === "Home" && (<>
          <Text style={s.h1}>Say it. Zyro does it.</Text>
          <Text style={s.muted}>One assistant for phone, laptop and Mac.</Text>
          <View style={s.card}><Text style={s.cardTitle}>This phone</Text><Text style={s.muted}>Connected as {user.name}</Text></View>
          <View style={s.card}><Text style={s.cardTitle}>Quick actions</Text>
            {["Open WhatsApp", "Call Amma", "Set alarm 6 AM", "Open camera"].map(a => (
              <Pressable key={a} style={s.chip} onPress={() => setLog(l => [`Zyro: ${a}`, ...l])}><Text>{a}</Text></Pressable>
            ))}
          </View>
        </>)}
        {tab === "Voice" && (<>
          <Text style={s.h1}>Voice</Text>
          <View style={s.orb}><Text style={s.orbText}>Z</Text></View>
          <TextInput style={s.input} value={command} onChangeText={setCommand} placeholder="Type a command..." placeholderTextColor={C.silver} onSubmitEditing={runCommand} />
          <Pressable style={s.primary} onPress={runCommand}><Text style={s.primaryText}>Run command</Text></Pressable>
        </>)}
        {tab === "Session" && (<>
          <Text style={s.h1}>Live Session</Text>
          <Text style={s.muted}>Zyro watches the screen and acts.</Text>
          <Text style={s.timer}>{mmss}</Text>
          <Pressable style={s.primary} onPress={() => { setRunning(!running); if (!running) setSeconds(600); }}>
            <Text style={s.primaryText}>{running ? "End session" : "Start session"}</Text></Pressable>
          <View style={s.card}><Text style={s.cardTitle}>Permissions</Text>
            <Text style={s.muted}>Screen, Microphone, Accessibility — Android app lo enable cheyali.</Text></View>
        </>)}
        {tab === "Activity" && (<>
          <Text style={s.h1}>Activity</Text>
          {log.length === 0 ? <Text style={s.muted}>Nothing yet.</Text> : log.map((l, i) => <View key={i} style={s.card}><Text>{l}</Text></View>)}
        </>)}
        {tab === "Settings" && (<>
          <Text style={s.h1}>Settings</Text>
          <View style={s.card}><Text style={s.cardTitle}>{user.name}</Text><Text style={s.muted}>{user.email || user.mobile || "Guest"}</Text></View>
          <View style={s.card}><Text style={s.cardTitle}>About</Text><Text style={s.muted}>ZYRO by Zyronix{"\n"}zyronixlabs@gmail.com</Text></View>
          <Pressable style={s.ghost} onPress={signOut}><Text style={s.ghostText}>Sign out</Text></Pressable>
        </>)}
      </ScrollView>
      <View style={s.tabBar}>
        {["Home", "Voice", "Session", "Activity", "Settings"].map(t => (
          <Pressable key={t} style={s.tabBtn} onPress={() => setTab(t)}>
            <Text style={[s.tabText, tab === t && s.tabActive]}>{t}</Text>
            {tab === t && <View style={s.tabDot} />}
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  splash: { flex: 1, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", gap: 10 },
  splashIcon: { width: 120, height: 120, borderRadius: 28 },
  splashTitle: { color: C.white, fontSize: 34, fontWeight: "900", letterSpacing: 8 },
  loginWrap: { flexGrow: 1, backgroundColor: C.white, alignItems: "center", justifyContent: "center", padding: 20 },
  icon: { width: 96, height: 96, borderRadius: 24, marginBottom: 14 },
  h1: { fontSize: 28, fontWeight: "900", color: C.ink, marginBottom: 6 },
  muted: { color: C.muted, fontSize: 14, lineHeight: 20 },
  card: { width: "100%", backgroundColor: C.white, borderWidth: 1, borderColor: C.line, borderRadius: 18, padding: 18, marginTop: 16, gap: 10 },
  label: { fontSize: 11, fontWeight: "800", letterSpacing: 1.5, color: C.muted, marginTop: 8 },
  input: { backgroundColor: C.soft, borderWidth: 1, borderColor: C.ink, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, fontSize: 16, color: C.ink },
  eye: { position: "absolute", right: 8, top: 8, padding: 8 },
  eyeText: { fontWeight: "800", color: C.muted },
  otpRow: { flexDirection: "row", gap: 8 },
  otpBox: { flex: 1, height: 56, textAlign: "center", fontSize: 22, fontWeight: "900", backgroundColor: C.soft, borderWidth: 1, borderColor: C.ink, borderRadius: 12, color: C.ink },
  note: { color: C.graphite, fontWeight: "700" },
  primary: { backgroundColor: C.ink, borderRadius: 12, paddingVertical: 15, alignItems: "center", marginTop: 12 },
  primaryText: { color: C.white, fontWeight: "900", fontSize: 16 },
  ghost: { backgroundColor: C.off, borderWidth: 1, borderColor: C.ink, borderRadius: 12, paddingVertical: 14, alignItems: "center", marginTop: 10 },
  ghostText: { color: C.ink, fontWeight: "800", fontSize: 15 },
  orRow: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 14 },
  orLine: { flex: 1, height: 1, backgroundColor: C.line },
  footer: { textAlign: "center", color: C.muted, fontSize: 12, marginTop: 14 },
  main: { flex: 1, backgroundColor: C.off },
  header: { flexDirection: "row", alignItems: "center", gap: 12, padding: 16, paddingTop: 48, backgroundColor: C.white, borderBottomWidth: 1, borderColor: C.line },
  headerIcon: { width: 42, height: 42, borderRadius: 11 },
  brand: { fontWeight: "900", letterSpacing: 4, color: C.ink },
  signOut: { fontWeight: "800", color: C.muted },
  body: { padding: 20, paddingBottom: 40 },
  cardTitle: { fontSize: 17, fontWeight: "900", color: C.ink },
  chip: { backgroundColor: C.soft, borderRadius: 10, padding: 12 },
  orb: { width: 150, height: 150, borderRadius: 75, backgroundColor: C.ink, alignItems: "center", justifyContent: "center", alignSelf: "center", marginVertical: 24 },
  orbText: { color: C.white, fontSize: 56, fontWeight: "900" },
  timer: { fontSize: 52, fontWeight: "900", color: C.ink, textAlign: "center", marginVertical: 20 },
  tabBar: { flexDirection: "row", backgroundColor: C.white, borderTopWidth: 1, borderColor: C.line, paddingBottom: 18, paddingTop: 10 },
  tabBtn: { flex: 1, alignItems: "center", gap: 4 },
  tabText: { fontSize: 12, fontWeight: "700", color: C.silver },
  tabActive: { color: C.ink, fontWeight: "900" },
  tabDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: C.ink },
});
