"use client";
import { useState } from "react";
import toast from "react-hot-toast";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import type { MessageTemplate } from "@/types";

const VARS = ["{{Name}}", "{{EventName}}", "{{Date}}"];

interface Props {
  initial?:  Partial<MessageTemplate>;
  onSaved?:  (t: MessageTemplate) => void;
  onCancel?: () => void;
}

export default function MessageTemplateForm({ initial, onSaved, onCancel }: Props) {
  const [name,   setName]   = useState(initial?.name ?? "");
  const [body,   setBody]   = useState(initial?.body ?? "");
  const [saving, setSaving] = useState(false);
  const isEdit = !!initial?.id;

  const preview = body
    .replace(/\{\{Name\}\}/g, "Alice Smith")
    .replace(/\{\{EventName\}\}/g, "The Grand Wedding")
    .replace(/\{\{Date\}\}/g, "12 April 2026");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !body.trim()) { toast.error("Name and body are required"); return; }
    setSaving(true);
    try {
      const url    = isEdit ? `/api/messages/templates/${initial!.id}` : "/api/messages/templates";
      const method = isEdit ? "PUT" : "POST";
      const res    = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ name, body }),
      });
      const data: MessageTemplate = await res.json();
      if (!res.ok) throw new Error((data as { error?: string }).error);
      toast.success(isEdit ? "Template updated" : "Template created");
      onSaved?.(data);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input
        label="Template Name"
        placeholder="e.g. Wedding Invitation SMS"
        value={name}
        onChange={e => setName(e.target.value)}
        required
      />

      <div className="space-y-1.5">
        <label className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          Message Body
        </label>
        <div className="flex flex-wrap gap-1.5 mb-2">
          {VARS.map(v => (
            <button
              key={v}
              type="button"
              onClick={() => setBody(b => b + v)}
              className="text-xs bg-primary-50 text-primary-600 rounded-full px-2.5 py-1 font-medium hover:bg-primary-100 transition-colors"
            >
              + {v}
            </button>
          ))}
        </div>
        <textarea
          value={body}
          onChange={e => setBody(e.target.value)}
          placeholder={"Hello {{Name}}, you're invited to {{EventName}} on {{Date}}. See you there!"}
          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-primary-500/30 focus:border-primary-400 min-h-[110px] resize-none hover:border-slate-300 transition-all"
          required
        />
      </div>

      {body && (
        <div className="rounded-xl bg-slate-50 border border-slate-100 p-4">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Preview</p>
          <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{preview}</p>
        </div>
      )}

      <div className="flex gap-2 justify-end pt-1">
        {onCancel && <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>}
        <Button type="submit" size="sm" loading={saving}>
          {isEdit ? "Update" : "Create"} Template
        </Button>
      </div>
    </form>
  );
}
