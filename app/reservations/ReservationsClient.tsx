"use client";

import { toast } from "react-hot-toast";
import axios from "axios";
import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";

import { SafeReservation, SafeUser } from "@/app/types";
import Heading from "@/app/components/Heading";
import Container from "@/app/components/Container";
import ListingCard from "@/app/components/listings/ListingCard";
import ArrivalDetails from "@/app/components/listings/ArrivalDetails";

interface ReservationsClientProps {
  reservations: any[];
  currentUser?: SafeUser | null;
}

const ReservationsClient: React.FC<ReservationsClientProps> = ({
  reservations,
  currentUser,
}) => {
  const router = useRouter();
  const [deletingId, setDeletingId] = useState("");

  const onCancel = useCallback(
    (id: string) => {
      setDeletingId(id);

      axios
        .delete(`/api/reservations/${id}`)
        .then(() => {
          toast.success("Reservation cancelled");
          router.refresh();
        })
        .catch((error) => {
          toast.error(error?.response?.data?.error || "Something went wrong.");
        })
        .finally(() => {
          setDeletingId("");
        });
    },
    [router]
  );

  return (
    <Container>
      <Heading
        title="Reservations"
        subtitle="Incoming bookings, payment status, and guest arrival requests"
      />
      <div
        className="
          mt-10
          grid
          grid-cols-1
          sm:grid-cols-2
          md:grid-cols-3
          lg:grid-cols-4
          gap-8
        "
      >
        {reservations.map((reservation: any) => {
          const status = reservation.paymentStatus || "PENDING";
          const provider = reservation.paymentProvider || "PENDING";
          const isPaid = status === "PAID";
          const listingMessages: any[] = reservation.listing?.messages || [];
          const hasHandoff = listingMessages.some((m) => m.needsHostHandoff);
          const latestMsg = listingMessages[0];

          return (
            <div key={reservation.id} className="flex flex-col gap-2.5">
              <ListingCard
                data={reservation.listing}
                reservation={reservation}
                actionId={reservation.id}
                onAction={onCancel}
                disabled={deletingId === reservation.id}
                actionLabel="Cancel guest reservation"
                currentUser={currentUser}
              />
              <ArrivalDetails
                listingId={reservation.listing.id}
                details={reservation.listing.arrivalDetails}
                isHost
              />

              <div className="p-3 rounded-xl border border-neutral-200 bg-white text-xs flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-neutral-800">
                    Guest: {reservation.user?.name || "Traveler"}
                  </span>
                  <span
                    className={
                      "px-2 py-0.5 rounded-full text-[10px] font-semibold " +
                      (isPaid
                        ? "bg-emerald-100 text-emerald-800"
                        : status === "FAILED"
                        ? "bg-rose-100 text-rose-800"
                        : "bg-amber-100 text-amber-800")
                    }
                  >
                    {status}
                  </span>
                </div>

                <div className="flex items-center justify-between text-neutral-500">
                  <span>Method: {provider}</span>
                  {reservation.user?.phone && (
                    <span>Tel: {reservation.user.phone}</span>
                  )}
                </div>

                {hasHandoff && (
                  <div className="px-2 py-1 rounded bg-accent-50 text-accent-700 font-semibold text-[11px]">
                    Direct Host Connection Requested
                  </div>
                )}

                {latestMsg && (
                  <div className="p-2 rounded-lg bg-neutral-50 border border-neutral-200 text-neutral-700">
                    <div className="text-[10px] font-semibold text-neutral-500 mb-0.5">
                      Latest arrival note ({latestMsg.senderName}):
                    </div>
                    <div className="line-clamp-2">{latestMsg.body}</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Container>
  );
};

export default ReservationsClient;
