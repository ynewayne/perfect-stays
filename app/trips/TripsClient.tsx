"use client";

import { toast } from "react-hot-toast";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { SafeReservation, SafeUser } from "@/app/types";

import Heading from "@/app/components/Heading";
import Container from "@/app/components/Container";
import ListingCard from "@/app/components/listings/ListingCard";

interface TripsClientProps {
  reservations: SafeReservation[];
  currentUser?: SafeUser | null;
}

const TripsClient: React.FC<TripsClientProps> = ({
  reservations,
  currentUser,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [deletingId, setDeletingId] = useState("");

  useEffect(() => {
    const payment = searchParams?.get("payment");
    const reservationId = searchParams?.get("reservationId");
    const token = searchParams?.get("token");

    if (payment === "paypal" && reservationId && token) {
      axios
        .post("/api/payments/paypal/capture", {
          orderId: token,
          reservationId,
        })
        .then(() => {
          toast.success("PayPal payment confirmed!");
          router.replace("/trips");
          router.refresh();
        })
        .catch(() => {
          toast.error("Could not verify PayPal order.");
        });
    } else if (payment === "success") {
      toast.success("Payment confirmed! Your stay is set.");
      router.replace("/trips");
      router.refresh();
    } else if (payment === "cancelled") {
      toast.error("Payment was cancelled.");
      router.replace("/trips");
    }
  }, [searchParams, router]);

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
        title="Trips"
        subtitle="Where you've been and where you're going"
      />
      <div
        className="
          mt-10
          grid
          grid-cols-1
          sm:grid-cols-2
          md:grid-cols-3
          lg:grid-cols-4
          xl:grid-cols-5
          2xl:grid-cols-6
          gap-8
        "
      >
        {reservations.map((reservation: any) => {
          const status = reservation.paymentStatus || "PENDING";
          const provider = reservation.paymentProvider || "PENDING";
          const isPaid = status === "PAID";

          return (
            <div key={reservation.id} className="flex flex-col gap-2">
              <ListingCard
                data={reservation.listing}
                reservation={reservation}
                actionId={reservation.id}
                onAction={onCancel}
                disabled={deletingId === reservation.id}
                actionLabel="Cancel reservation"
                currentUser={currentUser}
              />
              <div className="px-2 py-1.5 rounded-lg border border-neutral-200 bg-neutral-50 text-xs flex flex-col gap-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-neutral-700">
                    {provider}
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
                {reservation.paymentReference && (
                  <div className="text-[10px] text-neutral-500 truncate">
                    Ref: {reservation.paymentReference}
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

export default TripsClient;
