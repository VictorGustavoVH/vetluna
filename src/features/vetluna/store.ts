import { useSyncExternalStore } from "react";
import { careTypes, localDate, type VetData } from "./data";
import { demoData, legacyDoseKey } from "./demo";

const key = "VetLuna.records";
const changeEvent = "vetluna:records";
const readFailure = { error: "No se pudieron abrir los datos locales. Revisa el almacenamiento del navegador y vuelve a cargar." };
const schemaFailure = { error: "Los datos locales tienen un formato incompatible. Revisa el almacenamiento de VetLuna antes de continuar." };

let previousRaw: string | null | undefined;
let previousSnapshot: VetData | typeof readFailure;

function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function isTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function hasTextFields<T extends string>(value: unknown, fields: T[]): value is Record<T, string> {
  return typeof value === "object" && value !== null
    && fields.every((field) => typeof (value as Record<string, unknown>)[field] === "string");
}

function hasDoseValues(value: unknown) {
  return hasTextFields(value, ["date", "time", "slot", "notes"])
    && isDate(value.date) && isTime(value.time) && (!value.slot || isTime(value.slot));
}

function decode(raw: string): VetData {
  const value: VetData | null = JSON.parse(raw);
  if (
    value?.version !== 1 || typeof value.selectedId !== "string" ||
    ![value.pets, value.cares, value.treatments, value.doses].every(Array.isArray)
  ) {
    throw new Error(schemaFailure.error);
  }
  if (
    !value.pets.every((pet) => hasTextFields(pet, ["id", "name", "species", "breed", "sex", "birth", "weight", "notes", "photo"])
      && typeof pet.demo === "boolean" && (!pet.birth || isDate(pet.birth))) ||
    !value.cares.every((care) => hasTextFields(care, ["id", "petId", "name", "type", "date", "description", "notes", "completedOn"])
      && careTypes.includes(care.type) && isDate(care.date) && (!care.completedOn || isDate(care.completedOn))) ||
    !value.treatments.every((item) => hasTextFields(item, ["id", "petId", "name", "directions", "frequency", "start", "end", "notes", "finishedOn"])
      && isDate(item.start) && isDate(item.end) && item.start <= item.end && (!item.finishedOn || isDate(item.finishedOn))
      && Array.isArray(item.times) && item.times.every(isTime)) ||
    !value.doses.every((dose) => hasTextFields(dose, ["id", "petId", "treatmentId", "medication", "directions", "status"])
      && hasDoseValues(dose) && (
        dose.revisions === undefined ? dose.status === "Registrada" :
          Array.isArray(dose.revisions) && dose.revisions.at(-1)?.kind === dose.status &&
          dose.revisions.every((revision) => hasTextFields(revision, ["kind", "reason", "at"])
            && (revision.kind === "Corregida" || revision.kind === "Anulada")
            && Boolean(revision.reason.trim()) && Number.isFinite(Date.parse(revision.at)) && hasDoseValues(revision.previous))
      ))
  ) {
    throw new Error(schemaFailure.error);
  }
  return value;
}

function getSnapshot() {
  try {
    const raw = localStorage.getItem(key);
    if (raw === previousRaw) return previousSnapshot;
    try {
      previousSnapshot = raw === null ? demoData(localDate(), localStorage.getItem(legacyDoseKey) ?? "") : decode(raw);
    } catch {
      previousSnapshot = schemaFailure;
    }
    previousRaw = raw;
    return previousSnapshot;
  } catch {
    return readFailure;
  }
}

function subscribe(update: () => void) {
  function onStorage(event: StorageEvent) {
    if (event.key === key || event.key === null) update();
  }
  window.addEventListener("storage", onStorage);
  window.addEventListener(changeEvent, update);
  return () => {
    window.removeEventListener("storage", onStorage);
    window.removeEventListener(changeEvent, update);
  };
}

export function useVetData() {
  return useSyncExternalStore(subscribe, getSnapshot, () => null);
}

function write(data: VetData) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch {
    throw new Error("No se pudo guardar el cambio. Revisa el espacio y los permisos de almacenamiento del navegador.");
  }
  window.dispatchEvent(new Event(changeEvent));
}

async function withLatest(change: (data: VetData, isNew: boolean) => void) {
  function run() {
    const data = getSnapshot();
    if ("error" in data) throw new Error(data.error);
    change(data, previousRaw === null);
  }
  // The lock serializes the read/modify/write cycle across tabs on this origin.
  if (navigator.locks) await navigator.locks.request(key, run);
  else run();
}

export function initializeVetData() {
  return withLatest((data, isNew) => {
    if (isNew) write(data);
  });
}

export function updateVetData(change: (data: VetData) => VetData) {
  return withLatest((data) => write(change(data)));
}

export function restoreDemo(data: VetData): VetData {
  const demo = demoData(localDate());
  const demoIds = new Set(demo.pets.map(({ id }) => id));
  return {
    version: 1,
    selectedId: demo.selectedId,
    pets: [...data.pets.filter(({ id }) => !demoIds.has(id)), ...demo.pets],
    cares: [...data.cares.filter(({ petId }) => !demoIds.has(petId)), ...demo.cares],
    treatments: [...data.treatments.filter(({ petId }) => !demoIds.has(petId)), ...demo.treatments],
    doses: [...data.doses.filter(({ petId }) => !demoIds.has(petId)), ...demo.doses],
  };
}
