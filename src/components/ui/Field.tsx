import { forwardRef, useId } from "react";
import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

interface WrapperProps {
  label?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  required?: boolean;
  errorId?: string;
  controlId?: string;
}

function FieldWrapper({ label, hint, error, children, errorId, controlId }: WrapperProps) {
  return (
    <label htmlFor={controlId} className="block">
      {label && (
        <span className="mb-1.5 flex items-baseline justify-between gap-2 text-[13px] font-medium text-ink">
          <span>{label}</span>
          {hint && <span className="text-xs font-normal text-ink-muted">{hint}</span>}
        </span>
      )}
      {children}
      {error && <span id={errorId} role="alert" className="mt-1.5 block text-xs text-red-700">{error}</span>}
    </label>
  );
}

export const inputStyles =
  "w-full rounded border border-line-strong bg-surface-card px-3 h-9 text-[13px] text-ink shadow-xs placeholder:text-ink-muted outline-none transition-[border-color,box-shadow] focus:border-ink/60 focus:ring-2 focus:ring-ink/10 disabled:bg-surface disabled:text-ink-muted";

type LabelProps = Omit<WrapperProps, "children" | "errorId" | "controlId">;

function useFieldIds(error?: string, id?: string) {
  const generated = useId();
  const controlId = id ?? `${generated}-control`;
  const errorId = `${generated}-error`;
  return { controlId, errorId, a11y: { id: controlId, ...(error ? { "aria-invalid": true as const, "aria-describedby": errorId } : {}) } };
}

type InputProps = InputHTMLAttributes<HTMLInputElement> & LabelProps & { prefix?: ReactNode };

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, hint, error, required, className = "", prefix, ...rest }, ref) => {
    const { controlId, errorId, a11y } = useFieldIds(error, rest.id);
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} errorId={errorId} controlId={controlId}>
        <span className="relative block">
          {prefix && <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-ink-muted">{prefix}</span>}
          <input ref={ref} required={required} className={`${inputStyles} ${prefix ? "pl-9" : ""} ${error ? "border-red-400" : ""} ${className}`} {...rest} {...a11y} />
        </span>
      </FieldWrapper>
    );
  }
);
Input.displayName = "Input";

type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & LabelProps;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ label, hint, error, required, className = "", ...rest }, ref) => {
    const { controlId, errorId, a11y } = useFieldIds(error, rest.id);
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} errorId={errorId} controlId={controlId}>
        <textarea ref={ref} required={required} className={`${inputStyles} h-auto min-h-[76px] resize-none py-2 ${error ? "border-red-400" : ""} ${className}`} {...rest} {...a11y} />
      </FieldWrapper>
    );
  }
);
Textarea.displayName = "Textarea";

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & LabelProps;

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
  ({ label, hint, error, required, className = "", children, ...rest }, ref) => {
    const { controlId, errorId, a11y } = useFieldIds(error, rest.id);
    return (
      <FieldWrapper label={label} hint={hint} error={error} required={required} errorId={errorId} controlId={controlId}>
        <select
          ref={ref}
          required={required}
          className={`${inputStyles} appearance-none bg-[length:14px] bg-[right_10px_center] bg-no-repeat pr-8 ${error ? "border-red-400" : ""} ${className}`}
          style={{ backgroundImage: "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%236B6B6B' stroke-width='2'%3E%3Cpath d='m7 10 5 5 5-5'/%3E%3C/svg%3E\")" }}
          {...rest}
          {...a11y}
        >
          {children}
        </select>
      </FieldWrapper>
    );
  }
);
Select.displayName = "Select";
