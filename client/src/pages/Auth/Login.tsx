import { useState } from "react";
import {
  TreePine,
  Waves,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User as UserIcon,
  Briefcase,
  ArrowRight,
  Leaf,
  ShieldCheck,
  UserPlus,
  LogIn,
} from "lucide-react";
import { loginUser, registerUser, type User } from "../../services/api";
import sundarbansHero from "../../assets/sundarbans-hero.webp";

interface LoginProps {
  onLogin: (user: User) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [mode, setMode] = useState<"login" | "register">("login");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("manager");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function switchMode(nextMode: "login" | "register") {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    if (mode === "register") {
      if (name.trim().length < 2) {
        setError("Please enter your full name (at least 2 characters).");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Password and Confirm Password do not match.");
        return;
      }
    }

    setLoading(true);

    try {
      const result =
        mode === "login"
          ? await loginUser(email, password)
          : await registerUser(name.trim(), email, password, role);

      if (result.user) {
        onLogin(result.user);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === "login"
          ? "Login failed. Try again."
          : "Account creation failed. Try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main
      className="relative flex min-h-dvh items-center justify-center p-2.5 sm:p-4 bg-cover bg-center"
      style={{
        backgroundImage: `linear-gradient(rgba(8, 30, 20, 0.78), rgba(12, 45, 30, 0.88)), url(${sundarbansHero})`,
      }}
    >
      <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-white/20 bg-white/95 backdrop-blur-xl shadow-2xl md:grid-cols-12">
        {/* Left branding panel */}
        <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-[#174D35] via-[#236B45] to-[#367C78] p-7 lg:p-9 text-white md:col-span-5 md:flex">
          <div className="absolute -right-20 -top-20 h-64 w-64 rounded-full border border-white/10" />
          <div className="absolute -bottom-24 -left-20 h-72 w-72 rounded-full border border-white/10" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="rounded-2xl bg-white/15 p-2.5">
              <TreePine size={28} />
            </div>

            <div>
              <h1 className="text-xl font-bold">Resort360</h1>
              <p className="text-xs text-green-100">Sundarbans Edition</p>
            </div>
          </div>

          <div className="relative z-10 my-6">
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-green-100">
              <Waves size={16} />
              Sundarbans, Bangladesh
            </div>

            <h2 className="text-3xl font-bold leading-tight">
              Where Nature
              <br />
              Meets Hospitality
            </h2>

            <p className="mt-3 text-xs leading-6 text-green-50 lg:text-sm">
              Manage your resort, guests, room bookings and finances with one
              simple management platform.
            </p>

            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 p-3.5">
              <Leaf size={22} className="shrink-0 text-green-200" />
              <div>
                <p className="text-xs font-semibold sm:text-sm">
                  Inspired by the Mangroves
                </p>
                <p className="text-[11px] text-green-100">
                  A smarter way to manage your resort
                </p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-green-100">
            © 2026 Resort360. All rights reserved.
          </p>
        </section>

        {/* Auth form */}
        <section className="flex items-center justify-center p-4 py-5 sm:p-6 lg:p-8 md:col-span-7">
          <div className="w-full max-w-lg">
            {/* Mobile Brand Header */}
            <div className="mb-4 flex items-center gap-3 md:hidden">
              <div className="rounded-xl bg-[#174D35] p-2.5 text-white">
                <TreePine size={22} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-[#174D35]">Resort360</h1>
                <p className="text-[11px] text-gray-500">Sundarbans Edition</p>
              </div>
            </div>

            {/* Sign In / Create Account Switcher */}
            <div className="mb-4 grid grid-cols-2 rounded-xl border border-[#DCE6DA] bg-[#F5F7F1] p-1">
              <button
                type="button"
                onClick={() => switchMode("login")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs sm:text-sm font-semibold transition ${
                  mode === "login"
                    ? "bg-white text-[#174D35] shadow-xs"
                    : "text-gray-600 hover:text-[#174D35]"
                }`}
              >
                <LogIn size={15} />
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs sm:text-sm font-semibold transition ${
                  mode === "register"
                    ? "bg-white text-[#174D35] shadow-xs"
                    : "text-gray-600 hover:text-[#174D35]"
                }`}
              >
                <UserPlus size={15} />
                Create Account
              </button>
            </div>

            <div className="mb-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-2xl font-bold text-[#174D35]">
                  {mode === "login" ? "Welcome Back" : "Create Your Account"}
                </h2>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF5EA] px-2.5 py-1 text-[11px] font-semibold text-[#236B45]">
                  <ShieldCheck size={13} />
                  Secure Access
                </span>
              </div>

              <p className="mt-1 text-xs sm:text-sm text-gray-500">
                {mode === "login"
                  ? "Sign in to access your Resort360 dashboard."
                  : "Register an account to access Resort360 management."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "register" && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                      Full Name
                    </label>

                    <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3 focus-within:border-[#236B45]">
                      <UserIcon size={16} className="shrink-0 text-[#6D9B50]" />

                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        autoComplete="name"
                        required
                        className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                      Account Role
                    </label>

                    <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3 focus-within:border-[#236B45]">
                      <Briefcase size={16} className="shrink-0 text-[#6D9B50]" />

                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value)}
                        className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
                      >
                        <option value="owner">Owner (Full Access)</option>
                        <option value="admin">Admin (Full Access)</option>
                        <option value="manager">Manager</option>
                        <option value="accountant">Accountant</option>
                        <option value="receptionist">Receptionist</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                  Email Address
                </label>

                <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3.5 focus-within:border-[#236B45]">
                  <Mail size={16} className="shrink-0 text-[#6D9B50]" />

                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    autoComplete={mode === "login" ? "username" : "email"}
                    required
                    className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              {mode === "login" ? (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                    Password
                  </label>

                  <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3.5 focus-within:border-[#236B45]">
                    <Lock size={16} className="shrink-0 text-[#6D9B50]" />

                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      autoComplete="current-password"
                      required
                      className="w-full bg-transparent px-2.5 py-2.5 text-sm outline-none"
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-gray-500"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                      Password
                    </label>

                    <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3 focus-within:border-[#236B45]">
                      <Lock size={16} className="shrink-0 text-[#6D9B50]" />

                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 6 chars"
                        autoComplete="new-password"
                        required
                        className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="text-gray-500"
                        aria-label={showPassword ? "Hide password" : "Show password"}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-[#25372D]">
                      Confirm Password
                    </label>

                    <div className="flex items-center rounded-xl border border-[#DCE6DA] bg-[#FAFCF9] px-3 focus-within:border-[#236B45]">
                      <Lock size={16} className="shrink-0 text-[#6D9B50]" />

                      <input
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="Re-enter password"
                        autoComplete="new-password"
                        required
                        className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
                      />
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs sm:text-sm text-red-700"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#236B45] py-3 text-sm font-semibold text-white transition hover:bg-[#174D35] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading
                  ? mode === "login"
                    ? "Signing in..."
                    : "Creating account..."
                  : mode === "login"
                  ? "Sign In"
                  : "Create Account & Sign In"}
                {!loading && <ArrowRight size={17} />}
              </button>
            </form>

            <div className="mt-4 border-t border-[#E1E9DF] pt-3 text-center">
              {mode === "login" ? (
                <p className="text-xs text-gray-500">
                  নতুন অ্যাকাউন্ট খুলতে{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("register")}
                    className="font-semibold text-[#236B45] underline-offset-2 hover:underline"
                  >
                    Create Account
                  </button>{" "}
                  ট্যাবে ক্লিক করুন।
                </p>
              ) : (
                <p className="text-xs text-gray-500">
                  ইতিমধ্যে অ্যাকাউন্ট থাকলে{" "}
                  <button
                    type="button"
                    onClick={() => switchMode("login")}
                    className="font-semibold text-[#236B45] underline-offset-2 hover:underline"
                  >
                    Sign In
                  </button>{" "}
                  করুন।
                </p>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
