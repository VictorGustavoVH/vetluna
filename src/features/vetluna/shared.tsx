import Image from "next/image";
import { Cat, PawPrint } from "lucide-react";
import type { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";
import { petAge, type Pet } from "./data";

export function Icon({
  name,
  className = "icon",
}: {
  name: string;
  className?: string;
}) {
  return (
    <Image
      src={`/vetluna-assets/${name}.svg`}
      className={className}
      width={24}
      height={24}
      alt=""
      loading="eager"
    />
  );
}

export function PetProfile({ pet, today, compact = false }: { pet: Pet; today: string; compact?: boolean }) {
  const species = pet.species.toLocaleLowerCase("es-MX").normalize("NFD").replace(/\p{Diacritic}/gu, "");
  const Avatar = /\b(gato|gata|felino|felina)\b/.test(species) ? Cat : PawPrint;
  const dog = /\b(perro|perra|canino|canina)\b/.test(species);
  const photo = pet.photo || dog ? (
    <Image
      src={pet.photo || "/vetluna-assets/dog.svg"}
      alt={pet.photo ? `Foto de ${pet.name}` : ""}
      width={compact ? 45 : 166}
      height={compact ? 45 : 166}
      loading="eager"
      unoptimized
    />
  ) : <Avatar className="pet-avatar" aria-hidden="true" />;

  if (compact) {
    return (
      <div className="compact">
        {photo}
        <span>{pet.name}<span className="profile-id"> · {pet.id}</span>{pet.demo && " · Demostración"}</span>
      </div>
    );
  }

  return (
    <div className="pet">
      {photo}
      <div className="pet-details">
        <Separator orientation="vertical" className="pet-divider" />
        <h2>{pet.name}</h2>
        <p>
          {[pet.species, pet.breed, petAge(pet.birth, today), pet.weight && `${pet.weight} kg`].filter(Boolean).join(" · ")}
        </p>
        <p className="profile-meta"><span className="profile-id">ID {pet.id}</span>{pet.demo && <span className="profile-demo">Demostración</span>}</p>
      </div>
    </div>
  );
}

export function Facts({
  entries,
}: {
  entries: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="facts">
      {entries.map(({ label, value }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value || "Sin registrar"}</dd>
        </div>
      ))}
    </dl>
  );
}
