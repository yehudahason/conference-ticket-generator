import FieldMessage from "./FieldMessage";
import type { TextFieldName } from "../features/ticket/model";

type Props = {
  name: TextFieldName;
  label: string;
  value: string;
  error?: string;
  type?: "text" | "email";
  placeholder?: string;
  autoComplete: string;
  maxLength: number;
  onChange: (value: string) => void;
};

export default function FormField({ name, label, value, error, type = "text", placeholder, autoComplete, maxLength, onChange }: Props) {
  return (
    <div className="form-field">
      <label htmlFor={name}>{label}</label>
      <input
        id={name}
        name={name}
        type={type}
        value={value}
        placeholder={placeholder}
        autoComplete={autoComplete}
        autoCapitalize={name === "name" ? "words" : "none"}
        spellCheck={name === "name"}
        maxLength={maxLength}
        required
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {error && <FieldMessage id={`${name}-error`} error>{error}</FieldMessage>}
    </div>
  );
}
