import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthShell from "@/features/auth/components/AuthShell";
import PasswordInput from "@/features/auth/components/PasswordInput";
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
    <AuthShell
      title="Log in to your account"
      description="Read, write and manage your stories"
      footer={
        <>
          New to Folio?{" "}
          <Link
            to="/register"
            className="font-medium text-link underline-offset-4 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            maxLength={256}
            required
            className="h-10 bg-card"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button type="submit" disabled={loading} className="h-10 w-full">
          {loading ? "Logging in" : "Log in"}
        </Button>

        {googleClientId && (
          <>
            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            <div
              ref={googleButtonRef}
              className="flex justify-center"
              aria-busy={loading}
            />
          </>
        )}
      </form>
    </AuthShell>
  );
}
