import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Agenda } from "./agenda";
import { formatDate, localDate, localTime, petDetails, type Administration, type Care, type Medication, type Pet, type Records } from "./data";
import { Facts } from "./shared";
import { DoseHistory, TreatmentList } from "./treatment";

const sections = ["Información general", "Cuidados", "Tratamientos", "Administraciones", "Cronología"] as const;

export function PetRecord({ pet, records, today, onEdit, onDelete, onCare, onTreatment, onDose }: {
  pet: Pet;
  records: Records;
  today: string;
  onEdit: () => void;
  onDelete: () => void;
  onCare: (care: Care) => void;
  onTreatment: (treatment: Medication) => void;
  onDose: (dose: Administration) => void;
}) {
  const [section, setSection] = useState<(typeof sections)[number]>("Información general");

  return (
    <>
      <div className="record-nav" role="group" aria-label="Secciones del expediente">
        {sections.map((item) => (
          <button key={item} type="button" aria-pressed={section === item} onClick={() => setSection(item)}>
            {item}
          </button>
        ))}
      </div>
      <section aria-labelledby="record-section-title">
        <h2 id="record-section-title">{section}</h2>
        {section === "Información general" && (
          <>
            <Facts entries={petDetails(pet, today)} />
            <div className="actions">
              <Button className="primary" type="button" onClick={onEdit}>Editar mascota</Button>
              <Button className="secondary-action" variant="outline" type="button" onClick={onDelete}>Eliminar mascota</Button>
            </div>
          </>
        )}
        {section === "Cuidados" && <Agenda full cares={records.cares} today={today} onDetail={onCare} />}
        {section === "Tratamientos" && <TreatmentList treatments={records.treatments} today={today} onDetail={onTreatment} />}
        {section === "Administraciones" && <DoseHistory doses={records.doses} onDetail={onDose} />}
        {section === "Cronología" && <Timeline records={records} today={today} />}
      </section>
    </>
  );
}

function Timeline({ records, today }: { records: Records; today: string }) {
  const events: { id: string; date: string; text: string; time?: string; reason?: string }[] = [
    ...records.cares.map((care) => ({
      id: care.id,
      date: care.completedOn || care.date,
      text: care.completedOn ? `Cuidado realizado · ${care.name}` : `Fecha programada del cuidado · ${care.name}`,
    })),
    ...records.treatments.flatMap((treatment) => {
      const end = treatment.finishedOn || treatment.end;
      return [
        { id: `${treatment.id}-start`, date: treatment.start, text: `${treatment.start > today ? "Inicio previsto" : "Inicio del tratamiento"} · ${treatment.name}` },
        ...(treatment.finishedOn || end < today ? [{ id: `${treatment.id}-end`, date: end, text: `Tratamiento finalizado · ${treatment.name}` }] : []),
      ];
    }),
    ...records.doses.flatMap((dose) => {
      const original = dose.revisions?.[0]?.previous ?? dose;
      return [
        { id: dose.id, date: original.date, time: original.time,
          text: `Administración registrada · ${dose.medication}${dose.status === "Anulada" ? " (anulada)" : dose.status === "Corregida" ? " (corregida)" : ""}` },
        ...(dose.revisions ?? []).map((revision, index) => {
          const at = new Date(revision.at);
          return { id: `${dose.id}-${index}`, date: localDate(at), time: localTime(at), reason: revision.reason,
            text: `Administración ${revision.kind.toLowerCase()} · ${dose.medication}` };
        }),
      ];
    }),
  ];
  events.sort((a, b) => b.date.localeCompare(a.date) || (b.time ?? "").localeCompare(a.time ?? ""));

  return events.length ? (
    <ol className="record-list">
      {events.map((event) => (
        <li key={event.id}>
          <strong>{event.text}</strong>
          <p className="muted"><time dateTime={event.time ? `${event.date}T${event.time}` : event.date}>
            {formatDate(event.date)}{event.time && ` · ${event.time}`}
          </time></p>
          {event.reason && <p className="preserve-lines">{event.reason}</p>}
        </li>
      ))}
    </ol>
  ) : <p className="empty">La cronología se llena al registrar cuidados, tratamientos y administraciones.</p>;
}
