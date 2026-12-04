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
    label: "Arrival and check-in",
    message:
      "Hello, could you share the check-in steps and the best directions or location pin before I arrive?",
    conciergeTip:
      "Confirm the entrance, access details, and arrival time with your host.",
  },
  {
    label: "Getting around",
    message:
      "Hello, do you have any local transport or airport pickup recommendations for my arrival?",
    conciergeTip:
      "Your host may be able to suggest a local driver or explain the easiest route.",
  },
  {
    label: "Home essentials",
    message:
      "Hello, could you let me know what to expect for Wi-Fi, water, and power during my stay?",
    conciergeTip:
      "Ask about the amenities you rely on before you arrive.",
  },
  {
    label: "Arrival time",
    message:
      "Hello, I may arrive later in the evening. Would late check-in be possible?",
    conciergeTip:
      "Sharing an approximate arrival time helps your host plan for your check-in.",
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
          ? "Your note was sent to the host."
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
              Send a note about arrival, the home, or the surrounding area.
            </div>
          </div>
        </div>

        {!isHost && (
          <button
            type="button"
            disabled={isSending}
            onClick={() =>
              sendMessage(
                "Hello, I’m staying at " +
                  listingTitle +
                  ". Could you help me plan my arrival?",
                { needsHostHandoff: true }
              )
            }
            className="
              flex items-center gap-1.5 px-3.5 py-2 rounded-lg
              bg-accent-500 hover:bg-accent-600 text-white
              text-xs font-semibold transition cursor-pointer
            "
          >
            <TbUserCheck size={16} />
            <span>Message host directly</span>
          </button>
        )}
      </div>

      {!isHost && (
        <div className="flex flex-col gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-neutral-500">
            <TbPlaneArrival size={15} className="text-accent-500" />
            <span>A few things you can ask</span>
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
                  hover:border-accent-400 hover:bg-accent-50/40
                  text-xs font-medium text-neutral-800 transition cursor-pointer
                "
              >
                {item.label}
              </button>
            ))}
          </div>

          {activeTip && (
            <div className="flex items-start gap-2 p-3 rounded-lg bg-neutral-50 border border-neutral-200 text-xs text-neutral-600">
              <TbBatteryCharging size={16} className="text-accent-500 shrink-0 mt-0.5" />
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
                    <span className="font-semibold text-accent-400">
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
