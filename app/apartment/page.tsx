import { Suspense } from "react";
import { ApartmentView } from "@/app/apartment/ApartmentView";
import { getApartmentFuture, getCurrentResident } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function ApartmentPage() {
  const resident = await getCurrentResident();
  const apartment = await getApartmentFuture(resident.id);

  return (
    // useSearchParams (tour state in the URL) needs a Suspense boundary.
    <Suspense fallback={null}>
      <ApartmentView apartment={apartment} />
    </Suspense>
  );
}
