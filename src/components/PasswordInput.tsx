import { useState } from 'react';
import { Eye, EyeOff, Check, X } from 'lucide-react';
import { validatePassword } from '../utils/passwordPolicy';

interface Props {
  value: string;
  onChange: (value: string) => void;
  context?: { email?: string; fullName?: string };
  placeholder?: string;
  showChecklist?: boolean;
}

export default function PasswordInput({
  value,
  onChange,
  context,
  placeholder = 'Password',
  showChecklist = true,
}: Props) {
  const [visible, setVisible] = useState(false);
  const result = validatePassword(value, context);

  const rule = (ok: boolean, label: string) => (
    <div className={`flex items-center gap-1.5 text-xs ${ok ? 'text-green-600' : 'text-gray-400'}`}>
      {ok ? <Check size={12} /> : <X size={12} />}
      {label}
    </div>
  );

  return (
    <div className="space-y-2">
      <div className="relative">
        <input
          type={visible ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl pr-12 focus:outline-none focus:ring-2 focus:ring-mamacare-dark"
          required
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400"
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>

      {showChecklist && value.length > 0 && (
        <div className="grid grid-cols-2 gap-x-4 gap-y-1">
          {rule(result.checks.length, 'At least 8 characters')}
          {rule(result.checks.uppercase, 'One uppercase letter')}
          {rule(result.checks.lowercase, 'One lowercase letter')}
          {rule(result.checks.number, 'One number')}
          {rule(result.checks.special, 'One special character')}
        </div>
      )}
    </div>
  );
}