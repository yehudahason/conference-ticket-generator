export type Registration = {
  name: string;
  email: string;
  github: string;
};

export type TextFieldName = keyof Registration;
export type FieldName = "avatar" | TextFieldName;
export type FormErrors = Partial<Record<FieldName, string>>;

export type Avatar = { src: string; filename: string };
export type Ticket = Registration & { avatar: Avatar; number: string };

export const emptyRegistration: Registration = { name: "", email: "", github: "" };
export const fieldOrder: FieldName[] = ["avatar", "name", "email", "github"];
export const MAX_AVATAR_BYTES = 500 * 1024;
export const AVATAR_ACCEPT = "image/jpeg,image/png,.jpg,.jpeg,.png";

export function validateField(name: TextFieldName, value: string): string | undefined {
  const trimmed = value.trim();
  switch (name) {
    case "name":
      if (!trimmed) return "Enter your full name.";
      if (trimmed.length > 100) return "Enter a name of 100 characters or fewer.";
      break;
    case "email":
      if (!trimmed) return "Enter your email address.";
      if (trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
        return "Enter a valid email address.";
      }
      break;
    case "github":
      if (!trimmed) return "Enter your GitHub username.";
      if (!/^@?[a-z\d]+(?:-[a-z\d]+)*$/i.test(trimmed) || trimmed.replace(/^@/, "").length > 39) {
        return "Enter a GitHub username (1–39 letters, numbers or single hyphens).";
      }
      break;
  }
}

export function validateAvatarFile(file: Pick<File, "size" | "type">): string | undefined {
  if (!["image/jpeg", "image/png"].includes(file.type)) return "Choose a JPG or PNG image.";
  if (file.size === 0) return "This image is empty. Choose another file.";
  if (file.size > MAX_AVATAR_BYTES) return "File too large. Choose an image of 500 KB or less.";
}

export function normalizeRegistration(values: Registration): Registration {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    github: `@${values.github.trim().replace(/^@/, "")}`,
  };
}

export function createTicketNumber(random = Math.random): string {
  return `#${Math.floor(random() * 100_000).toString().padStart(5, "0")}`;
}

export function validateRegistration(values: Registration, avatarError?: string): FormErrors {
  const errors: FormErrors = {};
  if (avatarError) errors.avatar = avatarError;
  for (const field of ["name", "email", "github"] as const) {
    const error = validateField(field, values[field]);
    if (error) errors[field] = error;
  }
  return errors;
}
