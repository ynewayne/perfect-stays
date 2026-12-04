import { NextResponse } from "next/server";

import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { listingId, rating, comment } = body;

  const numericRating = Number(rating);
  const trimmedComment = typeof comment === "string" ? comment.trim() : "";

  if (!listingId || !Number.isInteger(numericRating) || numericRating < 1 || numericRating > 5) {
    return NextResponse.json(
      { error: "A valid rating between 1 and 5 and listingId are required." },
      { status: 400 }
    );
  }

  if (!trimmedComment) {
    return NextResponse.json(
      { error: "Please enter a review comment." },
      { status: 400 }
    );
  }

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
  });

  if (!listing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  if (listing.userId === currentUser.id) {
    return NextResponse.json({ error: "Hosts cannot review their own stay." }, { status: 403 });
  }

  const completedStay = await prisma.reservation.findFirst({
    where: {
      listingId,
      userId: currentUser.id,
      paymentStatus: "PAID",
      endDate: { lt: new Date() },
    },
    select: { id: true },
  });

  if (!completedStay) {
    return NextResponse.json(
      { error: "Reviews are available after a completed, paid stay." },
      { status: 403 }
    );
  }

  const existingReview = await prisma.review.findFirst({
    where: { listingId, userId: currentUser.id },
    select: { id: true },
  });

  if (existingReview) {
    return NextResponse.json(
      { error: "You have already reviewed this stay." },
      { status: 409 }
    );
  }

  const review = await prisma.review.create({
    data: {
      rating: numericRating,
      comment: trimmedComment,
      listingId,
      userId: currentUser.id,
    },
    include: {
      user: true,
    },
  });

  return NextResponse.json({
    ...review,
    createdAt: review.createdAt.toISOString(),
    user: {
      id: review.user.id,
      name: review.user.name,
      image: review.user.image,
    },
  });
}
