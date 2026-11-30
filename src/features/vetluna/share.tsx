import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { careStatus, duration, formatDate, formatRevisionTime, petDetails, treatmentStatus, type Pet, type Records } from "./data";

function buildSummary(pet: Pet, { cares, treatments, doses }: Records, today: string) {
  const validDoses = doses.filter((dose) => dose.status !== "Anulada");
  return [
    pet.demo ? "VetLuna · DEMOSTRACIÓN · Datos ficticios" : "VetLuna · Resumen de la mascota",
    ...petDetails(pet, today).filter(({ value }) => value).map(({ label, value }) => `${label}: ${value}`),
    "",
    "Cuidados",
    ...cares.map((care) => [`${care.name} · ${care.type} · ${formatDate(care.date)} · ${careStatus(care, today)}`,
      care.completedOn && `Realizado el ${formatDate(care.completedOn)}`, care.description, care.notes].filter(Boolean).join("\n")),
    ...(cares.length ? [] : ["Sin cuidados registrados."]),
    "",
    "Tratamientos",
    ...treatments.map((treatment) => [
      `${treatment.name} · ${treatmentStatus(treatment, today)}`,
      `${treatment.directions} · ${treatment.frequency}`,
      `${formatDate(treatment.start)} a ${formatDate(treatment.end)} · ${duration(treatment)} previstos`,
      treatment.times.length && `Horarios: ${treatment.times.join(", ")}`,
      treatment.finishedOn && `Finalizado el ${formatDate(treatment.finishedOn)}`,
      treatment.notes,
    ].filter(Boolean).join("\n")),
    ...(treatments.length ? [] : ["Sin tratamientos registrados."]),
    "",
    "Administraciones registradas",
    ...validDoses.map((dose) => {
      const revision = dose.revisions?.at(-1);
      return [`${dose.medication} · ${formatDate(dose.date)} · ${dose.time} · ${dose.status}`,
        dose.slot && `Horario ${dose.slot}`, dose.notes, revision && `Corrección del ${formatRevisionTime(revision.at)}: ${revision.reason}`]
        .filter(Boolean).join(" · ");
    }),
    ...(validDoses.length ? [] : ["Sin administraciones válidas."]),
  ].join("\n");
}

export function Share({ pet, records, today, notify }: {
  pet: Pet;
  records: Records;
  today: string;
  notify: (message: string) => void;
}) {
  const sheet = useRef<HTMLTextAreaElement>(null);
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const summary = buildSummary(pet, records, today);
  const shareData = { title: `VetLuna · ${pet.name}`, text: summary };
  const canShare = typeof navigator.share === "function" && (navigator.canShare?.(shareData) ?? true);

  async function copy() {
    setError("");
    try {
      await navigator.clipboard.writeText(summary);
      notify("Resumen copiado al portapapeles");
    } catch {
      sheet.current?.focus();
      sheet.current?.select();
      setError("El navegador bloqueó la copia automática. Usa la opción Copiar del dispositivo sobre el texto seleccionado.");
    }
  }

  async function share() {
    setError("");
    setSharing(true);
    try {
      await navigator.share(shareData);
      notify("El dispositivo confirmó la acción de compartir");
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setError("No se pudo compartir el resumen. Puedes copiarlo y enviarlo desde otra aplicación.");
      }
    } finally {
      setSharing(false);
    }
  }

  return (
    <>
      <p className="muted">Se comparte el texto de este resumen. El expediente se guarda en este navegador.</p>
      <div className="actions">
        {canShare && <Button className="primary" type="button" onClick={share} disabled={sharing}>{sharing ? "Compartiendo…" : "Compartir resumen"}</Button>}
        <Button className={canShare ? "secondary-action" : "primary"} variant={canShare ? "outline" : "default"}
          type="button" onClick={copy}>Copiar resumen</Button>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <label className="field">
        Vista previa del resumen
        <textarea className="sheet" ref={sheet} value={summary} readOnly rows={10} />
      </label>
    </>
  );
}
