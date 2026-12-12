import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: string;
  hint?: string;
  minLength?: number;
}

export function PasswordField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
  minLength,
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-[#312a3f]">
          {label}
        </label>
        {hint ? <span className="text-xs text-[#857b91]">{hint}</span> : null}
      </div>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={isVisible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          minLength={minLength}
          required
          className="h-12 w-full rounded-xl border border-[#d9d3df] bg-white px-3.5 pr-12 text-[15px] text-[#211a2c] outline-none transition placeholder:text-[#aaa1b0] focus:border-[#75549a] focus:ring-4 focus:ring-[#75549a]/10"
        />
        <button
          type="button"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? "Hide password" : "Show password"}
          className="absolute inset-y-0 right-0 grid w-12 place-items-center rounded-r-xl text-[#786e83] transition-colors hover:text-[#312a3f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#75549a]"
        >
          {isVisible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </div>
  );
}
