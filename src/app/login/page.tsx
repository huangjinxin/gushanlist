"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const result = await signIn("credentials", { username, password, redirect: false });
    if (result?.error) { setError("用户名或密码错误"); setLoading(false); }
    else { router.push("/"); router.refresh(); }
  }

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-gradient-to-br from-emerald-50 via-white to-cyan-50">
      {/* Animated SVG Background */}
      <svg className="absolute inset-0 size-full" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.12" />
            <stop offset="50%" stopColor="#3b82f6" stopOpacity="0.06" />
            <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="grad2" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#10b981" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.12" />
          </linearGradient>
          <linearGradient id="cardBg" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#f0fdf4" stopOpacity="0.95" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>

        {/* Grid lines - subtle */}
        <g stroke="#10b981" strokeOpacity="0.05" strokeWidth="0.5">
          {Array.from({ length: 20 }).map((_, i) => (
            <line key={`h${i}`} x1="0" y1={i * 80} x2="1440" y2={i * 80} />
          ))}
          {Array.from({ length: 24 }).map((_, i) => (
            <line key={`v${i}`} x1={i * 60} y1="0" x2={i * 60} y2="900" />
          ))}
        </g>

        {/* Animated flowing curves */}
        <motion.g stroke="#10b981" strokeOpacity="0.15" strokeWidth="1.5" fill="none"
          animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 60, ease: "linear" }}
          style={{ transformOrigin: "720px 450px" }}>
          <path d="M400 200 Q 600 100, 800 250 T 1100 300" />
          <path d="M300 600 Q 500 700, 700 550 T 1000 650" />
          <path d="M200 400 Q 450 300, 650 450 T 900 350" />
        </motion.g>

        {/* Colorful glowing orbs */}
        <motion.circle cx="250" cy="200" r="140" fill="url(#grad1)" filter="url(#glow)"
          animate={{ cx: [250, 300, 230, 250], cy: [200, 180, 220, 200] }}
          transition={{ repeat: Infinity, duration: 12, ease: "easeInOut" }} />
        <motion.circle cx="1150" cy="650" r="120" fill="url(#grad2)" filter="url(#glow)"
          animate={{ cx: [1150, 1100, 1170, 1150], cy: [650, 680, 630, 650] }}
          transition={{ repeat: Infinity, duration: 10, ease: "easeInOut" }} />
        <motion.circle cx="800" cy="120" r="80" fill="#fbbf24" fillOpacity="0.08" filter="url(#glow)"
          animate={{ cx: [800, 820, 780, 800], cy: [120, 100, 140, 120] }}
          transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }} />

        {/* Floating geometric shapes - colorful */}
        {[
          { x: 150, y: 500, size: 22, delay: 0, color: "#10b981" },
          { x: 1250, y: 300, size: 16, delay: 2, color: "#3b82f6" },
          { x: 850, y: 750, size: 14, delay: 4, color: "#f59e0b" },
          { x: 550, y: 130, size: 20, delay: 1, color: "#8b5cf6" },
        ].map((s, i) => (
          <motion.g key={i} fill="none" stroke={s.color} strokeOpacity="0.2" strokeWidth="1.2"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.4, 0.8, 0.4], y: [0, -18, 0], rotate: [0, 10, 0] }}
            transition={{ repeat: Infinity, duration: 5 + s.delay, delay: s.delay, ease: "easeInOut" }}>
            <rect x={s.x} y={s.y} width={s.size} height={s.size} rx={4} />
          </motion.g>
        ))}

        {/* Chinese text watermark - bright */}
        {[
          { text: "谷", x: 80, y: 200, size: 150, color: "#10b981" },
          { text: "山", x: 190, y: 360, size: 110, color: "#3b82f6" },
          { text: "创", x: 1190, y: 410, size: 130, color: "#f59e0b" },
          { text: "客", x: 1280, y: 560, size: 100, color: "#8b5cf6" },
        ].map((w, i) => (
          <motion.text key={i} x={w.x} y={w.y} fontSize={w.size}
            fill={w.color} fillOpacity="0.06" fontFamily="serif" fontWeight="bold"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.04, 0.08, 0.04] }}
            transition={{ repeat: Infinity, duration: 8 + i * 2, ease: "easeInOut" }}>
            {w.text}
          </motion.text>
        ))}

        {/* Decorative dots */}
        {Array.from({ length: 30 }).map((_, i) => (
          <motion.circle key={i}
            cx={100 + Math.random() * 1240} cy={Math.random() * 900} r={1.5 + Math.random() * 1.5}
            fill={["#10b981", "#3b82f6", "#f59e0b", "#8b5cf6", "#06b6d4"][i % 5]}
            fillOpacity={0.15 + Math.random() * 0.2}
            animate={{ opacity: [0.15, 0.4, 0.15] }}
            transition={{ repeat: Infinity, duration: 3 + Math.random() * 4, delay: Math.random() * 3, ease: "easeInOut" }} />
        ))}
      </svg>

      {/* Login card */}
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-sm px-5"
      >
        <div className="rounded-3xl bg-white/90 p-8 ring-1 ring-emerald-500/10 shadow-xl shadow-emerald-500/5 backdrop-blur-xl">
          <motion.h1
            className="text-2xl font-bold tracking-tight text-emerald-800 mb-1"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
          >
            记账系统
          </motion.h1>
          <motion.p
            className="text-sm text-emerald-600/60 mb-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
          >
            谷山学校创客空间
          </motion.p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}>
              <input value={username} onChange={(e) => setUsername(e.target.value)}
                placeholder="用户名" autoFocus
                className="w-full rounded-xl bg-emerald-50/80 px-4 py-3.5 text-sm text-emerald-900 outline-none ring-1 ring-emerald-200 transition-all placeholder:text-emerald-300 focus:ring-2 focus:ring-emerald-500" />
            </motion.div>
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder="密码"
                className="w-full rounded-xl bg-emerald-50/80 px-4 py-3.5 text-sm text-emerald-900 outline-none ring-1 ring-emerald-200 transition-all placeholder:text-emerald-300 focus:ring-2 focus:ring-emerald-500" />
            </motion.div>

            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-red-500">{error}</motion.p>
            )}

            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
              <button type="submit" disabled={loading || !username || !password}
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 py-3.5 text-sm font-medium text-white transition-all hover:from-emerald-400 hover:to-emerald-500 disabled:opacity-40 shadow-lg shadow-emerald-500/25">
                {loading ? "登录中..." : "登录"}
                <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </button>
            </motion.div>
          </form>
        </div>

        <motion.p
          className="mt-6 text-center text-xs text-emerald-400/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
        >
          谷山学校创客空间 · 内部系统
        </motion.p>
      </motion.div>
    </div>
  );
}
