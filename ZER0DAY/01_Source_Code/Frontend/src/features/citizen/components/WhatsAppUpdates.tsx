import { useEffect, useState } from "react";
import { ensureCitizenSession, json } from "../../../shared/api/client";
import { validMobile } from "../contact";
import { useCitizen } from "./CitizenLayout";

const labels = {
  en: {
    title: "WhatsApp updates",
    ask: "Would you like updates about this grievance? Sharing your number is optional. You can always track it here.",
    yes: "Yes, send updates",
    skip: "No thanks",
    phone: "WhatsApp mobile number (+91)",
    consent: "I agree to receive WhatsApp updates for this grievance only.",
    verify: "Continue to verification",
    open: "Open WhatsApp",
    pending:
      "Send the prefilled verification message from the number you entered within 10 minutes. Updates start only after verification.",
    check: "Check verification",
    active: "Number verified. Updates are enabled for this grievance only.",
    stop: "Turn off updates",
    cancel: "Cancel",
    error:
      "Could not check or update WhatsApp preferences. Your grievance is unaffected.",
    again: "Set up updates later",
    retry: "Try again",
    newlink: "Request another link",
  },
  hi: {
    title: "WhatsApp पर सूचना",
    ask: "क्या आप इस शिकायत के बारे में WhatsApp पर सूचना चाहते हैं? नंबर देना वैकल्पिक है। आप यहाँ भी स्थिति देख सकते हैं।",
    yes: "हाँ, सूचना भेजें",
    skip: "नहीं, धन्यवाद",
    phone: "WhatsApp मोबाइल नंबर (+91)",
    consent: "मैं केवल इस शिकायत के लिए WhatsApp पर सूचनाएँ प्राप्त करने के लिए सहमत हूँ।",
    verify: "सत्यापन शुरू करें",
    open: "WhatsApp खोलें",
    pending:
      "दिए गए नंबर से 10 मिनट के भीतर पहले से तैयार संदेश भेजें। सत्यापन के बाद ही सूचनाएँ शुरू होंगी।",
    check: "सत्यापन जाँचें",
    active: "नंबर सत्यापित है। केवल इस शिकायत के लिए सूचनाएँ चालू हैं।",
    stop: "सूचनाएँ बंद करें",
    cancel: "रद्द करें",
    error: "WhatsApp सेटिंग उपलब्ध नहीं है। आपकी शिकायत सुरक्षित है।",
    again: "सूचनाएँ चालू करें",
    retry: "फिर प्रयास करें",
    newlink: "नया लिंक लें",
  },
  mr: {
    title: "WhatsApp वर सूचना",
    ask: "या तक्रारीबद्दल WhatsApp वर सूचना हव्या आहेत का? क्रमांक देणे ऐच्छिक आहे. तक्रारीची स्थिती येथेही पाहता येईल.",
    yes: "होय, सूचना पाठवा",
    skip: "नको, धन्यवाद",
    phone: "WhatsApp मोबाइल क्रमांक (+91)",
    consent: "फक्त या तक्रारीबद्दल WhatsApp वर सूचना मिळवण्यासाठी मी संमती देतो/देते.",
    verify: "पडताळणी सुरू करा",
    open: "WhatsApp उघडा",
    pending:
      "तुम्ही दिलेल्या क्रमांकावरून १० मिनिटांत तयार संदेश पाठवा. पडताळणीनंतरच सूचना सुरू होतील.",
    check: "पडताळणी तपासा",
    active: "क्रमांकाची पडताळणी झाली. फक्त या तक्रारीसाठी सूचना सुरू आहेत.",
    stop: "सूचना बंद करा",
    cancel: "रद्द करा",
    error: "WhatsApp सेटिंग उपलब्ध नाही. तुमच्या तक्रारीवर परिणाम झालेला नाही.",
    again: "सूचना सुरू करा",
    retry: "पुन्हा प्रयत्न करा",
    newlink: "नवीन लिंक मिळवा",
  },
};
type Status = {
  state: "off" | "pending" | "verified";
  verification_url?: string | null;
};
export function WhatsAppUpdates({ reference }: { reference: string }) {
  const { language } = useCitizen();
  const t = labels[language];
  const path = "/citizen/cases/" + encodeURIComponent(reference) + "/whatsapp";
  const [status, setStatus] = useState<Status>();
  const [form, show] = useState(false),
    [skipped, skip] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const [phone, setPhone] = useState(""),
    [consent, agree] = useState(false);
  useEffect(() => {
    let active = true;
    ensureCitizenSession()
      .then(() => json<Status>(path))
      .then((s) => {
        if (active) setStatus(s);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
    };
  }, [path]);
  async function update(method: "GET" | "DELETE" | "POST") {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await ensureCitizenSession();
      const normalized = phone
        .trim()
        .replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406))
        .replace(/^\+91[ -]?/, "");
      const next = await json<Status>(path, {
        method,
        body:
          method === "POST"
            ? JSON.stringify({ phone: normalized, consent })
            : undefined,
      });
      if (next.state === "pending" && !next.verification_url)
        next.verification_url = status?.verification_url;
      setStatus(next);
      show(false);
      setPhone("");
      agree(false);
      skip(method === "DELETE");
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="cc-card p-4 grid gap-3" aria-label={t.title}>
      <h3 className="font-bold">{t.title}</h3>
      {error && <p role="alert">{t.error}</p>}
      {!status && error && (
        <button
          className="cc-secondary"
          disabled={busy}
          onClick={() => void update("GET")}
        >
          {t.retry}
        </button>
      )}
      {status?.state === "off" &&
        !form &&
        (skipped ? (
          <button
            className="cc-secondary"
            onClick={() => {
              skip(false);
              show(true);
            }}
          >
            {t.again}
          </button>
        ) : (
          <>
            <p>{t.ask}</p>
            <div className="flex flex-wrap gap-2">
              <button className="cc-primary" onClick={() => show(true)}>
                {t.yes}
              </button>
              <button className="cc-secondary" onClick={() => skip(true)}>
                {t.skip}
              </button>
            </div>
          </>
        ))}
      {form && (
        <form
          className="grid gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (consent && validMobile(phone)) void update("POST");
          }}
        >
          <label>
            {t.phone}
            <input
              type="tel"
              autoComplete="tel-national"
              required
              maxLength={16}
              value={phone}
              placeholder="9876543210"
              onChange={(e) => {
                setPhone(e.target.value);
                agree(false);
              }}
              className="block w-full rounded-lg border border-slate-300 p-3"
            />
          </label>
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={consent}
              required
              onChange={(e) => agree(e.target.checked)}
            />
            {t.consent}
          </label>
          <button
            type="submit"
            className="cc-primary"
            disabled={busy || !consent || !validMobile(phone)}
          >
            {t.verify}
          </button>
          <button
            type="button"
            className="cc-secondary"
            disabled={busy}
            onClick={() => {
              show(false);
              agree(false);
              setPhone("");
              setError(false);
            }}
          >
            {t.cancel}
          </button>
        </form>
      )}
      {status?.state === "pending" && !form && (
        <>
          <p role="status">{t.pending}</p>
          {status.verification_url?.startsWith("https://wa.me/") && (
            <a
              className="cc-primary"
              href={status.verification_url}
              rel="noopener noreferrer"
              target="_blank"
            >
              {t.open}
            </a>
          )}
          <button
            className="cc-secondary"
            disabled={busy}
            onClick={() => void update("GET")}
          >
            {t.check}
          </button>
          <button disabled={busy} onClick={() => show(true)}>
            {t.newlink}
          </button>
        </>
      )}
      {status?.state === "verified" && <p role="status">{t.active}</p>}
      {status && status.state !== "off" && !form && (
        <button
          disabled={busy}
          className="cc-secondary"
          onClick={() => void update("DELETE")}
        >
          {status.state === "verified" ? t.stop : t.cancel}
        </button>
      )}
    </section>
  );
}
