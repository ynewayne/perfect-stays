"use client";

import { useMemo } from "react";
import { BiSearch } from "react-icons/bi";
import { useSearchParams } from "next/navigation";
import { format } from "date-fns";

import useSearchModal from "@/app/hooks/useSearchModal";
import useCountries from "@/app/hooks/useCountries";

const Search = () => {
  const searchModal = useSearchModal();
  const params = useSearchParams();
  const { getByValue } = useCountries();

  const locationValue = params?.get("locationValue");
  const startDate = params?.get("startDate");
  const endDate = params?.get("endDate");
  const guestCount = params?.get("guestCount");

  const locationLabel = useMemo(() => {
    if (locationValue) {
      return getByValue(locationValue as string)?.label || "Anywhere";
    }

    return "Anywhere";
  }, [locationValue, getByValue]);

  const durationLabel = useMemo(() => {
    if (startDate && endDate) {
      const start = new Date(startDate as string);
      const end = new Date(endDate as string);

      if (
        Number.isNaN(start.getTime()) ||
        Number.isNaN(end.getTime()) ||
        start >= end
      ) {
        return "Any dates";
      }

      return `${format(start, "d MMM")} – ${format(end, "d MMM")}`;
    }

    return "Any dates";
  }, [startDate, endDate]);

  const guestLabel = useMemo(() => {
    if (guestCount) {
      return `${guestCount} Guests`;
    }

    return "Add Guests";
  }, [guestCount]);

  return (
    <button
      type="button"
      onClick={searchModal.onOpen}
      aria-label={`Search stays: ${locationLabel}, ${durationLabel}, ${guestLabel}`}
      className="
        min-h-11
        border
        border-neutral-200
        w-full
        md:w-auto 
        py-1.5
        rounded-full 
        shadow-sm 
        hover:shadow-md 
        transition 
        cursor-pointer
        text-left
        focus-visible:outline-none
        focus-visible:ring-2
        focus-visible:ring-accent-500
      "
    >
      <div
        className="
          flex 
          flex-row 
          items-center 
          min-w-0
          justify-between
        "
      >
        <div
          className="
            text-sm 
            font-semibold 
            min-w-0
            truncate
            px-3
            sm:px-6
          "
        >
          {locationLabel}
        </div>
        <div
          className="
            hidden 
            sm:block 
            text-sm 
            font-semibold 
            px-3
            sm:px-6
            border-x-[1px] 
            flex-1 
            text-center
          "
        >
          {durationLabel}
        </div>
        <div
          className="
            text-sm 
            shrink-0
            pl-3
            sm:pl-6
            pr-2 
            text-neutral-600
            flex 
            flex-row 
            items-center 
            gap-2
            sm:gap-3
          "
        >
          <div className="hidden sm:block">{guestLabel}</div>
          <div
            className="
              p-2 
              bg-accent-500
              rounded-full 
              text-white
            "
          >
            <BiSearch size={18} />
          </div>
        </div>
      </div>
    </button>
  );
};

export default Search;
