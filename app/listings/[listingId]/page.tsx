import getCurrentUser from "@/app/actions/getCurrentUser";
import getListingById from "@/app/actions/getListingById";
import getReservations from "@/app/actions/getReservations";
import prisma from "@/app/libs/prismadb";

import ClientOnly from "@/app/components/ClientOnly";
import EmptyState from "@/app/components/EmptyState";

import ListingClient from "./ListingClient";

interface IParams {
  listingId?: string;
}

const ListingPage = async ({ params }: { params: Promise<IParams> }) => {
  const resolvedParams = await params;
  const listing = await getListingById(resolvedParams);
  const reservations = await getReservations(resolvedParams);
  const currentUser = await getCurrentUser();
  const completedStay =
    listing && currentUser
      ? await prisma.reservation.findFirst({
          where: {
            listingId: listing.id,
            userId: currentUser.id,
            paymentStatus: "PAID",
            endDate: { lt: new Date() },
          },
          select: { id: true },
        })
      : null;

  if (!listing) {
    return (
      <ClientOnly>
        <EmptyState />
      </ClientOnly>
    );
  }

  return (
    <ClientOnly>
      <ListingClient
        listing={listing}
        reservations={reservations}
        currentUser={currentUser}
        canReview={Boolean(completedStay)}
      />
    </ClientOnly>
  );
};

export default ListingPage;
