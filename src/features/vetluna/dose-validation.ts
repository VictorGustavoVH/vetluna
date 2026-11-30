import { lastDoseDate, localDate, localTime, type Administration, type DoseValues, type Medication } from "./data";
import { FieldError } from "./forms";

export const duplicateWindowMinutes = 5;

export class PossibleDuplicateError extends Error {
  constructor(readonly records: Administration[], readonly confirmation: string) {
    super("Revisa las administraciones cercanas antes de guardar.");
  }
}

export function validateDose(
  doses: Administration[],
  treatment: Medication,
  values: DoseValues,
  existing?: Administration,
  confirmation?: string,
) {
  const now = new Date();
  const today = localDate(now);
  if (values.date < treatment.start || values.date > lastDoseDate(treatment, today)) {
    throw new FieldError("date", "Elige una fecha dentro del periodo del tratamiento y que ya haya ocurrido.");
  }
  if (values.date === today && values.time > localTime(now)) {
    throw new FieldError("time", "Elige una hora que ya haya ocurrido.");
  }
  if (values.slot && !treatment.times.includes(values.slot) && values.slot !== existing?.slot) {
    throw new FieldError("slot", "El horario cambió. Selecciona un horario vigente.");
  }

  const matches = doses.filter((dose) => dose.id !== existing?.id && dose.status !== "Anulada"
    && dose.treatmentId === treatment.id && dose.petId === treatment.petId);
  if (matches.some((dose) => dose.date === values.date && dose.time === values.time)) {
    throw new FieldError("time", "Ya hay una administración registrada a esa hora para este tratamiento.");
  }
  if (values.slot && matches.some((dose) => dose.date === values.date && dose.slot === values.slot)) {
    throw new FieldError("slot", "Ese horario ya tiene una administración registrada en la fecha seleccionada.");
  }

  // Compare the recorded wall-clock times, including entries around midnight.
  const minutes = (entry: DoseValues) => Date.parse(`${entry.date}T${entry.time}:00Z`) / 60_000;
  const nearby = matches.filter((dose) => (!values.slot || !dose.slot)
    && Math.abs(minutes(dose) - minutes(values)) <= duplicateWindowMinutes);
  if (!nearby.length) return;
  const key = JSON.stringify([
    values.date, values.time, values.slot,
    nearby.map(({ id, date, time, slot }) => [id, date, time, slot]),
  ]);
  if (confirmation !== key) throw new PossibleDuplicateError(nearby, key);
}
