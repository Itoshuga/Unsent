import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  labelAction?: ReactNode;
  inputAction?: ReactNode;
  hint?: string;
  error?: string;
};
export function Field({
  id,
  label,
  labelAction,
  inputAction,
  hint,
  error,
  ...props
}: Props) {
  const descriptionId = hint || error ? `${id}-description` : undefined;
  const input = (
    <input
      id={id}
      aria-describedby={descriptionId}
      aria-invalid={error ? true : undefined}
      {...props}
    />
  );
  return (
    <div className="field">
      {labelAction ? (
        <div className="field-label-row">
          <label htmlFor={id}>{label}</label>
          {labelAction}
        </div>
      ) : (
        <label htmlFor={id}>{label}</label>
      )}
      {inputAction ? (
        <div className="field-input-row">
          {input}
          {inputAction}
        </div>
      ) : (
        input
      )}
      {descriptionId && (
        <p
          id={descriptionId}
          className={error ? "field-error" : "field-hint"}
          role={error ? "alert" : undefined}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}
