import { useState, useEffect, useRef, FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap, Shield, Building2, MapPin, Eye, EyeOff, User2, Lock, ChevronRight, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/authStore';
import { MOCK_LOGIN_USERS, USER_ROLE_LABELS } from '@/utils/constants';
import type { UserRole } from '@/types/model.types';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

const ROLE_CONFIG: { role: UserRole; icon: typeof Zap; color: string; placeholder: string }[] = [
  { role: 'state_admin', icon: Shield, color: '#1E6FFF', placeholder: 'state_admin' },
  { role: 'province_admin', icon: Building2, color: '#00C48C', placeholder: 'province_admin' },
  { role: 'city_user', icon: MapPin, color: '#FF7A00', placeholder: 'city_user' },
  { role: 'inspector', icon: User2, color: '#00B8D9', placeholder: 'inspector' },
];

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuthStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particlesRef = useRef<Particle[]>([]);
  const animationRef = useRef<number>(0);

  const [selectedRole, setSelectedRole] = useState<UserRole>('state_admin');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const config = ROLE_CONFIG.find((r) => r.role === selectedRole);
    if (config) {
      setUsername(config.placeholder);
    }
  }, [selectedRole]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      canvas.width = canvas.offsetWidth * window.devicePixelRatio;
      canvas.height = canvas.offsetHeight * window.devicePixelRatio;
      ctx.scale(window.devicePixelRatio, window.devicePixelRatio);
    };
    resize();
    window.addEventListener('resize', resize);

    const particleCount = 60;
    particlesRef.current = Array.from({ length: particleCount }, () => ({
      x: Math.random() * canvas.offsetWidth,
      y: Math.random() * canvas.offsetHeight,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 1.5 + 0.5,
    }));

    const draw = () => {
      const w = canvas.offsetWidth;
      const h = canvas.offsetHeight;
      ctx.clearRect(0, 0, w, h);

      ctx.strokeStyle = 'rgba(30, 111, 255, 0.08)';
      ctx.lineWidth = 1;
      const gridSize = 50;
      for (let x = 0; x <= w; x += gridSize) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let y = 0; y <= h; y += gridSize) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const particles = particlesRef.current;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(30, 111, 255, 0.5)';
        ctx.fill();

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(30, 111, 255, ${0.18 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }

      animationRef.current = requestAnimationFrame(draw);
    };
    draw();

    return () => {
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(animationRef.current);
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError('请输入账号和密码');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await login(username, password);
      navigate('/dashboard');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '登录失败，请检查账号密码';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const currentRoleConfig = ROLE_CONFIG.find((r) => r.role === selectedRole)!;

  return (
    <div className="h-screen w-screen flex overflow-hidden bg-dark-950">
      <div className="relative w-1/2 h-full flex-shrink-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 80% 60% at 20% 10%, rgba(30, 111, 255, 0.25) 0%, transparent 60%), radial-gradient(ellipse 60% 50% at 80% 90%, rgba(0, 196, 140, 0.18) 0%, transparent 55%), radial-gradient(ellipse 50% 40% at 60% 30%, rgba(123, 97, 255, 0.12) 0%, transparent 50%), linear-gradient(135deg, #060E1A 0%, #0A1628 50%, #0F1E38 100%)',
          }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full opacity-80"
        />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(180deg, rgba(6, 14, 26, 0.6) 0%, transparent 30%, transparent 70%, rgba(6, 14, 26, 0.8) 100%)',
          }}
        />

        <svg
          className="absolute top-0 left-0 w-full h-full opacity-[0.04] pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#1E6FFF" strokeWidth="0.5" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#grid)" />
        </svg>

        <div className="relative z-10 h-full flex flex-col p-12">
          <div className="flex items-center gap-3 animate-fade-in-up">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center shadow-glow">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="text-white font-bold text-xl tracking-wide">国家电网</div>
              <div className="text-primary-300 text-xs tracking-[0.2em] font-medium">SGCC · STATE GRID</div>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center">
            <div className="animate-fade-in-up" style={{ animationDelay: '100ms' }}>
              <div className="flex items-center gap-2 mb-4">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-primary-500/15 text-primary-300 border border-primary-500/30">
                  <Sparkles className="w-3 h-3" />
                  智能化平台 v2.0
                </span>
              </div>
              <h1 className="text-4xl lg:text-5xl font-bold text-white leading-tight mb-4 text-glow">
                输电线路
                <br />
                健康监测与智能巡检
                <br />
                分析平台
              </h1>
              <p className="text-dark-200 text-base leading-relaxed max-w-lg mb-8">
                基于物联网感知、大数据分析与人工智能算法，
                实现全国输电线路全方位健康感知、智能预警与精准巡检，
                保障电网安全稳定运行。
              </p>

              <div className="grid grid-cols-3 gap-4 max-w-md">
                {[
                  { label: '覆盖省份', value: '31+', color: '#1E6FFF' },
                  { label: '监测线路', value: '10万+', color: '#00C48C' },
                  { label: '日均预警', value: '<1‰', color: '#FF7A00' },
                ].map((stat, i) => (
                  <div
                    key={stat.label}
                    className="animate-fade-in-up rounded-xl p-4 bg-dark-800/40 border border-white/5 backdrop-blur-sm"
                    style={{ animationDelay: `${200 + i * 80}ms` }}
                  >
                    <div
                      className="text-2xl font-bold font-mono mb-1"
                      style={{ color: stat.color }}
                    >
                      {stat.value}
                    </div>
                    <div className="text-dark-300 text-xs">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="animate-fade-in-up text-dark-400 text-xs flex items-center gap-2" style={{ animationDelay: '500ms' }}>
            <span>© 2026 国家电网有限公司</span>
            <span className="w-1 h-1 rounded-full bg-dark-500" />
            <span>输电线路智能化运维中心</span>
            <span className="w-1 h-1 rounded-full bg-dark-500" />
            <span>版权所有 All Rights Reserved</span>
          </div>
        </div>
      </div>

      <div className="flex-1 h-full flex items-center justify-center p-8 relative bg-dark-900">
        <div
          className="absolute inset-0 opacity-30"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(30, 111, 255, 0.08) 0%, transparent 60%)',
          }}
        />

        <div className="glass-card w-[420px] p-8 relative animate-fade-in-up" style={{ animationDelay: '200ms' }}>
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-white mb-2">欢迎登录</h2>
            <p className="text-dark-300 text-sm">请选择角色并输入账号信息</p>
          </div>

          <div className="mb-6">
            <label className="block text-dark-100 text-sm font-medium mb-3">选择角色</label>
            <div className="grid grid-cols-2 gap-3">
              {ROLE_CONFIG.map((config) => {
                const Icon = config.icon;
                const isSelected = selectedRole === config.role;
                return (
                  <button
                    key={config.role}
                    type="button"
                    onClick={() => setSelectedRole(config.role)}
                    className={cn(
                      'relative p-3 rounded-xl border text-left transition-all duration-200 group',
                      isSelected
                        ? 'bg-dark-700/80 border-primary-500/60'
                        : 'bg-dark-800/50 border-dark-600 hover:border-dark-500 hover:bg-dark-700/50'
                    )}
                    style={
                      isSelected
                        ? {
                            boxShadow: `0 0 0 1px ${config.color}40, 0 0 20px ${config.color}25`,
                          }
                        : undefined
                    }
                  >
                    {isSelected && (
                      <div
                        className="absolute top-2 right-2 w-4 h-4 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: config.color }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" className="w-3 h-3 text-white">
                          <path d="M20 6L9 17l-5-5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                    )}
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center mb-2 transition-all"
                      style={{
                        backgroundColor: isSelected ? `${config.color}20` : 'rgba(255,255,255,0.04)',
                        border: `1px solid ${isSelected ? `${config.color}40` : 'rgba(255,255,255,0.06)'}`,
                      }}
                    >
                      <Icon
                        className="w-4 h-4 transition-colors"
                        style={{ color: isSelected ? config.color : '#6B7FA2' }}
                      />
                    </div>
                    <div
                      className={cn(
                        'text-sm font-semibold transition-colors',
                        isSelected ? 'text-white' : 'text-dark-100'
                      )}
                    >
                      {USER_ROLE_LABELS[config.role]}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-dark-100 text-sm font-medium mb-2">账号</label>
              <div className="relative">
                <User2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder={`请输入${USER_ROLE_LABELS[selectedRole]}账号`}
                  className="input-base pl-10"
                  style={{
                    borderColor:
                      username && selectedRole
                        ? `${currentRoleConfig.color}60`
                        : undefined,
                  }}
                />
              </div>
            </div>

            <div>
              <label className="block text-dark-100 text-sm font-medium mb-2">密码</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="请输入密码"
                  className="input-base pl-10 pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-200 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="px-3 py-2 rounded-lg bg-danger-500/10 border border-danger-500/30 text-danger-400 text-sm">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-dark-500 bg-dark-700"
                />
                <span className="text-dark-200">记住我</span>
              </label>
              <a
                href="#"
                onClick={(e) => e.preventDefault()}
                className="text-primary-400 hover:text-primary-300 transition-colors"
              >
                忘记密码?
              </a>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={cn(
                'w-full h-11 rounded-lg font-semibold text-white transition-all flex items-center justify-center gap-2',
                'bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400',
                'shadow-glow hover:shadow-glow disabled:opacity-60 disabled:cursor-not-allowed'
              )}
            >
              {loading ? (
                <>
                  <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" opacity="0.25" />
                    <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                  </svg>
                  登录中...
                </>
              ) : (
                <>
                  <span>登 录</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-dark-600/50">
            <div className="text-xs text-dark-400 mb-3 flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-primary-500" />
              预设测试账号（密码统一 123456）
            </div>
            <div className="overflow-hidden rounded-lg border border-dark-600 bg-dark-800/50">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-dark-700/50 text-dark-200">
                    <th className="px-2.5 py-2 text-left font-medium">角色</th>
                    <th className="px-2.5 py-2 text-left font-medium">账号</th>
                    <th className="px-2.5 py-2 text-left font-medium">姓名</th>
                  </tr>
                </thead>
                <tbody>
                  {MOCK_LOGIN_USERS.map((u) => (
                    <tr
                      key={u.username}
                      className={cn(
                        'border-t border-dark-600/50 hover:bg-dark-700/30 transition-colors cursor-pointer',
                        username === u.username && 'bg-primary-500/10'
                      )}
                      onClick={() => {
                        setSelectedRole(u.role);
                        setUsername(u.username);
                      }}
                    >
                      <td className="px-2.5 py-2 text-dark-100">
                        {USER_ROLE_LABELS[u.role]}
                      </td>
                      <td className="px-2.5 py-2">
                        <code className="text-primary-300 font-mono">{u.username}</code>
                      </td>
                      <td className="px-2.5 py-2 text-dark-200">{u.realName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
