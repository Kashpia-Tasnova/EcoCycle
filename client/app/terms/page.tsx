
import Link from "next/link";
import {
  ArrowLeft,
  FileText,
  ShieldCheck,
  UserRound,
  Recycle,
  CalendarDays,
  CreditCard,
  AlertTriangle,
  Ban,
  Scale,
  RefreshCw,
  Mail,
  Leaf,
  CheckCircle2,
  LockKeyhole,
} from "lucide-react";

const sections = [
  {
    id: "acceptance",
    number: "01",
    title: "Acceptance of These Terms",
    icon: FileText,
    content: [
      {
        heading: "Agreement",
        text: "These Terms & Conditions govern your access to and use of the EcoCycle website and waste collection and recycling platform. By creating an account or using our services, you acknowledge that you have read and agree to these terms.",
      },
      {
        heading: "Applicable Users",
        text: "These terms apply to all users of EcoCycle, including customers, authorized operators, and administrators.",
      },
      {
        heading: "Updates",
        text: "If you do not agree with these terms, you should discontinue using the platform.",
      },
    ],
  },
  {
    id: "eligibility",
    number: "02",
    title: "Eligibility and Accounts",
    icon: UserRound,
    content: [
      {
        heading: "Account Registration",
        text: "You must provide accurate and complete information when creating an account. You are responsible for keeping your account information up to date.",
      },
      {
        heading: "Account Security",
        text: "You are responsible for maintaining the confidentiality of your login credentials and for activities carried out through your account. Notify EcoCycle promptly if you suspect unauthorized access.",
      },
      {
        heading: "User Roles",
        text: "EcoCycle provides different account roles, including Customer, Operator, and Admin. Access to role-specific features is controlled by EcoCycle. Customers cannot independently assign themselves an Operator or Admin role.",
      },
      {
        heading: "Account Restrictions",
        text: "EcoCycle may restrict or suspend an account if there is reasonable evidence of misuse, unauthorized access, fraudulent activity, or a violation of these terms.",
      },
    ],
  },
  {
    id: "services",
    number: "03",
    title: "EcoCycle Services",
    icon: Recycle,
    content: [
      {
        heading: "Waste Collection Platform",
        text: "EcoCycle provides a platform through which customers can submit waste collection requests, select available waste categories, provide collection information, and track request progress.",
      },
      {
        heading: "Service Availability",
        text: "Collection services are subject to availability, operational capacity, and active service areas. Submitting a request does not guarantee that collection will be accepted or completed.",
      },
      {
        heading: "Waste Categories",
        text: "Customers should submit only materials that are included in the available waste categories and accepted material descriptions displayed on the platform.",
      },
      {
        heading: "Service Changes",
        text: "EcoCycle may modify, suspend, or discontinue features, categories, or service areas when necessary for operational, technical, or legal reasons.",
      },
    ],
  },
  {
    id: "requests",
    number: "04",
    title: "Collection Requests and Responsibilities",
    icon: CalendarDays,
    content: [
      {
        heading: "Accurate Request Information",
        text: "Customers must provide accurate waste category selections, estimated quantities, collection details, and any other information requested during submission.",
      },
      {
        heading: "Waste Images",
        text: "If photographs are requested, customers should upload clear and relevant images of the waste materials. Do not upload content that you do not have permission to share.",
      },
      {
        heading: "Collection Access",
        text: "Customers are responsible for providing reasonable and safe access to the collection location and ensuring that the submitted waste is properly prepared for collection.",
      },
      {
        heading: "Request Status",
        text: "Requests may move through different stages, including Requested, Approved, Scheduled, Collected, Awaiting Payment, Paid, Completed, Rejected, or Cancelled. The displayed status indicates the current processing stage and may change as the request is handled.",
      },
      {
        heading: "Request Approval",
        text: "EcoCycle may review, approve, reject, or request additional information about a collection request. A submitted request should not be treated as a confirmed collection appointment until it has been approved and scheduled.",
      },
    ],
  },
  {
    id: "pricing",
    number: "05",
    title: "Pricing and Collection Fees",
    icon: CreditCard,
    content: [
      {
        heading: "Displayed Prices",
        text: "Applicable category prices and estimated charges are displayed on the platform where available. Prices may vary depending on the selected category and applicable collection details.",
      },
      {
        heading: "Estimated and Final Amounts",
        text: "Any estimated collection fee is indicative and may differ from the final amount after the collected materials are reviewed and their actual weight is determined.",
      },
      {
        heading: "Price Changes",
        text: "EcoCycle may update category prices and service fees. The applicable amount for a request will be communicated through the platform or during the relevant transaction process.",
      },
      {
        heading: "Currency",
        text: "Unless otherwise stated, prices displayed on the platform are presented in United States Dollars (USD).",
      },
    ],
  },
  {
    id: "payments",
    number: "06",
    title: "Payments and Transactions",
    icon: CreditCard,
    content: [
      {
        heading: "Payment Processing",
        text: "EcoCycle uses Stripe to facilitate online payments. Payments are subject to the payment provider's applicable terms, conditions, and security procedures.",
      },
      {
        heading: "Payment Responsibility",
        text: "Customers are responsible for paying applicable charges associated with their collection requests through the available payment methods.",
      },
      {
        heading: "Payment Status",
        text: "Payment records may display statuses such as Unpaid, Pending, Paid, or Failed. A payment should be considered successful only when the platform confirms the transaction.",
      },
      {
        heading: "Failed or Pending Payments",
        text: "If a payment fails or remains pending, the customer may need to retry the transaction or contact EcoCycle for assistance. Customers should avoid making repeated payments without first checking the transaction status.",
      },
      {
        heading: "Refunds and Disputes",
        text: "Any refund, payment correction, or transaction dispute will be reviewed based on the circumstances of the transaction, the applicable payment provider procedures, and applicable laws. Contact EcoCycle for assistance with payment-related concerns.",
      },
    ],
  },
  {
    id: "cancellations",
    number: "07",
    title: "Scheduling and Cancellations",
    icon: CalendarDays,
    content: [
      {
        heading: "Scheduling",
        text: "Collection dates and times are subject to availability and operational arrangements. Customers should follow the schedule and instructions communicated through the platform.",
      },
      {
        heading: "Customer Cancellations",
        text: "Customers should cancel a request through the available platform functionality or contact EcoCycle as soon as possible if they no longer require collection.",
      },
      {
        heading: "Changes by EcoCycle",
        text: "EcoCycle may reschedule or cancel a collection due to operational limitations, unavailable service capacity, safety concerns, inaccurate request information, or circumstances beyond reasonable control.",
      },
      {
        heading: "Collection Not Completed",
        text: "If a scheduled collection cannot be completed, EcoCycle may review the request and communicate the next available steps.",
      },
    ],
  },
  {
    id: "user-conduct",
    number: "08",
    title: "Acceptable Use and Prohibited Activities",
    icon: Ban,
    content: [
      {
        heading: "Responsible Use",
        text: "You agree to use EcoCycle only for lawful purposes and in a way that does not interfere with the platform, its users, or its services.",
      },
      {
        heading: "Prohibited Activities",
        text: "You must not submit false or misleading information, impersonate another person, attempt unauthorized access, interfere with platform security, upload malicious files, or use the platform for fraudulent or unlawful activities.",
      },
      {
        heading: "Waste Safety",
        text: "Customers must not submit hazardous, dangerous, or otherwise restricted materials unless the platform explicitly identifies those materials as accepted and provides appropriate handling instructions.",
      },
      {
        heading: "Misuse",
        text: "EcoCycle may reject requests, restrict features, or suspend accounts where misuse or violations of these terms are identified.",
      },
    ],
  },
  {
    id: "operators",
    number: "09",
    title: "Operator and Administrator Responsibilities",
    icon: ShieldCheck,
    content: [
      {
        heading: "Authorized Access",
        text: "Operator and Admin accounts are intended for authorized personnel. These accounts must be used only for their assigned platform responsibilities.",
      },
      {
        heading: "Operational Responsibilities",
        text: "Authorized operators should handle assigned collection requests responsibly, provide accurate status updates, and follow applicable collection procedures.",
      },
      {
        heading: "Administrative Access",
        text: "Administrators are responsible for managing authorized platform operations, including service areas, categories, and user access, within their assigned permissions.",
      },
      {
        heading: "Confidentiality",
        text: "Users with access to customer or operational information must handle that information responsibly and must not disclose it without proper authorization.",
      },
    ],
  },
  {
    id: "intellectual-property",
    number: "10",
    title: "Intellectual Property",
    icon: Leaf,
    content: [
      {
        heading: "Platform Ownership",
        text: "Unless otherwise stated, the EcoCycle name, branding, logos, website design, software, and platform materials are owned by or used with permission by EcoCycle.",
      },
      {
        heading: "Permitted Use",
        text: "You may use the platform for its intended purposes. You must not copy, distribute, modify, reverse engineer, or commercially exploit protected platform materials without appropriate permission, except where applicable law permits.",
      },
      {
        heading: "User Content",
        text: "You retain responsibility for the content and images you submit. By submitting them, you authorize EcoCycle to use them as reasonably necessary to provide, review, and manage the requested services.",
      },
    ],
  },
  {
    id: "privacy",
    number: "11",
    title: "Privacy and Personal Information",
    icon: LockKeyhole,
    content: [
      {
        heading: "Privacy Policy",
        text: "Your use of EcoCycle is also subject to our Privacy Policy, which explains how personal information is collected, used, processed, and protected.",
      },
      {
        heading: "Responsible Information Use",
        text: "You should provide only information that is relevant to your account and collection requests. Avoid sharing passwords, payment credentials, or unnecessary sensitive information through public or AI-assisted platform features.",
      },
    ],
  },
  {
    id: "liability",
    number: "12",
    title: "Service Limitations and Liability",
    icon: AlertTriangle,
    content: [
      {
        heading: "Platform Availability",
        text: "EcoCycle aims to maintain a reliable platform but does not guarantee uninterrupted, error-free, or continuous availability. Temporary interruptions may occur due to maintenance, technical issues, or external circumstances.",
      },
      {
        heading: "Third-Party Services",
        text: "Certain platform features depend on third-party providers. EcoCycle is not responsible for independent interruptions or policies of those providers, subject to applicable law.",
      },
      {
        heading: "Reasonable Limitations",
        text: "To the extent permitted by applicable law, EcoCycle will not be responsible for indirect or unforeseeable losses arising from circumstances outside its reasonable control. Nothing in these terms excludes liability that cannot legally be excluded.",
      },
      {
        heading: "User Responsibility",
        text: "You are responsible for the accuracy of information you submit and for following the collection instructions provided through the platform.",
      },
    ],
  },
  {
    id: "governing-law",
    number: "13",
    title: "Governing Law and Disputes",
    icon: Scale,
    content: [
      {
        heading: "Applicable Law",
        text: "These terms are intended for EcoCycle's Bangladesh-focused services and are governed by the applicable laws of Bangladesh.",
      },
      {
        heading: "Resolving Concerns",
        text: "If you have a concern or dispute relating to EcoCycle, please contact us first so that we can attempt to resolve the matter constructively.",
      },
      {
        heading: "Legal Rights",
        text: "Nothing in these terms is intended to remove or restrict any rights or protections that cannot be excluded under applicable law.",
      },
    ],
  },
  {
    id: "changes",
    number: "14",
    title: "Changes to These Terms",
    icon: RefreshCw,
    content: [
      {
        heading: "Updates",
        text: "EcoCycle may revise these terms when its services, platform features, or applicable legal requirements change. Updated terms will be published on this page with a revised effective date.",
      },
      {
        heading: "Reviewing Changes",
        text: "You should review these terms periodically. Where appropriate, EcoCycle may provide notice of significant changes through the platform or other available communication channels.",
      },
    ],
  },
  {
    id: "contact",
    number: "15",
    title: "Contact Information",
    icon: Mail,
    content: [
      {
        heading: "Questions and Support",
        text: "If you have questions about these Terms & Conditions, collection services, or platform operations, please contact the EcoCycle team using the official contact details published on our website.",
      },
    ],
  },
];

export const metadata = {
  title: "Terms & Conditions | EcoCycle",
  description:
    "Read the terms and conditions for using EcoCycle's waste collection and recycling platform in Bangladesh.",
};

export default function TermsPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#FAF9F4] text-[#1B1C19]">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#284615] text-white">
        <div className="pointer-events-none absolute -left-28 -top-36 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-40 right-[12%] h-96 w-96 rounded-full bg-[#3F5E2A]/50 blur-3xl" />

        <div className="container-main relative py-16 sm:py-20 lg:py-24">
        

          <div className="flex max-w-3xl items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#D9E8C8]">
              <FileText size={23} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9E8C8]">
              Clear terms. Responsible recycling.
            </p>
          </div>

          <h1 className="mt-6 max-w-3xl font-heading text-4xl font-semibold leading-[1.1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Terms & Conditions
            <span className="block font-normal italic text-[#D9E8C8]">
              Using EcoCycle responsibly.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">
            These terms explain the rules and responsibilities that apply
            when you use EcoCycle's waste collection and recycling platform.
            Please read them carefully before using our services.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/55">
            <span>Effective date: December 24, 2026</span>
            <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
            <span>Bangladesh-focused service</span>
          </div>
        </div>
      </section>

      {/* Terms content */}
      <section className="py-12 md:py-16">
        <div className="container-main">
          <div className="grid items-start gap-10 lg:grid-cols-[260px_1fr] lg:gap-14">
            {/* Contents navigation */}
            <aside className="lg:sticky lg:top-24">
              <div className="rounded-2xl border border-[#D8DACE] bg-[#F5F4EF] p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#556349]">
                  On this page
                </p>

                <nav className="mt-4 space-y-1">
                  {sections.map((section) => (
                    <a
                      key={section.id}
                      href={`#${section.id}`}
                      className="flex items-start gap-3 rounded-lg px-2.5 py-2 text-xs leading-5 text-[#556349] transition hover:bg-[#E0E4D6] hover:text-[#284615]"
                    >
                      <span className="font-mono text-[10px] text-[#9AA58D]">
                        {section.number}
                      </span>
                      <span>{section.title}</span>
                    </a>
                  ))}
                </nav>
              </div>

              <div className="mt-5 rounded-2xl bg-[#284615] p-5 text-white">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-[#D9E8C8]">
                  <ShieldCheck size={18} />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold">
                  Responsible use
                </h3>
                <p className="mt-2 text-xs leading-6 text-white/65">
                  Help us make waste collection safer and more reliable
                  by providing accurate information and following
                  collection instructions.
                </p>
              </div>
            </aside>

            {/* Main terms */}
            <div className="min-w-0">
              <div className="mb-9 rounded-2xl border border-[#D8DACE] bg-white p-6 sm:p-8">
                <div className="flex items-center gap-2 text-[#556349]">
                  <CheckCircle2 size={18} />
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em]">
                    Before using EcoCycle
                  </p>
                </div>
                <p className="mt-4 text-sm leading-7 text-[#74796D]">
                  By using EcoCycle, you agree to follow these terms,
                  provide accurate information, use the platform lawfully,
                  and cooperate with the collection process. These terms
                  should be read together with our Privacy Policy.
                </p>
              </div>

              <div className="space-y-5">
                {sections.map((section) => {
                  const Icon = section.icon;

                  return (
                    <section
                      key={section.id}
                      id={section.id}
                      className="scroll-mt-24 rounded-2xl border border-[#D8DACE] bg-white p-6 sm:p-8"
                    >
                      <div className="flex items-start gap-4">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E0E4D6] text-[#284615]">
                          <Icon size={19} strokeWidth={1.7} />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <span className="font-mono text-[10px] font-semibold text-[#B45309]">
                              {section.number}
                            </span>
                            <h2 className="font-heading text-xl font-semibold tracking-tight text-[#284615] sm:text-2xl">
                              {section.title}
                            </h2>
                          </div>

                          <div className="mt-6 space-y-5">
                            {section.content.map((item) => (
                              <div key={item.heading}>
                                <h3 className="text-sm font-semibold text-[#343A30]">
                                  {item.heading}
                                </h3>
                                <p className="mt-2 text-[13px] leading-7 text-[#74796D] sm:text-sm">
                                  {item.text}
                                </p>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>
                  );
                })}
              </div>

              {/* Contact and footer links */}
              <div className="mt-8 overflow-hidden rounded-2xl bg-[#284615] p-7 text-white sm:p-9">
                <div className="flex items-center gap-2 text-[#D9E8C8]">
                  <Leaf size={17} />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
                    Contact EcoCycle
                  </span>
                </div>

                <h2 className="mt-4 font-heading text-2xl font-semibold">
                  Need assistance?
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-7 text-white/65">
                  For questions about these terms, collection requests,
                  or platform services, please reach out using the
                  official contact details published on our website.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8DACE] pt-6">
                <p className="text-xs text-[#74796D]">
                  Thank you for choosing EcoCycle.
                </p>
                <Link
                  href="/privacy-policy"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#284615] transition hover:text-[#B45309]"
                >
                  <ArrowLeft size={14} />
                  Read Privacy Policy
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
