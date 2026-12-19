import { useState, useEffect, useRef, forwardRef, useImperativeHandle } from 'react';

interface OtpInputProps {
  /** Current 6-digit code as a string (controlled) */
  value: string;
  /** Callback when the code changes */
  onChange: (value: string) => void;
  /** Optional: called when all 6 digits are filled */
  onComplete?: (value: string) => void;
  /** Optional label above the field */
  label?: string;
  /** Whether the input is disabled */
  disabled?: boolean;
}

export interface OtpInputHandle {
  focus: () => void;
}

/**
 * A 6-digit OTP input with:
 *   - Per-character boxes
 *   - Auto-advance on typing
 *   - Backspace navigates backward
 *   - Paste detection (distributes digits across boxes)
 *   - WebOTP API (Android Chrome) for SMS auto-fill
 */
const OtpInput = forwardRef<OtpInputHandle, OtpInputProps>(
  ({ value, onChange, onComplete, label, disabled = false }, ref) => {
    const LENGTH = 6;
    const [digits, setDigits] = useState<string[]>(() => {
      const arr = (value || '').split('').slice(0, LENGTH);
      while (arr.length < LENGTH) arr.push('');
      return arr;
    });
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
    const isInitialMount = useRef(true);

    // Keep internal state synced with external value
    useEffect(() => {
      if (isInitialMount.current) {
        isInitialMount.current = false;
        return;
      }
      const arr = (value || '').split('').slice(0, LENGTH);
      while (arr.length < LENGTH) arr.push('');
      setDigits(arr);
    }, [value]);

    // Expose focus() to parent
    useImperativeHandle(ref, () => ({
      focus: () => {
        const firstEmpty = digits.findIndex((d) => !d);
        inputsRef.current[firstEmpty === -1 ? 0 : firstEmpty]?.focus();
      },
    }));

    // ---- WebOTP API (Android Chrome) ----
    useEffect(() => {
      if (typeof window === 'undefined') return;
      if (!('OTPCredential' in window)) return;

      const ac = new AbortController();

      (navigator.credentials as any)
        .get({
          otp: { transport: ['sms'] },
          signal: ac.signal,
        })
        .then((otp: any) => {
          if (otp && otp.code) {
            handleCode(otp.code);
          }
        })
        .catch(() => {
          /* user didn't grant, or no OTP detected — silent */
        });

      return () => ac.abort();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // ---- Shared: apply a full code string across boxes ----
    const handleCode = (raw: string) => {
      const clean = raw.replace(/\D/g, '').slice(0, LENGTH);
      if (!clean) return;
      const arr = clean.split('');
      while (arr.length < LENGTH) arr.push('');
      setDigits(arr);
      const combined = clean;
      onChange(combined);
      // Focus the last filled box
      const lastIdx = Math.min(clean.length, LENGTH) - 1;
      if (lastIdx >= 0) inputsRef.current[lastIdx]?.focus();
      if (clean.length === LENGTH && onComplete) onComplete(clean);
    };

    // ---- Single-box change handler ----
    const handleChange = (index: number, val: string) => {
      // If pasted multiple digits into one box
      const clean = val.replace(/\D/g, '');
      if (clean.length > 1) {
        handleCode(clean);
        return;
      }

      const next = [...digits];
      next[index] = clean.slice(-1);
      setDigits(next);

      const combined = next.join('');
      onChange(combined);

      // Advance to next box if a digit was entered
      if (clean && index < LENGTH - 1) {
        inputsRef.current[index + 1]?.focus();
      }

      if (next.every((d) => d) && onComplete) {
        onComplete(next.join(''));
      }
    };

    // ---- Keyboard navigation ----
    const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        if (digits[index]) {
          // Clear current box
          const next = [...digits];
          next[index] = '';
          setDigits(next);
          onChange(next.join(''));
        } else if (index > 0) {
          // Move to previous and clear it
          const next = [...digits];
          next[index - 1] = '';
          setDigits(next);
          onChange(next.join(''));
          inputsRef.current[index - 1]?.focus();
        }
        e.preventDefault();
      } else if (e.key === 'ArrowLeft' && index > 0) {
        inputsRef.current[index - 1]?.focus();
        e.preventDefault();
      } else if (e.key === 'ArrowRight' && index < LENGTH - 1) {
        inputsRef.current[index + 1]?.focus();
        e.preventDefault();
      }
    };

    // ---- Paste handler ----
    const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
      e.preventDefault();
      const pasted = e.clipboardData.getData('text');
      handleCode(pasted);
    };

    return (
      <div>
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-2">
            {label}
          </label>
        )}
        <div className="flex items-center gap-2 justify-between">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(el) => {
                inputsRef.current[index] = el;
              }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? 'one-time-code' : 'off'}
              pattern="\d*"
              maxLength={1}
              value={digit}
              onChange={(e) => handleChange(index, e.target.value)}
              onKeyDown={(e) => handleKeyDown(index, e)}
              onPaste={handlePaste}
              disabled={disabled}
              className="w-12 h-14 text-center text-xl font-bold bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00765d] focus:border-[#00765d] disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              aria-label={`Digit ${index + 1}`}
            />
          ))}
        </div>
      </div>
    );
  }
);

OtpInput.displayName = 'OtpInput';
export default OtpInput;