import { ArrowLeft, ArrowRight, Eye, EyeOff, PenLine } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuthStore } from "@/stores/auth.store";

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme: "outline";
              size: "large";
              text: "continue_with";
              width: number;
            },
          ) => void;
        };
      };
    };
  }
}

export default function LoginPage() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);
  const googleLogin = useAuthStore((state) => state.googleLogin);
  const googleButtonRef = useRef<HTMLDivElement>(null);
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!googleClientId) return;

    const updateGoogleButtonWidth = () => {
      const button = googleButtonRef.current;
      if (!button) return;

      const availableWidth =
        button.parentElement?.clientWidth ?? button.clientWidth;
      button.style.width = "400px";
      button.style.zoom = `${availableWidth / 400}`;
      button.style.marginInline = "auto";
    };

    const initializeGoogleSignIn = () => {
      if (!window.google || !googleButtonRef.current) return;

      updateGoogleButtonWidth();
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async ({ credential }) => {
          if (!credential) {
            setError("Google sign-in could not be verified.");
            return;
          }

          setError("");
          setLoading(true);
          try {
            await googleLogin(credential);
            navigate("/");
          } catch (err) {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to sign in with Google.",
            );
          } finally {
            setLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        width: 400,
      });
    };

    const handleScriptError = () => {
      setError("Google sign-in couldn't be loaded. Please try again later.");
    };

    const script = document.createElement("script");
    script.id = "google-identity-services";
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;

    if (window.google) {
      initializeGoogleSignIn();
    } else {
      script.addEventListener("load", initializeGoogleSignIn);
      script.addEventListener("error", handleScriptError);
      document.head.appendChild(script);
    }

    window.addEventListener("resize", updateGoogleButtonWidth);
    return () => {
      script.removeEventListener("load", initializeGoogleSignIn);
      script.removeEventListener("error", handleScriptError);
      window.removeEventListener("resize", updateGoogleButtonWidth);
      if (!window.google) script.remove();
    };
  }, [googleClientId, googleLogin, navigate]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login({ email, password });
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to log in.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex min-h-svh w-full flex-col bg-[#eaf4fb] lg:grid lg:h-svh lg:grid-cols-2 lg:overflow-hidden">
      <section className="relative flex w-full shrink-0 flex-col justify-between overflow-hidden lg:gap-8 bg-gradient-to-br from-[#102f49] via-[#164766] to-[#23688a] px-6 py-6 text-white sm:px-8 sm:py-8 lg:h-full lg:p-12 xl:p-16">
        <div className="pointer-events-none absolute -right-32 -top-32 size-[500px] rounded-full border border-sky-200/10" />
        <div className="pointer-events-none absolute -right-20 -top-20 size-[350px] rounded-full border border-sky-200/10" />
        <div className="pointer-events-none absolute -bottom-48 -left-32 size-[500px] rounded-full bg-sky-300/10 blur-3xl" />
        <Link
          to="/"
          className="relative z-10 w-fit text-2xl font-bold lg:text-3xl tracking-tight"
        >
          folio<span className="text-sky-300">.</span>
        </Link>
        <div className="relative z-10 mt-4 max-w-xl lg:mt-0">
          <div className="mb-8 hidden size-12 items-center justify-center rounded-2xl border border-sky-200/20 bg-sky-200/10 lg:flex">
            <PenLine className="size-5 text-sky-300" />
          </div>

          <p className="mb-5 hidden text-xs font-semibold uppercase tracking-[0.3em] text-sky-300 lg:block">
            A space for ideas
          </p>

          <h1 className="my-0 text-2xl font-semibold leading-[1.12] tracking-tight text-white sm:text-3xl lg:text-5xl 2xl:text-6xl">
            Your thoughts deserve to be{" "}
            <span className="text-sky-300">read.</span>
          </h1>

          <p className="mt-7 hidden max-w-md text-lg leading-8 text-sky-100/80 lg:block">
            Discover fresh perspectives, share what inspires you, and become
            part of a community built around ideas.
          </p>

          <div className="mt-10 hidden items-center gap-3 lg:flex">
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

      <section className="flex w-full flex-1 justify-center bg-gradient-to-br from-[#edf6fc] via-[#e7f2fa] to-[#dcecf7] px-6 py-8 sm:px-8 lg:h-full lg:overflow-y-auto lg:px-10 xl:px-14">
        <div className="w-full max-w-md lg:my-auto">
          <Link
            to="/"
            className="mb-6 inline-flex items-center gap-2 text-sm text-slate-500 transition-colors hover:text-sky-800"
          >
            <ArrowLeft className="size-4" />
            Back to home
          </Link>

          <div className="mb-6">
            <p className="mb-2 text-xs font-bold tracking-[0.2em] text-sky-700">
              WELCOME BACK
            </p>

            <h2 className="text-3xl font-semibold tracking-tight text-slate-900">
              Log in to your account
            </h2>

            <p className="mt-2 text-sm leading-5 text-slate-600">
              Pick up where you left off and keep sharing your stories.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="email" className="text-slate-700">
                Email address
              </Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="john@example.com"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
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
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  className="h-10 border-sky-200/80 bg-white/70 pr-11 text-slate-900 placeholder:text-slate-400 focus-visible:ring-sky-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-0 grid w-11 cursor-pointer place-items-center rounded-r-lg text-slate-500 transition-colors outline-none hover:text-sky-800 focus-visible:ring-3 focus-visible:ring-sky-500"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
            </div>

            {googleClientId && (
              <>
                <div className="flex items-center gap-3 py-1 text-xs text-slate-500">
                  <span className="h-px flex-1 bg-sky-200/80" />
                  or continue with
                  <span className="h-px flex-1 bg-sky-200/80" />
                </div>
                <div
                  ref={googleButtonRef}
                  className="flex justify-center"
                  aria-busy={loading}
                />
              </>
            )}

            {error && (
              <p role="alert" className="text-sm text-red-600">
                {error}
              </p>
            )}

            <div className="flex justify-center">
              <Button
                type="submit"
                disabled={loading}
                className="h-11 w-full cursor-pointer bg-sky-800 text-white transition-all hover:bg-sky-900"
              >
                {loading ? "Signing in..." : "Log in"}
                {!loading && <ArrowRight className="ml-2 size-4" />}
              </Button>
            </div>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-semibold text-sky-800 underline-offset-4 hover:underline"
            >
              Create an account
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
