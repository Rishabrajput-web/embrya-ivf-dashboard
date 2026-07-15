import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Lock, Eye, EyeOff, Stethoscope, FileText, Settings, CheckCircle, AlertTriangle, Loader } from 'lucide-react';

interface DemoCredential {
  role: string;
  icon: React.ReactNode;
  username: string;
  password: string;
  description: string;
  color: string;
}

const DEMO_CREDENTIALS: DemoCredential[] = [
  {
    role: 'Embryologist',
    icon: <Stethoscope className="w-4 h-4" />,
    username: 'embryologist',
    password: 'embryo123',
    description: 'Embryo assessments & morphology',
    color: '#00f5c4',
  },
  {
    role: 'Auditor',
    icon: <FileText className="w-4 h-4" />,
    username: 'auditor',
    password: 'audit123',
    description: 'Audit logs & compliance reports',
    color: '#a78bfa',
  },
  {
    role: 'Admin',
    icon: <Settings className="w-4 h-4" />,
    username: 'admin',
    password: 'admin123',
    description: 'Full system & user management',
    color: '#38bdf8',
  },
];

/* ─────────────────────────────────────────────────────────────────────────────
   Three.js DNA Helix Canvas
───────────────────────────────────────────────────────────────────────────── */
function DNACanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef    = useRef<number>(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d')!;

    const resize = () => {
      canvas.width  = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    // ── Particles ────────────────────────────────────────────────────────────
    const PARTICLE_COUNT = 120;
    const particles = Array.from({ length: PARTICLE_COUNT }, () => ({
      x:  Math.random() * window.innerWidth,
      y:  Math.random() * window.innerHeight,
      r:  Math.random() * 1.5 + 0.3,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      a:  Math.random() * 0.5 + 0.1,
    }));

    // ── DNA Helix config ─────────────────────────────────────────────────────
    const STRAND_NODES = 28;   // nodes per strand
    const HELIX_AMP   = 80;   // horizontal amplitude
    const HELIX_SPEED = 0.008;
    let   tick        = 0;

    const STRAND_A_COLOR = '#00f5c4';
    const STRAND_B_COLOR = '#a78bfa';
    const RUNG_COLOR     = 'rgba(255,255,255,0.15)';

    const draw = () => {
      const W = canvas.width;
      const H = canvas.height;

      // Background
      ctx.fillStyle = '#050a14';
      ctx.fillRect(0, 0, W, H);

      // Radial glow in centre
      const grad = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.55);
      grad.addColorStop(0,   'rgba(0,120,255,0.07)');
      grad.addColorStop(0.5, 'rgba(120,0,200,0.04)');
      grad.addColorStop(1,   'transparent');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      // ── Particles ──────────────────────────────────────────────────────────
      particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(180,220,255,${p.a})`;
        ctx.fill();
      });

      // ── DNA Helix (drawn centred on canvas) ────────────────────────────────
      const cx = W / 2;
      const yTop    = H * 0.08;
      const yBottom = H * 0.92;
      const yRange  = yBottom - yTop;

      // Compute node positions
      const nodesA: { x: number; y: number; z: number }[] = [];
      const nodesB: { x: number; y: number; z: number }[] = [];

      for (let i = 0; i < STRAND_NODES; i++) {
        const t     = i / (STRAND_NODES - 1);
        const y     = yTop + t * yRange;
        const angle = t * Math.PI * 4 + tick;

        nodesA.push({ x: cx + Math.cos(angle) * HELIX_AMP, y, z: Math.sin(angle) });
        nodesB.push({ x: cx + Math.cos(angle + Math.PI) * HELIX_AMP, y, z: Math.sin(angle + Math.PI) });
      }

      // Sort all nodes by z depth for pseudo-3D painter's order
      const allNodes = [
        ...nodesA.map((n, i) => ({ ...n, strand: 'A', i })),
        ...nodesB.map((n, i) => ({ ...n, strand: 'B', i })),
      ].sort((a, b) => a.z - b.z);

      // Draw rung connectors first (behind spheres)
      for (let i = 0; i < STRAND_NODES; i += 2) {
        const a = nodesA[i];
        const b = nodesB[i];
        const alpha = 0.1 + 0.2 * ((a.z + 1) / 2);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }

      // Draw strand curves
      (['A', 'B'] as const).forEach(strand => {
        const nodes = strand === 'A' ? nodesA : nodesB;
        const color = strand === 'A' ? STRAND_A_COLOR : STRAND_B_COLOR;
        ctx.beginPath();
        nodes.forEach((n, i) => {
          if (i === 0) ctx.moveTo(n.x, n.y);
          else ctx.lineTo(n.x, n.y);
        });
        ctx.strokeStyle = color + '55';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      });

      // Draw spheres (painter's order — back to front)
      allNodes.forEach(({ x, y, z, strand }) => {
        const depth  = (z + 1) / 2;          // 0 = back, 1 = front
        const radius = 5 + depth * 7;
        const color  = strand === 'A' ? STRAND_A_COLOR : STRAND_B_COLOR;

        // Glow
        const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 2.5);
        glow.addColorStop(0,   color + Math.round(depth * 40).toString(16).padStart(2,'0'));
        glow.addColorStop(1,   'transparent');
        ctx.beginPath();
        ctx.arc(x, y, radius * 2.5, 0, Math.PI * 2);
        ctx.fillStyle = glow;
        ctx.fill();

        // Sphere
        const sphere = ctx.createRadialGradient(x - radius * 0.3, y - radius * 0.3, radius * 0.05, x, y, radius);
        sphere.addColorStop(0, '#ffffff');
        sphere.addColorStop(0.3, color);
        sphere.addColorStop(1,   color + '22');
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = sphere;
        ctx.globalAlpha = 0.4 + depth * 0.6;
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      tick += HELIX_SPEED;
      rafRef.current = requestAnimationFrame(draw);
    };

    draw();
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 w-full h-full"
      style={{ zIndex: 0 }}
    />
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   Login Form
───────────────────────────────────────────────────────────────────────────── */
export const LoginForm: React.FC = () => {
  const [username,     setUsername]     = useState('');
  const [password,     setPassword]     = useState('');
  const [selectedRole, setSelectedRole] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [mounted,      setMounted]      = useState(false);
  const { login, isLoading, error } = useAuth();

  useEffect(() => {
    const t = setTimeout(() => setMounted(true), 80);
    return () => clearTimeout(t);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await login(username, password); } catch {}
  };

  const handleDemo = (c: DemoCredential) => {
    setUsername(c.username);
    setPassword(c.password);
    setSelectedRole(c.role);
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      {/* 3D animated canvas */}
      <DNACanvas />

      {/* Card */}
      <div
        className="relative z-10 w-full max-w-md mx-4 transition-all duration-700"
        style={{
          opacity:   mounted ? 1 : 0,
          transform: mounted ? 'translateY(0) scale(1)' : 'translateY(32px) scale(0.97)',
        }}
      >
        {/* Glassmorphism card */}
        <div
          style={{
            background: 'rgba(5,10,20,0.72)',
            border:     '1px solid rgba(255,255,255,0.1)',
            backdropFilter: 'blur(28px)',
            WebkitBackdropFilter: 'blur(28px)',
            borderRadius: '20px',
            boxShadow: '0 0 80px rgba(0,245,196,0.07), 0 0 0 1px rgba(255,255,255,0.06)',
            overflow: 'hidden',
          }}
        >
          {/* Top accent bar */}
          <div style={{ height: 2, background: 'linear-gradient(90deg, #00f5c4, #a78bfa, #38bdf8)' }} />

          <div className="p-8">
            {/* Header */}
            <div className="mb-8 text-center">
              <div
                className="inline-flex items-center justify-center w-14 h-14 rounded-2xl mb-4"
                style={{
                  background: 'linear-gradient(135deg, #00f5c4 0%, #a78bfa 100%)',
                  boxShadow: '0 0 32px rgba(0,245,196,0.35)',
                }}
              >
                <img src="/embryo-logo.jpeg" alt="EMBRYA" className="w-10 h-10 rounded-xl object-cover" />
              </div>
              <h1
                className="text-3xl font-black tracking-tight mb-1"
                style={{ color: '#f0f9ff', letterSpacing: '-0.03em' }}
              >
                EMBRYA
              </h1>
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 13, letterSpacing: '0.08em' }}>
                AI-POWERED EMBRYO ASSESSMENT
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Username */}
              <div>
                <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, letterSpacing: '0.06em', fontWeight: 600 }}>
                  USERNAME
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={e => setUsername(e.target.value)}
                  placeholder="Enter username"
                  required
                  disabled={isLoading}
                  style={{
                    marginTop: 6,
                    width: '100%',
                    height: 44,
                    padding: '0 14px',
                    background: 'rgba(255,255,255,0.05)',
                    border: '1px solid rgba(255,255,255,0.12)',
                    borderRadius: 10,
                    color: '#f0f9ff',
                    fontSize: 14,
                    outline: 'none',
                    transition: 'border-color 0.2s',
                    boxSizing: 'border-box',
                  }}
                  onFocus={e => e.currentTarget.style.borderColor = '#00f5c4'}
                  onBlur={e  => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'}
                />
              </div>

              {/* Password */}
              <div>
                <label style={{ color: 'rgba(255,255,255,0.6)', fontSize: 12, letterSpacing: '0.06em', fontWeight: 600 }}>
                  PASSWORD
                </label>
                <div className="relative mt-1.5">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                    disabled={isLoading}
                    style={{
                      width: '100%',
                      height: 44,
                      padding: '0 44px 0 14px',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 10,
                      color: '#f0f9ff',
                      fontSize: 14,
                      outline: 'none',
                      transition: 'border-color 0.2s',
                      boxSizing: 'border-box',
                    }}
                    onFocus={e => e.currentTarget.style.borderColor = '#00f5c4'}
                    onBlur={e  => e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2"
                    style={{ color: 'rgba(255,255,255,0.35)' }}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Error */}
              {error && (
                <div
                  className="flex items-center gap-2 p-3 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)' }}
                >
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <p style={{ color: '#fca5a5', fontSize: 13 }}>{error}</p>
                </div>
              )}

              {/* Submit */}
              <button
                type="submit"
                disabled={isLoading}
                className="w-full flex items-center justify-center gap-2 font-bold text-sm transition-all duration-200"
                style={{
                  height: 46,
                  borderRadius: 12,
                  background: isLoading
                    ? 'rgba(0,245,196,0.3)'
                    : 'linear-gradient(135deg, #00f5c4 0%, #00c9a7 100%)',
                  color: '#050a14',
                  cursor: isLoading ? 'not-allowed' : 'pointer',
                  boxShadow: isLoading ? 'none' : '0 0 32px rgba(0,245,196,0.4)',
                  border: 'none',
                  letterSpacing: '0.04em',
                }}
              >
                {isLoading ? (
                  <>
                    <Loader className="w-4 h-4 animate-spin" style={{ color: '#050a14' }} />
                    <span>Authenticating…</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4" />
                    <span>SECURE LOGIN</span>
                  </>
                )}
              </button>
            </form>

            {/* Demo credentials */}
            <div className="mt-6 pt-6" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <p style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, letterSpacing: '0.1em', marginBottom: 10 }}>
                DEMO ACCESS — CLICK TO FILL
              </p>
              <div className="space-y-2">
                {DEMO_CREDENTIALS.map(c => (
                  <button
                    key={c.role}
                    type="button"
                    onClick={() => handleDemo(c)}
                    className="w-full text-left transition-all duration-200"
                    style={{
                      padding: '10px 14px',
                      borderRadius: 10,
                      background: selectedRole === c.role
                        ? `${c.color}15`
                        : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${selectedRole === c.role ? c.color + '55' : 'rgba(255,255,255,0.07)'}`,
                      boxShadow: selectedRole === c.role ? `0 0 16px ${c.color}20` : 'none',
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className="flex items-center justify-center w-7 h-7 rounded-lg"
                          style={{ background: `${c.color}20`, color: c.color }}
                        >
                          {c.icon}
                        </div>
                        <div>
                          <p style={{ color: '#f0f9ff', fontSize: 13, fontWeight: 600 }}>{c.role}</p>
                          <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11 }}>{c.description}</p>
                        </div>
                      </div>
                      {selectedRole === c.role && (
                        <CheckCircle className="w-4 h-4 shrink-0" style={{ color: c.color }} />
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="mt-6 flex items-center justify-center gap-2">
              <Lock className="w-3 h-3" style={{ color: 'rgba(255,255,255,0.2)' }} />
              <p style={{ color: 'rgba(255,255,255,0.2)', fontSize: 11, letterSpacing: '0.04em' }}>
                All sessions are encrypted and audit-logged
              </p>
            </div>
          </div>
        </div>

        {/* Outer glow */}
        <div
          className="absolute inset-0 -z-10 rounded-3xl"
          style={{
            background: 'radial-gradient(ellipse at 50% 0%, rgba(0,245,196,0.12) 0%, transparent 70%)',
            filter: 'blur(20px)',
          }}
        />
      </div>
    </div>
  );
};
