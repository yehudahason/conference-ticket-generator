import { useLayoutEffect, useState, type FormEvent } from "react";
import AvatarUpload from "./AvatarUpload";
import FormField from "./FormField";
import {
  createTicketNumber, emptyRegistration, fieldOrder, normalizeRegistration, validateRegistration,
  type FieldName, type Ticket,
} from "../features/ticket/model";
import { useAvatar } from "../features/ticket/useAvatar";

export default function FormStage({ onGenerate }: { onGenerate: (ticket: Ticket) => void }) {
  const [values, setValues] = useState(emptyRegistration);
  const [submitted, setSubmitted] = useState(false);
  const [focusRequest, setFocusRequest] = useState<{ field: FieldName } | null>(null);
  const upload = useAvatar();
  const avatarError = upload.error ?? (upload.loading
    ? "Wait for your image to finish loading."
    : upload.avatar ? undefined : "Upload an avatar to generate your ticket.");
  const errors = validateRegistration(values, avatarError);
  const visibleErrors = submitted ? errors : {};
  const firstInvalid = fieldOrder.find((field) => errors[field]);

  useLayoutEffect(() => {
    if (focusRequest) document.getElementById(focusRequest.field)?.focus();
  }, [focusRequest]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
    if (firstInvalid) {
      setFocusRequest({ field: firstInvalid });
      return;
    }
    if (!upload.avatar) return;
    onGenerate({
      ...normalizeRegistration(values),
      avatar: upload.avatar,
      number: createTicketNumber(),
    });
  }

  return (
    <form className="ticket-form" onSubmit={handleSubmit} noValidate aria-label="Conference registration">
      <p className="sr-only">All fields are required.</p>
      <p className="form-alert" role="alert">
        {submitted && firstInvalid ? "Please correct the highlighted fields." : ""}
      </p>
      <AvatarUpload
        avatar={upload.avatar}
        loading={upload.loading}
        error={upload.error ?? visibleErrors.avatar}
        fileError={upload.error}
        status={upload.status}
        onSelect={upload.select}
        onRemove={upload.remove}
      />
      <FormField
        name="name" label="Full Name" value={values.name} error={visibleErrors.name}
        autoComplete="name" maxLength={100}
        onChange={(name) => setValues((previous) => ({ ...previous, name }))}
      />
      <FormField
        name="email" label="Email Address" type="email" value={values.email} error={visibleErrors.email}
        placeholder="example@email.com" autoComplete="email" maxLength={254}
        onChange={(email) => setValues((previous) => ({ ...previous, email }))}
      />
      <FormField
        name="github" label="GitHub Username" value={values.github} error={visibleErrors.github}
        placeholder="@yourusername" autoComplete="username" maxLength={40}
        onChange={(github) => setValues((previous) => ({ ...previous, github }))}
      />
      <button type="submit" className="primary-button">Generate My Ticket</button>
    </form>
  );
}
