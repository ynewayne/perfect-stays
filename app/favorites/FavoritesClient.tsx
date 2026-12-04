"use client";

import axios from "axios";
import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { toast } from "react-hot-toast";

import { SafeListing, SafeUser, SafeWishlist } from "@/app/types";
import Heading from "@/app/components/Heading";
import Container from "@/app/components/Container";
import ListingCard from "@/app/components/listings/ListingCard";

interface FavoritesClientProps {
  listings: SafeListing[];
  currentUser: SafeUser;
}

const FavoritesClient: React.FC<FavoritesClientProps> = ({
  listings,
  currentUser,
}) => {
  const [collections, setCollections] = useState<SafeWishlist[]>([]);
  const [collectionName, setCollectionName] = useState("");
  const [selectedCollectionId, setSelectedCollectionId] = useState("");
  const [editingCollectionId, setEditingCollectionId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const refreshCollections = useCallback(async () => {
    const response = await axios.get<SafeWishlist[]>("/api/wishlists");
    setCollections(response.data);
    setSelectedCollectionId((current) =>
      response.data.some((collection) => collection.id === current)
        ? current
        : response.data[0]?.id || ""
    );
  }, []);

  useEffect(() => {
    refreshCollections()
      .catch(() => toast.error("Could not load your collections."))
      .finally(() => setIsLoading(false));
  }, [refreshCollections]);

  const createCollection = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = collectionName.trim();
    if (!name) return;

    try {
      const response = await axios.post<SafeWishlist>("/api/wishlists", { name });
      setCollections((current) => [...current, response.data]);
      setSelectedCollectionId(response.data.id);
      setCollectionName("");
      toast.success("Collection created.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not create that collection.");
    }
  };

  const addToCollection = async (listingId: string) => {
    if (!selectedCollectionId) return;

    try {
      await axios.post(`/api/wishlists/${selectedCollectionId}/items`, { listingId });
      await refreshCollections();
      toast.success("Stay added to your collection.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not save this stay.");
    }
  };

  const removeFromCollection = async (wishlistId: string, listingId: string) => {
    try {
      await axios.delete(`/api/wishlists/${wishlistId}/items`, {
        data: { listingId },
      });
      await refreshCollections();
      toast.success("Stay removed from the collection.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not update the collection.");
    }
  };

  const renameCollection = async (wishlistId: string) => {
    const name = editingName.trim();
    if (!name) return;

    try {
      await axios.patch(`/api/wishlists/${wishlistId}`, { name });
      await refreshCollections();
      setEditingCollectionId(null);
      toast.success("Collection renamed.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not rename the collection.");
    }
  };

  const deleteCollection = async (wishlistId: string, name: string) => {
    if (!window.confirm(`Delete “${name}” and its saved stays?`)) return;

    try {
      await axios.delete(`/api/wishlists/${wishlistId}`);
      await refreshCollections();
      toast.success("Collection deleted.");
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not delete the collection.");
    }
  };

  const toggleCompare = (listingId: string) => {
    setCompareIds((current) => {
      if (current.includes(listingId)) {
        return current.filter((id) => id !== listingId);
      }
      if (current.length >= 3) {
        toast.error("Compare up to three stays at a time.");
        return current;
      }
      return [...current, listingId];
    });
  };

  const comparisonListings = useMemo(() => {
    const byId = new Map(
      collections.flatMap((collection) =>
        collection.listings.map((listing) => [listing.id, listing] as const)
      )
    );
    return compareIds.map((id) => byId.get(id)).filter(Boolean);
  }, [collections, compareIds]);

  return (
    <Container>
      <Heading
        title="Saved stays"
        subtitle="Keep places together by trip, mood, or destination."
      />

      <form
        onSubmit={createCollection}
        className="mt-8 flex max-w-xl flex-col gap-3 rounded-xl border border-neutral-200 bg-white p-4 sm:flex-row"
      >
        <input
          value={collectionName}
          onChange={(event) => setCollectionName(event.target.value)}
          maxLength={48}
          placeholder="Name a collection, such as Coastal Quiet"
          aria-label="New collection name"
          className="min-w-0 flex-1 rounded-lg border border-neutral-300 px-3 py-2.5 text-sm outline-none focus:border-neutral-800"
        />
        <button
          type="submit"
          disabled={!collectionName.trim()}
          className="rounded-lg bg-accent-500 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          Create collection
        </button>
      </form>

      <section className="mt-10">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-neutral-900">Favorites</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Stays you have saved with the heart button.
            </p>
          </div>
          {collections.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                value={selectedCollectionId}
                onChange={(event) => setSelectedCollectionId(event.target.value)}
                aria-label="Choose a collection"
                className="max-w-56 rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm"
              >
                {collections.map((collection) => (
                  <option key={collection.id} value={collection.id}>
                    {collection.name}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
        {listings.length > 0 ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
            {listings.map((listing) => (
              <div key={listing.id}>
                <ListingCard data={listing} currentUser={currentUser} />
                {collections.length > 0 && (
                  <button
                    type="button"
                    onClick={() => addToCollection(listing.id)}
                    className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
                  >
                    Add to collection
                  </button>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-600">
            No favorites yet. Save a stay with the heart button, then gather it into a collection.
          </p>
        )}
      </section>

      <section className="mt-12 flex flex-col gap-10">
        {collections.map((collection) => (
          <div key={collection.id}>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              {editingCollectionId === collection.id ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    renameCollection(collection.id);
                  }}
                  className="flex min-w-0 flex-1 gap-2"
                >
                  <input
                    autoFocus
                    value={editingName}
                    maxLength={48}
                    onChange={(event) => setEditingName(event.target.value)}
                    aria-label="Collection name"
                    className="min-w-0 rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  />
                  <button className="rounded-lg bg-accent-500 px-3 py-2 text-sm font-medium text-white">
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingCollectionId(null)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm"
                  >
                    Cancel
                  </button>
                </form>
              ) : (
                <div>
                  <h2 className="text-xl font-semibold text-neutral-900">
                    {collection.name}
                  </h2>
                  <p className="mt-1 text-sm text-neutral-600">
                    {collection.listings.length} saved {collection.listings.length === 1 ? "stay" : "stays"}
                  </p>
                </div>
              )}
              {editingCollectionId !== collection.id && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingName(collection.name);
                      setEditingCollectionId(collection.id);
                    }}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700"
                  >
                    Rename
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCollection(collection.id, collection.name)}
                    className="rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700"
                  >
                    Delete
                  </button>
                </div>
              )}
            </div>
            {collection.listings.length > 0 ? (
              <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6">
                {collection.listings.map((listing) => (
                  <div key={listing.id}>
                    <ListingCard data={listing} currentUser={currentUser} />
                    <button
                      type="button"
                      onClick={() => toggleCompare(listing.id)}
                      className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      {compareIds.includes(listing.id)
                        ? "Remove from comparison"
                        : "Compare stay"}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromCollection(collection.id, listing.id)}
                      className="mt-2 w-full rounded-lg border border-neutral-300 px-3 py-2 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                    >
                      Remove from collection
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-xl border border-dashed border-neutral-300 bg-white p-5 text-sm text-neutral-600">
                This collection is empty. Add stays from your favorites above.
              </p>
            )}
          </div>
        ))}
        {!isLoading && collections.length === 0 && (
          <p className="text-sm text-neutral-600">
            Create a collection, then add any of your favorites to it.
          </p>
        )}
      </section>

      {comparisonListings.length > 0 && (
        <section className="mt-12 overflow-x-auto rounded-xl border border-neutral-200 bg-white p-5">
          <div className="mb-4">
            <h2 className="text-xl font-semibold text-neutral-900">Compare stays</h2>
            <p className="mt-1 text-sm text-neutral-600">
              Select up to three saved stays to compare their key details.
            </p>
          </div>
          {comparisonListings.length < 2 ? (
            <p className="text-sm text-neutral-600">Choose one more stay to see a side-by-side comparison.</p>
          ) : (
            <table className="w-full min-w-[36rem] border-collapse text-left text-sm">
              <tbody>
                {[
                  ["Stay", ...comparisonListings.map((listing) => listing!.title)],
                  ["Location", ...comparisonListings.map((listing) => listing!.locationValue)],
                  ["Category", ...comparisonListings.map((listing) => listing!.category)],
                  ["Nightly rate", ...comparisonListings.map((listing) => `$ ${listing!.price}`)],
                  ["Guests", ...comparisonListings.map((listing) => String(listing!.guestCount))],
                  ["Rooms", ...comparisonListings.map((listing) => String(listing!.roomCount))],
                  ["Bathrooms", ...comparisonListings.map((listing) => String(listing!.bathroomCount))],
                  ["Amenities", ...comparisonListings.map((listing) => listing!.amenities.join(", ") || "Not listed")],
                ].map(([label, ...values]) => (
                  <tr key={label} className="border-t border-neutral-200">
                    <th className="py-3 pr-5 font-medium text-neutral-600">{label}</th>
                    {values.map((value, index) => (
                      <td key={`${label}-${index}`} className="min-w-40 py-3 pr-5 text-neutral-900">
                        {value}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </Container>
  );
};

export default FavoritesClient;
