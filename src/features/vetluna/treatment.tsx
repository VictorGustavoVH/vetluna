import { useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { duration, formatDate, formatRevisionTime, lastDoseDate, localDate, localTime, treatmentStatus, type Administration, type DoseValues, type Medication } from "./data";
import { PossibleDuplicateError, duplicateWindowMinutes } from "./dose-validation";
import { ActionForm, Field, FormField, Notes, fieldValue, requiredValue } from "./forms";
import { Facts, Icon } from "./shared";

export function DoseForm({ treatment, doses, existing, onRecord }: {
  treatment: Medication;
  doses: Administration[];
  existing?: Administration;
  onRecord: (dose: DoseValues, reason: string, confirmation?: string) => Promise<void>;
}) {
  const today = localDate();
  const max = lastDoseDate(treatment, today);
  const [date, setDate] = useState(existing?.date ?? max);
  const [slot, setSlot] = useState(existing ? existing.slot || "unscheduled" : "");
  const [warning, setWarning] = useState<PossibleDuplicateError>();
  const warningRef = useRef<HTMLDivElement>(null);
  const dayRecords = doses.filter((dose) => dose.id !== existing?.id && dose.status !== "Anulada" && dose.date === date);
  const times = [...new Set([...treatment.times, ...(existing?.slot ? [existing.slot] : [])])].sort();
  const isTaken = (time: string) => dayRecords.some((dose) => dose.slot === time);
  const retrospective = treatmentStatus(treatment, today) === "Finalizado";

  useEffect(() => {
    if (warning) warningRef.current?.focus();
  }, [warning]);

  async function save(form: FormData) {
    const selectedSlot = times.length ? requiredValue(form, "slot", "Horario asociado") : "";
    try {
      await onRecord({
        date: requiredValue(form, "date", "Fecha de administración"),
        time: requiredValue(form, "time", "Hora de administración"),
        slot: selectedSlot === "unscheduled" ? "" : selectedSlot,
        notes: fieldValue(form, "notes"),
      }, existing ? requiredValue(form, "reason", "Motivo de la corrección") : "",
      form.has("confirmNearby") ? warning?.confirmation : undefined);
    } catch (error) {
      if (!(error instanceof PossibleDuplicateError)) throw error;
      setWarning(error);
    }
  }

  return (
    <ActionForm label={existing ? "Confirmar corrección" : "Confirmar administración"} onSave={save}
      relatedFields={{ date: ["time", "slot", "confirmNearby"], time: ["confirmNearby"], slot: ["confirmNearby"] }}>
      <p>{existing ? "Se conservarán los datos originales de" : "Confirma que ya administraste"} <strong>{existing?.medication ?? treatment.name}</strong>.</p>
      <p className="rx dose-directions">{existing?.directions ?? treatment.directions}</p>
      {retrospective && <p className="muted">Puedes registrar administraciones realizadas hasta el {formatDate(max)}.</p>}
      <div className="form-grid dose-datetime">
        <FormField label="Fecha de administración" name="date">{(attributes) => (
          <input {...attributes} type="date" value={date} min={treatment.start} max={max} required
            onChange={(event) => { setDate(event.target.value); setSlot(""); setWarning(undefined); }} />
        )}</FormField>
        <Field label="Hora de administración" name="time" type="time" value={existing?.time ?? localTime()} required
          onChange={() => setWarning(undefined)} />
      </div>
      {times.length > 0 && (
        <FormField label="Horario asociado" name="slot">{(attributes) => (
          <select {...attributes} value={slot} required onChange={(event) => { setSlot(event.target.value); setWarning(undefined); }}>
            <option value="" disabled>Selecciona un horario</option>
            {times.map((time) => (
              <option key={time} value={time} disabled={isTaken(time)}>
                {time}{isTaken(time) ? " · Registrada" : !treatment.times.includes(time) ? " · Horario anterior" : ""}
              </option>
            ))}
            <option value="unscheduled">Sin horario asociado</option>
          </select>
        )}</FormField>
      )}
      <Notes rows={2} value={existing?.notes} />
      {existing && <Notes label="Motivo de la corrección" name="reason" rows={2} required />}
      {warning && (
        <div key={warning.confirmation} className="dose-warning" ref={warningRef} tabIndex={-1}>
          <div role="alert">
            <strong>Posible registro duplicado</strong>
            <p>Hay administraciones con una diferencia de hasta {duplicateWindowMinutes} minutos.</p>
            <ul>{warning.records.map((dose) => <li key={dose.id}>{formatDate(dose.date)} · {dose.time}</li>)}</ul>
          </div>
          <FormField label="Confirmo que se trata de otra administración" name="confirmNearby">{(attributes) => (
            <input {...attributes} type="checkbox" required />
          )}</FormField>
        </div>
      )}
    </ActionForm>
  );
}

export function DoseHistory({ doses, onDetail }: { doses: Administration[]; onDetail: (dose: Administration) => void }) {
  return doses.length ? (
    <ul className="record-list">
      {doses.map((dose) => (
        <li key={dose.id}>
          <div className="record-line">
            <strong>{dose.medication}</strong>
            <Badge variant="secondary" className={`tag ${dose.status === "Anulada" ? "pending" : "done"}`}>{dose.status}</Badge>
          </div>
          <p className="muted"><time dateTime={`${dose.date}T${dose.time}`}>{formatDate(dose.date)} · {dose.time}</time>
            {dose.slot && ` · Horario ${dose.slot}`}
          </p>
          <p>{dose.directions}</p>
          {dose.notes && <p className="preserve-lines">{dose.notes}</p>}
          <Button className="secondary-action history-action" variant="outline" type="button"
            aria-label={`Ver administración de ${dose.medication} del ${formatDate(dose.date)} a las ${dose.time}`}
            onClick={() => onDetail(dose)}>Ver administración</Button>
        </li>
      ))}
    </ul>
  ) : <p className="empty">Aún no hay administraciones registradas.</p>;
}

export function DoseDetail({ dose }: { dose: Administration }) {
  return (
    <>
      <Facts entries={[
        { label: "Medicamento", value: dose.medication },
        { label: "Indicación registrada", value: dose.directions },
        { label: "Estado", value: dose.status },
        { label: "Fecha y hora", value: `${formatDate(dose.date)} · ${dose.time}` },
        { label: "Horario asociado", value: dose.slot },
        { label: "Observaciones", value: dose.notes },
      ]} />
      {Boolean(dose.revisions?.length) && (
        <>
          <h3>Historial de cambios</h3>
          <ol className="record-list">
            {dose.revisions?.map((revision, index) => (
              <li key={index}>
                <strong>{revision.kind} · {formatRevisionTime(revision.at)}</strong>
                <p className="preserve-lines">{revision.reason}</p>
                <p className="muted">Registro anterior · {formatDate(revision.previous.date)} · {revision.previous.time}</p>
                <p className="muted">Horario anterior · {revision.previous.slot || "Sin horario asociado"}</p>
                {revision.previous.notes && <p className="preserve-lines">{revision.previous.notes}</p>}
              </li>
            ))}
          </ol>
        </>
      )}
    </>
  );
}

export function Treatment({ treatment, doses, today, full = false, onOpen }: {
  treatment: Medication;
  doses: Administration[];
  today: string;
  full?: boolean;
  onOpen: () => void;
}) {
  const status = treatmentStatus(treatment, today);
  const todayDoses = doses.filter((dose) => dose.date === today && dose.status !== "Anulada");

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
        <Button className="primary" type="button" onClick={onOpen}>
          {status === "Finalizado" ? "Registrar administración anterior" : "Registrar administración"}
        </Button>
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
