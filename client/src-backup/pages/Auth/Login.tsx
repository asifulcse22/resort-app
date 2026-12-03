
import { useState } from "react";
import {
  TreePine,
  Waves,
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  Leaf,
  ShieldCheck
} from "lucide-react";
import { loginUser, type User } from "../../services/api";

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = await loginUser(email, password);

      if (result.user) {
        onLogin(result.user);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Login failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7F1] p-4">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-[#E1E9DF] bg-white shadow-xl md:grid-cols-2">

        {/* Left branding panel */}
        <section className="relative hidden min-h-[620px] flex-col justify-between overflow-hidden bg-gradient-to-br from-[#174D35] via-[#236B45] to-[#367C78] p-10 text-white md:flex">

          <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10" />
          <div className="absolute -bottom-24 -left-20 h-80 w-80 rounded-full border border-white/10" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-2xl bg-white/15 p-3">
              <TreePine size={32} />
            </div>

            <div>
              <h1 className="text-2xl font-bold">Resort360</h1>
              <p className="text-xs text-green-100">
                Sundarbans Edition
              </p>
            </div>
          </div>

          <div className="relative z-10">
            <div className="mb-5 flex items-center gap-2 text-sm text-green-100">
              <Waves size={18} />
              Sundarbans, Bangladesh
            </div>

            <h2 className="text-4xl font-bold leading-tight">
              Where Nature
              <br />
              Meets Hospitality
            </h2>

            <p className="mt-5 max-w-sm text-sm leading-7 text-green-50">
              Manage your resort, guests, room bookings and
              finances with one simple management platform.
            </p>

            <div className="mt-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-4">
              <Leaf size={24} className="text-green-200" />
              <div>
                <p className="text-sm font-semibold">
                  Inspired by the Mangroves
                </p>
                <p className="text-xs text-green-100">
                  A smarter way to manage your resort
                </p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-green-100">
            © 2026 Resort360. All rights reserved.
          </p>
        </section>

        {/* Login form */}
        <section className="flex items-center justify-center p-6 py-12 sm:p-10">
          <div className="w-full max-w-md">

            <div className="mb-8 flex items-center gap-3 md:hidden">
              <div className="rounded-xl bg-[#174D35] p-3 text-white">
                <TreePine size={26} />
              </div>
              <div>
                <h1 className="text-xl font-bold text-[#174D35]">
                  Resort360
                </h1>
                <p className="text-xs text-gray-500">
                  Sundarbans Edition
                </p>
              </div>
            </div>

            <div className="mb-8">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EEF5EA] px-3 py-1.5 text-xs font-semibold text-[#236B45]">
                <ShieldCheck size={15} />
                Secure Resort Management
              </span>

              <h2 className="mt-5 text-3xl font-bold text-[#174D35]">
                Welcome Back
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Sign in to access your Resort360 dashboard.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#25372D]">
                  Email Address
                </label>

                <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-4 focus-within:border-[#236B45]">
                  <Mail size={19} className="text-[#6D9B50]" />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete="username"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-[#25372D]">
                  Password
                </label>

                <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-4 focus-within:border-[#236B45]">
                  <Lock size={19} className="text-[#6D9B50]" />

                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                    className="w-full bg-transparent px-3 py-3.5 text-sm outline-none"
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-gray-500"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#236B45] py-3.5 text-sm font-semibold text-white transition hover:bg-[#174D35] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Signing in..." : "Sign In"}
                {!loading && <ArrowRight size={18} />}
              </button>
            </form>

            <div className="mt-8 border-t border-[#E1E9DF] pt-5 text-center">
              <p className="text-xs leading-6 text-gray-500">
                Authorized resort staff only.
                <br />
                Contact your resort administrator for account access.
              </p>
            </div>

          </div>
        </section>
      </div>
    </main>
  );
}
