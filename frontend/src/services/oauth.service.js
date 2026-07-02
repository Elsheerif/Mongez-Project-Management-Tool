import { rememberReturnPath } from "../lib/returnNavigation";

/**
 * OAuth Callback Handler
 * Handles OAuth success/error states from URL query parameters
 */
export const handleOAuthCallback = () => {
  const params = new URLSearchParams(window.location.search);
  const auth = params.get('auth');
  const error = params.get('error');

  if (auth === 'success') {
    return {
      success: true,
      messageKey: 'oauthPage.successTitle',
    };
  }

  if (auth === 'error' && error) {
    const decodedError = decodeURIComponent(error);
    return {
      success: false,
      errorKey: 'authErrors.oauthFailed',
      rawError: decodedError,
    };
  }

  return {
    success: false,
    errorKey: 'authErrors.oauthFailed',
  };
};

/**
 * Redirect to OAuth login
 */
export const loginWithOAuth = (provider = 'google') => {
  const baseUrl = import.meta.env.VITE_API_URL || '/api/v1';
  rememberReturnPath();
  window.location.href = `${baseUrl}/auth/${provider}`;
};
