"use client";

import { Loader2, RotateCcw, Save } from "lucide-react";

interface UnsavedChangesBarProps {
  visible: boolean;
  isSaving: boolean;
  onDiscard: () => void;
  onSave?: () => void;
  formId?: string;
}

export function UnsavedChangesBar({
  visible,
  isSaving,
  onDiscard,
  onSave,
  formId,
}: UnsavedChangesBarProps) {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Unsaved changes"
      className="sticky bottom-4 z-30 mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 backdrop-blur-sm px-5 py-3.5 shadow-lg"
    >
      <div className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" />
        <p className="text-xs font-medium text-slate-800">
          You have unsaved changes in this section.
        </p>
      </div>

      <div className="flex items-center gap-2.5 self-end sm:self-auto">
        <button
          type="button"
          onClick={onDiscard}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Discard
        </button>

        <button
          type={formId ? "submit" : "button"}
          form={formId}
          onClick={formId ? undefined : onSave}
          disabled={isSaving}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#162B4C] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#0F1D33] shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-[#162B4C]/30 focus:ring-offset-1 disabled:opacity-60"
        >
          {isSaving ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="h-4 w-4" />
              Save Changes
            </>
          )}
        </button>
      </div>
    </div>
  );
}
