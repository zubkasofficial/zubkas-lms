import { useRef, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface OtpInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}

export default function OtpInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
}: OtpInputProps) {
  const boxRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [show, setShow] = useState(false);

  function charsFrom(current: string): string[] {
    return Array.from({ length }, (_, i) => current[i] ?? '');
  }

  function commit(next: string, focusIndex: number | null) {
    onChange(next.slice(0, length));
    if (focusIndex !== null) {
      const target = Math.max(0, Math.min(length - 1, focusIndex));
      const box = boxRefs.current[target];
      box?.focus();
      box?.select();
    }
  }

  function handleChange(index: number, raw: string) {
    const digits = raw.replace(/\D/g, '');
    const chars = charsFrom(value);
    if (!digits) {
      chars[index] = '';
      commit(chars.join(''), null);
      return;
    }
    let cursor = index;
    for (const d of digits) {
      if (cursor >= length) break;
      chars[cursor] = d;
      cursor += 1;
    }
    commit(chars.join(''), cursor);
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      const chars = charsFrom(value);
      if (chars[index]) {
        chars[index] = '';
        commit(chars.join(''), index);
      } else if (index > 0) {
        chars[index - 1] = '';
        commit(chars.join(''), index - 1);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      boxRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      boxRefs.current[index + 1]?.focus();
    }
  }

  function handlePaste(index: number, e: React.ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '');
    if (!digits) return;
    const chars = charsFrom(value);
    let cursor = index;
    for (const d of digits) {
      if (cursor >= length) break;
      chars[cursor] = d;
      cursor += 1;
    }
    commit(chars.join(''), cursor);
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 gap-1.5">
        {Array.from({ length }, (_, i) => (
          <input
            key={i}
            ref={(el) => {
              boxRefs.current[i] = el;
            }}
            type={show ? 'text' : 'password'}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={length}
            disabled={disabled}
            autoFocus={autoFocus && i === 0}
            value={value[i] ?? ''}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onPaste={(e) => handlePaste(i, e)}
            onFocus={(e) => e.target.select()}
            aria-label={`Digit ${i + 1} of ${length}`}
            className="h-12 w-full min-w-0 rounded-lg border border-gray-300 text-center text-lg font-bold text-gray-900 outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 disabled:cursor-not-allowed disabled:opacity-60"
          />
        ))}
      </div>
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="shrink-0 rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
        aria-label={show ? 'Hide digits' : 'Show digits'}
        tabIndex={-1}
      >
        {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
      </button>
    </div>
  );
}
