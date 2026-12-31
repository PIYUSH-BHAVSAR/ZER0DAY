import { useState } from "react";
import { validMobile } from "../contact";

export function DemoPhoneOtp() {
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState<"phone" | "code" | "done">("phone");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const masked = `••••••${phone.replace(/\D/g, "").slice(-4)}`;

  return (
    <section className="cc-card p-4 grid gap-3" aria-label="Demo mobile OTP">
      <h3 className="font-bold">Demo mobile OTP</h3>
      <p>
        Mocked verification only. No SMS or WhatsApp message is sent. This does
        not enable updates or grant access to private complaints.
      </p>
      {step === "phone" && (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!validMobile(phone))
              return setError("Enter a valid 10-digit Indian mobile number.");
            setError("");
            setStep("code");
          }}
        >
          <label htmlFor="demo-mobile">Mobile number</label>
          <input
            id="demo-mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="off"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            required
          />
          <button className="cc-primary">Continue to demo OTP</button>
        </form>
      )}
      {step === "code" && (
        <form
          className="grid gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            if (!/^\d{6}$/.test(code))
              return setError("Enter six digits for the demo.");
            setError("");
            setPhone(masked);
            setCode("");
            setStep("done");
          }}
        >
          <p>Demo number: {masked}. Enter any six digits. No code was sent.</p>
          <label htmlFor="demo-otp">Demo OTP</label>
          <input
            id="demo-otp"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value)}
            required
          />
          <button className="cc-primary">Complete demo verification</button>
        </form>
      )}
      {step === "done" && (
        <p role="status">
          Demo verification complete for {masked}. Your complaint remains
          accessible only through its existing secure access method.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
