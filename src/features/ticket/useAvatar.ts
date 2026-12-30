import { useEffect, useRef, useState } from "react";
import { validateAvatarFile, type Avatar } from "./model";

type AvatarSelection =
  | { kind: "empty" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ready"; avatar: Avatar };

async function readAvatar(file: File): Promise<Avatar> {
  const src = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Invalid image"));
    reader.onerror = () => reject(reader.error);
    reader.onabort = () => reject(new Error("Image read cancelled"));
    reader.readAsDataURL(file);
  });

  // MIME type alone is not enough: ensure the uploaded image actually decodes.
  const image = new Image();
  image.src = src;
  await image.decode();
  return { src, filename: file.name };
}

export function useAvatar() {
  const [selection, setSelection] = useState<AvatarSelection>({ kind: "empty" });
  const [status, setStatus] = useState("");
  const request = useRef(0);

  useEffect(() => () => { request.current += 1; }, []);

  async function select(files: File[]) {
    const id = ++request.current;
    setStatus("");
    const file = files[0];
    if (files.length !== 1 || !file) {
      setSelection({ kind: "error", message: "Choose one JPG or PNG image." });
      return;
    }

    const error = validateAvatarFile(file);
    if (error) {
      setSelection({ kind: "error", message: error });
      return;
    }

    setSelection({ kind: "loading" });
    try {
      const avatar = await readAvatar(file);
      if (id !== request.current) return;
      setSelection({ kind: "ready", avatar });
      setStatus(`Avatar selected: ${file.name}.`);
    } catch {
      if (id !== request.current) return;
      setSelection({ kind: "error", message: "This image could not be opened. Choose another JPG or PNG." });
    }
  }

  function remove() {
    request.current += 1;
    setSelection({ kind: "empty" });
    setStatus("Avatar removed.");
  }

  return {
    avatar: selection.kind === "ready" ? selection.avatar : null,
    loading: selection.kind === "loading",
    error: selection.kind === "error" ? selection.message : undefined,
    status,
    select,
    remove,
  };
}
