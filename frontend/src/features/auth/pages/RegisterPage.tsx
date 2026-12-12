import { ArrowLeft, ArrowRight, Eye, EyeOff, PenLine } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth.store";

export default function RegisterPage() {
  const navigate = useNavigate();
  const register = useAuthStore((state) => state.register);

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await register({ firstName, lastName, email, password });
      navigate("/");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create your account.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen w-full bg-[#eaf4fb] lg:relative lg:left-1/2 lg:h-screen lg:w-screen lg:max-w-none lg:-translate-x-1/2 lg:grid lg:grid-cols-2 lg:overflow-hidden">
      {" "}
      {/* Branding panel */}
      <section className="relative flex min-h-[300px] w-full flex-col justify-between overflow-hidden bg-gradient-to-br from-[#102f49] via-[#164766] to-[#23688a] p-8 text-white sm:p-12 lg:h-screen lg:min-h-0 lg:p-16 xl:p-20">
        {" "}
        <div className="pointer-events-none absolute -right-32 -top-32 size-[500px] rounded-full border border-sky-200/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 size-[350px] rounded-full border border-sky-200/10" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 size-[500px] rounded-full bg-sky-300/10 blur-3xl" />
        <Link
          to="/"
          className="relative z-10 w-fit text-3xl font-bold tracking-tight"
        >
          folio<span className="text-sky-300">.</span>
        </Link>
        <div className="relative z-10 my-12 max-w-xl lg:my-0">
          <div className="mb-8 flex size-12 items-center justify-center rounded-2xl border border-sky-200/20 bg-sky-200/10">
            <PenLine className="size-5 text-sky-300" />
          </div>

          <p className="mb-5 text-xs font-semibold uppercase tracking-[0.3em] text-sky-300">
            A space for ideas
          </p>

          <h1 className="text-4xl font-semibold leading-[1.12] tracking-tight sm:text-5xl xl:text-6xl">
            Your thoughts deserve to be{" "}
            <span className="text-sky-300">read.</span>
          </h1>

          <p className="mt-7 max-w-md text-base leading-8 text-sky-100/70 sm:text-lg">
            Discover fresh perspectives, share what inspires you, and become
            part of a community built around ideas.
          </p>

          <div className="mt-10 hidden items-center gap-3 sm:flex">
            <div className="flex -space-x-2">
              {["V", "E", "D"].map((letter) => (
                <div
                  key={letter}
                  className="flex size-9 items-center justify-center rounded-full border-2 border-[#164766] bg-sky-100 text-xs font-semibold text-sky-900"
                >
                  {letter}
                </div>
              ))}
            </div>
            <span className="text-sm text-sky-100/70">
              A community built around creativity.
            </span>
          </div>
        </div>
        <div className="relative z-10 hidden items-center justify-between text-xs text-sky-100/50 lg:flex">
          <span>© {new Date().getFullYear()} Folio</span>
          <span>Ideas worth sharing.</span>
        </div>
      </section>
      {/* Registration panel */}
      <section className="flex min-h-screen w-full items-center justify-center bg-gradient-to-br from-[#edf6fc] via-[#e7f2fa] to-[#dcecf7] px-6 py-8 sm:px-8 lg:h-screen lg:min-h-0 lg:overflow-hidden lg:px-10 lg:py-6 xl:px-14">
        {" "}
        <div className="w-full max-w-md">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-sky-800"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>

          <div className="mb-6">
            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-sky-700">
              GET STARTED
            </p>

            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              Create your account
            </h2>

            <p className="mt-2 text-sm leading-5 text-slate-600">
              A few details and you're ready to start sharing your stories.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <Label htmlFor="firstName" className="text-slate-700">
                  First name
                </Label>
                <Input
                  id="firstName"
                  placeholder="John"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                  className="h-10 border-sky-200/80 bg-white/70 text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />
              </div>

              <div className="space-y-1">
                <Label htmlFor="lastName" className="text-slate-700">
                  Last name
                </Label>
                <Input
                  id="lastName"
                  placeholder="Doe"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  minLength={2}
                  maxLength={100}
                  required
                  className="h-10 border-sky-200/80 bg-white/70 text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="email" className="text-slate-700">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="john@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                maxLength={256}
                required
                className="h-10 border-sky-200/80 bg-white/70 text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="text-slate-700">
                Password
              </Label>

              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Create a strong password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={8}
                  required
                  className="h-10 border-sky-200/80 bg-white/70 pr-11 text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-sky-800"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>

              <p className="text-xs leading-4 text-slate-500">
                At least 8 characters, with uppercase, lowercase, a number and a
                special character.
              </p>
            </div>

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <Button
              type="submit"
              disabled={loading}
              className="h-11 w-full bg-sky-800 text-white shadow-sm transition-all cursor-pointer hover:bg-sky-900"
            >
              {loading ? "Creating account..." : "Create account"}
              {!loading && <ArrowRight className="ml-2 size-4" />}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already have an account?{" "}
            <Link
              to="/login"
              className="font-semibold text-sky-800 underline-offset-4 hover:underline"
            >
              Log in
            </Link>
          </p>

          <p className="mt-6 text-center text-xs text-slate-500">
            © {new Date().getFullYear()} Folio. All rights reserved.
          </p>
        </div>
      </section>
    </main>
  );
}
