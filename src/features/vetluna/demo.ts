import { addDays, type Care, type Medication, type VetData } from "./data";

export const legacyDoseKey = "VetLuna.VL2048.2025-10-08.20";
const petId = "VL-2048";

export function demoData(today: string, legacyHour = ""): VetData {
  const remedy = {
    petId,
    name: "Dermavet",
    directions: "1 dosis cada 12 horas",
    frequency: "Cada 12 horas",
    times: ["08:00", "20:00"],
    notes: "Registro ficticio para la demostración.",
    finishedOn: "",
  };
  const historical: Medication = { ...remedy, id: "demo-treatment-2025", start: "2025-10-08", end: "2025-10-14" };
  const current: Medication = { ...remedy, id: "demo-treatment", start: addDays(today, -2), end: addDays(today, 4) };
  const cares: Care[] = [
    { id: "demo-vaccine", petId, name: "Vacuna antirrábica", type: "Vacunación", date: addDays(today, 7), description: "", notes: "", completedOn: "" },
    { id: "demo-prevention", petId, name: "Desparasitación", type: "Desparasitación", date: addDays(today, 25), description: "", notes: "", completedOn: "" },
    { id: "demo-checkup", petId, name: "Revisión general", type: "Revisión veterinaria", date: addDays(today, 43), description: "", notes: "", completedOn: "" },
  ];

  return {
    version: 1,
    selectedId: petId,
    pets: [{
      id: petId, name: "Luna", species: "Perro", breed: "Golden retriever",
      sex: "Hembra", birth: "2021-10-08", weight: "", notes: "", photo: "/vetluna-assets/luna.jpg", demo: true,
    }],
    cares,
    treatments: [current, historical],
    doses: [
      {
        id: "demo-morning", petId, treatmentId: current.id, medication: current.name,
        directions: current.directions, date: addDays(today, -1), time: "08:00", slot: "08:00",
        status: "Registrada", notes: "Administración ficticia.",
      },
      ...(/^([01]\d|2[0-3]):[0-5]\d$/.test(legacyHour) ? [{
        id: "legacy-dose", petId, treatmentId: historical.id, medication: historical.name,
        directions: historical.directions, date: historical.start, time: legacyHour, slot: "20:00",
        status: "Registrada" as const, notes: "",
      }] : []),
    ],
  };
}
