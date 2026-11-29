import Image from "next/image";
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
  const photo = (
    <Image
      src={pet.photo || "/vetluna-assets/dog.svg"}
      alt={pet.photo ? `Foto de ${pet.name}` : ""}
      width={compact ? 45 : 166}
      height={compact ? 45 : 166}
      loading="eager"
      unoptimized
    />
  );

  if (compact) {
    return (
      <div className="compact">
        {photo}
        <span>{pet.name} · {pet.id}{pet.demo && " · Demostración"}</span>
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
          <br />
          ID {pet.id}{pet.demo && " · Demostración"}
        </p>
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
