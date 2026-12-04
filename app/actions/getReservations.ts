import prisma from "@/app/libs/prismadb";

interface IParams {
  listingId?: string;
  userId?: string;
  authorId?: string;
}

export default async function getReservations(params: IParams) {
  try {
    const { listingId, userId, authorId } = params;

    const query: any = {};

    if (listingId) {
      query.listingId = listingId;
      query.paymentStatus = { in: ["PENDING", "PAID"] };
    }

    if (userId) {
      query.userId = userId;
    }

    if (authorId) {
      query.listing = { userId: authorId };
    }

    const reservations = await prisma.reservation.findMany({
      where: query,
      include: {
        listing: {
          include: {
            accessDetails: Boolean(userId || authorId),
            messages: {
              include: {
                sender: true,
              },
              orderBy: {
                createdAt: "desc",
              },
              take: 5,
            },
          },
        },
        user: true,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const now = new Date();
    const safeReservations = reservations.map((reservation: any) => {
      const { messages, accessDetails, ...listingFields } = reservation.listing;

      return {
        ...reservation,
        createdAt: reservation.createdAt.toISOString(),
        startDate: reservation.startDate.toISOString(),
        endDate: reservation.endDate.toISOString(),
        user: reservation.user
          ? {
              id: reservation.user.id,
              name: reservation.user.name,
              email: reservation.user.email,
              phone: reservation.user.phone || null,
              phoneVerified: Boolean(reservation.user.phoneVerified),
            }
          : null,
        listing: {
          ...listingFields,
          createdAt: reservation.listing.createdAt.toISOString(),
          arrivalDetails:
            accessDetails &&
            (!userId ||
              (reservation.endDate >= now &&
                ["PENDING", "PAID"].includes(reservation.paymentStatus)))
            ? {
                id: accessDetails.id,
                arrivalNotes: accessDetails.arrivalNotes,
                accessNotes: accessDetails.accessNotes,
                pinLatitude: accessDetails.pinLatitude,
                pinLongitude: accessDetails.pinLongitude,
                wifiNetwork: accessDetails.wifiNetwork,
                wifiPassword: accessDetails.wifiPassword,
                powerNotes: accessDetails.powerNotes,
                updatedAt: accessDetails.updatedAt.toISOString(),
              }
            : null,
          messages: Array.isArray(messages)
            ? messages.map((msg: any) => ({
                id: msg.id,
                body: msg.body,
                needsHostHandoff: Boolean(msg.needsHostHandoff),
                isSuggested: Boolean(msg.isSuggested),
                createdAt: msg.createdAt.toISOString(),
                senderName: msg.sender?.name || "Guest",
              }))
            : [],
        },
      };
    });

    return safeReservations;
  } catch (error: any) {
    throw new Error(error);
  }
}
