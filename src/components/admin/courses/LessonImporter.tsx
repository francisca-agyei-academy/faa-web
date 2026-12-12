"use client";

import { useState } from "react";
import { toast } from "sonner";
import { LessonMarkdown } from "@/components/client/LessonMarkdown";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Card, PageHeader } from "@/components/ui/Card";
import { Document } from "@/components/ui/Icons";
import { Spinner } from "@/components/ui/Spinner";
import { api, ApiError } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Select } from "../ui";

interface DraftLesson {
  title: string;
  body: string;
}

interface Preview {
  source: "docx" | "pdf";
  words: number;
  options: { key: string; label: string; lessons: DraftLesson[] }[];
  suggested: string | null;
  warnings: string[];
}

const wordCount = (text: string) => text.split(/\s+/).filter(Boolean).length;

/**
 * Upload a Word or PDF file, review the lessons it splits into (choose where to split, rename,
 * merge, remove, read each one), then save them to the module in one go.
 */
export function LessonImporter({
  moduleId,
  existingCount,
  onDone,
}: {
  moduleId: string;
  existingCount: number;
  onDone: (imported: boolean) => void;
}) {
  const [fileName, setFileName] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [splitKey, setSplitKey] = useState<string | null>(null);
  const [lessons, setLessons] = useState<DraftLesson[]>([]);
  const [open, setOpen] = useState<number | null>(null);
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [saving, setSaving] = useState(false);

  async function upload(file: File) {
    setFileName(file.name);
    setReading(true);
    setError(null);
    setPreview(null);
    try {
      const form = new FormData();
      form.append("file", file);
      const result = await api<Preview>(`/admin/modules/${moduleId}/lessons/import/preview`, { method: "POST", body: form });
      setPreview(result);
      chooseSplit(result, result.suggested);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't read this file. Please try again.");
    } finally {
      setReading(false);
    }
  }

  function chooseSplit(p: Preview, key: string | null) {
    const option = p.options.find((o) => o.key === key) ?? p.options[0];
    setSplitKey(option?.key ?? null);
    setLessons(option ? option.lessons.map((l) => ({ ...l })) : []);
    setOpen(null);
  }

  const update = (i: number, patch: Partial<DraftLesson>) =>
    setLessons((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  /** Folds a lesson into the one before it, keeping its title as a subheading. */
  function mergeIntoPrevious(i: number) {
    setLessons((ls) => {
      const prev = ls[i - 1]!;
      const cur = ls[i]!;
      const merged = { ...prev, body: `${prev.body.trimEnd()}\n\n## ${cur.title}\n\n${cur.body.trim()}\n` };
      return [...ls.slice(0, i - 1), merged, ...ls.slice(i + 1)];
    });
    setOpen(null);
  }

  async function save() {
    if (!lessons.length) return;
    if (lessons.some((l) => l.title.trim().length < 2)) {
      toast.error("Every lesson needs a title.");
      return;
    }
    if (
      mode === "replace" &&
      existingCount > 0 &&
      !window.confirm(`Replace the ${existingCount} existing lessons? Students' progress in them will be cleared.`)
    ) {
      return;
    }
    setSaving(true);
    try {
      const { imported } = await api<{ imported: number }>(`/admin/modules/${moduleId}/lessons/import`, {
        method: "POST",
        body: { mode, lessons: lessons.map((l) => ({ title: l.title.trim(), body: l.body })) },
      });
      toast.success(`${imported} lessons imported.`);
      onDone(true);
    } catch (err) {
      setSaving(false);
      toast.error(err instanceof ApiError ? err.message : "Couldn't import the lessons. Please try again.");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <button type="button" onClick={() => onDone(false)} className="self-start text-sm text-muted hover:text-ink">
        ← All lessons
      </button>
      <PageHeader
        title="Import lessons from a file"
        description="Upload a Word (.docx) or PDF file. It's split into lessons at its section headings; review them before anything is saved."
      />

      <Card>
        <label
          className={cn(
            "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed border-line px-6 py-10 text-center transition-colors hover:border-brand hover:bg-canvas",
            reading && "pointer-events-none opacity-60",
          )}
        >
          <Document className="size-8 text-brand" />
          <span className="font-medium text-ink">{fileName ?? "Choose a Word or PDF file"}</span>
          <span className="text-sm text-muted">
            {fileName ? "Choose a different file" : "Word (.docx) works best: headings, lists, links and tables carry over. Up to 15 MB."}
          </span>
          <input
            type="file"
            accept=".docx,.pdf,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {reading && (
          <p className="mt-4 flex items-center justify-center gap-2 text-sm text-muted">
            <Spinner className="size-4" /> Reading your file…
          </p>
        )}
        {error && (
          <Alert tone="error" className="mt-4">
            {error}
          </Alert>
        )}
      </Card>

      {preview && (
        <>
          {preview.warnings.map((w) => (
            <Alert key={w} tone="warning">
              {w}
            </Alert>
          ))}

          <Card className="flex flex-col gap-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="font-semibold text-ink">
                  {lessons.length} lessons from {preview.words.toLocaleString()} words
                </p>
                <p className="mt-0.5 text-sm text-muted">
                  Rename, merge or remove lessons below. Headings below the split level stay inside each lesson as subheadings.
                </p>
              </div>
              {preview.options.length > 1 && (
                <div className="w-full sm:w-80">
                  <Select
                    label="Split the file at"
                    value={splitKey ?? ""}
                    onChange={(e) => chooseSplit(preview, e.target.value)}
                  >
                    {preview.options.map((o) => (
                      <option key={o.key} value={o.key}>
                        {o.label}
                        {o.key === preview.suggested ? " (suggested)" : ""}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>

            <ol className="divide-y divide-line rounded-xl border border-line">
              {lessons.map((lesson, i) => (
                <li key={`${splitKey}-${i}`} className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-soft text-sm font-semibold text-brand">
                      {i + 1}
                    </span>
                    <input
                      aria-label={`Lesson ${i + 1} title`}
                      value={lesson.title}
                      onChange={(e) => update(i, { title: e.target.value })}
                      className="h-9 min-w-48 flex-1 rounded-lg border border-line bg-surface px-3 text-sm font-medium text-ink outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                    />
                    <span className="text-xs text-subtle">{wordCount(lesson.body).toLocaleString()} words</span>
                    <div className="flex items-center gap-1">
                      <Button variant="ghost" size="sm" onClick={() => setOpen(open === i ? null : i)}>
                        {open === i ? "Hide" : "Read"}
                      </Button>
                      <Button variant="ghost" size="sm" disabled={i === 0} onClick={() => mergeIntoPrevious(i)}>
                        Merge into previous
                      </Button>
                      <Button
                        variant="ghost-danger"
                        size="sm"
                        onClick={() => setLessons((ls) => ls.filter((_, j) => j !== i))}
                        aria-label={`Remove ${lesson.title}`}
                      >
                        Remove
                      </Button>
                    </div>
                  </div>
                  {open === i && (
                    <div className="mt-3 max-h-[60vh] overflow-y-auto rounded-xl bg-canvas px-5 py-4">
                      {lesson.body.trim() ? (
                        <LessonMarkdown>{lesson.body}</LessonMarkdown>
                      ) : (
                        <p className="text-sm text-subtle">This lesson has no text yet.</p>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ol>

            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium text-ink">Save as</legend>
              <label className="flex items-start gap-2 text-sm">
                <input type="radio" name="mode" checked={mode === "append"} onChange={() => setMode("append")} className="mt-1" />
                <span>
                  {existingCount ? `Add after the ${existingCount} existing lessons` : "New lessons for this module"}
                </span>
              </label>
              {existingCount > 0 && (
                <label className="flex items-start gap-2 text-sm">
                  <input type="radio" name="mode" checked={mode === "replace"} onChange={() => setMode("replace")} className="mt-1" />
                  <span>
                    Replace the {existingCount} existing lessons{" "}
                    <span className="text-danger">(students&apos; progress in them is cleared)</span>
                  </span>
                </label>
              )}
            </fieldset>
          </Card>

          <div className="sticky bottom-0 -mx-1 flex justify-end gap-2 border-t border-line bg-canvas/95 px-1 py-4 backdrop-blur">
            <Button variant="secondary" onClick={() => onDone(false)}>
              Cancel
            </Button>
            <Button onClick={save} loading={saving} disabled={!lessons.length}>
              Import {lessons.length} lessons
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
