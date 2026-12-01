import type { InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};
export function Field({ id, label, hint, error, ...props }: Props) {
  const descriptionId = hint || error ? `${id}-description` : undefined;
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        aria-describedby={descriptionId}
        aria-invalid={error ? true : undefined}
        {...props}
      />
      {descriptionId && (
        <p id={descriptionId} className={error ? "field-error" : "field-hint"}>
          {error || hint}
        </p>
      )}
    </div>
  );
}
