import prisma from "@/app/libs/prismadb";
import getCurrentUser from "./getCurrentUser";

interface IParams {
  listingId?: string;
}

export default async function getMessages(params: IParams = {}) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) {
      return [];
    }

    const where: any = {
      OR: [{ senderId: currentUser.id }, { recipientId: currentUser.id }],
    };

    if (params.listingId) {
      where.listingId = params.listingId;
    }

    const messages = await prisma.message.findMany({
      where,
      include: {
        sender: true,
        recipient: true,
        listing: true,
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return messages.map((msg) => ({
      id: msg.id,
      body: msg.body,
      isSuggested: msg.isSuggested,
      needsHostHandoff: msg.needsHostHandoff,
      listingId: msg.listingId,
      senderId: msg.senderId,
      recipientId: msg.recipientId,
      createdAt: msg.createdAt.toISOString(),
      listingTitle: msg.listing?.title || "Stay",
      sender: {
        id: msg.sender.id,
        name: msg.sender.name,
        image: msg.sender.image,
      },
      recipient: {
        id: msg.recipient.id,
        name: msg.recipient.name,
        image: msg.recipient.image,
      },
    }));
  } catch (error: any) {
    return [];
  }
}
