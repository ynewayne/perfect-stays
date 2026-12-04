"use client";

import qs from "query-string";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Range } from "react-date-range";
import { formatISO } from "date-fns";
import { useRouter, useSearchParams } from "next/navigation";

import useSearchModal from "@/app/hooks/useSearchModal";
import useCountries from "@/app/hooks/useCountries";

import Modal from "./Modal";
import Calendar from "../inputs/Calendar";
import Counter from "../inputs/Counter";
import CountrySelect, { CountrySelectValue } from "../inputs/CountrySelect";
import Heading from "../Heading";

enum STEPS {
  LOCATION = 0,
  DATE = 1,
  INFO = 2,
  COMFORTS = 3,
}

const COMFORT_FILTERS = [
  "Wi-Fi",
  "Backup Power (Inverter / Generator)",
  "24/7 Security / Gated Compound",
  "Air Conditioning",
  "Free Parking",
  "Equipped Kitchen",
  "Swimming Pool",
  "Workspace",
];

const SearchModal = () => {
  const router = useRouter();
  const searchModal = useSearchModal();
  const params = useSearchParams();
  const { getByValue } = useCountries();
  const searchParamsString = params?.toString() ?? "";

  const [step, setStep] = useState(STEPS.LOCATION);

  const [location, setLocation] = useState<CountrySelectValue>();
  const [guestCount, setGuestCount] = useState(1);
  const [roomCount, setRoomCount] = useState(1);
  const [bathroomCount, setBathroomCount] = useState(1);
  const [instantBookOnly, setInstantBookOnly] = useState(false);
  const [selectedAmenities, setSelectedAmenities] = useState<string[]>([]);
  const [hasSelectedDates, setHasSelectedDates] = useState(false);
  const [dateRange, setDateRange] = useState<Range>({
    startDate: new Date(),
    endDate: new Date(),
    key: "selection",
  });

  useEffect(() => {
    if (!searchModal.isOpen) return;

    const currentQuery = qs.parse(searchParamsString);
    const locationValue =
      typeof currentQuery.locationValue === "string"
        ? currentQuery.locationValue
        : undefined;
    const startDate =
      typeof currentQuery.startDate === "string"
        ? new Date(currentQuery.startDate)
        : undefined;
    const endDate =
      typeof currentQuery.endDate === "string"
        ? new Date(currentQuery.endDate)
        : undefined;
    const hasValidDates = Boolean(
      startDate &&
        endDate &&
        !Number.isNaN(startDate.getTime()) &&
        !Number.isNaN(endDate.getTime()) &&
        startDate < endDate
    );
    const guestCountValue = Number(currentQuery.guestCount);
    const roomCountValue = Number(currentQuery.roomCount);
    const bathroomCountValue = Number(currentQuery.bathroomCount);

    setStep(STEPS.LOCATION);
    setLocation(locationValue ? getByValue(locationValue) : undefined);
    setGuestCount(
      Number.isFinite(guestCountValue) && guestCountValue > 0
        ? guestCountValue
        : 1
    );
    setRoomCount(
      Number.isFinite(roomCountValue) && roomCountValue > 0
        ? roomCountValue
        : 1
    );
    setBathroomCount(
      Number.isFinite(bathroomCountValue) && bathroomCountValue > 0
        ? bathroomCountValue
        : 1
    );
    setInstantBookOnly(currentQuery.instantBook === "true");
    setSelectedAmenities(
      typeof currentQuery.amenities === "string"
        ? currentQuery.amenities.split(",").filter(Boolean)
        : []
    );
    setHasSelectedDates(hasValidDates);
    setDateRange({
      startDate: hasValidDates ? startDate : new Date(),
      endDate: hasValidDates ? endDate : new Date(),
      key: "selection",
    });
  }, [searchModal.isOpen, searchParamsString, getByValue]);

  const onBack = useCallback(() => {
    setStep((value) => value - 1);
  }, []);

  const onNext = useCallback(() => {
    setStep((value) => value + 1);
  }, []);

  const toggleAmenity = useCallback((item: string) => {
    setSelectedAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  }, []);

  const onSubmit = useCallback(async () => {
    if (step !== STEPS.COMFORTS) {
      return onNext();
    }

    const currentQuery = qs.parse(searchParamsString);

    const updatedQuery: any = {
      ...currentQuery,
      guestCount,
      roomCount,
      bathroomCount,
    };

    if (location?.value) {
      updatedQuery.locationValue = location.value;
    } else {
      delete updatedQuery.locationValue;
    }

    if (instantBookOnly) {
      updatedQuery.instantBook = "true";
    } else {
      delete updatedQuery.instantBook;
    }

    if (selectedAmenities.length > 0) {
      updatedQuery.amenities = selectedAmenities.join(",");
    } else {
      delete updatedQuery.amenities;
    }

    if (hasSelectedDates && dateRange.startDate && dateRange.endDate) {
      updatedQuery.startDate = formatISO(dateRange.startDate);
      updatedQuery.endDate = formatISO(dateRange.endDate);
    } else {
      delete updatedQuery.startDate;
      delete updatedQuery.endDate;
    }

    const url = qs.stringifyUrl(
      {
        url: "/",
        query: updatedQuery,
      },
      { skipNull: true }
    );

    setStep(STEPS.LOCATION);
    searchModal.onClose();
    router.push(url);
  }, [
    step,
    searchModal,
    location,
    router,
    guestCount,
    roomCount,
    bathroomCount,
    instantBookOnly,
    selectedAmenities,
    dateRange,
    hasSelectedDates,
    onNext,
    searchParamsString,
  ]);

  const actionLabel = useMemo(() => {
    if (step === STEPS.COMFORTS) {
      return "Search";
    }

    return "Next";
  }, [step]);

  const secondaryActionLabel = useMemo(() => {
    if (step === STEPS.LOCATION) {
      return undefined;
    }

    return "Back";
  }, [step]);

  let bodyContent = (
    <div className="flex flex-col gap-8">
      <Heading
        title="Where would you like to stay?"
        subtitle="Choose a place to begin your search."
      />
      <CountrySelect
        value={location}
        onChange={(value) => setLocation(value as CountrySelectValue)}
      />
      <hr />
    </div>
  );

  if (step === STEPS.DATE) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading
          title="When do you plan to go?"
          subtitle="Choose the dates that suit your stay."
        />
        <Calendar
          onChange={(value) => {
            setDateRange(value.selection);
            setHasSelectedDates(
              Boolean(
                value.selection.startDate &&
                  value.selection.endDate &&
                  value.selection.startDate < value.selection.endDate
              )
            );
          }}
          value={dateRange}
        />
        {hasSelectedDates && (
          <button
            type="button"
            onClick={() => {
              setDateRange({
                startDate: new Date(),
                endDate: new Date(),
                key: "selection",
              });
              setHasSelectedDates(false);
            }}
            className="self-start text-sm font-medium text-neutral-600 underline underline-offset-4"
          >
            Clear dates
          </button>
        )}
      </div>
    );
  }

  if (step === STEPS.INFO) {
    bodyContent = (
      <div className="flex flex-col gap-8">
        <Heading title="A little more about your stay" subtitle="We’ll narrow the search to suit your plans." />
        <Counter
          onChange={(value) => setGuestCount(value)}
          value={guestCount}
          title="Guests"
          subtitle="How many guests are coming?"
        />
        <hr />
        <Counter
          onChange={(value) => setRoomCount(value)}
          value={roomCount}
          title="Rooms"
          subtitle="How many rooms do you need?"
        />
        <hr />
        <Counter
          onChange={(value) => setBathroomCount(value)}
          value={bathroomCount}
          title="Bathrooms"
          subtitle="How many bathrooms do you need?"
        />
      </div>
    );
  }

  if (step === STEPS.COMFORTS) {
    bodyContent = (
      <div className="flex flex-col gap-6">
        <Heading
          title="Comfort and booking preferences"
          subtitle="Choose the details that matter for your stay."
        />

        <div className="flex items-center justify-between p-3.5 rounded-xl border border-neutral-200 bg-neutral-50">
          <div>
            <div className="text-sm font-semibold text-neutral-800">
              Instant Book only
            </div>
            <div className="text-xs text-neutral-500">
              Book a stay that confirms without host approval
            </div>
          </div>
          <button
            type="button"
            onClick={() => setInstantBookOnly((prev) => !prev)}
            className={
              "px-3 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer " +
              (instantBookOnly
                ? "bg-accent-500 text-white"
                : "bg-neutral-200 text-neutral-700")
            }
          >
            {instantBookOnly ? "Instant Only" : "Any Booking"}
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <div className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
            Must-have amenities
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
            {COMFORT_FILTERS.map((item) => {
              const active = selectedAmenities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => toggleAmenity(item)}
                  className={
                    "text-left px-3 py-2.5 rounded-lg border text-xs font-medium transition cursor-pointer " +
                    (active
                      ? "border-accent-500 bg-accent-500 text-white"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-neutral-500")
                  }
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Modal
      isOpen={searchModal.isOpen}
      title="Find a stay"
      actionLabel={actionLabel}
      onSubmit={onSubmit}
      secondaryActionLabel={secondaryActionLabel}
      secondaryAction={step === STEPS.LOCATION ? undefined : onBack}
      onClose={searchModal.onClose}
      body={bodyContent}
    />
  );
};

export default SearchModal;
