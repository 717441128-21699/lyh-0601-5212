import { Link } from 'react-router-dom';
import { Home, AlertCircle, Compass } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function NotFound() {
  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-dark-900 relative overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse at 30% 20%, rgba(30, 111, 255, 0.15) 0%, transparent 50%), radial-gradient(ellipse at 70% 80%, rgba(123, 97, 255, 0.12) 0%, transparent 50%)',
        }}
      />

      <svg
        className="absolute inset-0 w-full h-full opacity-[0.03] pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <pattern id="nf-grid" width="50" height="50" patternUnits="userSpaceOnUse">
            <path d="M 50 0 L 0 0 0 50" fill="none" stroke="#1E6FFF" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#nf-grid)" />
      </svg>

      <div className="relative z-10 text-center px-8 animate-fade-in-up">
        <div className="mb-8 flex items-center justify-center">
          <div className="relative">
            <div className="w-28 h-28 rounded-3xl bg-gradient-to-br from-primary-500/20 to-primary-700/20 border border-primary-500/30 flex items-center justify-center backdrop-blur-sm shadow-glow">
              <Compass className="w-14 h-14 text-primary-400" />
            </div>
            <div className="absolute -top-2 -right-2 w-10 h-10 rounded-2xl bg-danger-500/20 border border-danger-500/40 flex items-center justify-center animate-pulse-ring">
              <AlertCircle className="w-5 h-5 text-danger-400" />
            </div>
          </div>
        </div>

        <div className="mb-4">
          <h1
            className="text-[120px] md:text-[160px] font-black font-mono leading-none text-glow"
            style={{
              background: 'linear-gradient(135deg, #1E6FFF 0%, #7B61FF 50%, #06B6D4 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            404
          </h1>
        </div>

        <h2 className="text-2xl md:text-3xl font-bold text-white mb-3">
          页面未找到
        </h2>
        <p className="text-dark-200 text-base mb-10 max-w-md mx-auto leading-relaxed">
          抱歉，您访问的页面不存在或已被移动。
          <br />
          请检查链接地址是否正确，或返回首页继续浏览。
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            to="/dashboard"
            className={cn(
              'inline-flex items-center gap-2 px-6 h-11 rounded-xl font-semibold text-white transition-all',
              'bg-gradient-to-r from-primary-600 to-primary-500 hover:from-primary-500 hover:to-primary-400',
              'shadow-glow hover:shadow-glow'
            )}
          >
            <Home className="w-5 h-5" />
            返回首页
          </Link>
          <button
            onClick={() => window.history.back()}
            className="inline-flex items-center gap-2 px-6 h-11 rounded-xl font-semibold text-dark-100 bg-dark-800/80 border border-dark-600 hover:border-dark-500 hover:bg-dark-700/80 transition-all"
          >
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5">
              <path d="M19 12H5M12 19l-7-7 7-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            返回上一页
          </button>
        </div>

        <div className="mt-16 pt-6 border-t border-dark-700/50 max-w-md mx-auto">
          <div className="text-xs text-dark-400 flex items-center justify-center gap-3">
            <span>错误代码: PAGE_NOT_FOUND</span>
            <span className="w-1 h-1 rounded-full bg-dark-500" />
            <span>如需帮助请联系系统管理员</span>
          </div>
        </div>
      </div>
    </div>
  );
}
