export interface PasswordPolicyResult {
  valid: boolean;
  message: string;
  checks: {
    length: boolean;
    number: boolean;
    special: boolean;
  };
}

export function validatePassword(
  password: string,
  context: { email?: string; fullName?: string } = {}
): PasswordPolicyResult {
  const checks = {
    length: password.length >= 8,
    number: /[0-9]/.test(password),
    special: /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password),
  };

  if (!checks.length) return { valid: false, message: 'Password must be at least 8 characters long', checks };
  if (!checks.number) return { valid: false, message: 'Password must contain a number', checks };
  if (!checks.special) return { valid: false, message: 'Password must contain a special character', checks };

  const lower = password.toLowerCase();
  if (context.email && lower.includes(context.email.toLowerCase())) {
    return { valid: false, message: 'Password cannot contain your email address', checks };
  }
  if (context.fullName) {
    const parts = context.fullName.toLowerCase().split(/\s+/).filter((p) => p.length >= 3);
    for (const part of parts) {
      if (lower.includes(part)) {
        return { valid: false, message: 'Password cannot contain your name', checks };
      }
    }
  }
  return { valid: true, message: '', checks };
}