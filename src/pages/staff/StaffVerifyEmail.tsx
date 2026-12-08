
import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, AlertCircle, Loader2, Lock } from "lucide-react";
import { verifyStaffEmail, setStaffPassword } from "../../lib/api";

export default function StaffVerifyEmail() {
  const [setupToken, setSetupToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const invitationToken = new URLSearchParams(window.location.search).get("token");

    if (!invitationToken) {
      setError("No invitation token was provided. Please use the link sent to your email.");
      setLoading(false);
      return;
    }

    const verifyInvitation = async () => {
      try {
        const response = await verifyStaffEmail(invitationToken);

        // Log the response structure without exposing the setup token.
        console.log("STAFF EMAIL VERIFICATION:", {
          success: response?.success,
          message: response?.message,
          hasPasswordSetupToken: Boolean(response?.data?.password_setup_token),
        });

        const newSetupToken = response?.data?.password_setup_token;

        if (!newSetupToken) {
          throw new Error("Email verification succeeded, but no password setup token was returned.");
        }

        setSetupToken(newSetupToken);
        setVerified(true);
      } catch (err) {
        console.error("STAFF EMAIL VERIFICATION ERROR:", err);
        setError(
          err instanceof Error
            ? err.message
            : "Unable to verify your invitation. The link may be invalid or expired."
        );
      } finally {
        setLoading(false);
      }
    };

    verifyInvitation();
  }, []);

  const handlePasswordSetup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }

    if (!password.trim()) {
      setError("Please enter a password.");
      return;
    }

    try {
      setSubmitting(true);

      const response = await setStaffPassword(
        setupToken,
        password,
        confirmPassword
      );

      console.log("STAFF PASSWORD SETUP RESPONSE:", {
        success: response?.success,
        message: response?.message,
      });

      setSuccess(true);
    } catch (err) {
      console.error("STAFF PASSWORD SETUP ERROR:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to set your password. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="text-center">
          <Loader2 className="mx-auto mb-4 h-10 w-10 animate-spin text-blue-600" />
          <p className="text-slate-600">Verifying your invitation...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blue-50">
            {success ? (
              <CheckCircle2 className="h-7 w-7 text-green-600" />
            ) : (
              <Lock className="h-7 w-7 text-blue-600" />
            )}
          </div>

          <h1 className="text-2xl font-bold text-slate-900">
            {success
              ? "Account Activated"
              : verified
                ? "Create Your Password"
                : "Invitation Verification"}
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            {success
              ? "Your staff account is ready. You can now log in."
              : verified
                ? "Your email has been verified. Create a password to activate your account."
                : "We could not verify your invitation."}
          </p>
        </div>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {success ? (
          <Link
            to="/"
            className="block w-full rounded-lg bg-blue-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-blue-700"
          >
            Go to Login
          </Link>
        ) : verified ? (
          <form onSubmit={handlePasswordSetup} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                New Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                autoComplete="new-password"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your password"
                autoComplete="new-password"
                required
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Setting Password..." : "Set Password"}
            </button>
          </form>
        ) : (
          <Link
            to="/"
            className="block w-full rounded-lg border border-slate-300 px-4 py-3 text-center font-semibold text-slate-700 hover:bg-slate-50"
          >
            Return to Login
          </Link>
        )}
      </div>
    </div>
  );
}
