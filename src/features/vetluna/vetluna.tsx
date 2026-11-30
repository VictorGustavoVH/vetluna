"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Agenda, CareBanner, CareDetail, CarePage, overdueCareLink } from "./agenda";
import {
  careStatus, doseValues, forPet, formatDate, localDate, sectionOrder, sections, treatmentStatus,
  type Administration, type Care, type Medication, type Pet, type Section, type VetData,
} from "./data";
import { validateDose } from "./dose-validation";
import { ActionForm, CareForm, FieldError, MedicationForm, Notes, PetForm, requiredValue } from "./forms";
import { BottomNav, DesktopSidebar, MobileHeader, Shortcuts } from "./navigation";
import { PetRecord } from "./record";
import { PetProfile, Icon } from "./shared";
import { Share } from "./share";
import { initializeVetData, restoreDemo, updateVetData, useVetData } from "./store";
import { DoseDetail, DoseForm, DoseHistory, Treatment, TreatmentList } from "./treatment";

type OpenDialog =
  | { kind: "menu" | "reset" }
  | { kind: "pet-form"; id?: string }
  | { kind: "pet-delete"; id: string }
  | { kind: "care-form" | "treatment-form"; petId: string; id?: string }
  | { kind: "care" | "care-delete" | "treatment" | "treatment-finish"; petId: string; id: string }
  | { kind: "dose"; petId: string; id: string; fromTreatment?: boolean }
  | { kind: "dose-detail"; petId: string; id: string; fromTreatment?: boolean }
  | { kind: "dose-edit" | "dose-void"; petId: string; id: string; fromTreatment?: boolean; revisionCount: number };

function getHash() { return window.location.hash; }

function subscribeToSection(update: () => void) {
  function onHashChange() {
    update();
    window.scrollTo(0, 0);
    document.getElementById("vetluna-title")?.focus({ preventScroll: true });
  }

  window.addEventListener("hashchange", onHashChange);
  return () => window.removeEventListener("hashchange", onHashChange);
}

function Modal({ title, step, onClose, onBack, children }: {
  title: string;
  step?: string;
  onClose: () => void;
  onBack?: () => void;
  children: ReactNode;
}) {
  const previousFocus = useRef<HTMLElement | null>(null);
  const openingHash = useRef("");
  const heading = useRef<HTMLHeadingElement>(null);
  const content = useRef<HTMLDivElement>(null);

  useEffect(() => {
    content.current?.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [step, title]);

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        className="vetluna-dialog"
        overlayClassName="vetluna-backdrop"
        showCloseButton={false}
        aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          openingHash.current = window.location.hash;
          heading.current?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          const target = previousFocus.current?.isConnected && openingHash.current === window.location.hash
            ? previousFocus.current : document.getElementById("vetluna-title");
          target?.focus({ preventScroll: true });
        }}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <header className="vetluna-dialog-heading">
          <div>
            {onBack && <button className="dialog-back" type="button" onClick={onBack}><ChevronLeft aria-hidden="true" /> Volver al detalle</button>}
            <DialogTitle ref={heading} tabIndex={-1}>{title}</DialogTitle>
          </div>
          <DialogClose asChild>
            <button className="plain" type="button" aria-label="Cerrar">
              <Icon name="x" />
            </button>
          </DialogClose>
        </header>
        <div className="vetluna-dialog-body" ref={content}>
          <div key={step ?? title}>{children}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function findRecord<T extends { id: string }>(records: T[], id: string) {
  const record = records.find((item) => item.id === id);
  if (!record) throw new Error("Este registro ya no está disponible. Cierra el formulario y revisa el expediente.");
  return record;
}

function replaceRecord<T extends { id: string }>(records: T[], record: T, editing: boolean) {
  if (!editing) return [...records, record];
  findRecord(records, record.id);
  return records.map((item) => item.id === record.id ? record : item);
}

function useToday() {
  const [today, setToday] = useState("");
  useEffect(() => {
    const update = () => setToday(localDate());
    const now = new Date();
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const timer = window.setTimeout(update, next.getTime() - now.getTime() + 30);
    update();
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [today]);
  return today;
}

export function VetLuna() {
  const hash = useSyncExternalStore(subscribeToSection, getHash, () => "");
  const route = sectionOrder.find((section) => `#${section}` === hash.split("?")[0]) ?? "inicio";
  const showOverdue = hash === overdueCareLink;
  const data = useVetData();
  const today = useToday();
  const [modal, setModal] = useState<OpenDialog | null>(null);
  const [notice, setNotice] = useState("");
  const [storageError, setStorageError] = useState("");
  const noticeTimer = useRef<number>(undefined);
  const title = sections[route].title;

  useEffect(() => {
    document.title = `VetLuna · ${title}`;
  }, [title]);

  useEffect(() => {
    void initializeVetData().catch((error: Error) => setStorageError(error.message));
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    return () => window.clearTimeout(noticeTimer.current);
  }, []);

  function notify(message: string) {
    window.clearTimeout(noticeTimer.current);
    setNotice(message);
    noticeTimer.current = window.setTimeout(() => setNotice(""), 4500);
  }

  async function commit(change: (data: VetData) => VetData, message: string) {
    await updateVetData(change);
    setStorageError("");
    setModal(null);
    notify(message);
  }

  return (
    <SidebarProvider className="vetluna-layout" enableKeyboardShortcut={false}>
      <a className="skip-link" href="#vetluna-main" onClick={(event) => {
        event.preventDefault();
        document.getElementById("vetluna-title")?.focus();
      }}>Ir al contenido</a>
      <DesktopSidebar route={route} />
      <MobileHeader onMenu={() => setModal({ kind: "menu" })} />
      <main id="vetluna-main">
        <header>
          <h1 id="vetluna-title" tabIndex={-1}>{title}</h1>
          {today && <time dateTime={today}>{formatDate(today)}</time>}
        </header>
        {storageError && <p className="form-error" role="alert">{storageError}</p>}
        {!data || !today ? <p className="empty" role="status">Cargando datos de VetLuna…</p>
          : "error" in data ? (!storageError && <p className="form-error" role="alert">{data.error}</p>)
          : <Workspace data={data} today={today} route={route} showOverdue={showOverdue} modal={modal} setModal={setModal} notify={notify} commit={commit} />}
      </main>
      <BottomNav route={route} />

      {modal?.kind === "menu" && (
        <Modal title="Menú" onClose={() => setModal(null)}>
          <nav aria-label="Menú"><Shortcuts links={sectionOrder} onNavigate={() => setModal(null)} /></nav>
        </Modal>
      )}
      <div id="notice" role="status">{notice}</div>
    </SidebarProvider>
  );
}

function Workspace({ data, today, route, showOverdue, modal, setModal, notify, commit }: {
  data: VetData;
  today: string;
  route: Section;
  showOverdue: boolean;
  modal: OpenDialog | null;
  setModal: (modal: OpenDialog | null) => void;
  notify: (message: string) => void;
  commit: (change: (data: VetData) => VetData, message: string) => Promise<void>;
}) {
  const pet = data.pets.find(({ id }) => id === data.selectedId) ?? data.pets[0];
  const petId = pet?.id ?? "";
  const records = forPet(data, petId);
  const active = records.treatments.filter((item) => treatmentStatus(item, today) === "Activo");
  const pending = records.cares.filter((item) => !item.completedOn && item.date >= today);
  const overdue = records.cares.filter((item) => careStatus(item, today) === "Vencido");
  const showCare = (care: Care) => setModal({ kind: "care", petId, id: care.id });
  const showTreatment = (treatment: Medication) => setModal({ kind: "treatment", petId, id: treatment.id });
  const showDose = (treatment: Medication) => setModal({ kind: "dose", petId, id: treatment.id });
  const showDoseDetail = (dose: Administration) => setModal({ kind: "dose-detail", petId, id: dose.id });
  const dosesFor = (treatment: Medication) => records.doses.filter((dose) => dose.treatmentId === treatment.id);

  return (
    <>
      {route === "inicio" && <p className="welcome">Te damos la bienvenida a VetLuna.</p>}
      <div className="pet-toolbar">
        {pet && (
          <label className="field">
            Mascota seleccionada
            <select value={pet.id} onChange={(event) => {
              const id = event.target.value;
              void updateVetData((current) => ({ ...current, selectedId: findRecord(current.pets, id).id }))
                .catch((error: Error) => notify(error.message));
            }}>
              {data.pets.map((item) => <option value={item.id} key={item.id}>{item.name}{item.demo ? " · Demostración" : ""}</option>)}
            </select>
          </label>
        )}
        {(!pet || route === "inicio" || route === "expediente") && (
          <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "pet-form" })}>Registrar mascota</Button>
        )}
      </div>

      {!pet && <p className="empty">Registra una mascota o restaura la demostración para empezar.</p>}
      {pet && route === "inicio" && (
        <>
          <PetProfile pet={pet} today={today} />
          {pending[0] && <CareBanner care={pending[0]} onDetail={showCare} />}
          <div className="panels">
            <section>
              <h2>Próximos cuidados</h2>
              {pending.length ? <Agenda cares={pending.slice(0, 3)} today={today} onDetail={showCare} />
                : <p className="empty">Sin cuidados próximos</p>}
              {overdue.length > 0 && (
                <section className="dashboard-section overdue-cares" aria-labelledby="overdue-cares-title">
                  <h2 id="overdue-cares-title">Cuidados vencidos <span className="overdue-count">{overdue.length}</span></h2>
                  <Agenda cares={overdue.slice(0, 3)} today={today} onDetail={showCare} />
                  <a className="overdue-link" href={overdueCareLink}>Ver cuidados vencidos</a>
                </section>
              )}
            </section>
            <section>
              <h2>Tratamientos activos</h2>
              {active.length ? active.map((treatment) => (
                <div className="treatment-preview" key={treatment.id}>
                  <h3 className="med">{treatment.name}</h3>
                  <Treatment treatment={treatment} doses={dosesFor(treatment)} today={today} onOpen={() => showDose(treatment)} />
                </div>
              )) : <p className="empty">No hay tratamientos activos.</p>}
            </section>
          </div>
          <section className="dashboard-section">
            <h2>Últimas administraciones</h2>
            <DoseHistory doses={records.doses.slice(0, 3)} onDetail={showDoseDetail} />
          </section>
          <nav className="dashboard-section" aria-label="Accesos rápidos">
            <h2>Accesos rápidos</h2>
            <Shortcuts links={sectionOrder.slice(1)} />
          </nav>
        </>
      )}
      {pet && route !== "inicio" && (
        <div className="single" key={pet.id}>
          <PetProfile pet={pet} today={today} compact={route !== "expediente"} />
          {route === "expediente" && (
            <PetRecord pet={pet} records={records} today={today}
              onEdit={() => setModal({ kind: "pet-form", id: pet.id })}
              onDelete={() => setModal({ kind: "pet-delete", id: pet.id })}
              onCare={showCare} onTreatment={showTreatment} onDose={showDoseDetail} />
          )}
          {route === "cuidados" && (
            <CarePage key={String(showOverdue)} cares={records.cares} today={today} onDetail={showCare} showOverdue={showOverdue}
              onAdd={() => setModal({ kind: "care-form", petId })} />
          )}
          {route === "tratamientos" && (
            <>
              <Button className="primary page-action" type="button" onClick={() => setModal({ kind: "treatment-form", petId })}>Registrar tratamiento</Button>
              {(["Activo", "Programado", "Finalizado"] as const).map((status, index) => (
                <section key={status} className="dashboard-section">
                  <h2>{["Activos", "Programados", "Anteriores"][index]}</h2>
                  <TreatmentList treatments={records.treatments.filter((item) => treatmentStatus(item, today) === status)}
                    today={today} onDetail={showTreatment} />
                </section>
              ))}
            </>
          )}
          {route === "compartir" && <Share pet={pet} records={records} today={today} notify={notify} />}
        </div>
      )}
      {(!pet || route === "expediente") && (
        <footer className="local-settings">
          <p>Los datos se guardan en este navegador.</p>
          <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "reset" })}>
            Restaurar demostración
          </Button>
        </footer>
      )}
      {modal && modal.kind !== "menu" && (
        <RecordDialog data={data} today={today} modal={modal} setModal={setModal} commit={commit} />
      )}
    </>
  );
}

function RecordDialog({ data, today, modal, setModal, commit }: {
  data: VetData;
  today: string;
  modal: OpenDialog;
  setModal: (modal: OpenDialog | null) => void;
  commit: (change: (data: VetData) => VetData, message: string) => Promise<void>;
}) {
  const close = () => setModal(null);
  const petId = "petId" in modal ? modal.petId : "id" in modal ? modal.id : undefined;
  const pet = data.pets.find((item) => item.id === petId);
  const id = "id" in modal ? modal.id : undefined;
  const care = data.cares.find((item) => item.id === id && item.petId === petId);
  const dose = data.doses.find((item) => item.id === id && item.petId === petId);
  const treatment = data.treatments.find((item) => item.id === (dose?.treatmentId ?? id) && item.petId === petId);
  let back: (() => void) | undefined;
  if (care && (modal.kind === "care-delete" || modal.kind === "care-form")) {
    back = () => setModal({ kind: "care", petId: care.petId, id: care.id });
  }
  if (treatment && (modal.kind === "treatment-form" || modal.kind === "treatment-finish" || (modal.kind === "dose" && modal.fromTreatment))) {
    back = () => setModal({ kind: "treatment", petId: treatment.petId, id: treatment.id });
  }
  if (treatment && modal.kind === "dose-detail" && modal.fromTreatment) {
    back = () => setModal({ kind: "treatment", petId: treatment.petId, id: treatment.id });
  }
  if (dose && (modal.kind === "dose-edit" || modal.kind === "dose-void")) {
    back = () => setModal({ kind: "dose-detail", petId: dose.petId, id: dose.id, fromTreatment: modal.fromTreatment });
  }
  const doses = treatment ? forPet(data, treatment.petId).doses.filter((item) => item.treatmentId === treatment.id) : [];
  let title = "Registro no disponible";
  let body: ReactNode = <p>El registro ya no está disponible. Cierra esta ventana y revisa el expediente.</p>;

  if (modal.kind === "reset") {
    title = "Restaurar demostración";
    body = <ActionForm label="Restaurar datos de Luna" onCancel={close} onSave={() => commit(restoreDemo, "Demostración restaurada")}>
      <p>Se reemplazarán el perfil y los registros de Luna por los datos ficticios iniciales. Las demás mascotas conservarán su información.</p>
    </ActionForm>;
  }

  if (modal.kind === "pet-form" && (!id || pet)) {
    title = pet ? "Editar mascota" : "Registrar mascota";
    body = <PetForm pet={pet} today={today} onSave={(values) => commit((current) => {
      const original = id ? findRecord(current.pets, id) : undefined;
      const record: Pet = { ...values, id: original?.id ?? newId("VL"), demo: original?.demo ?? false };
      return { ...current, pets: replaceRecord(current.pets, record, Boolean(id)), selectedId: record.id };
    }, pet ? "Mascota actualizada" : "Mascota registrada")} />;
  }

  if (modal.kind === "pet-delete" && pet) {
    title = "Eliminar mascota";
    body = <ActionForm label="Confirmar eliminación" onCancel={close} onSave={() => commit((current) => {
      findRecord(current.pets, pet.id);
      const pets = current.pets.filter((item) => item.id !== pet.id);
      return {
        ...current, pets,
        selectedId: current.selectedId === pet.id ? (pets[0]?.id ?? "") : current.selectedId,
        cares: current.cares.filter((item) => item.petId !== pet.id),
        treatments: current.treatments.filter((item) => item.petId !== pet.id),
        doses: current.doses.filter((item) => item.petId !== pet.id),
      };
    }, "Mascota eliminada")}>
      <p>Se eliminarán el expediente y todos los registros de <strong>{pet.name}</strong> de este navegador.</p>
    </ActionForm>;
  }

  if (pet && modal.kind === "care-form" && (!id || care)) {
    title = care ? "Editar cuidado" : "Registrar cuidado";
    body = <CareForm care={care} onSave={(values) => commit((current) => {
      findRecord(current.pets, pet.id);
      const record: Care = { ...values, petId: pet.id, id: id ?? newId("care") };
      return { ...current, cares: replaceRecord(current.cares, record, Boolean(id)) };
    }, care ? "Cuidado actualizado" : "Cuidado registrado")} />;
  }

  if (pet && care && modal.kind === "care") {
    title = care.name;
    body = <>
      <p className="muted">{pet.name}{pet.demo && " · Demostración"}</p>
      <CareDetail care={care} today={today} />
      {!care.completedOn && <ActionForm label="Marcar como realizado" onSave={() => commit((current) => {
        const latest = findRecord(current.cares, care.id);
        return { ...current, cares: replaceRecord(current.cares, { ...latest, completedOn: latest.completedOn || localDate() }, true) };
      }, "Cuidado marcado como realizado")} />}
      <div className="actions">
        <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "care-form", petId: pet.id, id: care.id })}>Editar cuidado</Button>
        <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "care-delete", petId: pet.id, id: care.id })}>Eliminar cuidado</Button>
      </div>
    </>;
  }

  if (care && modal.kind === "care-delete") {
    title = "Eliminar cuidado";
    body = <ActionForm label="Confirmar eliminación" onCancel={back ?? close} onSave={() => commit((current) => {
      findRecord(current.cares, care.id);
      return { ...current, cares: current.cares.filter((item) => item.id !== care.id) };
    }, "Cuidado eliminado")}>
      <p>Se eliminará <strong>{care.name}</strong> del expediente de {pet?.name}.</p>
    </ActionForm>;
  }

  if (pet && modal.kind === "treatment-form" && (!id || treatment)) {
    title = treatment ? "Editar tratamiento" : "Registrar tratamiento";
    body = <MedicationForm treatment={treatment} onSave={(values) => commit((current) => {
      findRecord(current.pets, pet.id);
      const latest = id ? findRecord(current.treatments, id) : undefined;
      if (latest) {
        const validDates = current.doses.filter((item) => item.treatmentId === id && item.status !== "Anulada").map((item) => item.date);
        if (validDates.some((date) => date < values.start) || (latest.finishedOn && latest.finishedOn < values.start)) {
          throw new FieldError("start", "El inicio debe incluir las administraciones válidas y ser anterior o igual al cierre.");
        }
        if (validDates.some((date) => date > values.end)) {
          throw new FieldError("end", "La fecha de finalización debe incluir las administraciones válidas.");
        }
      }
      const record: Medication = { ...values, petId: pet.id, id: id ?? newId("treatment"), finishedOn: latest?.finishedOn ?? "" };
      return { ...current, treatments: replaceRecord(current.treatments, record, Boolean(id)) };
    }, treatment ? "Tratamiento actualizado" : "Tratamiento registrado")} />;
  }

  if (pet && treatment && modal.kind === "treatment") {
    title = treatment.name;
    body = <>
      <p className="muted">{pet.name}{pet.demo && " · Demostración"}</p>
      <Treatment full treatment={treatment} doses={doses} today={today}
        onOpen={() => setModal({ kind: "dose", petId: pet.id, id: treatment.id, fromTreatment: true })} />
      <div className="actions">
        <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "treatment-form", petId: pet.id, id: treatment.id })}>Editar tratamiento</Button>
        {treatmentStatus(treatment, today) === "Activo" &&
          <Button className="secondary-action" variant="outline" type="button" onClick={() => setModal({ kind: "treatment-finish", petId: pet.id, id: treatment.id })}>Finalizar tratamiento</Button>}
      </div>
      <h3>Historial de administraciones</h3>
      <DoseHistory doses={doses} onDetail={(item) => setModal({ kind: "dose-detail", petId: pet.id, id: item.id, fromTreatment: true })} />
    </>;
  }

  if (treatment && modal.kind === "treatment-finish") {
    title = "Finalizar tratamiento";
    body = <ActionForm label="Confirmar finalización" onCancel={back ?? close} onSave={() => commit((current) => {
      const latest = findRecord(current.treatments, treatment.id);
      const date = localDate();
      if (treatmentStatus(latest, date) !== "Activo") throw new Error("Solo se puede finalizar un tratamiento activo.");
      return { ...current, treatments: replaceRecord(current.treatments, { ...latest, finishedOn: date }, true) };
    }, "Tratamiento finalizado")}>
      <p>Confirma el cierre del registro de <strong>{treatment.name}</strong>. Las administraciones quedarán en el historial.</p>
    </ActionForm>;
  }

  if (pet && treatment && modal.kind === "dose") {
    title = treatmentStatus(treatment, today) === "Finalizado" ? "Registrar administración anterior" : "Registrar administración";
    body = <>
      <p className="muted">{pet.name}{pet.demo && " · Demostración"}</p>
      <DoseForm treatment={treatment} doses={doses} onRecord={(values, _reason, confirmation) => commit((current) => {
        const latest = findRecord(current.treatments, treatment.id);
        if (latest.name !== treatment.name || latest.directions !== treatment.directions) {
          throw new Error("La indicación cambió. Vuelve a abrir el formulario y revísala antes de confirmar.");
        }
        validateDose(current.doses, latest, values, undefined, confirmation);
        const record: Administration = {
          ...values, id: newId("dose"), petId: latest.petId, treatmentId: latest.id,
          medication: latest.name, directions: latest.directions, status: "Registrada",
        };
        return { ...current, doses: [...current.doses, record] };
      }, "Administración registrada")} />
    </>;
  }

  if (dose && modal.kind === "dose-detail") {
    const openRevision = (kind: "dose-edit" | "dose-void") => setModal({
      ...modal, kind, revisionCount: dose.revisions?.length ?? 0,
    });
    title = "Detalle de administración";
    body = <>
      <p className="muted">{pet?.name}</p>
      <DoseDetail dose={dose} />
      {dose.status !== "Anulada" && <div className="actions">
        <Button className="primary" type="button" onClick={() => openRevision("dose-edit")}>Corregir administración</Button>
        <Button className="secondary-action" variant="outline" type="button" onClick={() => openRevision("dose-void")}>Anular administración</Button>
      </div>}
    </>;
  }

  if (dose && (modal.kind === "dose-edit" || modal.kind === "dose-void")) {
    const revise = (kind: "Corregida" | "Anulada", reason: string, values?: ReturnType<typeof doseValues>, confirmation?: string) => commit((current) => {
      const latest = findRecord(current.doses, dose.id);
      if (latest.status === "Anulada" || (latest.revisions?.length ?? 0) !== modal.revisionCount) {
        throw new Error("Este registro cambió. Vuelve al detalle y revísalo antes de continuar.");
      }
      if (values) validateDose(current.doses, findRecord(current.treatments, latest.treatmentId), values, latest, confirmation);
      const revised: Administration = {
        ...latest, ...values, status: kind,
        revisions: [...(latest.revisions ?? []), { kind, reason, at: new Date().toISOString(), previous: doseValues(latest) }],
      };
      return { ...current, doses: replaceRecord(current.doses, revised, true) };
    }, `Administración ${kind.toLowerCase()}`);
    if (modal.kind === "dose-edit" && treatment) {
      title = "Corregir administración";
      body = <DoseForm existing={dose} treatment={treatment} doses={doses}
        onRecord={(values, reason, confirmation) => revise("Corregida", reason, values, confirmation)} />;
    }
    if (modal.kind === "dose-void") {
      title = "Anular administración";
      body = <ActionForm label="Confirmar anulación" onCancel={back ?? close}
        onSave={(form) => revise("Anulada", requiredValue(form, "reason", "Motivo de la anulación"))}>
        <p>La administración de <strong>{dose.medication}</strong> del {formatDate(dose.date)} a las {dose.time} quedará en el historial como anulada.</p>
        <Notes label="Motivo de la anulación" name="reason" required />
      </ActionForm>;
    }
  }

  return <Modal title={title} step={modal.kind} onClose={close} onBack={back}>{body}</Modal>;
}

function newId(prefix: string) {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const suffix = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${suffix}`;
}
