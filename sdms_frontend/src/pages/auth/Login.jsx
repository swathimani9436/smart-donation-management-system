import { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Eye, EyeOff, HeartHandshake, ShieldCheck, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export default function Login() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm();

  const onSubmit = async (data) => {
    setIsSubmitting(true);

    try {
      const user = await login(data);
      const from = location.state?.from?.pathname;

      navigate(from || `/${user.role}`, { replace: true });
      showToast(`Welcome back, ${user.name}`, 'success');
    } catch (err) {
      showToast(err.message || 'Login failed. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-900">
      <div className="grid min-h-screen lg:grid-cols-2">
        <section className="relative hidden overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-slate-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute left-20 top-20 h-72 w-72 rounded-full bg-white blur-3xl" />
            <div className="absolute bottom-20 right-20 h-72 w-72 rounded-full bg-cyan-300 blur-3xl" />
          </div>

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15 backdrop-blur">
                <HeartHandshake size={26} />
              </div>
              <div>
                <h1 className="text-2xl font-bold">SDMS</h1>
                <p className="text-sm text-blue-100">Smart Donation Management System</p>
              </div>
            </div>

            <div className="mt-24 max-w-xl">
              <p className="mb-4 inline-flex rounded-full bg-white/10 px-4 py-2 text-sm text-blue-100">
                Verified donations. Fair allocation. Real impact.
              </p>

              <h2 className="text-5xl font-bold leading-tight">
                Track every donation from donor to beneficiary.
              </h2>

              <p className="mt-6 text-lg leading-8 text-blue-100">
                SDMS connects donors, NGOs, and verified beneficiaries with smart matching,
                transparent tracking, Cloudinary document uploads, and role-based dashboards.
              </p>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-4">
            <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <p className="text-3xl font-bold">100%</p>
              <p className="mt-1 text-sm text-blue-100">Transparent tracking</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <p className="text-3xl font-bold">AI</p>
              <p className="mt-1 text-sm text-blue-100">Smart matching</p>
            </div>
            <div className="rounded-2xl bg-white/10 p-5 backdrop-blur">
              <p className="text-3xl font-bold">QR</p>
              <p className="mt-1 text-sm text-blue-100">Live status flow</p>
            </div>
          </div>
        </section>

        <section className="flex items-center justify-center bg-slate-50 px-6 py-12">
          <div className="w-full max-w-md">
            <div className="mb-8 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-lg shadow-blue-200">
                <ShieldCheck size={28} />
              </div>

              <h2 className="text-3xl font-bold text-slate-900">Welcome back</h2>
              <p className="mt-2 text-slate-500">Sign in to access your SDMS dashboard</p>
            </div>

            <form
              onSubmit={handleSubmit(onSubmit)}
              className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/70"
            >
              <div className="space-y-5">
                <div>
                  <label htmlFor="email" className="mb-2 block text-sm font-semibold text-slate-700">
                    Email address
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="admin@sdms.com"
                    className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                    {...register('email', {
                      required: 'Email is required',
                    })}
                  />

                  {errors.email && (
                    <p className="mt-2 text-sm text-red-600">{errors.email.message}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-semibold text-slate-700">
                    Password
                  </label>

                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Enter your password"
                      className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 pr-12 text-sm outline-none transition focus:border-blue-500 focus:bg-white focus:ring-4 focus:ring-blue-100"
                      {...register('password', {
                        required: 'Password is required',
                      })}
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>

                  {errors.password && (
                    <p className="mt-2 text-sm text-red-600">{errors.password.message}</p>
                  )}
                </div>

                <div className="flex items-center justify-between text-sm">
                  <label className="flex items-center gap-2 text-slate-600">
                    <input type="checkbox" className="rounded border-slate-300" />
                    Remember me
                  </label>

                  <button type="button" className="font-semibold text-blue-600 hover:text-blue-700">
                    Forgot password?
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-5 py-3 font-semibold text-white shadow-lg shadow-blue-200 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {isSubmitting ? 'Signing in...' : 'Sign in'}
                  {!isSubmitting && <ArrowRight size={18} />}
                </button>
              </div>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              New to SDMS?{' '}
              <Link to="/register" className="font-semibold text-blue-600 hover:text-blue-700">
                Create an account
              </Link>
            </p>
          </div>
        </section>
      </div>
    </div>
  );
}