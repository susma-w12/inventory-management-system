"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";

interface ApplicationResponseFormProps {
  infoRequestedMessage: string;
}

export function ApplicationResponseForm({
  infoRequestedMessage,
}: ApplicationResponseFormProps) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []);
    if (selected.length === 0) return;
    setFiles((prev) => [...prev, ...selected].slice(0, 3));
    e.target.value = "";
  };

  const removeFile = (idx: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (message.trim().length < 5) {
      setError("Please enter a response of at least 5 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("message", message.trim());
      for (const file of files) {
        formData.append("files", file);
      }

      const res = await fetch("/api/auth/application-response", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setError(data?.error || "Failed to submit response.");
        return;
      }

      setSuccess(true);
      setMessage("");
      setFiles([]);
      router.refresh();
    } catch {
      setError("Network error while submitting response.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 space-y-3"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-amber-800">
          Platform Admin Request
        </p>
        <p className="mt-1 text-xs text-amber-950 whitespace-pre-wrap leading-relaxed">
          {infoRequestedMessage}
        </p>
      </div>

      {success && (
        <div className="p-2.5 rounded-lg bg-[#EAF8E5] border border-[#45C70A]/30 text-xs text-[#162B4C] font-medium">
          Response submitted. Your application is back in the review queue.
        </div>
      )}

      {error && (
        <div className="p-2.5 rounded-lg bg-[#FEECE8] border border-[#F42902]/30 text-xs text-[#991B1B]">
          {error}
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-[#162B4C]">
          Your Response <span className="text-[#F42902]">*</span>
        </label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Provide the requested clarification or details..."
          disabled={isSubmitting}
          className="w-full rounded-lg border border-[#E2E5EF] bg-white px-3 py-2 text-xs text-[#162B4C] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#22A2EA]/30 focus:border-[#22A2EA]"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-semibold text-[#64748B]">
            Supporting Documents (Optional, PDF/JPG/PNG, max 3 files, 5MB each)
          </label>
          <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#22A2EA] hover:underline cursor-pointer">
            <Paperclip className="w-3 h-3" />
            Attach file
            <input
              type="file"
              accept=".pdf,image/png,image/jpeg"
              multiple
              onChange={handleFileChange}
              disabled={isSubmitting || files.length >= 3}
              className="hidden"
            />
          </label>
        </div>

        {files.length > 0 && (
          <div className="space-y-1">
            {files.map((file, idx) => (
              <div
                key={`${file.name}-${idx}`}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-md bg-white border border-[#E2E5EF] text-[11px] text-[#162B4C]"
              >
                <span className="truncate pr-2">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="text-[#64748B] hover:text-[#F42902]"
                  title="Remove file"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <Button
        type="submit"
        disabled={isSubmitting}
        className="w-full h-9 text-xs bg-[#162B4C] hover:bg-[#1E3A63] text-white font-semibold"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
            Submitting Response...
          </>
        ) : (
          <>
            <Send className="w-3.5 h-3.5 mr-1.5" />
            Submit Response for Review
          </>
        )}
      </Button>
    </form>
  );
}
