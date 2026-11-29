import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { duration, formatDate, localDate, localTime, treatmentStatus, type Administration, type Medication } from "./data";
import { ActionForm, Field, Notes, fieldValue, requiredValue } from "./forms";
import { Facts, Icon } from "./shared";

export function DoseForm({ treatment, doses, onRecord }: {
  treatment: Medication;
  doses: Administration[];
  onRecord: (dose: Pick<Administration, "date" | "time" | "slot" | "notes">) => Promise<void>;
}) {
  const today = localDate();
  const max = [today, treatment.end, treatment.finishedOn || today].sort()[0];
  const [date, setDate] = useState(max);
  const dayRecords = doses.filter((dose) => dose.date === date);
  const available = treatment.times.filter((slot) => !dayRecords.some((dose) => dose.slot === slot));

  return (
    <ActionForm label="Confirmar administración" onSave={(form) => onRecord({
      date: requiredValue(form, "date", "Fecha de administración"),
      time: requiredValue(form, "time", "Hora de administración"),
      slot: fieldValue(form, "slot"),
      notes: fieldValue(form, "notes"),
    })}>
      <p>Confirma que ya administraste <strong>{treatment.name}</strong>.</p>
      <p className="rx dose-directions">{treatment.directions}</p>
      <div className="form-grid dose-datetime">
        <label className="field">
          Fecha de administración
          <input type="date" name="date" value={date} min={treatment.start} max={max} required
            onChange={(event) => setDate(event.target.value)} />
        </label>
        <Field label="Hora de administración" name="time" type="time" value={localTime()} required />
      </div>
      {treatment.times.length > 0 && (
        <label className="field">
          Horario asociado
          <select name="slot" key={date} defaultValue="" required>
            <option value="" disabled>Selecciona un horario</option>
            {treatment.times.map((slot) => (
              <option key={slot} value={slot} disabled={!available.includes(slot)}>
                {slot}{available.includes(slot) ? "" : " · Registrada"}
              </option>
            ))}
            <option value="unscheduled">Sin horario asociado</option>
          </select>
        </label>
      )}
      <Notes rows={2} />
    </ActionForm>
  );
}

export function DoseHistory({ doses }: { doses: Administration[] }) {
  return doses.length ? (
    <ul className="record-list">
      {doses.map((dose) => (
        <li key={dose.id}>
          <div className="record-line">
            <strong>{dose.medication}</strong>
            <Badge variant="secondary" className="tag done">{dose.status}</Badge>
          </div>
          <p className="muted"><time dateTime={`${dose.date}T${dose.time}`}>{formatDate(dose.date)} · {dose.time}</time>
            {dose.slot && ` · Horario ${dose.slot}`}
          </p>
          <p>{dose.directions}</p>
          {dose.notes && <p className="preserve-lines">{dose.notes}</p>}
        </li>
      ))}
    </ul>
  ) : <p className="empty">Aún no hay administraciones registradas.</p>;
}

export function Treatment({ treatment, doses, today, full = false, onOpen }: {
  treatment: Medication;
  doses: Administration[];
  today: string;
  full?: boolean;
  onOpen: () => void;
}) {
  const status = treatmentStatus(treatment, today);
  const todayDoses = doses.filter((dose) => dose.date === today);

  return (
    <>
      <p className="rx preserve-lines">{treatment.directions}</p>
      <Facts entries={[
        { label: "Estado", value: status },
        { label: "Frecuencia", value: treatment.frequency },
        { label: "Inicio", value: formatDate(treatment.start) },
        { label: "Fin previsto", value: formatDate(treatment.end) },
        { label: "Duración prevista", value: duration(treatment) },
        ...(treatment.finishedOn ? [{ label: "Finalizado el", value: formatDate(treatment.finishedOn) }] : []),
        ...(full ? [
          { label: "Horarios", value: treatment.times.join(", ") },
          { label: "Observaciones", value: treatment.notes },
        ] : []),
      ]} />
      {status === "Activo" && treatment.times.length > 0 && (
        <>
          <h3>Horarios de hoy</h3>
          {treatment.times.map((time) => {
            const dose = todayDoses.find(({ slot }) => slot === time);
            return (
              <div className="dose" key={time}>
                <Icon name="clock" /><b>{time}</b>
                <Badge variant="secondary" className={`tag ${dose ? "done" : "pending"}`}>
                  {dose ? `Registrada a las ${dose.time}` : "Pendiente"}
                </Badge>
              </div>
            );
          })}
        </>
      )}
      {treatment.start <= today && (!treatment.finishedOn || treatment.start <= treatment.finishedOn) && (
        <Button className="primary" type="button" onClick={onOpen}>Registrar administración</Button>
      )}
    </>
  );
}

export function TreatmentList({ treatments, today, onDetail }: {
  treatments: Medication[];
  today: string;
  onDetail: (treatment: Medication) => void;
}) {
  if (!treatments.length) return <p className="empty">No hay tratamientos en esta sección.</p>;
  return (
    <ul className="record-list">
      {treatments.map((treatment) => (
        <li key={treatment.id}>
          <button className="row record-link" type="button" onClick={() => onDetail(treatment)}
            aria-label={`Ver tratamiento ${treatment.name}`}>
            <span className="title">
              {treatment.name}
              <small>{formatDate(treatment.start)} · {treatmentStatus(treatment, today)}</small>
            </span>
            <Icon name="chevron-right" />
          </button>
        </li>
      ))}
    </ul>
  );
}
