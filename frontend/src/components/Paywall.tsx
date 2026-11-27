import { useState } from "react";
import { Lock, Mail, Phone, Smartphone } from "lucide-react";
import { Button } from "@/components/ui/button";

interface PaywallProps {
  price: { amount: number; currency: string };
  onUnlock: (email: string, phone: string, network: string) => void;
}

const formatPhoneNumber = (value: string) => {
  // Remove all non-digit characters
  const digits = value.replace(/\D/g, "");

  // Limit to 9 digits (Ugandan local format)
  const limited = digits.slice(0, 9);

  // Format as "XXX XXX XXX"
  const parts: string[] = [];
  if (limited.length > 0) parts.push(limited.slice(0, 3));
  if (limited.length > 3) parts.push(limited.slice(3, 6));
  if (limited.length > 6) parts.push(limited.slice(6, 9));

  return parts.join(" ");
};

export function Paywall({ price, onUnlock }: PaywallProps) {
  const [network, setNetwork] = useState<"MTN" | "Airtel">("MTN");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    const cleanPhone = phone.replace(/\s/g, "");
    onUnlock(email, cleanPhone, network);
  };

  return (
    <div className="my-12 border border-slate-200 rounded-2xl bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-slate-50/50 py-8 px-6 text-center border-b border-slate-100">
        <div className="mx-auto w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mb-4">
          <Lock className="size-5 text-amber-600" />
        </div>
        <h2 className="font-['Playfair_Display'] text-2xl md:text-3xl text-slate-900 mb-3">
          Support Independent Writing &amp; Unlock Full Blog
        </h2>
        <div className="inline-flex items-center gap-2 border border-amber-200 bg-amber-50/50 px-4 py-1.5 rounded-full">
          <span className="text-[10px] font-bold tracking-wider text-slate-500 uppercase">
            One-Time Reader Contribution
          </span>
          <span className="text-sm font-bold text-amber-700">
            {price.currency} {price.amount.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-6 md:p-8 space-y-6">
        {/* Tabs */}
        <div className="flex p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            className="flex-1 py-2 text-sm font-medium bg-white text-blue-600 rounded-md shadow-sm"
          >
            New Access (Mobile Money)
          </button>
          <button
            type="button"
            className="flex-1 py-2 text-sm font-medium text-slate-500 hover:text-slate-700"
          >
            Returning Reader (Restore)
          </button>
        </div>

        {/* Network Selection */}
        <div className="space-y-3">
          <label className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
            Select Mobile Money Network
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setNetwork("MTN")}
              className={`flex items-center justify-center gap-2 py-3 border rounded-xl transition-all ${
                network === "MTN"
                  ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-amber-400" />
              <span className="text-sm font-semibold">MTN MoMo</span>
            </button>
            <button
              type="button"
              onClick={() => setNetwork("Airtel")}
              className={`flex items-center justify-center gap-2 py-3 border rounded-xl transition-all ${
                network === "Airtel"
                  ? "border-blue-500 bg-blue-50/50 ring-1 ring-blue-500"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <div className="w-4 h-4 rounded-full bg-red-500" />
              <span className="text-sm font-semibold">Airtel Money</span>
            </button>
          </div>
        </div>

        {/* Email Input */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700">Your Email Address</label>
          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
            <input
              type="email"
              required
              placeholder="janedoe@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Used to securely associate and restore your lifetime reading pass.
          </p>
        </div>

        {/* Phone Input */}
        <div className="space-y-2">
          <label className="text-sm font-semibold text-slate-700">Mobile Money Phone Number</label>
          <div className="flex">
            <div className="flex items-center gap-1 px-3 py-3 bg-slate-50 border border-r-0 border-slate-200 rounded-l-lg text-sm text-slate-600">
              <span>+256 (UG)</span>
              <span className="text-[10px]">▼</span>
            </div>
            <div className="relative flex-1">
              <Phone className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
              <input
                type="tel"
                required
                placeholder="712 345 678"
                value={phone}
                onChange={(e) => setPhone(formatPhoneNumber(e.target.value))}
                className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-r-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Direct authorization; standard network tariffs apply.
          </p>
        </div>

        {/* Submit Button */}
        <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 rounded-lg text-sm font-semibold gap-2">
          <Lock className="size-4" />
          Pay via Mobile Money &amp; Read Now
        </Button>

        {/* Footer Info */}
        <div className="bg-orange-50/50 border border-orange-100 p-4 rounded-xl flex items-start gap-3">
          <Smartphone className="size-5 text-orange-500 shrink-0 mt-0.5" />
          <p className="text-xs text-slate-600 leading-relaxed">
            <strong className="text-slate-900">Instant Handset Prompt:</strong> After clicking, a secure USSD pop-up will appear immediately on your device. Enter your secret Mobile Money PIN to approve the transaction.
          </p>
        </div>
      </form>
    </div>
  );
}