"use client";
import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import MessageTemplateForm from "@/components/messages/MessageTemplateForm";
import Spinner from "@/components/ui/Spinner";
import type { MessageTemplate } from "@/types";

export default function MessagesPage() {
  const [templates,  setTemplates]  = useState<MessageTemplate[]>([]);
  const [loading,    setLoading]    = useState(true);
  const [newOpen,    setNewOpen]    = useState(false);
  const [editTarget, setEditTarget] = useState<MessageTemplate | null>(null);

  const load = () =>
    fetch("/api/messages/templates")
      .then(r => r.json())
      .then(setTemplates)
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  async function handleDelete(id: string) {
    if (!confirm("Delete this template?")) return;
    await fetch(`/api/messages/templates/${id}`, { method: "DELETE" });
    toast.success("Template deleted");
    load();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Message Templates</h1>
          <p className="text-sm text-slate-400 mt-0.5">Reusable SMS &amp; WhatsApp templates</p>
        </div>
        <Button size="sm" onClick={() => setNewOpen(true)}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          New Template
        </Button>
      </div>

      {loading && <div className="flex justify-center py-16"><Spinner size={6} /></div>}

      {!loading && templates.length === 0 && (
        <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-slate-200">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center mx-auto mb-3">
            <svg className="w-5 h-5 text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
          </div>
          <p className="text-sm font-medium text-slate-700">No templates yet</p>
          <p className="text-xs text-slate-400 mt-1 mb-4">Create templates with dynamic fields like {"{{"+"Name{{"+"}"}</p>
          <Button size="sm" onClick={() => setNewOpen(true)}>Create Template</Button>
        </div>
      )}

      <div className="space-y-2">
        {templates.map(t => (
          <div key={t.id} className="bg-white rounded-2xl border border-slate-100 shadow-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-6 h-6 rounded-lg bg-primary-50 flex items-center justify-center">
                    <svg className="w-3 h-3 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                        d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                    </svg>
                  </div>
                  <p className="font-semibold text-slate-900 text-sm">{t.name}</p>
                </div>
                <p className="text-sm text-slate-500 whitespace-pre-wrap break-words leading-relaxed">
                  {t.body}
                </p>
                {/* Show variable chips */}
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {["{{Name}}", "{{EventName}}", "{{Date}}"].filter(v => t.body.includes(v)).map(v => (
                    <span key={v} className="text-xs bg-primary-50 text-primary-600 rounded-full px-2 py-0.5 font-medium">
                      {v}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <Button size="sm" variant="secondary" onClick={() => setEditTarget(t)}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={() => handleDelete(t.id)}>
                  <svg className="w-3.5 h-3.5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                      d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </Button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal open={newOpen} onClose={() => setNewOpen(false)} title="New Message Template" size="lg">
        <MessageTemplateForm onSaved={() => { setNewOpen(false); load(); }} onCancel={() => setNewOpen(false)} />
      </Modal>

      <Modal open={!!editTarget} onClose={() => setEditTarget(null)} title="Edit Template" size="lg">
        {editTarget && (
          <MessageTemplateForm
            initial={editTarget}
            onSaved={() => { setEditTarget(null); load(); }}
            onCancel={() => setEditTarget(null)}
          />
        )}
      </Modal>
    </div>
  );
}
