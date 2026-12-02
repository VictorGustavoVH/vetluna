import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { careTypes, formatDate, localDate, type Care, type Medication, type Pet } from "./data";

export function fieldValue(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

export class FieldError extends Error {
  constructor(readonly field: string, message: string) {
    super(message);
  }
}

export function requiredValue(form: FormData, name: string, label: string) {
  const value = fieldValue(form, name);
  if (!value) throw new FieldError(name, `Completa el campo «${label}».`);
  return value;
}

const FieldErrors = createContext<Record<string, string>>({});
type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

function validationMessage(control: Control) {
  const { validity } = control;
  const label = control.dataset.fieldLabel ?? "este campo";
  if (validity.badInput) {
    if (control.type === "date") return "Introduce una fecha válida con día, mes y año.";
    if (control.type === "time") return "Introduce una hora válida con horas y minutos.";
    if (control.name === "weight") return "Introduce el peso como número, por ejemplo 4.5.";
    return `Introduce un valor válido en «${label}».`;
  }
  if (validity.valueMissing || (control.required && !control.value.trim())) {
    if (control.name === "confirmNearby") return "Marca la casilla para confirmar que es otra administración.";
    return control instanceof HTMLSelectElement ? `Selecciona una opción en «${label}».` : `Completa el campo «${label}».`;
  }
  if (control.name === "slot" && control instanceof HTMLSelectElement && control.selectedOptions[0]?.disabled) {
    return "Ese horario ya está registrado para esta fecha. Selecciona otro horario o elige «Sin horario asociado».";
  }
  if (validity.rangeUnderflow || validity.rangeOverflow) {
    if (control.name === "birth") return "La fecha de nacimiento no puede ser posterior a hoy.";
    if (control.name === "weight") return "Introduce un peso de al menos 0.01 kg.";
    if (control instanceof HTMLInputElement && control.type === "date") {
      const limit = formatDate(validity.rangeUnderflow ? control.min : control.max);
      return validity.rangeUnderflow ? `Elige el ${limit} o una fecha posterior.` : `Elige el ${limit} o una fecha anterior.`;
    }
    return `Revisa el valor permitido en «${label}».`;
  }
  if (validity.stepMismatch && control.name === "weight") return "Introduce un peso con hasta dos decimales.";
  return validity.valid ? "" : control.validationMessage;
}

export function ActionForm({ children, label, onSave, onCancel, relatedFields }: {
  children?: ReactNode;
  label: string;
  onSave: (form: FormData) => Promise<void>;
  onCancel?: () => void;
  relatedFields?: Record<string, string[]>;
}) {
  const inFlight = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const focusField = useRef("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});

  useEffect(() => {
    if (saving || !focusField.current) return;
    const control = formRef.current?.elements.namedItem(focusField.current);
    if (control instanceof HTMLElement) control.focus();
    focusField.current = "";
  }, [fields, saving]);

  function updateField(event: FormEvent<HTMLFormElement>) {
    const control = event.target;
    if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)) return;
    const { name } = control;
    const related = relatedFields?.[name] ?? [];
    const message = validationMessage(control);
    setFields((current) => {
      if (!current[name] && !related.some((field) => current[field])) return current;
      const next = { ...current };
      for (const field of related) delete next[field];
      if (current[name] && message) next[name] = message;
      else delete next[name];
      return next;
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const element = event.currentTarget;
    const invalid: Record<string, string> = {};
    for (const control of Array.from(element.elements)) {
      if (!(control instanceof HTMLInputElement || control instanceof HTMLSelectElement || control instanceof HTMLTextAreaElement)
        || !control.name || !control.willValidate) continue;
      const message = validationMessage(control);
      if (message) invalid[control.name] = message;
    }
    setError("");
    focusField.current = Object.keys(invalid)[0] ?? "";
    setFields(invalid);
    if (focusField.current) return;
    const form = new FormData(element);
    inFlight.current = true;
    setSaving(true);
    try {
      await onSave(form);
    } catch (error) {
      if (error instanceof FieldError) {
        focusField.current = error.field;
        setFields({ [error.field]: error.message });
      } else {
        setError(error instanceof Error ? error.message : "No se pudo guardar el cambio.");
      }
    } finally {
      inFlight.current = false;
      setSaving(false);
    }
  }

  return (
    <form ref={formRef} className="record" noValidate onSubmit={submit} onChange={updateField} aria-busy={saving}>
      <fieldset disabled={saving}>
        <FieldErrors.Provider value={fields}>{children}</FieldErrors.Provider>
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button className="primary" type="submit">{saving ? "Guardando…" : label}</Button>
        {onCancel && <Button className="secondary-action" variant="outline" type="button" onClick={onCancel}>Cancelar</Button>}
      </fieldset>
    </form>
  );
}

type FieldAttributes = {
  id: string;
  name: string;
  "data-field-label": string;
  "aria-invalid"?: true;
  "aria-describedby"?: string;
};

export function FormField({ label, name, children }: {
  label: string;
  name: string;
  children: (attributes: FieldAttributes) => ReactNode;
}) {
  const id = useId();
  const error = useContext(FieldErrors)[name];

  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children({ id, name, "data-field-label": label, "aria-invalid": error ? true : undefined,
        "aria-describedby": error ? `${id}-error` : undefined })}
      {error && <p id={`${id}-error`} className="field-error">{error}</p>}
    </div>
  );
}

export function Field({ label, name, value, required, type = "text", min, max, step, placeholder, onChange }: {
  label: string;
  name: string;
  value?: string;
  required?: boolean;
  type?: string;
  min?: string;
  max?: string;
  step?: string;
  placeholder?: string;
  onChange?: () => void;
}) {
  return (
    <FormField label={label} name={name}>{(attributes) => (
      <Input {...attributes} type={type} defaultValue={value} required={required} min={min}
        max={max ?? (type === "date" ? "9999-12-31" : undefined)} step={step}
        maxLength={type === "text" ? 180 : undefined} placeholder={placeholder} onChange={onChange} />
    )}</FormField>
  );
}

export function Notes({ label = "Observaciones (opcional)", name = "notes", value, rows = 3, required }: {
  label?: string;
  name?: string;
  value?: string;
  rows?: number;
  required?: boolean;
}) {
  return (
    <FormField label={label} name={name}>{(attributes) => (
      <textarea {...attributes} rows={rows} maxLength={2000} defaultValue={value} required={required} />
    )}</FormField>
  );
}

async function photoData(file: File) {
  if (!file.size) throw new FieldError("photo", "La foto está vacía. Elige otro archivo.");
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 8 * 1024 * 1024) {
    throw new FieldError("photo", "Elige una foto JPG, PNG o WebP de hasta 8 MB.");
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
    throw new FieldError("photo", "No se pudo abrir la foto. Elige otro archivo.");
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
    const photo = file instanceof File && file.name ? await photoData(file) : form.has("removePhoto") ? "" : (pet?.photo ?? "");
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
      <FormField label="Fotografía (opcional)" name="photo">{(attributes) => (
        <Input {...attributes} type="file" accept="image/jpeg,image/png,image/webp" />
      )}</FormField>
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
      if (!type) throw new FieldError("type", "Selecciona el tipo de cuidado.");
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
        <FormField label="Tipo" name="type">{(attributes) => (
          <select {...attributes} defaultValue={care?.type ?? ""} required>
            <option value="" disabled>Selecciona un tipo</option>
            {careTypes.map((type) => <option key={type}>{type}</option>)}
          </select>
        )}</FormField>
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
    <ActionForm label="Guardar tratamiento" relatedFields={{ start: ["end"] }} onSave={(form) => {
      const start = requiredValue(form, "start", "Fecha de inicio");
      const end = requiredValue(form, "end", "Fecha de finalización");
      if (end < start) throw new FieldError("end", "La fecha de finalización debe ser igual o posterior al inicio.");
      const schedule = fieldValue(form, "times");
      const times = schedule ? schedule.split(",").map((time) => time.trim()) : [];
      if (times.some((time) => !/^([01]\d|2[0-3]):[0-5]\d$/.test(time))) {
        throw new FieldError("times", "Escribe horas válidas en formato de 24 horas, por ejemplo 08:00, 20:30.");
      }
      if (new Set(times).size !== times.length) throw new FieldError("times", "Cada horario debe aparecer una sola vez.");
      return onSave({
        start, end, times: times.sort(),
        name: requiredValue(form, "name", "Medicamento"),
        directions: requiredValue(form, "directions", "Indicación veterinaria"),
        frequency: requiredValue(form, "frequency", "Frecuencia indicada"),
        notes: fieldValue(form, "notes"),
      });
    }}>
      <Field label="Medicamento" name="name" value={treatment?.name} required />
      <Notes label="Indicación veterinaria" name="directions" value={treatment?.directions} required />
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
