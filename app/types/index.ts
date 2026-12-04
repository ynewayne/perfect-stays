import {
  Listing,
  ListingAccessDetails,
  Message,
  Reservation,
  Review,
  User,
} from "@prisma/client";

export type SafeListing = Omit<Listing, "createdAt"> & {
  createdAt: string;
};

export type SafeReservation = Omit<
  Reservation,
  "createdAt" | "startDate" | "endDate" | "listing"
> & {
  createdAt: string;
  startDate: string;
  endDate: string;
  listing: SafeListing & {
    arrivalDetails: SafeArrivalDetails | null;
  };
};

export type SafeArrivalDetails = Omit<
  ListingAccessDetails,
  "updatedAt" | "listingId"
> & {
  updatedAt: string;
};

export type SafeWishlist = {
  id: string;
  name: string;
  listingIds: string[];
  createdAt: string;
  listings: SafeListing[];
};

export type SafeReview = Omit<Review, "createdAt" | "user"> & {
  createdAt: string;
  user: {
    id: string;
    name: string | null;
    image: string | null;
  };
};

export type SafeMessage = Omit<Message, "createdAt" | "sender" | "recipient"> & {
  createdAt: string;
  sender: {
    id: string;
    name: string | null;
    image: string | null;
  };
  recipient: {
    id: string;
    name: string | null;
    image: string | null;
  };
};

export type SafeUser = Omit<
  User,
  "createdAt" | "updatedAt" | "emailVerified"
> & {
  createdAt: string;
  updatedAt: string;
  emailVerified: string | null;
};
