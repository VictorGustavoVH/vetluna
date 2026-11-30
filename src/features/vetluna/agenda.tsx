import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { careStatus, careTypes, formatDate, type Care } from "./data";
import { Facts, Icon } from "./shared";

type AgendaProps = { cares: Care[]; today: string; onDetail: (care: Care) => void };

function CareBadge({ care, today }: { care: Care; today: string }) {
  const status = careStatus(care, today);
  const style = status === "Realizado" ? "done" : status === "Vencido" ? "overdue" : status === "Pendiente" ? "pending" : "";
  return <Badge variant="secondary" className={`tag ${style}`}>{status}</Badge>;
}

export function CareBanner({ care, onDetail }: { care: Care; onDetail: AgendaProps["onDetail"] }) {
  return (
    <button className="banner" type="button" onClick={() => onDetail(care)}>
      <Icon name="calendar-event" />
      <span>
        <small>Próximo cuidado</small>
        <strong>{care.name}</strong>
      </span>
      <b><time dateTime={care.date}>{formatDate(care.date, { day: "numeric", month: "long" })}</time></b>
    </button>
  );
}

export function Agenda({ full = false, cares, today, onDetail }: AgendaProps & { full?: boolean }) {
  const descriptionId = useId();
  if (!cares.length) return <p className="empty">Todavía no hay cuidados registrados para esta mascota.</p>;
  return (
    <div className="rows">
      {cares.map((care) => (
        <button key={care.id} className={full ? "row full" : "row"} type="button"
          aria-label={`Ver detalle de ${care.name}`} aria-describedby={`${descriptionId}-${care.id}`} onClick={() => onDetail(care)}>
          <span className="sr-only" id={`${descriptionId}-${care.id}`}>{formatDate(care.date)} · {careStatus(care, today)}</span>
          <time className="date" dateTime={care.date} aria-label={formatDate(care.date)}>
            <b>{care.date.slice(-2)}</b>
            <small>{formatDate(care.date, { month: "short" }).replace(".", "").toUpperCase()}</small>
          </time>
          <span className="title">
            {care.name}
            {full && <><small>{care.type} · {formatDate(care.date)}</small><CareBadge care={care} today={today} /></>}
          </span>
          {!full && <CareBadge care={care} today={today} />}
          <Icon name="chevron-right" />
        </button>
      ))}
    </div>
  );
}

export const overdueCareLink = "#cuidados?vencidos";

export function CarePage({ cares, today, onDetail, onAdd, showOverdue }: AgendaProps & { onAdd: () => void; showOverdue: boolean }) {
  const [status, setStatus] = useState(showOverdue ? "Vencido" : "");
  const [type, setType] = useState("");
  const filtered = cares.filter((care) => (!status || careStatus(care, today) === status) && (!type || care.type === type));

  return (
    <>
      <Button className="primary page-action" type="button" onClick={onAdd}>Registrar cuidado</Button>
      <div className="form-grid filters">
        <label className="field">
          Filtrar por estado
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Todos los estados</option>
            {["Próximo", "Pendiente", "Realizado", "Vencido"].map((state) => <option key={state}>{state}</option>)}
          </select>
        </label>
        <label className="field">
          Filtrar por tipo
          <select value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">Todos los tipos</option>
            {careTypes.map((item) => <option key={item}>{item}</option>)}
          </select>
        </label>
      </div>
      {cares.length > 0 && filtered.length === 0 ? (
        <div className="empty">
          <p role="status">Ningún cuidado coincide con los filtros seleccionados.</p>
          <Button className="secondary-action history-action" variant="outline" type="button" onClick={() => {
            setStatus("");
            setType("");
            if (showOverdue) window.location.replace("#cuidados");
          }}>Limpiar filtros</Button>
        </div>
      ) : <Agenda full cares={filtered} today={today} onDetail={onDetail} />}
    </>
  );
}

export function CareDetail({ care, today }: { care: Care; today: string }) {
  return (
    <Facts entries={[
      { label: "Fecha programada", value: formatDate(care.date) },
      { label: "Tipo", value: care.type },
      { label: "Estado", value: <CareBadge care={care} today={today} /> },
      ...(care.completedOn ? [{ label: "Realizado el", value: formatDate(care.completedOn) }] : []),
      { label: "Descripción", value: care.description },
      { label: "Observaciones", value: care.notes },
    ]} />
  );
}
