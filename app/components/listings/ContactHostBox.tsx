"use client";

import axios from "axios";
import { useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import { TbPlaneArrival, TbBatteryCharging, TbMessageCircle, TbUserCheck } from "react-icons/tb";

import { SafeMessage, SafeUser } from "@/app/types";
import useLoginModal from "@/app/hooks/useLoginModal";
import Avatar from "../Avatar";
import Button from "../Button";

interface ContactHostBoxProps {
  listingId: string;
  listingTitle: string;
  host: SafeUser;
  currentUser?: SafeUser | null;
}

const TRAVELER_SUGGESTIONS = [
  {
    label: "Tired arrival — smooth check-in & directions",
    message:
      "Hi! I'm arriving tired and would love simple step-by-step check-in directions and gate/entry details so arrival is effortless.",
    conciergeTip:
      "Tip: Ask for exact pin/gate instructions and check-in code before boarding your flight or ride.",
  },
  {
    label: "Airport pickup or trusted ride help",
    message:
      "Hello! Could you share trusted airport/station pickup options or a reliable local driver contact for my arrival time?",
    conciergeTip:
      "Tip: Confirm estimated travel time and whether the driver meets at arrivals or outside the terminal.",
  },
  {
    label: "Power, Wi-Fi & hot water readiness",
    message:
      "Hi there! Just checking that Wi-Fi, backup power/inverter (if available), and hot water are set for when I get in.",
    conciergeTip:
      "Tip: Great to confirm before settling in so you can rest or work right away.",
  },
  {
    label: "Late check-in / rest right away",
    message:
      "Hi! My travel schedule may put me in late—can we arrange a smooth late check-in so I can rest quickly?",
    conciergeTip:
      "Tip: Letting the host know your approximate arrival window helps them have everything ready.",
  },
];

const ContactHostBox: React.FC<ContactHostBoxProps> = ({
  listingId,
  listingTitle,
  host,
  currentUser,
}) => {
  const loginModal = useLoginModal();

  const [messages, setMessages] = useState<SafeMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [activeTip, setActiveTip] = useState<string | null>(
    TRAVELER_SUGGESTIONS[0].conciergeTip
  );
  const [isSending, setIsSending] = useState(false);

  const isHost = currentUser?.id === host.id;

  useEffect(() => {
    if (!currentUser) return;
    axios
      .get(`/api/messages?listingId=${listingId}`)
      .then((res) => {
        if (Array.isArray(res.data)) {
          setMessages(res.data);
        }
      })
      .catch(() => {});
  }, [currentUser, listingId]);

  const sendMessage = async (
    text: string,
    options: { isSuggested?: boolean; needsHostHandoff?: boolean } = {}
  ) => {
    if (!currentUser) {
      loginModal.onOpen();
      return;
    }

    const clean = text.trim();
    if (!clean) {
      toast.error("Please choose a suggestion or type a message.");
      return;
    }

    setIsSending(true);
    try {
      const res = await axios.post("/api/messages", {
        listingId,
        recipientId: host.id,
        messageBody: clean,
        isSuggested: options.isSuggested ?? false,
        needsHostHandoff: options.needsHostHandoff ?? false,
      });

      setMessages((prev) => [...prev, res.data]);
      setDraft("");
      toast.success(
        options.needsHostHandoff
          ? "Sent to host with direct connection request!"
          : "Message sent to " + (host.name || "host")
      );
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Could not send message.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col gap-5 p-5 rounded-xl border border-neutral-200 bg-white shadow-sm">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <Avatar src={host?.image} />
          <div>
            <div className="text-base font-semibold text-neutral-900">
              {isHost
                ? "Guest messages for " + listingTitle
                : "Message " + (host?.name || "your host")}
            </div>
            <div className="text-xs text-neutral-500">
              Arriving tired? Tap a suggested note below or connect directly with the owner.
            </div>
          </div>
        </div>

        {!isHost && (
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              sendMessage(
                "Please connect me directly with you — I'd like personal help coordinating my arrival for " +
                  listingTitle +
                  ".",
                { needsHostHandoff: true }
              )
            }
            className="
              flex items-center gap-1.5 px-3.5 py-2 rounded-lg
              bg-neutral-900 hover:bg-neutral-800 text-white
              text-xs font-semibold transition cursor-pointer
            "
          >
            <TbUserCheck size={16} />
            <span>Connect directly with host</span>
          </button>
        )}
      </div>

      {!isHost && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            <TbPlaneArrival size={15} className="text-rose-500" />
            <span>Suggested quick asks (no guesswork)</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {TRAVELER_SUGGESTIONS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isSending}
                onClick={() => {
                  setActiveTip(item.conciergeTip);
                  sendMessage(item.message, { isSuggested: true });
                }}
                className="
                  text-left p-3 rounded-lg border border-neutral-200
                  hover:border-rose-400 hover:bg-rose-50/40
                  text-xs font-medium text-neutral-800 transition cursor-pointer
                "
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeTip && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600">
              <TbBatteryCharging size={16} className="text-rose-500 shrink-0 mt-0.5" />
              <span>{activeTip}</span>
            </div>
          )}
        </div>
      )}

      {messages.length > 0 && (
        <div className="flex flex-col gap-2.5 max-h-60 overflow-y-auto p-3 rounded-lg bg-neutral-50 border border-neutral-200">
          {messages.map((msg) => {
            const mine = currentUser?.id === msg.senderId;
            return (
              <div
                key={msg.id}
                className={
                  "flex flex-col gap-1 max-w-[85%] p-3 rounded-xl text-xs " +
                  (mine
                    ? "self-end bg-neutral-900 text-white"
                    : "self-start bg-white border border-neutral-200 text-neutral-800")
                }
              >
                <div className="flex items-center justify-between gap-2 text-[10px] opacity-75">
                  <span>{mine ? "You" : msg.sender?.name || "Host"}</span>
                  {msg.needsHostHandoff && (
                    <span className="font-semibold text-rose-400">
                      Direct Host Request
                    </span>
                  )}
                </div>
                <div>{msg.body}</div>
              </div>
            );
          })}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(draft);
        }}
        className="flex flex-col sm:flex-row gap-2.5"
      >
        <input
          type="text"
          disabled={isSending}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={
            currentUser
              ? "Or type a custom note for your host..."
              : "Log in to message the host..."
          }
          className="
            flex-1 px-3.5 py-2.5 rounded-lg border border-neutral-300
            text-sm outline-none focus:border-neutral-800 transition
          "
        />
        <div className="sm:w-36">
          <Button
            disabled={isSending}
            label={isSending ? "Sending..." : "Send"}
            icon={TbMessageCircle}
            onClick={() => {}}
          />
        </div>
      </form>
    </div>
  );
};

export default ContactHostBox;
