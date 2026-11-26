import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import Input from "../components/Input.jsx";
import Button from "../components/Button.jsx";
import ThemeToggle from "../components/ThemeToggle.jsx";
import AuthBrand from "../components/AuthBrand.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import { useToast } from "../components/Toast.jsx";
import { api } from "../lib/api.js";
import { passwordProblem } from "../data/users.js";
import "./Login.css";

function AuthLayout({ title, tagline, children, back = true }) {
  return (
    <main className="login">
      <AuthBrand />
      <section className="login__form-side">
        <div className="login__theme"><ThemeToggle /></div>
        <div className="login__form-wrap">
          <p className="login__company">Employee portal</p>
          <h2 className="login__title">{title}</h2>
          <p className="login__tagline">{tagline}</p>
          {children}
          {back && <p className="login__secure"><Link to="/login" className="login__forgot">← Back to log in</Link></p>}
        </div>
      </section>
    </main>
  );
}

// Forgot password has 3 steps, each its own screen:
//   1. /forgot-password  enter email      -> POST /auth/forgot-password   (backend emails a 6-digit code, valid 10 minutes)
//   2. /verify-otp       enter the code   -> POST /auth/verify-otp        (returns a one-time resetToken)
//   3. /reset-password   new password     -> POST /auth/reset-password

// 02 · Step 1: email
export function ForgotPassword() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return setError("Enter a valid work email.");
    setBusy(true);
    try {
      await api.post("/auth/forgot-password", { email: email.trim().toLowerCase() }, { auth: false });
      navigate("/verify-otp", { state: { email: email.trim().toLowerCase() } }); // same reply whether or not the email exists
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return (
    <AuthLayout title="Forgot password?" tagline="Enter your work email and we’ll send you a 6-digit code.">
      <form className="login__form" onSubmit={submit} noValidate>
        <Input id="email" type="email" label="Work email" placeholder="alex.morgan@company.com"
          value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
        <Button type="submit" disabled={busy}>{busy ? "Sending…" : "Send code"}</Button>
      </form>
    </AuthLayout>
  );
}

// 03 · Step 2: the 6-digit code
export function VerifyOtp() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const email = state?.email;
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  if (!email) return <Navigate to="/forgot-password" replace />;
  async function submit(e) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) return setError("Enter the 6-digit code from your email.");
    setBusy(true);
    try {
      const d = await api.post("/auth/verify-otp", { email, otp }, { auth: false });
      navigate("/reset-password", { state: { resetToken: d.resetToken } });
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  async function resend() {
    try { await api.post("/auth/forgot-password", { email }, { auth: false }); toast("A new code was sent."); } catch (err) { toast(err.message, "error"); }
  }
  return (
    <AuthLayout title="Check your email" tagline={`We sent a 6-digit code to ${email}. It expires in 10 minutes.`}>
      <form className="login__form" onSubmit={submit} noValidate>
        <Input id="otp" label="6-digit code" placeholder="123456" inputMode="numeric" maxLength={6}
          value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} error={error} />
        <Button type="submit" disabled={busy}>{busy ? "Checking…" : "Verify code"}</Button>
        <p className="login__secure">Didn’t get it? Check spam, or <button type="button" className="login__forgot" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={resend}>send a new code</button>.</p>
      </form>
    </AuthLayout>
  );
}

// 04 · Step 3: new password
export function ResetPassword() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const resetToken = state?.resetToken;
  const [pw, setPw] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (!resetToken) return <Navigate to="/forgot-password" replace />;
  async function submit(e) {
    e.preventDefault();
    const next = {};
    const problem = passwordProblem(pw);
    if (problem) next.pw = problem;
    if (confirm !== pw) next.confirm = "Passwords don’t match.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    try {
      await api.post("/auth/reset-password", { resetToken, newPassword: pw }, { auth: false });
      toast("Password updated. You can log in now.");
      navigate("/login", { replace: true });
    } catch (err) { setErrors({ pw: err.message }); } finally { setBusy(false); }
  }
  return (
    <AuthLayout title="Set a new password" tagline="Choose a strong password you haven’t used before.">
      <form className="login__form" onSubmit={submit} noValidate>
        <Input id="pw" type="password" label="New password" placeholder="At least 8 characters, with a letter and a number"
          value={pw} onChange={(e) => setPw(e.target.value)} error={errors.pw} />
        <Input id="confirm" type="password" label="Confirm password" placeholder="Re-enter your password"
          value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Update password"}</Button>
      </form>
    </AuthLayout>
  );
}

// 05 · First login: Admin gave you a temporary password, so you must choose your own before using the system.
export function ChangePasswordRequired() {
  const { user, role, changePassword, logout } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  if (!user) return <Navigate to="/login" replace />;
  if (!user.mustChangePassword) return <Navigate to={`/${role}`} replace />;
  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!f.current) er.current = "Enter the temporary password you were given.";
    const problem = passwordProblem(f.next);
    if (problem) er.next = problem;
    else if (f.next === f.current) er.next = "Choose a password different from the temporary one.";
    if (f.confirm !== f.next) er.confirm = "Passwords don’t match.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await changePassword(f.current, f.next);
      toast("Password changed. Welcome!");
      navigate(`/${u.role}`, { replace: true });
    } catch (err) { setErrors(err.status === 400 ? { current: err.message } : { form: err.message }); } finally { setBusy(false); }
  }
  return (
    <AuthLayout back={false} title={`Welcome, ${user.name.split(" ")[0]}`} tagline="For your security, choose your own password before you continue.">
      <form className="login__form" onSubmit={submit} noValidate>
        <Input id="current" type="password" label="Temporary password" placeholder="The password Admin gave you"
          value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} error={errors.current} />
        <Input id="next" type="password" label="New password" placeholder="At least 8 characters, with a letter and a number"
          value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} error={errors.next} />
        <Input id="confirm" type="password" label="Confirm new password" placeholder="Re-enter your new password"
          value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} error={errors.confirm} />
        {errors.form && <p className="field__error" role="alert">{errors.form}</p>}
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : "Save and continue"}</Button>
        <p className="login__secure"><button type="button" className="login__forgot" style={{ background: "none", border: 0, cursor: "pointer" }} onClick={() => { logout(); navigate("/login"); }}>Log out</button></p>
      </form>
    </AuthLayout>
  );
}
