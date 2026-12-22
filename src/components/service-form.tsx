import { saveService } from "@/app/actions/admin";
import { ActionForm, Checkbox, Field, SubmitButton } from "@/components/form";

type Values = {
  id: string; type: "individual" | "group"; category: "counselling" | "assessment"; title: string; description: string;
  pricePaise: number; durationMinutes: number; capacity: number; isActive: boolean; meetingDetails: string;
};

/** Edits `service`, or creates one of `newType`. Only the fields that type needs are shown. */
export function ServiceForm({ service, newType = "individual" }: { service?: Values; newType?: Values["type"] }) {
  const group = (service?.type ?? newType) === "group";
  return (
    <ActionForm action={saveService}>
      {service && <input type="hidden" name="id" value={service.id} />}
      <input type="hidden" name="type" value={service?.type ?? newType} />
      <Field name="category" label="Service" as="select" defaultValue={service?.category ?? "counselling"} hint="Assessments are listed and priced separately from counselling.">
        <option value="counselling">Career counselling</option>
        <option value="assessment">Aptitude and psychometric assessment</option>
      </Field>
      <Field name="title" label="Title" defaultValue={service?.title} maxLength={160} required />
      <Field name="description" label="Description" as="textarea" defaultValue={service?.description} maxLength={5000} required />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field name="price" label="Fee (₹)" inputMode="decimal" defaultValue={service ? String(service.pricePaise / 100) : ""} required />
        <Field name="duration" label="Duration (minutes)" inputMode="numeric" defaultValue={service?.durationMinutes ?? 15} hint={group ? "Applies to dates added from now on." : "One-to-one counselling is 15 minutes. Applies to times added from now on."} required />
      </div>
      {group && (
        <Field
          name="capacity" label="Seats per group session" inputMode="numeric"
          defaultValue={service ? service.capacity : ""}
          hint={service ? "Used for new dates." : "From 2 to 1000."}
        />
      )}
      <Field
        name="meetingDetails" label="Common details for everyone who books this" as="textarea" rows={5} maxLength={2000}
        defaultValue={service?.meetingDetails}
        hint="The shared Zoom or Google Meet link, or the address. Every student who has paid sees it under My counselling bookings. For one student's own link, open that booking in Bookings and use Joining details there."
      />
      <Checkbox name="isActive" label="Open for booking on the website" defaultChecked={service?.isActive ?? true} />
      <SubmitButton pendingLabel="Saving…">{service ? "Save service" : "Create service"}</SubmitButton>
    </ActionForm>
  );
}
