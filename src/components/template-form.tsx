"use client";

import { useActionState, useState, useTransition } from "react";
import { createTemplate, updateTemplate, type TemplateFormState } from "@/app/actions/cards";
import { CardPreview } from "@/components/card-preview";
import type { CardTemplate } from "@/lib/types";

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900";
const labelClass = "flex flex-col gap-1 text-sm font-medium text-slate-700";

const COLOR_FIELDS = [
  { name: "background_color", label: "Background" },
  { name: "foreground_color", label: "Text" },
  { name: "label_color", label: "Labels" },
] as const;

export function TemplateForm({ template }: { template?: CardTemplate }) {
  const isEditing = Boolean(template);
  const action = template ? updateTemplate.bind(null, template.id) : createTemplate;
  const [state, formAction, actionPending] = useActionState<TemplateFormState, FormData>(
    action,
    {},
  );
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;

  const [values, setValues] = useState({
    name: template?.name ?? "",
    business_name: template?.business_name ?? "",
    description: template?.description ?? "",
    reward_description: template?.reward_description ?? "",
    stamps_required: String(template?.stamps_required ?? 10),
    background_color: template?.background_color ?? "#1e293b",
    foreground_color: template?.foreground_color ?? "#ffffff",
    label_color: template?.label_color ?? "#94a3b8",
  });
  const [isActive, setIsActive] = useState(template?.is_active ?? true);

  const bind = (name: keyof typeof values) => ({
    name,
    value: values[name],
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setValues((current) => ({ ...current, [name]: event.target.value })),
  });

  // Prevent React 19's automatic form.reset() from reverting the controlled Active checkbox after saving.
  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(() => {
      formAction(formData);
    });
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_auto]">
      <form action={formAction} onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label className={labelClass}>
          Business name
          <input {...bind("business_name")} required maxLength={40} className={inputClass} />
        </label>
        <label className={labelClass}>
          Card name
          <input {...bind("name")} required maxLength={60} className={inputClass} />
        </label>
        <label className={labelClass}>
          Description (optional)
          <textarea {...bind("description")} rows={2} maxLength={300} className={inputClass} />
        </label>
        <label className={labelClass}>
          Reward
          <input
            {...bind("reward_description")}
            required
            maxLength={80}
            placeholder="Free coffee"
            className={inputClass}
          />
        </label>
        <label className={labelClass}>
          Stamps required for the reward
          <input
            {...bind("stamps_required")}
            type="number"
            min={1}
            max={50}
            required
            className={inputClass}
          />
        </label>
        <div className="grid grid-cols-3 gap-4">
          {COLOR_FIELDS.map(({ name, label }) => (
            <label key={name} className={labelClass}>
              {label}
              <input
                {...bind(name)}
                type="color"
                className="h-10 w-full cursor-pointer rounded-lg border border-slate-300"
              />
            </label>
          ))}
        </div>
        {isEditing && (
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              name="is_active"
              checked={isActive}
              onChange={(event) => setIsActive(event.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-slate-900"
            />
            <span>Active (new customers can claim this card via link, QR code, or dashboard)</span>
          </label>
        )}
        {state.error && (
          <p role="alert" className="text-sm text-red-600">
            {state.error}
          </p>
        )}
        {state.success && (
          <p role="status" className="text-sm text-emerald-700">
            {state.success}
          </p>
        )}
        <button
          disabled={pending}
          className="self-start rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
        >
          {pending
            ? isEditing
              ? "Saving…"
              : "Creating…"
            : isEditing
              ? "Save changes"
              : "Create card"}
        </button>
      </form>
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-slate-700">Preview</p>
        <div className="w-80">
          <CardPreview
            businessName={values.business_name}
            name={values.name}
            rewardDescription={values.reward_description}
            stampsRequired={Number(values.stamps_required)}
            backgroundColor={values.background_color}
            foregroundColor={values.foreground_color}
            labelColor={values.label_color}
          />
        </div>
      </div>
    </div>
  );
}
