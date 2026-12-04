import { NextResponse } from "next/server";

import getCurrentUser from "@/app/actions/getCurrentUser";
import prisma from "@/app/libs/prismadb";

interface RouteParams {
  params: Promise<{ wishlistId: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to save a stay." }, { status: 401 });
  }

  const { wishlistId } = await params;
  const body = await request.json();
  const listingId = typeof body?.listingId === "string" ? body.listingId : "";

  if (!listingId) {
    return NextResponse.json({ error: "Choose a stay to save." }, { status: 400 });
  }

  const [collection, listing] = await Promise.all([
    prisma.wishlist.findFirst({ where: { id: wishlistId, userId: currentUser.id } }),
    prisma.listing.findUnique({ where: { id: listingId }, select: { id: true } }),
  ]);

  if (!collection) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  if (!listing) {
    return NextResponse.json({ error: "Stay not found." }, { status: 404 });
  }

  const listingIds = collection.listingIds.includes(listingId)
    ? collection.listingIds
    : [...collection.listingIds, listingId];
  await prisma.wishlist.update({ where: { id: collection.id }, data: { listingIds } });

  return NextResponse.json({ listingIds });
}

export async function DELETE(request: Request, { params }: RouteParams) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json({ error: "Sign in to edit your collections." }, { status: 401 });
  }

  const { wishlistId } = await params;
  const body = await request.json();
  const listingId = typeof body?.listingId === "string" ? body.listingId : "";

  if (!listingId) {
    return NextResponse.json({ error: "Choose a stay to remove." }, { status: 400 });
  }

  const collection = await prisma.wishlist.findFirst({
    where: { id: wishlistId, userId: currentUser.id },
  });

  if (!collection) {
    return NextResponse.json({ error: "Collection not found." }, { status: 404 });
  }

  const listingIds = collection.listingIds.filter((id) => id !== listingId);
  await prisma.wishlist.update({ where: { id: collection.id }, data: { listingIds } });

  return NextResponse.json({ listingIds });
}
