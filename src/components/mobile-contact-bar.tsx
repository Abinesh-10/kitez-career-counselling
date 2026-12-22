"use client";

import { MessageCircle, Phone } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/** Pages where a call button would get in the way: signing in, paying, watching, the student's own area. */
const QUIET = ["/dashboard", "/login", "/register", "/forgot-password", "/reset-password", "/payment", "/auth"];

/**
 * On a phone, the counsellor's call and WhatsApp buttons stay at the bottom of every
 * public page. It shows nothing at all until she has saved a phone number or a
 * WhatsApp number in Admin → Profile and contact, and never on larger screens.
 */
export function MobileContactBar({ phone, whatsapp }: { phone: string; whatsapp: string | null }) {
  const path = usePathname();
  const [typing, setTyping] = useState(false);

  // While someone is typing, the phone's keyboard pushes a fixed bar up over the field they are
  // filling in, so they cannot see what they type. Hide the bar until the field loses focus.
  useEffect(() => {
    const isField = (el: EventTarget | null) =>
      el instanceof HTMLElement && (el.matches("textarea, select") || (el instanceof HTMLInputElement && !["checkbox", "radio", "button", "submit", "file", "range"].includes(el.type)));
    const onIn = (e: FocusEvent) => isField(e.target) && setTyping(true);
    const onOut = () => setTyping(false);
    document.addEventListener("focusin", onIn);
    document.addEventListener("focusout", onOut);
    return () => {
      document.removeEventListener("focusin", onIn);
      document.removeEventListener("focusout", onOut);
    };
  }, []);

  if ((!phone && !whatsapp) || QUIET.some((p) => path === p || path.startsWith(`${p}/`)) || path.endsWith("/watch")) return null;

  return (
    <>
      {/* keeps the end of the page from sitting under the bar */}
      <div aria-hidden className="h-16 md:hidden" />
      <nav aria-label="Contact Kitez" className={`fixed inset-x-0 bottom-0 z-40 gap-3 border-t border-line-strong bg-paper px-4 py-2.5 md:hidden ${typing ? "hidden" : "flex"}`}>
        {phone && (
          <a href={`tel:${phone.replace(/\s/g, "")}`} className="btn btn-outline flex-1">
            <Phone aria-hidden size={18} /> Call
          </a>
        )}
        {whatsapp && (
          <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="btn btn-primary flex-1">
            <MessageCircle aria-hidden size={18} /> WhatsApp
          </a>
        )}
      </nav>
    </>
  );
}
