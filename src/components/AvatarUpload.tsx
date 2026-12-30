import { useRef, useState, type DragEvent } from "react";
import { AVATAR_ACCEPT, type Avatar } from "../features/ticket/model";
import FieldMessage from "./FieldMessage";

type Props = {
  avatar: Avatar | null;
  loading: boolean;
  error?: string;
  fileError?: string;
  status: string;
  onSelect: (files: File[]) => void;
  onRemove: () => void;
};

export default function AvatarUpload({ avatar, loading, error, fileError, status, onSelect, onRemove }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [dragging, setDragging] = useState(false);
  const base = import.meta.env.BASE_URL;

  function drop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    dragDepth.current = 0;
    setDragging(false);
    if (input.current) {
      // Keep the one native input in sync with drag-and-drop, too.
      input.current.files = event.dataTransfer.files;
    }
    onSelect(Array.from(event.dataTransfer.files));
  }

  function remove() {
    if (input.current) {
      input.current.value = "";
      input.current.focus();
    }
    onRemove();
  }

  return (
    <div className="form-field avatar-field">
      <label htmlFor="avatar" id="avatar-label">Upload Avatar</label>
      <div
        className={`upload-area${dragging ? " is-dragging" : ""}${error ? " is-invalid" : ""}${avatar ? " has-avatar" : ""}`}
        onDragOver={(event) => event.preventDefault()}
        onDragEnter={(event) => {
          event.preventDefault();
          dragDepth.current += 1;
          setDragging(true);
        }}
        onDragLeave={(event) => {
          event.preventDefault();
          dragDepth.current = Math.max(0, dragDepth.current - 1);
          if (dragDepth.current === 0) setDragging(false);
        }}
        onDrop={drop}
      >
        {avatar && <img className="avatar-preview" src={avatar.src} alt="Selected avatar preview" />}
        <div className="upload-actions">
          <input
            ref={input}
            className="sr-only"
            id="avatar"
            name="avatar"
            type="file"
            accept={AVATAR_ACCEPT}
            required
            aria-labelledby="avatar-label avatar-action"
            aria-describedby={`avatar-help${error ? " avatar-error" : ""}`}
            aria-invalid={Boolean(error)}
            onChange={(event) => {
              const files = Array.from(event.currentTarget.files ?? []);
              if (files.length) onSelect(files);
            }}
          />
          <label htmlFor="avatar" className={avatar ? "change-image" : "upload-trigger"} id="avatar-action">
            {avatar ? "Change Image" : (
              <>
                <span className="upload-icon"><img src={`${base}images/icon-upload.svg`} alt="" width="30" height="30" /></span>
                <span>{loading ? "Loading image…" : "Drag and drop or click to upload"}</span>
              </>
            )}
          </label>
          {avatar && <button type="button" className="remove-image" onClick={remove}>Remove Image</button>}
        </div>
      </div>
      <FieldMessage id="avatar-help">Upload your photo (JPG or PNG, max size: 500 KB).</FieldMessage>
      {error && <FieldMessage id="avatar-error" error>{error}</FieldMessage>}
      <p className="sr-only" role="alert">{fileError ?? ""}</p>
      <p className="sr-only" role="status">{loading ? "Loading image." : status}</p>
    </div>
  );
}
