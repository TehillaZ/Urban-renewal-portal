import { Suspense } from "react";
import { ApartmentView } from "@/app/apartment/ApartmentView";
import { ApartmentPending } from "@/components/resident/ApartmentPending";
import { ResidentLayout } from "@/components/resident/ResidentLayout";
import { findApartmentFuture, getCurrentResident } from "@/lib/data/queries";

export const dynamic = "force-dynamic";

export default async function ApartmentPage() {
  const resident = await getCurrentResident();
  const apartment = await findApartmentFuture(resident.id);

  if (!apartment) {
    return (
      <ResidentLayout active="apartment">
        <ApartmentPending />
      </ResidentLayout>
    );
  }
  return (
    // useSearchParams (tour state in the URL) needs a Suspense boundary.
    <Suspense fallback={null}>
      <ApartmentView apartment={apartment} />
    </Suspense>
  );
}
