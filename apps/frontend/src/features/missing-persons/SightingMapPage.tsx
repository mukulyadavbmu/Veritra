import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { missingPersonApi, type MissingPerson } from "./missing-person.api";

export function SightingMapPage() {
  const { id = "" } = useParams();
  const [person, setPerson] = useState<MissingPerson | null>(null);
  useEffect(() => { missingPersonApi.get(id).then(setPerson).catch(console.error); }, [id]);
  if (!person) return <p className="text-sm text-neutral-600">Loading sightings...</p>;
  return (
    <section className="space-y-4">
      <h1 className="text-2xl font-semibold">Sighting Map View</h1>
      <div className="grid gap-4 lg:grid-cols-2">
        {person.sightings.map((sighting) => (
          <div key={sighting.id} className="rounded border border-line bg-white p-4">
            <p className="font-medium">{sighting.locationDescription}</p>
            <p className="text-sm text-neutral-600">Coordinates: {sighting.latitude}, {sighting.longitude}</p>
            <p className="text-xs text-neutral-500">{new Date(sighting.sightedAt).toLocaleString()}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
