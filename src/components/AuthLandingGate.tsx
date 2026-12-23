import { useEffect, useLayoutEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authLanding, type AuthLandingMode } from '../lib/authFlow';
import { accountSwitchMessage } from '../lib/authErrors';

const RECOVERY_ERROR_NOTICE = {
  tone: 'error' as const,
  message: 'That password reset link is invalid or has expired. Request a new one below.',
};
const CONFIRM_ERROR_NOTICE = {
  tone: 'error' as const,
  message: 'That confirmation link is invalid or has expired. Request a new one below.',
};
const GENERIC_LINK_ERROR_NOTICE = {
  tone: 'error' as const,
  message:
    'That link is invalid or has expired. Request a new password reset or confirmation email below.',
};
const CONFIRM_UNVERIFIED_NOTICE = {
  tone: 'error' as const,
  message: 'We could not verify that confirmation link. Request a new confirmation email below.',
};

export function AuthLandingGate() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const handled = useRef(false);
  const toasted = useRef(false);

  const confirmSucceeded = authLanding.hashType === 'confirm' && !authLanding.hasError;

  useEffect(() => {
    if (toasted.current || !confirmSucceeded || !user) return;
    toasted.current = true;
    showToast('Email confirmed. Welcome to KSN.', 'success');
  }, [confirmSucceeded, showToast, user]);

  useLayoutEffect(() => {
    if (handled.current) return;
    handled.current = true;

    const mode: AuthLandingMode | null = authLanding.hashType ?? authLanding.marker;

    if (authLanding.blocked) {
      const notice = {
        tone: 'error' as const,
        message: accountSwitchMessage(authLanding.blocked.signedInEmail),
      };
      if (mode === 'recovery') {
        navigate('/forgot-password', { replace: true, state: { authNotice: notice } });
      } else if (mode === 'confirm') {
        navigate('/confirm-email', { replace: true, state: { authNotice: notice } });
      } else {
        showToast(notice.message, 'info');
        navigate('/account', { replace: true });
      }
      return;
    }

    if (authLanding.hasError) {
      if (mode === 'recovery') {
        navigate('/forgot-password', { replace: true, state: { authNotice: RECOVERY_ERROR_NOTICE } });
      } else if (mode === 'confirm') {
        navigate('/confirm-email', { replace: true, state: { authNotice: CONFIRM_ERROR_NOTICE } });
      } else {
        navigate('/login', { replace: true, state: { authNotice: GENERIC_LINK_ERROR_NOTICE } });
      }
      return;
    }

    if (authLanding.hashType === 'recovery') {
      navigate('/reset-password', { replace: true });
      return;
    }

    if (authLanding.hashType === 'confirm') {
      if (user) {
        navigate('/account', { replace: true });
      } else {
        navigate('/login', {
          replace: true,
          state: {
            authNotice: { tone: 'success', message: 'Your email is confirmed. Sign in to continue.' },
          },
        });
      }
      return;
    }

    if (authLanding.marker === 'recovery') {
      navigate('/reset-password', { replace: true });
      return;
    }

    if (authLanding.marker === 'confirm') {
      navigate('/confirm-email', {
        replace: true,
        state: { authNotice: CONFIRM_UNVERIFIED_NOTICE, email: '' },
      });
    }
  }, [navigate, showToast, user]);

  return null;
}
