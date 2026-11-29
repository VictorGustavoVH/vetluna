import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { careTypes, localDate, type Care, type Medication, type Pet } from "./data";

export function fieldValue(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

export function requiredValue(form: FormData, name: string, label: string) {
  const value = fieldValue(form, name);
  if (!value) throw new Error(`Completa el campo «${label}».`);
  return value;
}

export function ActionForm({ children, label, onSave, onCancel }: {
  children?: ReactNode;
  label: string;
  onSave: (form: FormData) => Promise<void>;
  onCancel?: () => void;
}) {
  const inFlight = useRef(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = new FormData(event.currentTarget);
    inFlight.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(form);
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo guardar el cambio.");
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form className="record" onSubmit={submit} aria-busy={saving}>
      <fieldset disabled={saving}>
        {children}
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button className="primary" type="submit">{saving ? "Guardando…" : label}</Button>
        {onCancel && <Button className="secondary-action" variant="outline" type="button" onClick={onCancel}>Cancelar</Button>}
      </fieldset>
    </form>
  );
}

export function Field({ label, name, value, required, type = "text", min, max, step, placeholder }: {
  label: string;
  name: string;
  value?: string;
  required?: boolean;
  type?: string;
  min?: string;
  max?: string;
  step?: string;
  placeholder?: string;
}) {
  return (
    <label className="field">
      {label}
      <Input name={name} type={type} defaultValue={value} required={required} min={min}
        max={max ?? (type === "date" ? "9999-12-31" : undefined)} step={step}
        maxLength={type === "text" ? 180 : undefined} placeholder={placeholder} />
    </label>
  );
}

export function Notes({ label = "Observaciones (opcional)", name = "notes", value, rows = 3 }: {
  label?: string;
  name?: string;
  value?: string;
  rows?: number;
}) {
  return (
    <label className="field">
      {label}
      <textarea name={name} rows={rows} maxLength={2000} defaultValue={value} />
    </label>
  );
}

async function photoData(file: File) {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new Error("Elige una foto JPG, PNG o WebP de hasta 8 MB.");
  }
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 480 / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error();
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/webp", 0.8);
  } catch {
    throw new Error("No se pudo abrir la foto. Elige otro archivo.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PetForm({ pet, today, onSave }: {
  pet?: Pet;
  today: string;
  onSave: (pet: Omit<Pet, "id" | "demo">) => Promise<void>;
}) {
  async function save(form: FormData) {
    const name = requiredValue(form, "name", "Nombre");
    const species = requiredValue(form, "species", "Especie");
    const file = form.get("photo");
    const photo = file instanceof File && file.size ? await photoData(file) : form.has("removePhoto") ? "" : (pet?.photo ?? "");
    await onSave({
      name, species, photo,
      breed: fieldValue(form, "breed"),
      sex: fieldValue(form, "sex"),
      birth: fieldValue(form, "birth"),
      weight: fieldValue(form, "weight"),
      notes: fieldValue(form, "notes"),
    });
  }

  return (
    <ActionForm label="Guardar mascota" onSave={save}>
      <div className="form-grid">
        <Field label="Nombre" name="name" value={pet?.name} required />
        <Field label="Especie" name="species" value={pet?.species} required />
        <Field label="Raza (opcional)" name="breed" value={pet?.breed} />
        <label className="field">
          Sexo (opcional)
          <select name="sex" defaultValue={pet?.sex ?? ""}>
            <option value="">Sin registrar</option>
            <option>Hembra</option><option>Macho</option>
          </select>
        </label>
        <Field label="Fecha de nacimiento" name="birth" type="date" value={pet?.birth} max={today} />
        <Field label="Peso en kg" name="weight" type="number" value={pet?.weight} min="0.01" step="0.01" />
      </div>
      <label className="field">
        Fotografía (opcional)
        <Input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
      </label>
      {pet?.photo && <label className="check-field"><input type="checkbox" name="removePhoto" /> Quitar foto actual</label>}
      <Notes value={pet?.notes} />
    </ActionForm>
  );
}

export function CareForm({ care, onSave }: {
  care?: Care;
  onSave: (care: Omit<Care, "id" | "petId">) => Promise<void>;
}) {
  return (
    <ActionForm label="Guardar cuidado" onSave={(form) => {
      const type = careTypes.find((type) => type === fieldValue(form, "type"));
      if (!type) throw new Error("Selecciona el tipo de cuidado.");
      return onSave({
        name: requiredValue(form, "name", "Nombre del cuidado"),
        type,
        date: requiredValue(form, "date", "Fecha programada"),
        description: fieldValue(form, "description"),
        notes: fieldValue(form, "notes"),
        completedOn: form.has("completed") ? care?.completedOn || localDate() : "",
      });
    }}>
      <Field label="Nombre del cuidado" name="name" value={care?.name} required />
      <div className="form-grid">
        <label className="field">
          Tipo
          <select name="type" defaultValue={care?.type ?? ""} required>
            <option value="" disabled>Selecciona un tipo</option>
            {careTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        </label>
        <Field label="Fecha programada" name="date" type="date" value={care?.date} required />
      </div>
      <Notes label="Descripción (opcional)" name="description" value={care?.description} />
      <Notes value={care?.notes} />
      <label className="check-field">
        <input type="checkbox" name="completed" defaultChecked={Boolean(care?.completedOn)} /> Cuidado realizado
      </label>
    </ActionForm>
  );
}

export function MedicationForm({ treatment, onSave }: {
  treatment?: Medication;
  onSave: (treatment: Omit<Medication, "id" | "petId" | "finishedOn">) => Promise<void>;
}) {
  return (
    <ActionForm label="Guardar tratamiento" onSave={(form) => {
      const start = requiredValue(form, "start", "Fecha de inicio");
      const end = requiredValue(form, "end", "Fecha de finalización");
      if (end < start) throw new Error("La fecha de finalización debe ser igual o posterior al inicio.");
      const times = fieldValue(form, "times").split(",").map((time) => time.trim()).filter(Boolean);
      if (times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
        throw new Error("Escribe los horarios en formato de 24 horas HH:MM, separados por comas.");
      }
      if (new Set(times).size !== times.length) throw new Error("Cada horario debe aparecer una sola vez.");
      return onSave({
        start, end, times: times.sort(),
        name: requiredValue(form, "name", "Medicamento"),
        directions: requiredValue(form, "directions", "Indicación veterinaria"),
        frequency: requiredValue(form, "frequency", "Frecuencia indicada"),
        notes: fieldValue(form, "notes"),
      });
    }}>
      <Field label="Medicamento" name="name" value={treatment?.name} required />
      <label className="field">
        Indicación veterinaria
        <textarea name="directions" defaultValue={treatment?.directions} rows={3} maxLength={2000} required />
      </label>
      <Field label="Frecuencia indicada" name="frequency" value={treatment?.frequency} required />
      <div className="form-grid">
        <Field label="Fecha de inicio" name="start" type="date" value={treatment?.start} required />
        <Field label="Fecha de finalización" name="end" type="date" value={treatment?.end} required />
      </div>
      <Field label="Horarios en formato HH:MM, separados por comas (opcional)" name="times" value={treatment?.times.join(", ")} />
      <Notes value={treatment?.notes} />
    </ActionForm>
  );
}
