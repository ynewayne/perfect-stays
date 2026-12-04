import prisma from "@/app/libs/prismadb";

export interface IListingsParams {
  userId?: string;
  guestCount?: number;
  roomCount?: number;
  bathroomCount?: number;
  startDate?: string;
  endDate?: string;
  locationValue?: string;
  category?: string;
  amenities?: string;
  instantBook?: string;
}

export default async function getListings(params: IListingsParams) {
  try {
    const {
      userId,
      guestCount,
      roomCount,
      bathroomCount,
      startDate,
      endDate,
      locationValue,
      category,
      amenities,
      instantBook,
    } = params;

    let query: any = {};

    if (userId) {
      query.userId = userId;
    }

    if (category) {
      query.category = category;
    }

    if (roomCount) {
      query.roomCount = {
        gte: +roomCount,
      };
    }

    if (guestCount) {
      query.guestCount = {
        gte: +guestCount,
      };
    }

    if (bathroomCount) {
      query.bathroomCount = {
        gte: +bathroomCount,
      };
    }

    if (locationValue) {
      query.locationValue = locationValue;
    }

    if (instantBook === "true") {
      query.instantBook = true;
    }

    if (amenities) {
      const list = amenities
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (list.length > 0) {
        query.amenities = {
          hasEvery: list,
        };
      }
    }

    if (startDate && endDate) {
      const requestedStart = new Date(startDate);
      const requestedEnd = new Date(endDate);

      if (
        !Number.isNaN(requestedStart.getTime()) &&
        !Number.isNaN(requestedEnd.getTime()) &&
        requestedStart < requestedEnd
      ) {
        query.NOT = {
          reservations: {
            some: {
              paymentStatus: { in: ["PENDING", "PAID"] },
              startDate: { lt: requestedEnd },
              endDate: { gt: requestedStart },
            },
          },
        };
      }
    }

    const listings = await prisma.listing.findMany({
      where: query,
      orderBy: {
        createdAt: "desc",
      },
    });

    const safeListings = listings.map((listing) => ({
      ...listing,
      createdAt: listing.createdAt.toISOString(),
    }));

    return safeListings;
  } catch (error: any) {
    throw new Error(error);
  }
}
