import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Agenda } from "./agenda";
import { formatDate, petDetails, type Care, type Medication, type Pet, type Records } from "./data";
import { Facts } from "./shared";
import { DoseHistory, TreatmentList } from "./treatment";

const sections = ["Información general", "Cuidados", "Tratamientos", "Administraciones", "Cronología"] as const;

export function PetRecord({ pet, records, today, onEdit, onDelete, onCare, onTreatment }: {
  pet: Pet;
  records: Records;
  today: string;
  onEdit: () => void;
  onDelete: () => void;
  onCare: (care: Care) => void;
  onTreatment: (treatment: Medication) => void;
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
        {section === "Administraciones" && <DoseHistory doses={records.doses} />}
        {section === "Cronología" && <Timeline records={records} today={today} />}
      </section>
    </>
  );
}

function Timeline({ records, today }: { records: Records; today: string }) {
  const events: { id: string; date: string; text: string; time?: string }[] = [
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
    ...records.doses.map((dose) => ({
      id: dose.id,
      date: dose.date,
      time: dose.time,
      text: `Administración registrada · ${dose.medication}`,
    })),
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
        </li>
      ))}
    </ol>
  ) : <p className="empty">La cronología se llena al registrar cuidados, tratamientos y administraciones.</p>;
}
