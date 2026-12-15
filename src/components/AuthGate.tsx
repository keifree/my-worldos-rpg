"use client";

import { useState } from "react";
import { AlertTriangle, Globe, KeyRound, Loader2, Lock } from "lucide-react";

interface AuthGateProps {
  onAuthenticated: () => void;
}

export function AuthGate({ onAuthenticated }: AuthGateProps) {
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || isSubmitting) return;
    setError(null);
    setIsSubmitting(true);

    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await res.json()) as {
        authenticated?: boolean;
        error?: string;
      };
      if (!res.ok || !data.authenticated) {
        throw new Error(data.error || "認証に失敗しました。");
      }
      onAuthenticated();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "認証リクエストに失敗しました。"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="worldos-grid-bg flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-cyan-500/35 bg-slate-900/85 p-6 shadow-2xl backdrop-blur-md space-y-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/40 bg-cyan-500/15 text-cyan-400">
            <Globe className="h-5 w-5" />
          </div>
          <div>
            <p className="font-mono text-xs font-bold tracking-widest text-cyan-400 uppercase">
              WorldOS // Protected Access
            </p>
            <h1 className="text-base font-bold text-slate-100">
              アクセス認証が必要です
            </h1>
          </div>
        </div>

        <p className="text-xs leading-relaxed text-slate-300">
          この WorldOS インスタンスはパスワードで保護されています。環境変数{" "}
          <code className="rounded bg-slate-950 px-1.5 py-0.5 font-mono text-cyan-300">
            APP_ACCESS_PASSWORD
          </code>{" "}
          に設定されたパスワードを入力してください。
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="worldos-password"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-300"
            >
              <KeyRound className="h-3.5 w-3.5 text-cyan-400" />
              <span>アクセスパスワード</span>
            </label>
            <input
              id="worldos-password"
              type="password"
              autoFocus
              required
              disabled={isSubmitting}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="パスワードを入力..."
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-cyan-500 focus:outline-none focus:ring-1 focus:ring-cyan-500/40"
            />
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || !password.trim()}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-cyan-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-cyan-400 disabled:cursor-not-allowed disabled:bg-slate-700 disabled:text-slate-400"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>認証中...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" />
                <span>ロックを解除する</span>
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
