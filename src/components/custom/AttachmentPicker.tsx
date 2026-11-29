import { useEffect, useMemo, useRef, useState } from "react";
import { FileText, ImageIcon, Paperclip, UploadCloud, X } from "lucide-react";
import { ATTACHMENT_LIMITS, formatBytes, validateAttachment } from "@/api/attachment.api";

interface AttachmentPickerProps {
  files: File[];
  onChange: (files: File[]) => void;
  /** Max files that can still be added (defaults to the per-upload limit). */
  maxFiles?: number;
  disabled?: boolean;
}

/**
 * File picker for ticket attachments: click to browse, drag & drop, or paste a
 * screenshot from the clipboard (Ctrl+V / PrtSc). Shows previews for images.
 */
export function AttachmentPicker({ files, onChange, maxFiles = ATTACHMENT_LIMITS.maxFilesPerUpload, disabled = false }: AttachmentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState("");

  const previews = useMemo(
    () => files.map((f) => (f.type.startsWith("image/") ? URL.createObjectURL(f) : null)),
    [files]
  );
  useEffect(() => () => previews.forEach((url) => url && URL.revokeObjectURL(url)), [previews]);

  const addFiles = (incoming: File[]) => {
    setError("");
    const accepted: File[] = [];
    for (const file of incoming) {
      const problem = validateAttachment(file);
      if (problem) {
        setError(problem);
        continue;
      }
      if (files.some((f) => f.name === file.name && f.size === file.size)) continue;
      accepted.push(file);
    }
    const room = maxFiles - files.length;
    if (accepted.length > room) setError(`You can attach up to ${maxFiles} files.`);
    if (room > 0 && accepted.length) onChange([...files, ...accepted.slice(0, room)]);
  };

  const onPaste = (e: React.ClipboardEvent) => {
    const pasted = [...e.clipboardData.items]
      .filter((item) => item.kind === "file")
      .map((item) => item.getAsFile())
      .filter((f): f is File => !!f)
      .map((f) => (f.name && f.name !== "image.png" ? f : new File([f], `screenshot-${Date.now()}.png`, { type: f.type })));
    if (pasted.length) {
      e.preventDefault();
      addFiles(pasted);
    }
  };

  const full = files.length >= maxFiles;

  return (
    <div className="space-y-3" onPaste={onPaste}>
      <div
        role="button"
        tabIndex={0}
        aria-disabled={disabled || full}
        onClick={() => !disabled && !full && inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !disabled && !full && inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled && !full) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (!disabled && !full) addFiles([...e.dataTransfer.files]);
        }}
        className={`flex items-center gap-3 p-4 border-2 border-dashed rounded transition-colors outline-none focus-visible:border-ntc-600 ${
          disabled || full
            ? "border-slate-200 bg-slate-50 cursor-not-allowed opacity-70"
            : dragging
              ? "border-ntc-600 bg-ntc-50 cursor-copy"
              : "border-slate-300 bg-white hover:border-ntc-400 hover:bg-ntc-50/50 cursor-pointer"
        }`}
      >
        <UploadCloud className="w-6 h-6 text-ntc-600 shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-700">
            {full ? `Maximum of ${maxFiles} files attached` : "Attach screenshots or files"}
          </p>
          <p className="text-xs text-slate-500">
            Click to browse, drag &amp; drop, or paste a screenshot (Ctrl+V). PNG, JPG, GIF, WebP, PDF or TXT, up to 10 MB each.
          </p>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ATTACHMENT_LIMITS.accept}
          className="hidden"
          onChange={(e) => {
            addFiles([...(e.target.files ?? [])]);
            e.target.value = "";
          }}
        />
      </div>

      {error && <p className="text-xs text-ntc-red font-medium">{error}</p>}

      {files.length > 0 && (
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {files.map((file, i) => (
            <li key={`${file.name}-${file.size}`} className="flex items-center gap-3 p-2 bg-white border border-line rounded">
              {previews[i] ? (
                <img src={previews[i]!} alt={file.name} className="w-12 h-12 object-cover rounded-sm border border-line shrink-0" />
              ) : (
                <span className="w-12 h-12 flex items-center justify-center bg-slate-50 border border-line rounded-sm shrink-0">
                  {file.type === "application/pdf" || file.type.startsWith("text/") ? (
                    <FileText className="w-5 h-5 text-ntc-600" />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-ntc-600" />
                  )}
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-medium text-slate-800 truncate">{file.name}</span>
                <span className="block text-[11px] text-slate-500">{formatBytes(file.size)}</span>
              </span>
              <button
                type="button"
                onClick={() => onChange(files.filter((_, j) => j !== i))}
                disabled={disabled}
                aria-label={`Remove ${file.name}`}
                className="h-7 w-7 flex items-center justify-center rounded text-slate-400 hover:text-ntc-red hover:bg-red-50 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <p className="text-[11px] text-slate-500 flex items-center gap-1">
          <Paperclip className="w-3 h-3" /> {files.length} of {maxFiles} file(s) selected
        </p>
      )}
    </div>
  );
}

export default AttachmentPicker;
