"use client";

import dynamic from "next/dynamic";
import { IconType } from "react-icons";

import useCountries from "@/app/hooks/useCountries";
import { SafeUser } from "@/app/types";

import Avatar from "../Avatar";
import ListingCategory from "./ListingCategory";

const Map = dynamic(() => import("../Map"), {
  ssr: false,
});

interface ListingInfoProps {
  user: SafeUser;
  description: string;
  guestCount: number;
  roomCount: number;
  bathroomCount: number;
  category:
    | {
        icon: IconType;
        label: string;
        description: string;
      }
    | undefined;
  locationValue: string;
  amenities?: string[];
  houseRules?: string[];
  instantBook?: boolean;
}

const ListingInfo: React.FC<ListingInfoProps> = ({
  user,
  description,
  guestCount,
  roomCount,
  bathroomCount,
  category,
  locationValue,
  amenities = [],
  houseRules = [],
  instantBook = true,
}) => {
  const { getByValue } = useCountries();

  const coordinates = getByValue(locationValue)?.latlng;

  return (
    <div className="col-span-4 flex flex-col gap-8">
      <div className="flex flex-col gap-2">
        <div
          className="
            text-xl 
            font-semibold 
            flex 
            flex-row 
            items-center
            gap-2
          "
        >
          <div>Hosted by {user?.name}</div>
          {user?.phoneVerified && (
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Phone verified
            </span>
          )}
          <Avatar src={user?.image} />
        </div>
        <div
          className="
            flex 
            flex-row 
            items-center 
            gap-4 
            font-light
            text-neutral-500
          "
        >
          <div>{guestCount} guests</div>
          <div>{roomCount} rooms</div>
          <div>{bathroomCount} bathrooms</div>
        </div>
      </div>
      <hr />
      {category && (
        <ListingCategory
          icon={category.icon}
          label={category?.label}
          description={category?.description}
        />
      )}
      <hr />
      <div
        className="
          text-lg font-light text-neutral-500
        "
      >
        {description}
      </div>
      <hr />
      <div className="flex flex-col gap-2">
        <div className="text-sm font-semibold text-neutral-800">Booking Mode</div>
        <div className="text-sm text-neutral-600">
          {instantBook
            ? "Instant Book available — dates confirm immediately upon booking."
            : "Host approval required — reservation requests are reviewed by the host."}
        </div>
      </div>
      {amenities.length > 0 && (
        <>
          <hr />
          <div className="flex flex-col gap-3">
            <div className="text-lg font-semibold text-neutral-800">What this place offers</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {amenities.map((amenity) => (
                <div
                  key={amenity}
                  className="px-3 py-2 rounded-lg border border-neutral-200 bg-neutral-50 text-sm text-neutral-700"
                >
                  {amenity}
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      {houseRules.length > 0 && (
        <>
          <hr />
          <div className="flex flex-col gap-3">
            <div className="text-lg font-semibold text-neutral-800">House rules</div>
            <ul className="list-disc list-inside flex flex-col gap-1.5 text-sm text-neutral-600">
              {houseRules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default ListingInfo;
