import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { loginWithGoogle, loginAnonymously } from '../services/firebase';
import { FlaskConical } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();

  const [error, setError] = useState<string | null>(null);

  const handleLogin = async () => {
    try {
      setError(null);
      await loginWithGoogle();
      navigate('/');
    } catch (err: any) {
      console.error(err);
      if (err?.code === 'auth/unauthorized-domain') {
        setError('Tên miền này chưa được cấp phép trong Firebase. Vui lòng thêm domain vào phần Authorized domains trong Firebase Console.');
      } else {
        setError('Đăng nhập thất bại: ' + err.message);
      }
    }
  };

  const handleGuestLogin = async () => {
    try {
      setError(null);
      await loginAnonymously();
      navigate('/');
    } catch (err: any) {
      console.error(err);
      setError('Đăng nhập với tư cách khách thất bại: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-slate-950 rounded-2xl shadow-2xl p-8 border border-slate-200/50 dark:border-slate-700/50">
        <div className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-cyan-500 to-blue-600 rounded-2xl flex items-center justify-center shadow-lg shadow-cyan-500/20 mb-4">
            <FlaskConical className="text-slate-900 dark:text-white" size={32} />
          </div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white text-center">ChemDex Arena</h1>
          <button className="w-full p-3 text-cyan-700 dark:text-cyan-300 font-bold" onClick={()=>navigate('/practice')}>Luyện tập không cần đăng nhập →</button>
          <p className="text-slate-500 dark:text-slate-400 text-center mt-2">Đăng nhập bằng tài khoản ChemDex hiện có</p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm text-center">
            {error}
          </div>
        )}

        <div className="space-y-3">
          <button
            onClick={handleGuestLogin}
            className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-extrabold py-3.5 px-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-cyan-500/25 cursor-pointer"
          >
            ⚡ Vào chơi ngay không cần tài khoản (Chế độ Khách)
          </button>

          <p className="text-xs text-center text-slate-500 dark:text-slate-400">
            Trải nghiệm ngay 14 chế độ luyện tập, thử thách hằng ngày &amp; sổ tay câu sai chỉ với 1 chạm.
          </p>

          <div className="relative py-2 flex items-center">
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
            <span className="px-3 text-xs text-slate-400">hoặc đồng bộ bảng xếp hạng</span>
            <div className="flex-grow border-t border-slate-200 dark:border-slate-800" />
          </div>

          <button
            onClick={handleLogin}
            className="w-full bg-white hover:bg-slate-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-semibold py-3 px-4 rounded-xl flex items-center justify-center gap-3 transition-colors shadow-sm cursor-pointer"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Đăng nhập bằng Google
          </button>
        </div>
      </div>
    </div>
  );
}
