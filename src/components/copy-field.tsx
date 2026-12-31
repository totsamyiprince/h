"use client";

import { useState } from "react";

export function CopyField({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-wrap items-end gap-2">
      <label className="min-w-0 flex-1 basis-60 text-sm">
        {label}
        <input readOnly value={value} onFocus={(event) => event.target.select()} className="input mt-1" />
      </label>
      <button
        type="button"
        className="btn"
        onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => setCopied(false))}
      >
        {copied ? "Скопировано" : "Скопировать"}
      </button>
    </div>
  );
}
