"use client";

import { toast } from "react-hot-toast";
import axios from "axios";
import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { SafeReservation, SafeUser } from "@/app/types";

import Heading from "@/app/components/Heading";
import Container from "@/app/components/Container";
import ListingCard from "@/app/components/listings/ListingCard";
import ArrivalDetails from "@/app/components/listings/ArrivalDetails";
import dynamic from "next/dynamic";
import { getCityProfile, getNearbyExperiences } from "@/app/libs/getNearbyExperiences";

interface TripsClientProps {
  reservations: SafeReservation[];
  currentUser?: SafeUser | null;
}

const Map = dynamic(() => import("@/app/components/Map"), { ssr: false });

const TripsClient: React.FC<TripsClientProps> = ({
  reservations,
  currentUser,
}) => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [deletingId, setDeletingId] = useState("");
  const [openHintsId, setOpenHintsId] = useState<string | null>(null);
  const [openMapId, setOpenMapId] = useState<string | null>(null);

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
              <ArrivalDetails
                listingId={reservation.listing.id}
                details={reservation.listing.arrivalDetails}
                isHost={false}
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
                {reservation.listing?.locationValue && (
                  <div className="pt-1 border-t border-neutral-200/80">
                    <button
                      type="button"
                      onClick={() =>
                        setOpenHintsId(
                          openHintsId === reservation.id ? null : reservation.id
                        )
                      }
                      className="text-[11px] text-neutral-600 hover:text-neutral-900 underline underline-offset-2 cursor-pointer"
                    >
                      {openHintsId === reservation.id
                        ? "Hide nearby ideas"
                        : `Local gems around you`}
                    </button>
                    {openHintsId === reservation.id && (() => {
                      const profile = getCityProfile(reservation.listing.locationValue);
                      const hints = getNearbyExperiences(reservation.listing.locationValue);
                      const isMapOpen = openMapId === reservation.id;
                      const stayQuery = encodeURIComponent(reservation.listing.locationValue);
                      const markers = profile
                        ? [
                            { position: profile.center, label: `Stay: ${reservation.listing.locationValue}` },
                            ...hints
                              .filter((h) => Array.isArray(h.coords))
                              .map((h) => ({ position: h.coords as [number, number], label: h.title })),
                          ]
                        : [];

                      return (
                        <div className="mt-2 flex flex-col gap-1.5">
                          <div className="flex items-center justify-between gap-2 text-[10px]">
                            {profile ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setOpenMapId(isMapOpen ? null : reservation.id)
                                }
                                className="text-neutral-700 hover:text-neutral-950 font-medium underline underline-offset-2 cursor-pointer"
                              >
                                {isMapOpen ? "Hide map" : "Show map"}
                              </button>
                            ) : (
                              <span />
                            )}
                            <a
                              href={`https://www.google.com/maps/search/?api=1&query=${stayQuery}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-neutral-600 hover:text-neutral-900 underline underline-offset-2"
                            >
                              Back to stay
                            </a>
                          </div>

                          {isMapOpen && profile && (
                            <div className="my-1">
                            </div>
                          )}

                          {hints.map((hint) => {
                            const spotQuery = encodeURIComponent(
                              hint.coords
                                ? `${hint.coords[0]},${hint.coords[1]}`
                                : `${hint.title}, ${reservation.listing.locationValue}`
                            );

                            return (
                              <div
                                key={hint.id}
                                className="p-2 rounded bg-white border border-neutral-200 flex flex-col gap-1"
                              >
                                <div className="text-[10px] font-semibold text-neutral-400">
                                  {hint.kind}
                                </div>
                                <div className="text-[11px] font-medium text-neutral-800">
                                  {hint.title}
                                </div>
                                <div className="text-[10px] text-neutral-500">
                                  {hint.note}
                                </div>
                                <div className="pt-0.5 flex items-center gap-3 text-[10px]">
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${spotQuery}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-neutral-700 hover:text-neutral-950 underline underline-offset-2"
                                  >
                                    Open spot
                                  </a>
                                  <a
                                    href={`https://www.google.com/maps/search/?api=1&query=${stayQuery}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-neutral-500 hover:text-neutral-800 underline underline-offset-2"
                                  >
                                    Back to stay
                                  </a>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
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
