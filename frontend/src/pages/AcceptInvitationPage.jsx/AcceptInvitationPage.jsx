import { useEffect, useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { useAuthSessionQuery } from "../../hooks/useAuthQueries";
import {
  buildInvitationPath,
  clearPendingInvitationToken,
  getPendingInvitationToken,
  setPendingInvitationToken,
} from "../../lib/invitationStorage";
import { buildLoginRedirectPath } from "../../lib/returnNavigation";
import { getInvitationDetails, acceptInvitation } from "../../services/api/membersService";
import { logout } from "../../services/api/authService";
import AuthLogo from "../../components/AcceptInvitation/AuthLogo";
import OrgBadge from "../../components/AcceptInvitation/OrgBadge";
import { resolveAuthError } from "../../utils/authErrorMessage";

export default function AcceptInvitationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const authSession = useAuthSessionQuery();
  const authReady = !authSession.isLoading;
  const isAuthenticated = Boolean(authSession.data?.isAuthenticated);
  const currentUser = authSession.data?.profile; // contains email, name, etc.

  // State
  const [inviteDetails, setInviteDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(true);
  const [detailsError, setDetailsError] = useState("");
  const [accepting, setAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState("");
  const [success, setSuccess] = useState(false);

  // Load details
  useEffect(() => {
    if (!token) {
      setDetailsError(t("authErrors.invitationInvalid"));
      setLoadingDetails(false);
      return;
    }

    const fetchDetails = async () => {
      try {
        setLoadingDetails(true);
        setDetailsError("");
        const details = await getInvitationDetails(token);
        setInviteDetails(details);
      } catch (err) {
        console.error("Failed to load invitation details", err);
        setDetailsError(resolveAuthError(err, t, "invitation"));
      } finally {
        setLoadingDetails(false);
      }
    };

    fetchDetails();
  }, [token]);

  // If logged out, save token to local storage so they get auto-redirected back after logging in
  useEffect(() => {
    if (authReady && !isAuthenticated && token) {
      setPendingInvitationToken(token);
    }
  }, [authReady, isAuthenticated, token]);

  const handleAccept = async () => {
    if (!token) return;
    setAccepting(true);
    setAcceptError("");
    try {
      await acceptInvitation(token);
      setSuccess(true);
      clearPendingInvitationToken();
      
      // Redirect to the space or dashboard after a short delay
      setTimeout(() => {
        navigate("/dashboard");
      }, 2000);
    } catch (err) {
      console.error(err);
      setAcceptError(resolveAuthError(err, t, "invitation"));
    } finally {
      setAccepting(false);
    }
  };

  const handleLogoutAndSwitch = async () => {
    try {
      await logout();
      clearPendingInvitationToken();
      // Force reload to reset all queries & state
      window.location.href = `/login?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`;
    } catch (err) {
      console.error("Logout failed", err);
    }
  };

  if (!authReady || loadingDetails) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 dark:bg-slate-900 py-10 space-y-4">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-200 border-t-sky-500"></div>
        <p className="text-sm font-semibold text-slate-500 dark:text-slate-400">Loading invitation details...</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-10 font-sans dark:bg-slate-900">
      <div className="w-full max-w-[460px] animate-[fadeIn_0.4s_ease]">
        <AuthLogo />

        <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-700/50 dark:bg-slate-800">
          {detailsError ? (
            <div className="space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-red-50 dark:bg-red-900/10">
                <i className="fa-solid fa-triangle-exclamation text-2xl text-red-500"></i>
              </div>
              <h1 className="text-xl font-black text-slate-900 dark:text-white">Invitation Error</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                {detailsError}
              </p>
              <button
                onClick={() => navigate(isAuthenticated ? "/dashboard" : "/")}
                className="w-full cursor-pointer rounded-xl bg-slate-100 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-300 dark:hover:bg-slate-600 transition"
              >
                Go to Homepage
              </button>
            </div>
          ) : success ? (
            <div className="space-y-6 py-4 animate-fade-in">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-900/10">
                <i className="fa-solid fa-circle-check text-4xl text-emerald-500 animate-bounce"></i>
              </div>
              <div className="space-y-2">
                <h1 className="text-2xl font-black text-slate-900 dark:text-white">Invitation Accepted!</h1>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Welcome to <strong>{inviteDetails?.spaceName}</strong>. Redirecting you to the dashboard...
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <OrgBadge name={inviteDetails?.spaceName} />

              <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white">
                You've been invited!
              </h1>
              
              <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                You have been invited to join the space <strong>{inviteDetails?.spaceName}</strong> with the role of <strong className="capitalize text-sky-500">{inviteDetails?.role?.toLowerCase()}</strong>.
              </p>

              {/* Details table */}
              <div className="overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-700/50 bg-slate-50/50 dark:bg-slate-900/30 text-start text-sm">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-700/50 px-4 py-3">
                  <span className="text-slate-400 font-medium">Workspace</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{inviteDetails?.spaceName}</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-700/50 px-4 py-3">
                  <span className="text-slate-400 font-medium">Invited Email</span>
                  <span className="font-semibold text-slate-700 dark:text-slate-200">{inviteDetails?.email}</span>
                </div>
                <div className="flex justify-between px-4 py-3">
                  <span className="text-slate-400 font-medium">Role</span>
                  <span className="font-semibold capitalize text-sky-600 dark:text-sky-400">{inviteDetails?.role?.toLowerCase()}</span>
                </div>
              </div>

              {/* Auth checks */}
              {!isAuthenticated ? (
                // NOT Authenticated
                <div className="space-y-4 pt-2">
                  <div className="rounded-xl bg-amber-50 dark:bg-amber-950/20 p-3.5 text-xs text-amber-800 dark:text-amber-300 font-medium leading-relaxed border border-amber-100 dark:border-amber-900/30">
                    To accept this invitation, please log in or create a new account using the invited email (<strong>{inviteDetails?.email}</strong>).
                  </div>
                  
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      onClick={() => navigate(buildLoginRedirectPath(buildInvitationPath(token)))}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-900 transition"
                    >
                      Log In
                    </button>
                    <button
                      onClick={() => {
                        setPendingInvitationToken(token);
                        navigate(`/register?invite=${encodeURIComponent(token)}`);
                      }}
                      className="w-full cursor-pointer rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3 text-sm font-bold text-white hover:shadow-md transition"
                    >
                      Sign Up
                    </button>
                  </div>
                </div>
              ) : currentUser?.email !== inviteDetails?.email ? (
                // Authenticated as a DIFFERENT user
                <div className="space-y-4 pt-2">
                  <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3.5 text-xs text-red-800 dark:text-red-300 font-medium leading-relaxed border border-red-100 dark:border-red-900/30">
                    This invitation was sent to <strong>{inviteDetails?.email}</strong>, but you are currently logged in as <strong>{currentUser?.email}</strong>.
                  </div>
                  <button
                    onClick={handleLogoutAndSwitch}
                    className="w-full flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-red-500 to-rose-600 py-3 text-sm font-bold text-white hover:shadow-md transition"
                  >
                    <i className="fa-solid fa-right-from-bracket"></i>
                    Logout & Switch Accounts
                  </button>
                </div>
              ) : (
                // Authenticated as the CORRECT user
                <div className="space-y-4 pt-2">
                  {acceptError && (
                    <div className="rounded-xl bg-red-50 dark:bg-red-950/20 p-3 text-xs text-red-700 dark:text-red-400 font-semibold border border-red-100 dark:border-red-900/30">
                      {acceptError}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <button
                      disabled={accepting}
                      onClick={() => navigate("/dashboard")}
                      className="w-full cursor-pointer rounded-xl border border-slate-200 py-3 text-sm font-bold text-slate-500 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-900 transition disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={accepting}
                      onClick={handleAccept}
                      className="w-full flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-sky-500 to-indigo-500 py-3 text-sm font-bold text-white hover:shadow-md transition disabled:opacity-50"
                    >
                      {accepting ? (
                        <>
                          <div className="h-4 w-4 animate-spin rounded-full border-2 border-white/20 border-t-white"></div>
                          Joining...
                        </>
                      ) : (
                        <>
                          <i className="fa-solid fa-check"></i>
                          Accept & Join
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      </div>
    </div>
  );
}
