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

    const safeReservations = reservations.map((reservation: any) => ({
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
        ...reservation.listing,
        createdAt: reservation.listing.createdAt.toISOString(),
        messages: Array.isArray(reservation.listing.messages)
          ? reservation.listing.messages.map((msg: any) => ({
              id: msg.id,
              body: msg.body,
              needsHostHandoff: Boolean(msg.needsHostHandoff),
              isSuggested: Boolean(msg.isSuggested),
              createdAt: msg.createdAt.toISOString(),
              senderName: msg.sender?.name || "Guest",
            }))
          : [],
      },
    }));

    return safeReservations;
  } catch (error: any) {
    throw new Error(error);
  }
}
