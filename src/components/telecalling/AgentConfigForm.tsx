import { Loader2, Save } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";
import { Field, SelectField } from "@/components/common/Fields";
import { Section } from "@/components/common/Section";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useUpdateAgentConfig } from "@/hooks/useWorkspace";
import type { AgentConfig, AgentLanguage, AgentPersonality } from "@/types/agent";
import { requiredText, validate } from "@/utils/validation";

const PERSONALITIES: { value: AgentPersonality; label: string }[] = [
  { value: "professional", label: "Professional" },
  { value: "friendly", label: "Friendly" },
  { value: "conversational", label: "Conversational" },
  { value: "formal", label: "Formal" },
];
const LANGUAGES: { value: AgentLanguage; label: string }[] = [
  { value: "english", label: "English" },
  { value: "hindi", label: "Hindi" },
  { value: "telugu", label: "Telugu" },
  { value: "tamil", label: "Tamil" },
  { value: "kannada", label: "Kannada" },
];

type TextKey = {
  [K in keyof AgentConfig]: AgentConfig[K] extends string ? K : never;
}[keyof AgentConfig];

const CONVERSATION: [TextKey, string][] = [
  ["greetingMessage", "Greeting Message"],
  ["qualificationQuestions", "Qualification Questions"],
  ["budgetQuestions", "Budget Questions"],
  ["locationQuestions", "Location Questions"],
  ["timelineQuestions", "Buying Timeline Questions"],
  ["propertyPreferenceQuestions", "Property Preference Questions"],
];
const KNOWLEDGE: [TextKey, string][] = [
  ["propertyInformation", "Property Information"],
  ["pricing", "Pricing"],
  ["amenities", "Amenities"],
  ["faqs", "FAQs"],
  ["bookingProcess", "Booking Process"],
];
const BEHAVIOUR: [TextKey, string][] = [
  ["followUpBehaviour", "Follow-up Behaviour"],
  ["escalationInstructions", "Escalation Instructions"],
  ["humanHandoffRules", "Human Handoff Rules"],
];

const schema = z.object({
  agentName: requiredText("Agent name", 60),
  businessName: requiredText("Business name"),
  agentRole: requiredText("Agent role", 200),
  greetingMessage: requiredText("Greeting message", 600),
  languages: z.array(z.string()).min(1, "Choose at least one language"),
  maxCallDurationMin: z.number().int().min(1, "Between 1 and 30 minutes").max(30, "Between 1 and 30 minutes"),
});

export function AgentConfigForm({ config }: { config: AgentConfig }) {
  const [form, setForm] = useState(config);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const save = useUpdateAgentConfig();
  useEffect(() => setForm(config), [config]);
  const dirty = JSON.stringify(form) !== JSON.stringify(config);
  const text = (key: TextKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value.slice(0, 2000) }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const result = validate(schema, form);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    save.mutate(form);
  };

  const areas = (items: [TextKey, string][]) =>
    items.map(([key, label]) => (
      <Field key={key} label={label} error={errors[key]}>
        {(p) => <Textarea {...p} rows={3} value={form[key]} onChange={text(key)} />}
      </Field>
    ));

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <Section title="General">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Agent Name" error={errors["agentName"]} required>{(p) => <Input {...p} value={form.agentName} onChange={text("agentName")} />}</Field>
            <Field label="Business Name" error={errors["businessName"]} required>{(p) => <Input {...p} value={form.businessName} onChange={text("businessName")} />}</Field>
            <Field label="Agent Role" error={errors["agentRole"]} required className="sm:col-span-2">{(p) => <Input {...p} value={form.agentRole} onChange={text("agentRole")} />}</Field>
            <Field label="Business Description" className="sm:col-span-2">{(p) => <Textarea {...p} rows={3} value={form.businessDescription} onChange={text("businessDescription")} />}</Field>
          </div>
        </Section>

        <div className="space-y-5">
          <Section title="Personality">
            <SelectField aria-label="Personality" value={form.personality} onChange={(v) => setForm((f) => ({ ...f, personality: v }))} options={PERSONALITIES} />
          </Section>
          <Section title="Language">
            <fieldset>
              <legend className="sr-only">Languages the agent speaks</legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {LANGUAGES.map((lang) => (
                  <div key={lang.value} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                    <Checkbox
                      id={`lang-${lang.value}`}
                      checked={form.languages.includes(lang.value)}
                      onCheckedChange={(v) => setForm((f) => ({ ...f, languages: v === true ? [...f.languages, lang.value] : f.languages.filter((x) => x !== lang.value) }))}
                    />
                    <Label htmlFor={`lang-${lang.value}`} className="font-normal">{lang.label}</Label>
                  </div>
                ))}
              </div>
              {errors["languages"] && <p className="mt-1.5 text-xs text-danger">{errors["languages"]}</p>}
            </fieldset>
          </Section>
        </div>

        <Section title="Conversation"><div className="space-y-4">{areas(CONVERSATION)}</div></Section>
        <Section title="Business Knowledge" description="The agent should only state what is verified here and in the Knowledge Base."><div className="space-y-4">{areas(KNOWLEDGE)}</div></Section>

        <Section title="Call Behaviour" className="xl:col-span-2">
          <div className="grid gap-4 lg:grid-cols-2">
            <Field label="Maximum Call Duration (minutes)" error={errors["maxCallDurationMin"]}>
              {(p) => <Input {...p} type="number" min={1} max={30} value={form.maxCallDurationMin} onChange={(e) => setForm((f) => ({ ...f, maxCallDurationMin: Number(e.target.value) }))} />}
            </Field>
            {areas(BEHAVIOUR)}
          </div>
        </Section>
      </div>
      <div className="sticky bottom-3 flex items-center justify-end gap-3 rounded-xl border bg-card p-3 shadow-pop">
        <span className="mr-auto text-sm text-muted-foreground">{dirty ? "You have unsaved changes." : "All changes saved."}</span>
        <Button type="button" variant="outline" disabled={!dirty || save.isPending} onClick={() => { setForm(config); setErrors({}); }}>Discard</Button>
        <Button type="submit" disabled={!dirty || save.isPending}>{save.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save configuration</Button>
      </div>
    </form>
  );
}
