export const sections = {
  inicio: { label: "Inicio", title: "Resumen", icon: "home" },
  expediente: { label: "Expediente", title: "Expediente", icon: "folder" },
  tratamientos: { label: "Tratamientos", title: "Tratamientos", icon: "pill", mobileLabel: "Tratamientos" },
  cuidados: { label: "Cuidados", title: "Cuidados", icon: "calendar-event", mobileLabel: "Cuidados", mobileIcon: "heart" },
  compartir: { label: "Compartir información", title: "Compartir información", icon: "share-2" },
} as const;

export type Section = keyof typeof sections;
export const sectionOrder = Object.keys(sections) as Section[];

export type Pet = {
  id: string;
  name: string;
  species: string;
  breed: string;
  sex: string;
  birth: string;
  weight: string;
  notes: string;
  photo: string;
  demo: boolean;
};

export const careTypes = ["Vacunación", "Desparasitación", "Revisión veterinaria", "Otro cuidado"] as const;

export type Care = {
  id: string;
  petId: string;
  name: string;
  type: (typeof careTypes)[number];
  date: string;
  description: string;
  notes: string;
  completedOn: string;
};

export type Medication = {
  id: string;
  petId: string;
  name: string;
  directions: string;
  frequency: string;
  start: string;
  end: string;
  times: string[];
  notes: string;
  finishedOn: string;
};

export type DoseValues = {
  date: string;
  time: string;
  slot: string;
  notes: string;
};

export type DoseRevision = {
  kind: "Corregida" | "Anulada";
  reason: string;
  at: string;
  previous: DoseValues;
};

export type Administration = DoseValues & {
  id: string;
  petId: string;
  treatmentId: string;
  medication: string;
  directions: string;
  status: "Registrada" | DoseRevision["kind"];
  revisions?: DoseRevision[];
};

export type Records = {
  pets: Pet[];
  cares: Care[];
  treatments: Medication[];
  doses: Administration[];
};

export type VetData = Records & { version: 1; selectedId: string };

export function localDate(value = new Date()) {
  const offset = value.getTimezoneOffset() * 60_000;
  return new Date(value.getTime() - offset).toISOString().slice(0, 10);
}

export function localTime(value = new Date()) {
  return value.toTimeString().slice(0, 5);
}

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
}

export function formatDate(date: string, options: Intl.DateTimeFormatOptions = { dateStyle: "long" }) {
  return date
    ? new Intl.DateTimeFormat("es-MX", { ...options, timeZone: "UTC" }).format(new Date(`${date}T12:00:00Z`))
    : "Sin registrar";
}

export function petAge(birth: string, today: string) {
  if (!birth) return "";
  const years = Number(today.slice(0, 4)) - Number(birth.slice(0, 4))
    - Number(today.slice(5) < birth.slice(5));
  return years > 0 ? `${years} ${years === 1 ? "año" : "años"}` : "Menos de un año";
}

export function careStatus(care: Care, today: string) {
  if (care.completedOn) return "Realizado";
  if (care.date < today) return "Vencido";
  return care.date <= addDays(today, 7) ? "Próximo" : "Pendiente";
}

export function treatmentStatus(treatment: Medication, today: string) {
  if (treatment.finishedOn || treatment.end < today) return "Finalizado";
  return treatment.start > today ? "Programado" : "Activo";
}

export function lastDoseDate(treatment: Medication, today: string) {
  return [today, treatment.end, treatment.finishedOn || today].sort()[0];
}

export function doseValues({ date, time, slot, notes }: DoseValues): DoseValues {
  return { date, time, slot, notes };
}

export function formatRevisionTime(at: string) {
  return new Intl.DateTimeFormat("es-MX", { dateStyle: "long", timeStyle: "short" }).format(new Date(at));
}

export function duration({ start, end }: Medication) {
  const days = (Date.parse(end) - Date.parse(start)) / 86_400_000 + 1;
  return `${days} ${days === 1 ? "día" : "días"}`;
}

export function byDoseDate(a: Administration, b: Administration) {
  return `${b.date}T${b.time}`.localeCompare(`${a.date}T${a.time}`);
}

export function forPet(data: VetData, petId: string): Records {
  return {
    pets: data.pets.filter((item) => item.id === petId),
    cares: data.cares.filter((item) => item.petId === petId).sort((a, b) => a.date.localeCompare(b.date)),
    treatments: data.treatments.filter((item) => item.petId === petId).sort((a, b) => b.start.localeCompare(a.start)),
    doses: data.doses.filter((item) => item.petId === petId).sort(byDoseDate),
  };
}

export function petDetails(pet: Pet, today: string) {
  return [
    { label: "Mascota", value: pet.name },
    { label: "Especie", value: pet.species },
    { label: "Raza", value: pet.breed },
    { label: "Sexo", value: pet.sex },
    { label: "Nacimiento", value: pet.birth ? formatDate(pet.birth) : "" },
    { label: "Edad", value: petAge(pet.birth, today) },
    { label: "Peso", value: pet.weight ? `${pet.weight} kg` : "" },
    { label: "ID", value: pet.id },
    { label: "Observaciones", value: pet.notes },
  ];
}
