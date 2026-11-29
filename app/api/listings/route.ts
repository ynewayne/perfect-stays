import { NextResponse } from "next/server";

import prisma from "@/app/libs/prismadb";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const {
    title,
    description,
    imageSrc,
    imageUrls,
    category,
    roomCount,
    bathroomCount,
    guestCount,
    location,
    price,
    amenities,
    houseRules,
    instantBook,
  } = body;

  const normalizedImages: string[] =
    Array.isArray(imageUrls) && imageUrls.length > 0
      ? imageUrls
      : imageSrc
      ? [imageSrc]
      : [];

  if (
    !title ||
    !description ||
    normalizedImages.length === 0 ||
    !category ||
    !roomCount ||
    !bathroomCount ||
    !guestCount ||
    !location?.value ||
    !price
  ) {
    return NextResponse.json(
      { error: "Missing required listing fields." },
      { status: 400 }
    );
  }

  const listing = await prisma.listing.create({
    data: {
      title,
      description,
      imageSrc: normalizedImages[0],
      imageUrls: normalizedImages,
      category,
      roomCount,
      bathroomCount,
      guestCount,
      locationValue: location.value,
      price: parseInt(String(price), 10),
      amenities: Array.isArray(amenities) ? amenities : [],
      houseRules: Array.isArray(houseRules) ? houseRules : [],
      instantBook: typeof instantBook === "boolean" ? instantBook : true,
      userId: currentUser.id,
    },
  });

  return NextResponse.json(listing);
}
