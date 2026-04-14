"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import Input from "@/components/ui/Input";
import Button from "@/components/ui/Button";
import { fetchJson } from "@/lib/fetchJson";
import type { Event } from "@/types";

export default function EventForm({ initial }: { initial?: Partial<Event> }) {
  const router = useRouter();
  const [form, setForm] = useState({
    name:      initial?.name      ?? "",
    date:      initial?.date?.slice(0, 10) ?? "",
    organizer: initial?.organizer ?? "",
  });
  const [saving, setSaving] = useState(false);
  const isEdit = !!initial?.id;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const url    = isEdit ? `/api/events/${initial!.id}` : "/api/events";
    const method = isEdit ? "PUT" : "POST";
    const res    = await fetchJson<Event>(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(form),
    });
    setSaving(false);
    if (!res.ok) { toast.error(res.error); return; }
    toast.success(isEdit ? "Event updated" : "Event created");
    router.push(`/events/${res.data.id}`);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <Input label="Event Name" placeholder="e.g. The Grand Wedding"
        value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
      <Input label="Event Date" type="date"
        value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} required />
      <Input label="Organizer Name" placeholder="e.g. Jane Smith"
        value={form.organizer} onChange={e => setForm({ ...form, organizer: e.target.value })} required />
      <div className="pt-2">
        <Button type="submit" loading={saving}>{isEdit ? "Save Changes" : "Create Event"}</Button>
      </div>
    </form>
  );
}
