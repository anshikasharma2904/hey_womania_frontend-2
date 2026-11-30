import { StoreFooter } from "@/components/StoreFooter";
import RoyalSandookClient from "./RoyalSandookClient";

const CUSTOMER_GUIDELINES = [
  "A booking fee may apply and will be communicated before confirmation.",
  "Customers may try the selected products within the package limit.",
  "All products remain the property of HeyWomaniyaa until purchased.",
  "Products must be handled carefully during the trial.",
  "Purchase is completely optional. There is no obligation to buy.",
  "Any applicable visit fee, cancellation policy and service charges will be disclosed before booking.",
  "Product prices, sizes and availability are subject to confirmation.",
  "Payment must be made only through authorised HeyWomaniyaa payment methods.",
  "Returns, exchanges and refunds will follow the published product policy and applicable consumer laws.",
  "The Royal Sandook doorstep service fee will be determined based on the distance to the customer’s location. The applicable fee will be communicated transparently prior to appointment confirmation.",
  "A dedicated HeyWomaniyaa stylist will accompany your Royal Sandook visit, providing personalised styling guidance, assisting with product selection and trials, and ensuring a seamless, comfortable and curated shopping experience in the privacy of your home.",
  "HeyWomaniyaa reserves the right to reschedule a visit due to operational or safety reasons, with appropriate customer communication.",
  "If a customer makes a purchase during the Royal Sandook visit, the applicable doorstep service fee will be adjusted against the total purchase amount.",
];

const DISTANCE_SLABS = [
  { range: "Up to 25 km", fee: "₹499" },
  { range: "26 – 35 km", fee: "₹599" },
  { range: "36 – 45 km", fee: "₹699" },
  { range: "46 – 55 km", fee: "₹799" },
  { range: "56 – 65 km", fee: "₹899" },
  { range: "66 – 75 km", fee: "₹999" },
];

export default function RoyalSandookPage() {
  return (
    <div className="min-h-screen bg-[#fcf9f4] text-[#1c1c19]">
      <main className="px-4 pb-16 pt-6 md:px-10 md:pt-10 lg:px-16">
        {/* Hero */}
        <section className="mx-auto max-w-5xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#9c4049]/25 bg-[#fff5f6] px-4 py-1.5 text-[0.7rem] font-bold uppercase tracking-[0.22em] text-[#9c4049]">
            By Appointment Only
          </span>
          <h1 className="mt-4 font-[family:var(--font-display)] text-4xl leading-[0.98] tracking-[-0.04em] text-[#111111] md:text-6xl">
            HeyWomaniyaa Royal Sandook
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-[#6d655d] md:text-base">
            Royal Sandook – A Royal Fashion Experience at Your Doorstep. Select a minimum of 6
            dresses and 6 jewellery pieces, book your appointment, and try curated looks at home
            with a dedicated HeyWomaniyaa stylist.
          </p>
          <div className="mt-6">
            <a
              href="#book-appointment"
              className="inline-flex items-center justify-center rounded-xl bg-[#9c4049] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-90"
            >
              Book Appointment
            </a>
          </div>
        </section>

        {/* Booking Wizard */}
        <section id="book-appointment" className="mx-auto mt-10 max-w-5xl">
          <RoyalSandookClient />
        </section>

        {/* Distance-Based Service Fee Table */}
        <section className="mx-auto mt-12 max-w-5xl rounded-[2rem] border border-[#ece6df] bg-white p-6 shadow-[0_14px_32px_rgba(91,77,57,0.04)] md:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9c4049]">
            Transparent Pricing
          </p>
          <h2 className="mt-1 font-[family:var(--font-display)] text-2xl md:text-3xl text-[#111111]">
            Doorstep Service Fee by Distance
          </h2>
          <p className="mt-1 text-sm text-[#6d655d]">
            Calculated based on distance (km) to your location. Adjusted against your total purchase
            amount if you buy during the visit.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {DISTANCE_SLABS.map((slab) => (
              <div
                key={slab.range}
                className="rounded-2xl border border-[#ece6df] bg-[#fcf9f4] p-4 text-center"
              >
                <p className="text-xs font-semibold text-[#6d655d]">{slab.range}</p>
                <p className="mt-1 text-xl font-black text-[#9c4049]">{slab.fee}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Customer Guidelines */}
        <section className="mx-auto mt-10 max-w-5xl rounded-[2rem] border border-[#ece6df] bg-white p-6 shadow-[0_18px_40px_rgba(91,77,57,0.05)] md:p-10">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[#9c4049]/80">
            Try-at-Home Service – Customer Guidelines
          </p>
          <h2 className="mt-2 font-[family:var(--font-display)] text-3xl text-[#111111]">
            Welcome to the Royal Sandook Experience
          </h2>
          <p className="mt-2 text-sm text-[#6d655d]">
            Royal Sandook visits are available by appointment only. Please review our 13 customer
            guidelines before confirming your visit:
          </p>

          <ol className="mt-6 space-y-3">
            {CUSTOMER_GUIDELINES.map((rule, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-[#f2ece4] bg-[#fcf9f4] px-4 py-3 text-sm leading-6 text-[#3d3834]"
              >
                <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#9c4049]/10 text-xs font-bold text-[#9c4049]">
                  {idx + 1}
                </span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>

          <p className="mt-6 text-center text-xs font-bold uppercase tracking-[0.2em] text-[#5f5d3e]">
            Royal Sandook – A Royal Fashion Experience at Your Doorstep.
          </p>
        </section>
      </main>

      <StoreFooter />
    </div>
  );
}
