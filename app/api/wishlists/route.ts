import { NextResponse } from "next/server";

import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";

export async function GET() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to view your collections." }, { status: 401 });
  }

  const collections = await prisma.wishlist.findMany({
    where: { userId: currentUser.id },
    orderBy: { createdAt: "asc" },
  });
  const listingIds = [...new Set(collections.flatMap((collection) => collection.listingIds))];
  const listings = listingIds.length
    ? await prisma.listing.findMany({ where: { id: { in: listingIds } } })
    : [];
  const listingById = new Map(listings.map((listing) => [listing.id, listing]));

  return NextResponse.json(
    collections.map((collection) => ({
      id: collection.id,
      name: collection.name,
      listingIds: collection.listingIds,
      createdAt: collection.createdAt.toISOString(),
      listings: collection.listingIds
        .map((id) => listingById.get(id))
        .filter((listing) => Boolean(listing))
        .map((listing) => ({
          ...listing,
          createdAt: listing!.createdAt.toISOString(),
        })),
    }))
  );
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to create a collection." }, { status: 401 });
  }

  const body = await request.json();
  const name = typeof body?.name === "string" ? body.name.trim() : "";

  if (!name || name.length > 48) {
    return NextResponse.json(
      { error: "Enter a collection name of 1 to 48 characters." },
      { status: 400 }
    );
  }

  const collection = await prisma.wishlist.create({
    data: { name, userId: currentUser.id },
  });

  return NextResponse.json(
    {
      id: collection.id,
      name: collection.name,
      listingIds: collection.listingIds,
      listings: [],
      createdAt: collection.createdAt.toISOString(),
    },
    { status: 201 }
  );
}
