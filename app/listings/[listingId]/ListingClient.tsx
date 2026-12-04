"use client";

import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-hot-toast";
import { Range } from "react-date-range";
import { useRouter } from "next/navigation";
import { differenceInDays, eachDayOfInterval } from "date-fns";

import useLoginModal from "@/app/hooks/useLoginModal";
import { SafeListing, SafeReservation, SafeReview, SafeUser } from "@/app/types";
import ListingReviews from "@/app/components/listings/ListingReviews";
import ContactHostBox from "@/app/components/listings/ContactHostBox";

import Container from "@/app/components/Container";
import { categories } from "@/app/components/navbar/Categories";
import ListingHead from "@/app/components/listings/ListingHead";
import ListingInfo from "@/app/components/listings/ListingInfo";
import ListingReservation, { PaymentMethod } from "@/app/components/listings/ListingReservation";

const initialDateRange = {
  startDate: new Date(),
  endDate: new Date(),
  key: "selection",
};

interface ListingClientProps {
  reservations?: SafeReservation[];
  canReview: boolean;
  listing: SafeListing & {
    user: SafeUser;
    reviews?: SafeReview[];
  };
  currentUser?: SafeUser | null;
}

const ListingClient: React.FC<ListingClientProps> = ({
  listing,
  reservations = [],
  currentUser,
  canReview,
}) => {
  const loginModal = useLoginModal();
  const router = useRouter();

  const disabledDates = useMemo(() => {
    let dates: Date[] = [];

    reservations.forEach((reservation: any) => {
      const range = eachDayOfInterval({
        start: new Date(reservation.startDate),
        end: new Date(reservation.endDate),
      });

      dates = [...dates, ...range];
    });

    return dates;
  }, [reservations]);

  const category = useMemo(() => {
    return categories.find((items) => items.label === listing.category);
  }, [listing.category]);

  const [isLoading, setIsLoading] = useState(false);
  const [totalPrice, setTotalPrice] = useState(listing.price);
  const [dateRange, setDateRange] = useState<Range>(initialDateRange);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("MPESA");
  const [mpesaPhone, setMpesaPhone] = useState<string>(currentUser?.phone || "");
  const numberOfNights = useMemo(() => {
    if (!dateRange.startDate || !dateRange.endDate) return 1;
    return Math.max(1, differenceInDays(dateRange.endDate, dateRange.startDate));
  }, [dateRange]);

  const onCreateReservation = useCallback(() => {
    if (!currentUser) {
      return loginModal.onOpen();
    }
    setIsLoading(true);

    axios
      .post("/api/reservations", {
        totalPrice,
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        listingId: listing?.id,
        paymentProvider: paymentMethod,
        mpesaPhone,
      })
      .then((res) => {
        const data = res.data || {};
        if (data.checkoutUrl) {
          window.location.href = data.checkoutUrl;
          return;
        }
        toast.success(
          data.message || "Reservation created! Complete payment prompt if sent."
        );
        setDateRange(initialDateRange);
        router.push("/trips");
      })
      .catch(() => {
        toast.error("Something went wrong.");
      })
      .finally(() => {
        setIsLoading(false);
      });
  }, [totalPrice, dateRange, listing?.id, router, currentUser, loginModal]);

  useEffect(() => {
    if (dateRange.startDate && dateRange.endDate) {
      const dayCount = differenceInDays(dateRange.endDate, dateRange.startDate);

      if (dayCount && listing.price) {
        setTotalPrice(dayCount * listing.price);
      } else {
        setTotalPrice(listing.price);
      }
    }
  }, [dateRange, listing.price]);

  return (
    <Container>
      <div
        className="
          max-w-screen-lg 
          mx-auto
        "
      >
        <div className="flex flex-col gap-6">
          <ListingHead
            title={listing.title}
            imageSrc={listing.imageSrc}
            imageUrls={listing.imageUrls}
            locationValue={listing.locationValue}
            id={listing.id}
            currentUser={currentUser}
          />
          <div
            className="
              grid 
              grid-cols-1 
              md:grid-cols-7 
              md:gap-10 
              mt-6
            "
          >
            <ListingInfo
              user={listing.user}
              category={category}
              description={listing.description}
              roomCount={listing.roomCount}
              guestCount={listing.guestCount}
              bathroomCount={listing.bathroomCount}
              locationValue={listing.locationValue}
              amenities={listing.amenities}
              houseRules={listing.houseRules}
              instantBook={listing.instantBook}
            />
            <div
              className="
                order-first 
                mb-10 
                md:order-last 
                md:col-span-3
              "
            >
              <ListingReservation
                listingId={listing.id}
                price={listing.price}
                totalPrice={totalPrice}
                numberOfNights={numberOfNights}
                onChangeDate={(value) => setDateRange(value)}
                dateRange={dateRange}
                onSubmit={onCreateReservation}
                disabled={isLoading}
                disabledDates={disabledDates}
                paymentMethod={paymentMethod}
                onChangePaymentMethod={setPaymentMethod}
                mpesaPhone={mpesaPhone}
                onChangeMpesaPhone={setMpesaPhone}
              />
            </div>
          </div>
        </div>
        <div id="contact-host" className="scroll-mt-28">
          <ContactHostBox
            listingId={listing.id}
            listingTitle={listing.title}
            host={listing.user}
            currentUser={currentUser}
          />
        </div>
        <ListingReviews
          listingId={listing.id}
          reviews={listing.reviews}
          currentUser={currentUser}
          canReview={canReview}
        />
      </div>
    </Container>
  );
};

export default ListingClient;
