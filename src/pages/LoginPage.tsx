import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { FaArrowLeft, FaIdCard, FaShieldHalved } from "react-icons/fa6";
import { ApiError } from "../api/client";
import { requestOtp, verifyOtp, type OtpRequestResponse } from "../api/auth";
import { useAuth } from "../auth/AuthContext";
import LiveGridBackground from "../components/LiveGridBackground";
import OtpInput from "../components/OtpInput";
import { Alert, EdlLogo, Spinner, btn } from "../components/ui";
import { APP_NAME, APP_TAGLINE, APP_VERSION, OWNER_BRANCH, OWNER_COMPANY } from "../config/app";
import { useCountdown, formatSeconds } from "../utils/useCountdown";

/** Sri Lankan NIC: old format 9 digits + V/X, new format 12 digits. */
const NIC_PATTERN = /^(\d{9}[VX]|\d{12})$/;

function cleanNic(value: string) {
  return value.replace(/\s/g, "").toUpperCase();
}

/** 199012345678 -> 1990 **** 5678 style, so the screen does not show the whole NIC. */
function maskNic(nic: string) {
  return nic.length < 8 ? nic : `${nic.slice(0, 4)}${"•".repeat(nic.length - 7)}${nic.slice(-3)}`;
}

export default function LoginPage() {
  const { status, signedIn, notice, clearNotice } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? "/material-details";

  const [step, setStep] = useState<"nic" | "code">("nic");
  const [nic, setNic] = useState("");
  const [nicTouched, setNicTouched] = useState(false);
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState<OtpRequestResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const resend = useCountdown();
  const expiry = useCountdown();
  const codeInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (step === "code") codeInput.current?.focus();
  }, [step]);

  if (status === "authenticated") return <Navigate to={from} replace />;

  const nicValid = NIC_PATTERN.test(cleanNic(nic));
  const showNicError = nicTouched && nic.length > 0 && !nicValid;
  const codeExpired = step === "code" && expiry.remaining === 0;

  async function sendCode(e?: FormEvent) {
    e?.preventDefault();
    setNicTouched(true);
    if (!nicValid || busy) return;
    setBusy(true);
    setError(null);
    clearNotice();
    try {
      const r = await requestOtp(cleanNic(nic));
      setChallenge(r);
      setCode("");
      resend.start(r.resendAfterSeconds);
      expiry.start(r.expiresInSeconds);
      setStep("code");
    } catch (err) {
      const apiErr = err instanceof ApiError ? err : null;
      setError(apiErr?.message ?? "We couldn't send the code. Check your connection and try again.");
      if (apiErr?.status === 429 && apiErr.retryAfterSeconds && step === "code") resend.start(apiErr.retryAfterSeconds);
    } finally {
      setBusy(false);
    }
  }

  async function submitCode(e?: FormEvent) {
    e?.preventDefault();
    if (!challenge || busy || code.length !== 6 || codeExpired) return;
    setBusy(true);
    setError(null);
    try {
      const user = await verifyOtp(challenge.challengeId, code);
      signedIn(user);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "We couldn't check the code. Try again.");
      setCode("");
      codeInput.current?.focus();
    } finally {
      setBusy(false);
    }
  }

  function changeNic() {
    setStep("nic");
    setChallenge(null);
    setCode("");
    setError(null);
    expiry.stop();
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-brand-950 px-4 py-10">
      <LiveGridBackground />

      <main className="relative z-10 w-full max-w-[430px]">
        <div className="overflow-hidden rounded-3xl border border-white/60 bg-white shadow-[0_25px_65px_-12px_rgb(0_0_0/0.45)]">
          <div className="h-1.5 w-full bg-gradient-to-r from-brand-900 via-brand-600 to-gold-400" />

          <div className="px-7 pb-7 pt-8 sm:px-9">
            <div className="mb-7 flex flex-col items-center text-center">
              <EdlLogo className="h-14" />
              <h1 className="mt-5 text-2xl font-bold tracking-tight text-ink-900">{APP_NAME}</h1>
              <p className="mt-0.5 text-xs font-medium text-ink-500">{APP_TAGLINE}</p>
            </div>

            <ol className="mb-6 flex items-center gap-2 text-xs font-semibold" aria-label="Login steps">
              <StepDot n={1} label="NIC number" state={step === "nic" ? "current" : "done"} />
              <span className={`h-px flex-1 ${step === "code" ? "bg-brand-700" : "bg-ink-200"}`} aria-hidden />
              <StepDot n={2} label="SMS code" state={step === "code" ? "current" : "todo"} />
            </ol>

            <div className="space-y-3">
              {notice && step === "nic" && <Alert tone="warning">{notice}</Alert>}
              {error && <Alert tone="error">{error}</Alert>}
            </div>

            {step === "nic" ? (
              <form onSubmit={sendCode} noValidate className={notice || error ? "mt-4" : ""}>
                <label htmlFor="nic" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-600">
                  NIC number
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-ink-400">
                    <FaIdCard className="h-4 w-4" aria-hidden />
                  </span>
                  <input
                    id="nic"
                    type="text"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    placeholder="199012345678 or 901234567V"
                    maxLength={20}
                    value={nic}
                    onChange={(e) => {
                      setNic(e.target.value);
                      if (error) setError(null);
                    }}
                    onBlur={() => setNicTouched(true)}
                    aria-invalid={showNicError}
                    aria-describedby="nic-help"
                    autoFocus
                    className={`block w-full rounded-xl border bg-ink-50 py-3 pl-10 pr-3.5 text-[15px] text-ink-900 placeholder:text-ink-400 transition-colors duration-150 focus:bg-white focus:outline-none focus:ring-2 ${
                      showNicError
                        ? "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                        : "border-ink-300 focus:border-brand-700 focus:ring-brand-700/15"
                    }`}
                  />
                </div>
                <p id="nic-help" className={`mt-1.5 text-xs ${showNicError ? "text-red-700" : "text-ink-500"}`}>
                  {showNicError
                    ? "Enter your NIC number: 12 digits, or 9 digits followed by V or X."
                    : "We will send a one-time login code by SMS to the mobile number registered with this NIC."}
                </p>

                <button type="submit" disabled={busy} className={`${btn.base} ${btn.primary} mt-6 w-full py-3 text-[15px]`}>
                  {busy ? (
                    <>
                      <Spinner /> Sending code…
                    </>
                  ) : (
                    "Send login code"
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={submitCode} noValidate className="mt-4">
                <div className="mb-5 flex items-center justify-between gap-3 rounded-xl border border-ink-200 bg-ink-50 px-3.5 py-2.5">
                  <div className="min-w-0 text-xs text-ink-600">
                    NIC <span className="font-semibold text-ink-800 tabular">{maskNic(cleanNic(nic))}</span>
                    <span className="block text-ink-500">If it is registered for {APP_NAME}, a code has been sent by SMS to the mobile number on record.</span>
                  </div>
                  <button type="button" onClick={changeNic} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-brand-700 hover:underline">
                    <FaArrowLeft className="h-3 w-3" aria-hidden /> Change
                  </button>
                </div>

                <label htmlFor="code" className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-ink-600">
                  6-digit code
                </label>
                <OtpInput
                  id="code"
                  value={code}
                  onChange={(v) => {
                    setCode(v);
                    if (error) setError(null);
                  }}
                  disabled={codeExpired || busy}
                  invalid={Boolean(error)}
                  inputRef={codeInput}
                  describedBy="code-help"
                />
                <p id="code-help" className={`mt-2 text-xs ${codeExpired ? "font-medium text-red-700" : "text-ink-500"}`} aria-live="polite">
                  {codeExpired ? "This code has expired. Send a new code." : `Code expires in ${formatSeconds(expiry.remaining)}.`}
                </p>

                <button
                  type="submit"
                  disabled={busy || code.length !== 6 || codeExpired}
                  className={`${btn.base} ${btn.primary} mt-6 w-full py-3 text-[15px]`}
                >
                  {busy ? (
                    <>
                      <Spinner /> Checking code…
                    </>
                  ) : (
                    "Log in"
                  )}
                </button>

                <p className="mt-4 text-center text-xs text-ink-500">
                  Didn't get the SMS?{" "}
                  <button
                    type="button"
                    onClick={() => sendCode()}
                    disabled={busy || resend.remaining > 0}
                    className="font-semibold text-brand-700 hover:underline disabled:cursor-not-allowed disabled:font-medium disabled:text-ink-400 disabled:no-underline"
                  >
                    {resend.remaining > 0 ? `Resend in ${resend.remaining}s` : "Resend code"}
                  </button>
                </p>
              </form>
            )}

            <div className="mt-7 flex items-start gap-2 border-t border-ink-200 pt-5 text-xs text-ink-500">
              <FaShieldHalved className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden />
              <p>Never share your login code. Our staff will never ask for it.</p>
            </div>
          </div>
        </div>

        <p className="mt-6 text-center text-[11px] leading-relaxed text-white/60">
          © 2026 {OWNER_BRANCH},
          <br />
          {OWNER_COMPANY}. All Rights Reserved.
          <br />
          Version {APP_VERSION}
        </p>
      </main>
    </div>
  );
}

function StepDot({ n, label, state }: { n: number; label: string; state: "todo" | "current" | "done" }) {
  return (
    <li className="flex items-center gap-2" aria-current={state === "current" ? "step" : undefined}>
      <span
        className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] ${
          state === "todo" ? "border border-ink-300 bg-white text-ink-500" : "bg-brand-700 text-white"
        }`}
      >
        {state === "done" ? "✓" : n}
      </span>
      <span className={state === "todo" ? "text-ink-500" : "text-ink-800"}>{label}</span>
    </li>
  );
}
