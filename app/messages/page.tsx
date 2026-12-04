import getCurrentUser from "@/app/actions/getCurrentUser";
import getMessages from "@/app/actions/getMessages";
import ClientOnly from "@/app/components/ClientOnly";
import EmptyState from "@/app/components/EmptyState";
import Container from "@/app/components/Container";
import Heading from "@/app/components/Heading";

export default async function MessagesPage() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return (
      <ClientOnly>
        <EmptyState
          title="Unauthorized"
          subtitle="Please log in to view your messages."
        />
      </ClientOnly>
    );
  }

  const messages = await getMessages();

  return (
    <ClientOnly>
      <Container>
        <div className="flex flex-col gap-6 max-w-screen-md mx-auto">
          <Heading
            title="Messages"
            subtitle="Arrival notes, traveler requests, and host conversations"
          />
          {messages.length === 0 ? (
            <EmptyState
              title="No messages yet"
              subtitle="Open any listing to tap a quick arrival question or message the host."
            />
          ) : (
            <div className="flex flex-col gap-3">
              {messages.map((m: any) => (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border border-neutral-200 bg-white flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span className="font-semibold text-neutral-800">
                      {m.sender?.name || "User"} → {m.recipient?.name || "Host"} ·{" "}
                      {m.listingTitle}
                    </span>
                    <span>{new Date(m.createdAt).toLocaleString()}</span>
                  </div>
                  {m.needsHostHandoff && (
                    <span className="inline-block w-fit text-[11px] font-semibold px-2 py-0.5 rounded bg-accent-50 text-accent-700">
                      Direct Host Connection Requested
                    </span>
                  )}
                  <p className="text-sm text-neutral-700">{m.body}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </Container>
    </ClientOnly>
  );
}
