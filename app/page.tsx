"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Role } from "@/lib/types";
import { useAuth } from "@/components/AuthProvider";
import { loginWithEmail, loginWithGoogle, resetPassword, signUpWithEmail } from "@/lib/authService";

type Method = "email" | "google";

export default function LoginPage() {
  const router = useRouter();
  const { profile, loading, setProfile } = useAuth();

  const [role, setRole] = useState<Role>("student");
  const [method, setMethod] = useState<Method>("email");
  const [isSignup, setIsSignup] = useState(true);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [resetMessage, setResetMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!loading && profile) {
      router.push(profile.role === "teacher" ? "/teacher/dashboard" : "/student/dashboard");
    }
  }, [loading, profile, router]);

  function goToDashboard(r: Role) {
    router.push(r === "teacher" ? "/teacher/dashboard" : "/student/dashboard");
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResetMessage("");
    if (!email.trim() || !password.trim() || (isSignup && !name.trim())) {
      setError("Please fill in all fields.");
      return;
    }
    setBusy(true);
    const result = isSignup
      ? await signUpWithEmail(name.trim(), email.trim(), password, role)
      : await loginWithEmail(email.trim(), password, role);
    setBusy(false);

    if (result.error || !result.profile) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    setProfile(result.profile);
    goToDashboard(result.profile.role);
  }

  async function handleGoogle() {
    setError("");
    setResetMessage("");
    setBusy(true);
    const result = await loginWithGoogle(role);
    setBusy(false);
    if (result.error || !result.profile) {
      setError(result.error ?? "Something went wrong.");
      return;
    }
    setProfile(result.profile);
    goToDashboard(result.profile.role);
  }

  async function handleForgotPassword() {
    setError("");
    setResetMessage("");
    if (!email.trim()) {
      setError("Type your email above first, then click 'Forgot password?'");
      return;
    }
    setBusy(true);
    const result = await resetPassword(email.trim());
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    setResetMessage("Password reset email sent — check your inbox (and spam folder).");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0B0F17] px-4">
      <div className="w-full max-w-md rounded-xl border border-[#2A3548] bg-[#141B2A] p-8">
        <h1 className="font-[var(--font-display)] text-2xl font-semibold text-[#ECEEF3]">
          Class Room
        </h1>
        <p className="mt-1 text-sm text-[#8B95A7]">
          Cloud based assignment submission and management system
        </p>

        <div className="mt-6 grid grid-cols-2 gap-2 rounded-lg bg-[#1B2436] p-1">
          <button
            type="button"
            onClick={() => setRole("student")}
            className={`rounded-md py-2 text-sm font-medium transition ${
              role === "student" ? "bg-[#E8A33D] text-[#0B0F17]" : "text-[#8B95A7]"
            }`}
          >
            Student login
          </button>
          <button
            type="button"
            onClick={() => setRole("teacher")}
            className={`rounded-md py-2 text-sm font-medium transition ${
              role === "teacher" ? "bg-[#E8A33D] text-[#0B0F17]" : "text-[#8B95A7]"
            }`}
          >
            Staff login
          </button>
        </div>

        <div className="mt-4 flex gap-2 text-sm">
          {(["email", "google"] as Method[]).map((m) => (
            <button
              key={m}
              onClick={() => {
                setMethod(m);
                setError("");
                setResetMessage("");
              }}
              className={`rounded-md px-3 py-1.5 capitalize transition ${
                method === m
                  ? "bg-[#4FB0AE]/20 text-[#4FB0AE]"
                  : "border border-[#2A3548] text-[#8B95A7]"
              }`}
            >
              {m}
            </button>
          ))}
        </div>

        {method === "email" && (
          <form onSubmit={handleEmailSubmit} className="mt-5 flex flex-col gap-3">
            {isSignup && (
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
              />
            )}
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email"
              className="rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="rounded-md border border-[#2A3548] bg-[#0B0F17] px-3 py-2 text-sm text-[#ECEEF3] focus:border-[#E8A33D]"
            />

            {!isSignup && (
              <button
                type="button"
                onClick={handleForgotPassword}
                className="self-end text-xs text-[#8B95A7] hover:text-[#ECEEF3]"
              >
                Forgot password?
              </button>
            )}

            {error && <p className="text-sm text-[#F87171]">{error}</p>}
            {resetMessage && <p className="text-sm text-[#4ADE80]">{resetMessage}</p>}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 rounded-md bg-[#E8A33D] py-2.5 text-sm font-semibold text-[#0B0F17] transition hover:opacity-90 disabled:opacity-50"
            >
              {isSignup ? "Sign up" : "Log in"} as {role === "student" ? "Student" : "Staff"}
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignup((v) => !v);
                setError("");
                setResetMessage("");
              }}
              className="text-xs text-[#8B95A7] hover:text-[#ECEEF3]"
            >
              {isSignup ? "Already have an account? Log in" : "New here? Sign up"}
            </button>
          </form>
        )}

        {method === "google" && (
          <div className="mt-5 flex flex-col gap-4">
            {error && <p className="text-sm text-[#F87171]">{error}</p>}
            <button
              onClick={handleGoogle}
              disabled={busy}
              className="rounded-md border border-[#2A3548] py-2.5 text-sm font-semibold text-[#ECEEF3] transition hover:border-[#E8A33D]/60 disabled:opacity-50"
            >
              Continue with Google as {role === "student" ? "Student" : "Staff"}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}