import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase';
import { getRepInfoFromEmail } from '../utils/repMapping';
import { useAuth } from '../context/AuthContext';
import { Mail, Lock, KeyRound } from 'lucide-react';
import logoUrl from '../assets/mh_logo.svg';

const MPlusHLogo = () => (
  <img src={logoUrl} alt="Mann+Hummel Logo" className="h-12 w-auto inline-block" />
);

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState<'login' | 'reset'>('login');
  
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();
  
  const from = location.state?.from?.pathname || '/';

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    
    // Preliminary check before even hitting Firebase
    if (!getRepInfoFromEmail(email)) {
      setError('Access denied: Email is not authorized.');
      return;
    }

    try {
      setLoading(true);
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      
      // Secondary check after login (in case email casing changed or something)
      const repInfo = getRepInfoFromEmail(userCredential.user.email);
      if (!repInfo) {
        await logout();
        setError('Access denied: Mapped ID not found.');
        return;
      }
      
      navigate(from, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Failed to login. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!email) {
      setError('Please enter your email address to send a reset link.');
      return;
    }
    setLoading(true);
    try {
      await sendPasswordResetEmail(auth, email);
      setMessage('Password reset email sent! Please check your inbox.');
      setView('login'); // Switch back to login view after success
    } catch (err: any) {
      if (err.code === 'auth/user-not-found') {
        setError('No user found with this email address.');
      } else {
        setError(err.message || 'Failed to send password reset email.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
    <style>{`
      #root {
        max-width: none !important;
        padding: 0 !important;
        margin: 0 !important;
        width: 100% !important;
      }
    `}</style>
    <div className="flex min-h-screen w-full items-center justify-center bg-mh-bg p-4 font-sans">
      <div className="w-full max-w-sm sm:max-w-md rounded-xl bg-white p-6 sm:p-8 shadow-lg border border-gray-100">
        <div className="mx-auto mb-6 text-center">
          <MPlusHLogo />
          <h2 className="mt-4 text-2xl font-bold text-mh-charcoal">
            Partner Performance Portal
          </h2>
        </div>
        
        {error && (
          <div className="mb-4 rounded-md bg-red-50 p-3 text-sm font-medium text-red-700 border border-red-200">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-4 rounded-md bg-green-50 p-3 text-sm font-medium text-green-700 border border-green-200">
            {message}
          </div>
        )}
        
        {view === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-6">
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input id="email" type="email" required placeholder="Email Address" className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-mh-green focus:border-mh-green outline-none" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input id="password" type="password" required placeholder="Password" className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-mh-green focus:border-mh-green outline-none" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="text-right text-sm">
              <button type="button" onClick={() => { setView('reset'); setError(''); setMessage(''); }} className="font-medium text-mh-green hover:text-mh-green-dark">
                Forgot password?
              </button>
            </div>
            <button type="submit" disabled={loading} className="flex w-full justify-center rounded-md border border-transparent bg-mh-green px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-mh-green-dark focus:outline-none focus:ring-2 focus:ring-mh-green focus:ring-offset-2 disabled:opacity-50 transition-colors">
              {loading ? 'Signing In...' : 'Sign In'}
            </button>
          </form>
        ) : (
          <form onSubmit={handlePasswordReset} className="space-y-6">
            <p className="text-center text-sm text-gray-600">Enter your email to receive a password reset link.</p>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
              <input id="reset-email" type="email" required placeholder="Email Address" className="pl-10 pr-4 py-2 w-full border border-gray-300 rounded-md text-sm focus:ring-mh-green focus:border-mh-green outline-none" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="flex items-center justify-between">
              <button type="button" onClick={() => { setView('login'); setError(''); setMessage(''); }} className="text-sm font-medium text-mh-green hover:text-mh-green-dark">
                &larr; Back to Login
              </button>
            </div>
            <button type="submit" disabled={loading} className="flex w-full justify-center items-center rounded-md border border-transparent bg-mh-yellow px-4 py-2.5 text-sm font-bold text-mh-charcoal shadow-sm hover:bg-yellow-400 focus:outline-none focus:ring-2 focus:ring-mh-yellow focus:ring-offset-2 disabled:opacity-50 transition-colors">
              <KeyRound className="h-4 w-4 mr-2" />
              {loading ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}
      </div>
    </div>
    </>
  );
}
