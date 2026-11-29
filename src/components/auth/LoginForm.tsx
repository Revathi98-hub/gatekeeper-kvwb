import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth, useToast } from '../../hooks';
import { getRememberedEmail } from '../../services';
import { getDefaultRouteForRole } from '../../utils';
import { PrimaryButton, SecondaryButton } from '../common';
import { Input } from '../forms';
import { Modal } from '../modals';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function LoginForm() {
  const navigate = useNavigate();
  const { loginWithCredentials } = useAuth();
  const { showToast } = useToast();

  const initialRememberedEmail = getRememberedEmail();
  const [email, setEmail] = useState(initialRememberedEmail);
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(Boolean(initialRememberedEmail));
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [emailError, setEmailError] = useState<string | undefined>();
  const [passwordError, setPasswordError] = useState<string | undefined>();
  const [authError, setAuthError] = useState<string | null>(null);
  const [isForgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  const validate = (): boolean => {
    let valid = true;
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      setEmailError('Email address is required.');
      valid = false;
    } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setEmailError('Enter a valid work or vendor email address.');
      valid = false;
    } else {
      setEmailError(undefined);
    }

    if (!password) {
      setPasswordError('Password is required.');
      valid = false;
    } else if (password.length < 6) {
      setPasswordError('Password must be at least 6 characters.');
      valid = false;
    } else {
      setPasswordError(undefined);
    }

    return valid;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setAuthError(null);

    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await loginWithCredentials({
        email,
        password,
        rememberMe,
      });

      if (result.success && result.session) {
        showToast({
          title: `Signed in as ${result.session.user.name}`,
          description: 'Authenticated session active.',
          tone: 'success',
        });
        navigate(getDefaultRouteForRole(result.session.user.role), { replace: true });
        return;
      }

      setAuthError(
        result.error ?? 'Unable to verify credentials. Please check your details.',
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-center p-7 sm:p-9 lg:p-10">
      <div className="space-y-1.5">
        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-sky-700">
          Authorized Personnel &amp; Vendors
        </p>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          Sign in to GateKeeper
        </h2>
        <p className="text-sm text-slate-500">
          Enter your KVWB or registered vendor credentials, or explore via Demo Access below.
        </p>
      </div>

      {authError && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" aria-hidden="true" />
          <p className="leading-relaxed">{authError}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <Input
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          placeholder="operator@kvwb.gov.example"
          value={email}
          disabled={isSubmitting}
          error={emailError}
          leftIcon={<Mail className="h-4 w-4" aria-hidden="true" />}
          onChange={(event) => {
            setEmail(event.target.value);
            if (emailError) setEmailError(undefined);
            if (authError) setAuthError(null);
          }}
          required
        />

        <Input
          label="Password"
          type={showPassword ? 'text' : 'password'}
          name="password"
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          disabled={isSubmitting}
          error={passwordError}
          leftIcon={<Lock className="h-4 w-4" aria-hidden="true" />}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="rounded p-1 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          }
          onChange={(event) => {
            setPassword(event.target.value);
            if (passwordError) setPasswordError(undefined);
            if (authError) setAuthError(null);
          }}
          required
        />

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-600 select-none">
            <input
              type="checkbox"
              checked={rememberMe}
              disabled={isSubmitting}
              onChange={(event) => setRememberMe(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
            />
            <span>Remember me</span>
          </label>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => setForgotPasswordOpen(true)}
            className="text-xs font-semibold text-sky-700 transition-colors hover:text-sky-800 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded"
          >
            Forgot password?
          </button>
        </div>

        <PrimaryButton
          type="submit"
          size="lg"
          fullWidth
          isLoading={isSubmitting}
          className="mt-2"
        >
          {isSubmitting ? 'Verifying credentials...' : 'Sign in'}
        </PrimaryButton>
      </form>

      <div className="mt-5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[11px] text-slate-500">
        <span className="font-semibold text-slate-700">Supabase Auth Connected:</span> Sign in with
        any KVWB or vendor account (seeded demo password:{' '}
        <code className="font-mono font-semibold text-slate-700">GateKeeper!2026</code>), or use
        Quick Demo Access below.
      </div>

      <Modal
        isOpen={isForgotPasswordOpen}
        onClose={() => setForgotPasswordOpen(false)}
        title="Credential Recovery Policy"
        description="Kestrel Valley Water Board · OT Identity Governance"
        size="sm"
        footer={
          <SecondaryButton onClick={() => setForgotPasswordOpen(false)}>Close</SecondaryButton>
        }
      >
        <div className="space-y-3 text-sm text-slate-600">
          <p>
            For industrial security compliance, self-service password resets are disabled for OT
            plant accounts.
          </p>
          <p>
            Contact the <span className="font-semibold text-slate-800">Plant Administrator</span>{' '}
            to reissue temporary access credentials, or use the{' '}
            <span className="font-semibold text-slate-800">Quick Demo Access</span> cards below to
            evaluate the platform immediately without credentials.
          </p>
        </div>
      </Modal>
    </div>
  );
}
