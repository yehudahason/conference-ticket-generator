import type { ReactNode } from "react";

export default function FieldMessage({ id, error = false, children }: {
  id: string;
  error?: boolean;
  children: ReactNode;
}) {
  return (
    <p id={id} className={`field-message${error ? " field-message--error" : ""}`}>
      <img src={`${import.meta.env.BASE_URL}images/icon-info.svg`} alt="" width="16" height="16" />
      <span>{children}</span>
    </p>
  );
}
