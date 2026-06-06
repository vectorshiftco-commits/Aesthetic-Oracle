import { useState, useRef, useEffect, useCallback } from "react";

const ROAST_LEVELS = [
  { id: "compliment", label: "Touch Grass Validation", emoji: "🌸", sub: "lies ur mom would tell u", color: "#a78bfa" },
  { id: "mild", label: "Bestie Energy", emoji: "😏", sub: "kinda honest ngl", color: "#34d399" },
  { id: "medium", label: "Real Talk", emoji: "🔥", sub: "no sugarcoating babe", color: "#fb923c" },
  { id: "savage", label: "ABSOLUTE CHAOS", emoji: "💀", sub: "therapy after this", color: "#f43f5e" },
];

const VIBE_TAGS = ["cottagecore", "dark academia", "chaotic neutral", "gaslight gatekeep girlboss", "main character", "NPC", "slay", "flop era", "rent free", "understood the assignment", "missed the assignment", "living in 2009", "villain arc", "unhinged", "lowkey iconic", "help this man", "delulu", "it's giving nothing", "cozy era", "goblin mode"];

const LOADING_LINES = [
  "consulting the aesthetic ancestors...",
  "measuring your main character potential...",
  "calculating your NPC probability...",
  "summoning brutally honest oracle spirits...",
  "cross-referencing with pinterest trauma boards...",
  "detecting gaslight energy...",
  "assessing the damage...",
  "running the vibe check... it's not passing...",
  "indexing your interior design sins...",
  "rating on a scale of slay to flop...",
  "the oracle is judging you personally rn...",
  "comparing to a 2014 tumblr blog (unfavorably)...",
];

const REACTIONS = ["💀", "😭", "🫠", "🚨", "☠️", "😤", "🤡", "👁️", "💅", "🫣"];

function getRoastPrompt(level) {
  const cores = {
    compliment: `You are an extremely supportive, positive life coach who finds genuine beauty and potential in everything. Give sincere, warm compliments about the space or item. Be specific about what genuinely works. One gentle suggestion max. End with an affirmation. Keep it real but kind.`,
    mild: `You are a witty friend who gives honest feedback with love. Mix real compliments with gentle, funny observations. Use light Gen Z slang naturally. Not mean — just refreshingly honest. Point out 1-2 things to fix with humor.`,
    medium: `You are a sharp interior design critic with Gordon Ramsay energy. Brutally honest, specific, funny. Use real design terminology mixed with chaotic Gen Z internet humor. Roast hard but always back it up with actual design knowledge. Zero sugarcoating.`,
    savage: `You are the most unhinged, savage aesthetic critic on the internet. You have ZERO mercy. Channel the energy of a reality TV villain judging a design show while extremely online. Use Gen Z slang, internet references, and absolute ragebait energy. Be DEVASTATING but specific — roast the exact things you see (colors, layout, objects, vibes). Make them feel it. Make it so bad they screenshot it. Be chaotic, be extra, be absolutely feral. This is RAGEBAIT content. Go off.`,
  };
  return `${cores[level]}

You are analyzing an uploaded image of someone's space, outfit, desk setup, room, or aesthetic item.

Respond ONLY with a valid JSON object. No markdown. No code fences. No extra text. Exactly this shape:
{
  "title": "3-6 word savage aesthetic label (creative, Gen Z energy)",
  "score": <integer 1-10, BE BRUTALLY HONEST — most things are 3-6, only true slayers get 8+>,
  "verdict": "One devastating one-liner, max 12 words, pure savagery",
  "energy": "ONE of: main character / NPC / villain arc / goblin mode / delulu / understood the assignment / cozy era / chaos agent / flop era / unhinged / slay / mid",
  "critique": "4-5 sentences of brutal, specific, FUNNY critique. Reference actual things visible in the image. Use specific design terms. Go OFF. Make it quotable. Make it ragebait.",
  "receipts": ["specific roast observation 1 about something visible","specific roast observation 2","specific roast observation 3","one genuinely positive thing (reluctantly)"],
  "redemption": "One specific actionable fix that would actually help, phrased as if you're barely trying to be nice",
  "vibe_score": <integer 1-100 — the overall 'vibe coefficient'>,
  "therapist_recommended": <true or false>
}`;
}

const SHARE_MSGS = [
  "i got roasted by an AI and it was personal 💀",
  "the aesthetic oracle said what my friends were too afraid to say",
  "this AI ended my interior design career before it started",
  "got called an NPC by a robot and honestly fair",
  "the oracle understood the assignment i did not",
];

export default function App() {
  const [step, setStep] = useState("upload"); // upload | config | loading | result | privacy
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [roastLevel, setRoastLevel] = useState("savage");
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loadIdx, setLoadIdx] = useState(0);
  const [reaction, setReaction] = useState("💀");
  const [shareMsg] = useState(() => SHARE_MSGS[Math.floor(Math.random() * SHARE_MSGS.length)]);
  const [copied, setCopied] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [confetti, setConfetti] = useState([]);
  const fileRef = useRef(null);
  const loadRef = useRef(null);
  const cardRef = useRef(null);

  const level = ROAST_LEVELS.find(l => l.id === roastLevel);

  const processFile = (file) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null); setError(null);
    setStep("config");
  };

  const handleDrop = (e) => {
    e.preventDefault();
    if (e.dataTransfer.files?.[0]) processFile(e.dataTransfer.files[0]);
  };

  const spawnConfetti = () => {
    const items = Array.from({ length: 18 }, (_, i) => ({
      id: i, x: Math.random() * 100, delay: Math.random() * 0.8,
      color: ["#f43f5e", "#fb923c", "#a78bfa", "#34d399", "#fbbf24"][i % 5],
      char: ["💀", "🔥", "✦", "★", "☆", "◆"][i % 6]
    }));
    setConfetti(items);
    setTimeout(() => setConfetti([]), 3000);
  };

  const analyze = async () => {
    if (!imageFile || !agreed) return;
    setStep("loading"); setError(null);
    setLoadIdx(0);
    loadRef.current = setInterval(() => setLoadIdx(i => (i + 1) % LOADING_LINES.length), 1600);
    try {
      const base64 = await new Promise((res, rej) => {
        const r = new FileReader();
        r.onload = () => res(r.result.split(",")[1]);
        r.onerror = () => rej(new Error("read fail"));
        r.readAsDataURL(imageFile);
      });
      const resp = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          model: "claude-sonnet-4-20250514",
          max_tokens: 1000,
          system: getRoastPrompt(roastLevel),
          messages: [{
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: imageFile.type, data: base64 } },
              { type: "text", text: "Analyze this image. Return ONLY valid JSON, no other text." }
            ]
          }]
        })
      });
      const data = await resp.json();
      const raw = (data.content || []).map(b => b.type === "text" ? b.text : "").join("").trim();
      const clean = raw.replace(/```json|```/g, "").trim();
      const parsed = JSON.parse(clean);
      clearInterval(loadRef.current);
      setResult(parsed);
      setReaction(REACTIONS[Math.floor(Math.random() * REACTIONS.length)]);
      setStep("result");
      setTimeout(spawnConfetti, 400);
    } catch (err) {
      clearInterval(loadRef.current);
      setError("the oracle crashed. your aesthetic broke it. try again.");
      setStep("config");
    }
  };

  const handleDownload = async () => {
    if (!cardRef.current || !result) return;
    try {
      if (!window.html2canvas) {
        await new Promise((res, rej) => {
          const s = document.createElement("script");
          s.src = "https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js";
          s.onload = res; s.onerror = rej;
          document.head.appendChild(s);
        });
      }
      const canvas = await window.html2canvas(cardRef.current, {
        backgroundColor: "#0a0007", scale: 3, useCORS: true, allowTaint: true,
        width: cardRef.current.offsetWidth, height: cardRef.current.offsetHeight
      });
      const link = document.createElement("a");
      link.download = `oracle-roast-${Date.now()}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
    } catch (e) { console.error(e); }
  };

  const handleCopy = () => {
    const txt = `aesthetic oracle gave me a ${result?.score}/10 💀\n"${result?.verdict}"\nenergy: ${result?.energy}\n\n${shareMsg}`;
    navigator.clipboard.writeText(txt).catch(() => { });
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  };

  const scoreColor = result ? (result.score >= 8 ? "#34d399" : result.score >= 6 ? "#fbbf24" : result.score >= 4 ? "#fb923c" : "#f43f5e") : "#f43f5e";
  const scoreLabel = result ? (result.score >= 8 ? "not bad tbh" : result.score >= 6 ? "it's giving mid" : result.score >= 4 ? "we need to talk" : "i'm so sorry") : ""

  if (showPrivacy) return <PrivacyModal onClose={() => setShowPrivacy(false)} />;

  return (
    <div style={{ minHeight: "100vh", background: "#0a0007", color: "#fff", fontFamily: "'DM Sans',system-ui,sans-serif", position: "relative", overflowX: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=DM+Sans:wght@300;400;500&display=swap');
        @keyframes floatUp{0%{transform:translateY(0) rotate(0deg);opacity:1}100%{transform:translateY(-120px) rotate(720deg);opacity:0}}
        @keyframes slideUp{from{opacity:0;transform:translateY(24px)}to{opacity:1;transform:translateY(0)}}
        @keyframes pulse{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes shake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}
        @keyframes glow{0%,100%{box-shadow:0 0 20px rgba(244,63,94,0.3)}50%{box-shadow:0 0 40px rgba(244,63,94,0.6)}}
        .roast-btn{transition:all 0.2s ease}
        .roast-btn:hover{transform:translateY(-2px);filter:brightness(1.1)}
        .roast-btn:active{transform:scale(0.97)}
        input[type=file]{display:none}
        .receipt-item:hover{background:rgba(255,255,255,0.06);transform:translateX(4px);transition:all 0.2s}
      `}</style>

      {/* Confetti */}
      {confetti.map(c => (
        <div key={c.id} style={{ position: "fixed", bottom: "40%", left: `${c.x}%`, fontSize: "20px", pointerEvents: "none", zIndex: 999, animation: `floatUp 2.5s ease-out ${c.delay}s both` }}>{c.char}</div>
      ))}

      {/* Header */}
      <div style={{ padding: "20px 20px 0", display: "flex", justifyContent: "space-between", alignItems: "center", maxWidth: "560px", margin: "0 auto" }}>
        <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "13px", fontWeight: 700, letterSpacing: "3px", color: level.color, textTransform: "uppercase", opacity: 0.9 }}>AESTHETIC ORACLE</div>
        <button onClick={() => setShowPrivacy(true)} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "rgba(255,255,255,0.5)", fontSize: "11px", padding: "4px 10px", borderRadius: "20px", cursor: "pointer", fontFamily: "inherit", letterSpacing: "1px" }}>PRIVACY</button>
      </div>

      <div style={{ maxWidth: "560px", margin: "0 auto", padding: "16px 20px 80px" }}>

        {/* ══ UPLOAD STEP ══ */}
        {step === "upload" && (
          <div style={{ animation: "slideUp 0.5s ease both" }}>
            <div style={{ textAlign: "center", padding: "32px 0 24px" }}>
              <div style={{ fontSize: "clamp(36px,9vw,64px)", fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, lineHeight: 0.9, letterSpacing: "-2px", color: "#fff", marginBottom: "12px" }}>
                get<br /><span style={{ color: "#f43f5e" }}>roasted.</span>
              </div>
              <p style={{ color: "rgba(255,255,255,0.4)", fontSize: "13px", margin: "8px 0 0", letterSpacing: "0.5px" }}>upload your space. receive the truth. cry about it.</p>
            </div>

            <input type="file" accept="image/*" ref={fileRef} onChange={e => { if (e.target.files?.[0]) processFile(e.target.files[0]); e.target.value = ""; }} />
            <label onDragOver={e => e.preventDefault()} onDrop={handleDrop}
              style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "12px", width: "100%", padding: "52px 24px", border: "1.5px dashed rgba(244,63,94,0.4)", borderRadius: "20px", background: "rgba(244,63,94,0.04)", cursor: "pointer", transition: "all 0.3s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(244,63,94,0.8)"; e.currentTarget.style.background = "rgba(244,63,94,0.08)" }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(244,63,94,0.4)"; e.currentTarget.style.background = "rgba(244,63,94,0.04)" }}
              onClick={() => fileRef.current?.click()}>
              <div style={{ fontSize: "44px", opacity: 0.7 }}>📸</div>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "17px", fontWeight: 600, color: "rgba(255,255,255,0.85)" }}>drop your image here</div>
              <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.3)", letterSpacing: "1px" }}>ROOM • DESK SETUP • OUTFIT • AESTHETIC ITEM</div>
            </label>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginTop: "24px" }}>
              {[["💀", "brutally honest AI"], ["📱", "shareable card"], ["🎭", "4 roast levels"]].map(([e, l]) => (
                <div key={l} style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "14px 10px", textAlign: "center" }}>
                  <div style={{ fontSize: "22px", marginBottom: "6px" }}>{e}</div>
                  <div style={{ fontSize: "11px", color: "rgba(255,255,255,0.45)", letterSpacing: "0.5px" }}>{l}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ CONFIG STEP ══ */}
        {step === "config" && previewUrl && (
          <div style={{ animation: "slideUp 0.4s ease both" }}>
            {/* Preview */}
            <div style={{ position: "relative", borderRadius: "18px", overflow: "hidden", marginBottom: "20px", border: "2px solid rgba(255,255,255,0.1)" }}>
              <img src={previewUrl} alt="Your upload" style={{ width: "100%", maxHeight: "300px", objectFit: "cover", display: "block" }} />
              <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom,transparent 55%,#0a0007 100%)" }} />
              <button onClick={() => { if (previewUrl) URL.revokeObjectURL(previewUrl); setImageFile(null); setPreviewUrl(null); setStep("upload"); }}
                style={{ position: "absolute", top: "12px", right: "12px", background: "rgba(0,0,0,0.75)", border: "1px solid rgba(255,255,255,0.2)", borderRadius: "50%", width: "32px", height: "32px", color: "#fff", cursor: "pointer", fontSize: "16px", display: "flex", alignItems: "center", justifyContent: "center", backdropFilter: "blur(8px)" }}>✕</button>
              <div style={{ position: "absolute", bottom: "14px", left: "16px", fontFamily: "'Space Grotesk',sans-serif", fontSize: "12px", color: "rgba(255,255,255,0.7)", letterSpacing: "1px" }}>IMAGE LOCKED IN ✦ CHOOSE YOUR FATE BELOW</div>
            </div>

            {/* Roast Level */}
            <div style={{ marginBottom: "20px" }}>
              <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "11px", letterSpacing: "3px", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", marginBottom: "12px", textAlign: "center" }}>choose your punishment</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                {ROAST_LEVELS.map(lvl => (
                  <button key={lvl.id} className="roast-btn" onClick={() => setRoastLevel(lvl.id)}
                    style={{ padding: "14px 10px", border: `1.5px solid ${roastLevel === lvl.id ? lvl.color : "rgba(255,255,255,0.08)"}`, borderRadius: "14px", background: roastLevel === lvl.id ? `${lvl.color}18` : "rgba(255,255,255,0.02)", cursor: "pointer", textAlign: "center", boxShadow: roastLevel === lvl.id ? `0 0 20px ${lvl.color}30` : "none" }}>
                    <div style={{ fontSize: "22px", marginBottom: "4px" }}>{lvl.emoji}</div>
                    <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "12px", fontWeight: 600, color: roastLevel === lvl.id ? lvl.color : "rgba(255,255,255,0.55)" }}>{lvl.label}</div>
                    <div style={{ fontSize: "10px", color: "rgba(255,255,255,0.3)", marginTop: "2px" }}>{lvl.sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Privacy checkbox */}
            <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "14px", padding: "14px 16px", marginBottom: "16px" }}>
              <label style={{ display: "flex", alignItems: "flex-start", gap: "12px", cursor: "pointer" }}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)}
                  style={{ width: "18px", height: "18px", marginTop: "2px", accentColor: level.color, flexShrink: 0, cursor: "pointer" }} />
                <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.5)", lineHeight: "1.6" }}>
                  i consent to having my image analyzed by AI for roasting purposes. images are not stored. i understand this is for entertainment only and the AI is brutally honest.{" "}
                  <span onClick={() => setShowPrivacy(true)} style={{ color: level.color, cursor: "pointer", textDecoration: "underline" }}>privacy policy</span>
                </span>
              </label>
            </div>

            {error && <div style={{ marginBottom: "14px", padding: "12px 16px", background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.3)", borderRadius: "12px", fontSize: "12px", color: "#f43f5e", fontFamily: "'Space Grotesk',sans-serif" }}>{error} 💀</div>}

            <button className="roast-btn" onClick={analyze} disabled={!agreed}
              style={{ width: "100%", padding: "18px", borderRadius: "16px", border: "none", background: agreed ? `linear-gradient(135deg,${level.color},${level.color}bb)` : "rgba(255,255,255,0.06)", color: agreed ? "#000" : "rgba(255,255,255,0.2)", fontFamily: "'Space Grotesk',sans-serif", fontSize: "17px", fontWeight: 700, letterSpacing: "2px", cursor: agreed ? "pointer" : "not-allowed", boxShadow: agreed ? `0 8px 32px ${level.color}40` : "none", animation: agreed ? "glow 2s ease infinite" : "none" }}>
              {agreed ? `${level.emoji} ROAST ME` : "agree to continue"}
            </button>
          </div>
        )}

        {/* ══ LOADING STEP ══ */}
        {step === "loading" && (
          <div style={{ animation: "slideUp 0.4s ease both", textAlign: "center", padding: "80px 20px" }}>
            <div style={{ fontSize: "64px", marginBottom: "24px", animation: "spin 2s linear infinite", display: "inline-block" }}>🔮</div>
            <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "20px", fontWeight: 700, color: "#fff", marginBottom: "12px" }}>the oracle is judging you</div>
            <div style={{ fontFamily: "monospace", fontSize: "13px", color: level.color, opacity: 0.85, minHeight: "20px", animation: "pulse 1.6s ease infinite" }}>{LOADING_LINES[loadIdx]}</div>
            <div style={{ display: "flex", justifyContent: "center", gap: "8px", marginTop: "24px" }}>
              {[0, 1, 2, 3].map(i => (
                <div key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: level.color, opacity: 0.3 + i * 0.2, animation: `pulse 1.2s ease ${i * 0.3}s infinite` }} />
              ))}
            </div>
            <div style={{ marginTop: "40px", fontSize: "11px", color: "rgba(255,255,255,0.2)", letterSpacing: "1px" }}>this may take 5–10 seconds</div>
          </div>
        )}

        {/* ══ RESULT STEP ══ */}
        {step === "result" && result && (
          <div style={{ animation: "slideUp 0.5s ease both" }}>

            {/* Shareable Card */}
            <div ref={cardRef} style={{
              background: "linear-gradient(160deg,#0a0007 0%,#150010 50%,#0a0007 100%)",
              border: `2px solid ${level.color}50`, borderRadius: "20px", overflow: "hidden",
              position: "relative", marginBottom: "16px",
            }}>
              {/* Corner accents */}
              {["tl", "tr", "bl", "br"].map(p => (
                <div key={p} style={{
                  position: "absolute", width: "20px", height: "20px", zIndex: 5,
                  top: p.includes("t") ? "10px" : "auto", bottom: p.includes("b") ? "10px" : "auto",
                  left: p.includes("l") ? "10px" : "auto", right: p.includes("r") ? "10px" : "auto",
                  borderTop: p.includes("t") ? `2px solid ${level.color}` : "none",
                  borderBottom: p.includes("b") ? `2px solid ${level.color}` : "none",
                  borderLeft: p.includes("l") ? `2px solid ${level.color}` : "none",
                  borderRight: p.includes("r") ? `2px solid ${level.color}` : "none"
                }} />
              ))}

              {/* Card header */}
              <div style={{ padding: "14px 18px 10px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid rgba(255,255,255,0.06)` }}>
                <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "10px", letterSpacing: "3px", color: level.color, textTransform: "uppercase" }}>AESTHETIC ORACLE v3.0</div>
                <div style={{ background: `${level.color}25`, border: `1px solid ${level.color}50`, borderRadius: "6px", padding: "2px 8px", fontSize: "9px", color: level.color, letterSpacing: "1px", fontFamily: "monospace" }}>AI CERTIFIED 💀</div>
              </div>

              {/* Image + score */}
              <div style={{ position: "relative", height: "220px", overflow: "hidden" }}>
                <img src={previewUrl} alt="Analyzed" style={{ width: "100%", height: "100%", objectFit: "cover", display: "block", filter: "saturate(1.1) contrast(1.05)" }} />
                <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to bottom,transparent 35%,#0a0007 100%)" }} />

                {/* Score badge */}
                <div style={{ position: "absolute", top: "12px", right: "12px", background: "rgba(0,0,0,0.85)", backdropFilter: "blur(12px)", border: `3px solid ${scoreColor}`, borderRadius: "14px", padding: "8px 14px", textAlign: "center", boxShadow: `0 0 24px ${scoreColor}60` }}>
                  <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "32px", fontWeight: 800, color: scoreColor, lineHeight: 1 }}>{result.score}</div>
                  <div style={{ fontSize: "9px", color: "rgba(255,255,255,0.4)", letterSpacing: "1px" }}>/10</div>
                  <div style={{ fontSize: "9px", color: scoreColor, marginTop: "2px", fontWeight: 600 }}>{scoreLabel}</div>
                </div>

                {/* Energy tag */}
                <div style={{ position: "absolute", top: "12px", left: "12px", background: "rgba(0,0,0,0.8)", backdropFilter: "blur(8px)", border: `1px solid rgba(255,255,255,0.15)`, borderRadius: "8px", padding: "4px 10px", fontSize: "10px", color: "rgba(255,255,255,0.8)", letterSpacing: "1px", fontWeight: 600 }}>
                  {result.energy}
                </div>

                {/* Vibe bar */}
                <div style={{ position: "absolute", bottom: "14px", left: "16px", right: "16px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "5px" }}>
                    <span style={{ fontSize: "9px", color: "rgba(255,255,255,0.4)", letterSpacing: "1px" }}>VIBE COEFFICIENT</span>
                    <span style={{ fontSize: "9px", color: level.color, fontWeight: 700 }}>{result.vibe_score}/100</span>
                  </div>
                  <div style={{ height: "4px", background: "rgba(255,255,255,0.1)", borderRadius: "4px", overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${result.vibe_score}%`, background: `linear-gradient(90deg,${scoreColor},${level.color})`, borderRadius: "4px", transition: "width 1.2s ease" }} />
                  </div>
                </div>
              </div>

              {/* Content */}
              <div style={{ padding: "16px 18px 18px", display: "flex", flexDirection: "column", gap: "14px" }}>

                {/* Star row */}
                <div style={{ display: "flex", justifyContent: "center", gap: "3px" }}>
                  {Array.from({ length: 10 }).map((_, i) => (
                    <span key={i} style={{ fontSize: "13px", color: i < result.score ? scoreColor : "rgba(255,255,255,0.1)" }}>★</span>
                  ))}
                </div>

                {/* Title + verdict */}
                <div style={{ textAlign: "center" }}>
                  <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "22px", fontWeight: 800, color: "#fff", letterSpacing: "-0.5px", lineHeight: 1.1 }}>{result.title}</div>
                  <div style={{ fontSize: "12px", color: level.color, marginTop: "6px", fontStyle: "italic", opacity: 0.9 }}>"{result.verdict}"</div>
                </div>

                {/* Critique */}
                <div style={{ background: "rgba(255,255,255,0.04)", borderRadius: "12px", padding: "12px 14px", border: "1px solid rgba(255,255,255,0.06)" }}>
                  <p style={{ fontSize: "12px", color: "rgba(255,255,255,0.7)", lineHeight: 1.7, margin: 0 }}>{result.critique}</p>
                </div>

                {/* Receipts */}
                <div>
                  <div style={{ fontSize: "10px", letterSpacing: "2px", color: "rgba(255,255,255,0.3)", textTransform: "uppercase", marginBottom: "8px", fontFamily: "monospace" }}>THE RECEIPTS 🧾</div>
                  <div style={{ display: "flex", flexDirection: "column", gap: "5px" }}>
                    {result.receipts?.map((r, i) => (
                      <div key={i} className="receipt-item" style={{ display: "flex", gap: "10px", alignItems: "flex-start", padding: "6px 8px", borderRadius: "8px", cursor: "default" }}>
                        <span style={{ color: ["#f43f5e", "#fb923c", "#fbbf24", "#34d399"][i], flexShrink: 0, fontSize: "12px", marginTop: "1px" }}>{"▸◆✦✓"[i]}</span>
                        <span style={{ fontSize: "12px", color: "rgba(255,255,255,0.6)", lineHeight: 1.5 }}>{r}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Redemption arc */}
                <div style={{ background: `${level.color}10`, border: `1px solid ${level.color}30`, borderRadius: "12px", padding: "10px 14px" }}>
                  <div style={{ fontSize: "9px", letterSpacing: "2px", color: level.color, textTransform: "uppercase", marginBottom: "4px", fontFamily: "monospace" }}>REDEMPTION ARC 🙏</div>
                  <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.65)", lineHeight: 1.5 }}>{result.redemption}</div>
                </div>

                {/* Therapist badge */}
                {result.therapist_recommended && (
                  <div style={{ textAlign: "center", background: "rgba(244,63,94,0.1)", border: "1px solid rgba(244,63,94,0.25)", borderRadius: "10px", padding: "8px", fontSize: "11px", color: "#f43f5e", fontFamily: "'Space Grotesk',sans-serif", fontWeight: 600, letterSpacing: "1px" }}>
                    ⚠️ THERAPIST RECOMMENDED AFTER VIEWING THIS
                  </div>
                )}

                {/* Vibe tags */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
                  {VIBE_TAGS.slice(0, 6).map((t, i) => (
                    <span key={t} style={{ background: i % 2 === 0 ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "20px", padding: "3px 10px", fontSize: "10px", color: "rgba(255,255,255,0.4)", letterSpacing: "0.5px" }}>{t}</span>
                  ))}
                </div>

                {/* Footer */}
                <div style={{ textAlign: "center", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "12px", fontFamily: "monospace", fontSize: "9px", color: "rgba(255,255,255,0.2)", letterSpacing: "2px" }}>
                  aestheticoracle.ai • no images stored • for entertainment only
                </div>
              </div>
            </div>

            {/* Action buttons */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "10px", marginBottom: "10px" }}>
              <button className="roast-btn" onClick={handleDownload}
                style={{ padding: "14px", borderRadius: "14px", border: "none", background: `linear-gradient(135deg,${level.color},${level.color}bb)`, color: "#000", fontFamily: "'Space Grotesk',sans-serif", fontSize: "14px", fontWeight: 700, cursor: "pointer", letterSpacing: "1px" }}>
                ⬇ DOWNLOAD CARD
              </button>
              <button className="roast-btn" onClick={handleCopy}
                style={{ padding: "14px", borderRadius: "14px", border: `1.5px solid rgba(255,255,255,0.12)`, background: "rgba(255,255,255,0.04)", color: "rgba(255,255,255,0.7)", fontFamily: "'Space Grotesk',sans-serif", fontSize: "14px", fontWeight: 700, cursor: "pointer", letterSpacing: "1px" }}>
                {copied ? "✓ COPIED!" : "📋 COPY ROAST"}
              </button>
            </div>
            <button className="roast-btn" onClick={() => { if (previewUrl) URL.revokeObjectURL(previewUrl); setImageFile(null); setPreviewUrl(null); setResult(null); setStep("upload"); setAgreed(false); }}
              style={{ width: "100%", padding: "14px", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)", background: "transparent", color: "rgba(255,255,255,0.35)", fontFamily: "'Space Grotesk',sans-serif", fontSize: "13px", cursor: "pointer", letterSpacing: "2px" }}>
              TRY ANOTHER IMAGE
            </button>

            <div style={{ textAlign: "center", marginTop: "16px", fontSize: "11px", color: "rgba(255,255,255,0.2)", letterSpacing: "0.5px" }}>
              share your roast • let the internet decide • no refunds on feelings
            </div>
          </div>
        )}

        {/* Bottom nav */}
        {step !== "loading" && (
          <div style={{ marginTop: "32px", textAlign: "center", display: "flex", justifyContent: "center", gap: "16px", flexWrap: "wrap" }}>
            {["how it works", "about", "privacy"].map(l => (
              <span key={l} onClick={l === "privacy" ? () => setShowPrivacy(true) : undefined}
                style={{ fontSize: "11px", color: "rgba(255,255,255,0.2)", letterSpacing: "1px", cursor: l === "privacy" ? "pointer" : "default", textDecoration: l === "privacy" ? "underline" : "none", textTransform: "uppercase" }}>
                {l}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PrivacyModal({ onClose }) {
  return (
    <div style={{ minHeight: "100vh", background: "#0a0007", color: "#fff", fontFamily: "'DM Sans',system-ui,sans-serif", padding: "24px 20px 60px", maxWidth: "560px", margin: "0 auto" }}>
      <button onClick={onClose} style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", color: "#fff", padding: "8px 16px", borderRadius: "10px", cursor: "pointer", fontFamily: "inherit", marginBottom: "24px", fontSize: "13px" }}>← back</button>
      <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontSize: "24px", fontWeight: 700, marginBottom: "8px", color: "#f43f5e" }}>Privacy Policy</div>
      <div style={{ fontSize: "12px", color: "rgba(255,255,255,0.3)", marginBottom: "28px", letterSpacing: "1px" }}>LAST UPDATED: JUNE 2026</div>
      {[
        ["🔒 No Storage", "Your images are never stored, saved, logged, or retained anywhere. They are sent directly to Anthropic's Claude API for analysis and immediately discarded after the result is returned."],
        ["🤖 AI Processing", "Images are processed by Anthropic's Claude AI model (claude-sonnet-4). By using this tool, you agree to Anthropic's usage policies. We recommend not uploading images containing sensitive personal information."],
        ["📊 Data We Collect", "We collect nothing. No cookies, no tracking pixels, no analytics, no account required. Roast level selections and results exist only in your browser session memory."],
        ["🎭 Entertainment Only", "This tool is for entertainment purposes only. AI-generated roasts are not professional design advice. Please don't actually cry. (Or do, we can't stop you.)"],
        ["👶 Age Requirement", "You must be 13+ to use this service. By uploading an image, you confirm you own the rights to it or have consent to upload it."],
        ["📧 Contact", "If you have privacy concerns or questions, this is a demo/entertainment project. For Anthropic's data practices, visit anthropic.com/privacy"],
      ].map(([title, body]) => (
        <div key={title} style={{ marginBottom: "20px", padding: "16px", background: "rgba(255,255,255,0.04)", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ fontFamily: "'Space Grotesk',sans-serif", fontWeight: 700, marginBottom: "8px", fontSize: "14px" }}>{title}</div>
          <div style={{ fontSize: "13px", color: "rgba(255,255,255,0.55)", lineHeight: 1.7 }}>{body}</div>
        </div>
      ))}
      <div style={{ textAlign: "center", fontSize: "11px", color: "rgba(255,255,255,0.2)", marginTop: "20px", letterSpacing: "1px" }}>AESTHETIC ORACLE • FOR ENTERTAINMENT ONLY • NO IMAGES STORED</div>
    </div>
  );
}