import { useState } from "react";
import {
  signUp,
  confirmSignUp,
  signIn,
  fetchAuthSession,
} from "aws-amplify/auth";
import { cognitoConfigured } from "./amplify";

export default function AuthPanel({ onAuthenticated, onClose }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmationCode, setConfirmationCode] = useState("");
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (!cognitoConfigured) {
      setError("Cognito is not configured. Add the User Pool IDs first.");
      return;
    }

    setLoading(true);

    try {
      if (needsConfirmation) {
        await confirmSignUp({
          username: email.trim(),
          confirmationCode: confirmationCode.trim(),
        });

        setNeedsConfirmation(false);
        setMode("login");
        setPassword("");
        setConfirmationCode("");
        setMessage("Email verified. You can now sign in.");
        return;
      }

      if (mode === "signup") {
        const result = await signUp({
          username: email.trim(),
          password,
          options: {
            userAttributes: {
              email: email.trim(),
            },
          },
        });

        if (result.nextStep?.signUpStep === "CONFIRM_SIGN_UP") {
          setNeedsConfirmation(true);
          setMessage("Enter the verification code sent to your email.");
        } else {
          setMode("login");
          setMessage("Registration successful. Please sign in.");
        }

        return;
      }

      const result = await signIn({
        username: email.trim(),
        password,
      });

      if (!result.isSignedIn) {
        setMessage("Additional sign-in verification is required.");
        return;
      }

      const session = await fetchAuthSession();
      const token = session.tokens?.idToken?.toString();

      if (!token) {
        throw new Error("Could not retrieve your Cognito ID token.");
      }

      onAuthenticated({
        email: email.trim(),
        accessToken: token,
      });
    } catch (err) {
      console.error("Authentication error:", err);
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-overlay" onClick={onClose}>
      <section className="auth-panel" onClick={(e) => e.stopPropagation()}>
        <button className="auth-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <p className="eyebrow">WELCOME TO NOVA</p>
        <h2>
          {needsConfirmation
            ? "Verify your email."
            : mode === "signup"
              ? "Create your account."
              : "Welcome back."}
        </h2>

        <p className="auth-description">
          {needsConfirmation
            ? "Enter the verification code sent to your email address."
            : "Sign in to enjoy a more personal shopping experience."}
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          {!needsConfirmation && (
            <>
              <label>
                Email address
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                />
              </label>

              <label>
                Password
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  autoComplete={
                    mode === "signup" ? "new-password" : "current-password"
                  }
                  minLength={8}
                  required
                />
              </label>
            </>
          )}

          {needsConfirmation && (
            <label>
              Verification code
              <input
                value={confirmationCode}
                onChange={(e) => setConfirmationCode(e.target.value)}
                placeholder="Enter email verification code"
                autoComplete="one-time-code"
                required
              />
            </label>
          )}

          {error && <p className="auth-error">{error}</p>}
          {message && <p className="auth-message">{message}</p>}

          <button className="auth-submit" type="submit" disabled={loading}>
            {loading
              ? "PLEASE WAIT..."
              : needsConfirmation
                ? "VERIFY EMAIL"
                : mode === "signup"
                  ? "CREATE ACCOUNT"
                  : "SIGN IN"}
          </button>
        </form>

        {!needsConfirmation && (
          <p className="auth-switch">
            {mode === "login"
              ? "New to NOVA? "
              : "Already have an account? "}
            <button
              type="button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError("");
                setMessage("");
              }}
            >
              {mode === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
        )}

        {needsConfirmation && (
          <button
            className="auth-back"
            onClick={() => {
              setNeedsConfirmation(false);
              setError("");
              setMessage("");
            }}
          >
            Back to sign in
          </button>
        )}
      </section>
    </div>
  );
}
