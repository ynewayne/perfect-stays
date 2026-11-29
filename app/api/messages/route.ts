import { NextResponse } from "next/server";

import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";
import { checkRateLimit } from "@/app/libs/rateLimit";

export async function GET(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const listingId = searchParams.get("listingId");

  const where: any = {
    OR: [{ senderId: currentUser.id }, { recipientId: currentUser.id }],
  };

  if (listingId) {
    where.listingId = listingId;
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

  return NextResponse.json(
    messages.map((msg) => ({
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
    }))
  );
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();
  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`msg:${currentUser.id}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Too many messages. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await request.json();
  const {
    listingId,
    recipientId,
    messageBody,
    isSuggested = false,
    needsHostHandoff = false,
  } = body;

  const text = typeof messageBody === "string" ? messageBody.trim() : "";
  if (!listingId || !text) {
    return NextResponse.json(
      { error: "listingId and messageBody are required." },
      { status: 400 }
    );
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const targetRecipientId =
    recipientId && recipientId !== currentUser.id
      ? recipientId
      : listing.userId;

  const created = await prisma.message.create({
    data: {
      body: text,
      isSuggested: Boolean(isSuggested),
      needsHostHandoff: Boolean(needsHostHandoff),
      listingId,
      senderId: currentUser.id,
      recipientId: targetRecipientId,
    },
    include: {
      sender: true,
      recipient: true,
      listing: true,
    },
  });

  return NextResponse.json({
    id: created.id,
    body: created.body,
    isSuggested: created.isSuggested,
    needsHostHandoff: created.needsHostHandoff,
    listingId: created.listingId,
    senderId: created.senderId,
    recipientId: created.recipientId,
    createdAt: created.createdAt.toISOString(),
    listingTitle: created.listing?.title || "Stay",
    sender: {
      id: created.sender.id,
      name: created.sender.name,
      image: created.sender.image,
    },
    recipient: {
      id: created.recipient.id,
      name: created.recipient.name,
      image: created.recipient.image,
    },
  });
}
