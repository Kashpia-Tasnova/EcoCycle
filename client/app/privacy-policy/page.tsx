
import Link from "next/link";
import {
  ArrowLeft,
  ShieldCheck,
  LockKeyhole,
  Database,
  CreditCard,
  Image as ImageIcon,
  MessageCircle,
  UserRound,
  Mail,
  Leaf,
} from "lucide-react";

const sections = [
  {
    id: "information-we-collect",
    number: "01",
    title: "Information We Collect",
    icon: Database,
    content: [
      {
        heading: "Account Information",
        text: "When you create an EcoCycle account, we may collect your name, email address, phone number, password credentials, and profile image. Authentication information is managed through our authentication system.",
      },
      {
        heading: "Waste Collection Information",
        text: "When you submit a waste collection request, we may collect your selected waste categories, estimated quantities, collection address or service area, preferred collection details, and images of the waste you submit.",
      },
      {
        heading: "Usage and Technical Information",
        text: "We may collect information necessary to operate and protect the platform, such as session information, device and browser details, and technical records relating to your interactions with our services.",
      },
    ],
  },
  {
    id: "how-we-use-information",
    number: "02",
    title: "How We Use Your Information",
    icon: UserRound,
    content: [
      {
        heading: "Providing Our Services",
        text: "We use your information to create and manage accounts, process collection requests, coordinate service areas, communicate request updates, and maintain your collection history.",
      },
      {
        heading: "Payments and Transactions",
        text: "We use relevant transaction information to process payments, maintain payment records, and manage payment-related requests.",
      },
      {
        heading: "Platform Improvement",
        text: "We may use operational information to improve platform performance, maintain security, troubleshoot problems, and develop better waste management services.",
      },
      {
        heading: "Communication",
        text: "We may use your contact information to send important account notifications, collection updates, payment information, and responses to your support requests.",
      },
    ],
  },
  {
    id: "images-and-uploads",
    number: "03",
    title: "Images and Uploaded Content",
    icon: ImageIcon,
    content: [
      {
        heading: "Waste Images",
        text: "You may upload photographs of waste materials when submitting a collection request. These images help EcoCycle review the submitted materials and coordinate collection services.",
      },
      {
        heading: "Profile Images",
        text: "If you upload a profile photograph, it may be stored and displayed as part of your account profile.",
      },
      {
        heading: "Image Storage",
        text: "Uploaded images may be stored using third-party cloud image storage services, such as Cloudinary. Please avoid uploading photographs containing unnecessary personal or sensitive information.",
      },
    ],
  },
  {
    id: "payments",
    number: "04",
    title: "Payments and Financial Information",
    icon: CreditCard,
    content: [
      {
        heading: "Third-Party Payment Processing",
        text: "EcoCycle uses Stripe for payment processing. When you make a payment, relevant transaction information is handled through Stripe and its payment services.",
      },
      {
        heading: "Payment Information",
        text: "Your payment may be associated with your account and collection request so that we can maintain transaction records and display payment status.",
      },
      {
        heading: "Payment Security",
        text: "Payment processing is subject to Stripe's own terms and privacy practices. Please review Stripe's privacy policy before submitting payment information. EcoCycle does not intend to collect or store your complete payment card details directly.",
      },
    ],
  },
  {
    id: "ai-services",
    number: "05",
    title: "AI Assistant and Automated Services",
    icon: MessageCircle,
    content: [
      {
        heading: "AI-Powered Assistance",
        text: "EcoCycle may provide an AI-powered assistant to answer waste management questions and offer recycling-related guidance.",
      },
      {
        heading: "AI Service Providers",
        text: "Information you submit to the AI assistant may be processed by third-party AI service providers, such as Google's Gemini services, to generate responses.",
      },
      {
        heading: "Use AI Responsibly",
        text: "Please do not submit passwords, payment card details, confidential documents, or other sensitive personal information through the AI assistant. AI-generated information may not always be accurate and should be reviewed before making important decisions.",
      },
    ],
  },
  {
    id: "sharing-information",
    number: "06",
    title: "How We Share Information",
    icon: UserRound,
    content: [
      {
        heading: "Service Coordination",
        text: "Relevant collection information may be shared with authorized EcoCycle operators and administrators so they can manage, schedule, and complete collection requests.",
      },
      {
        heading: "Service Providers",
        text: "We may share necessary information with service providers that help us operate EcoCycle, including authentication, hosting, image storage, payment processing, and AI services.",
      },
      {
        heading: "Legal Requirements",
        text: "We may disclose information when required by applicable law, a lawful request from an authorized authority, or when reasonably necessary to protect the rights, security, and integrity of EcoCycle and its users.",
      },
      {
        heading: "No Sale of Personal Information",
        text: "EcoCycle does not intend to sell users' personal information to third parties.",
      },
    ],
  },
  {
    id: "data-security",
    number: "07",
    title: "Data Security",
    icon: LockKeyhole,
    content: [
      {
        heading: "Protecting Your Information",
        text: "We use reasonable technical and organizational measures intended to protect account information and platform data against unauthorized access, misuse, alteration, or disclosure.",
      },
      {
        heading: "Account Responsibility",
        text: "You are responsible for maintaining the confidentiality of your login credentials and for notifying EcoCycle if you believe your account has been accessed without authorization.",
      },
      {
        heading: "Security Limitations",
        text: "No internet-based service or electronic storage system can guarantee absolute security. We therefore cannot promise that information will always remain completely secure.",
      },
    ],
  },
  {
    id: "data-retention",
    number: "08",
    title: "Data Retention",
    icon: Database,
    content: [
      {
        heading: "Account and Service Records",
        text: "We retain information for as long as reasonably necessary to provide our services, maintain account and collection records, resolve disputes, and meet applicable legal or operational requirements.",
      },
      {
        heading: "Deletion Requests",
        text: "You may contact us to request access to, correction of, or deletion of your personal information. We will review requests and respond subject to applicable laws and legitimate record-keeping requirements.",
      },
    ],
  },
  {
    id: "your-rights",
    number: "09",
    title: "Your Privacy Choices and Rights",
    icon: ShieldCheck,
    content: [
      {
        heading: "Access and Correction",
        text: "You may request information about the personal information associated with your account and ask us to correct information that is inaccurate or incomplete.",
      },
      {
        heading: "Account and Data Requests",
        text: "You may contact us to request account closure or deletion of personal information, subject to applicable legal, security, and record-retention requirements.",
      },
      {
        heading: "Communication Preferences",
        text: "You may contact EcoCycle if you no longer wish to receive non-essential communications. Important service-related messages may still be necessary for active collection requests and account operations.",
      },
    ],
  },
  {
    id: "cookies",
    number: "10",
    title: "Cookies and Session Technologies",
    icon: LockKeyhole,
    content: [
      {
        heading: "Essential Technologies",
        text: "EcoCycle may use cookies or similar technologies to maintain authentication sessions, support account security, and provide essential platform functionality.",
      },
      {
        heading: "Browser Settings",
        text: "You can manage cookies through your browser settings. Disabling essential cookies may affect login, account access, or other platform features.",
      },
    ],
  },
  {
    id: "third-party-services",
    number: "11",
    title: "Third-Party Services and Links",
    icon: Database,
    content: [
      {
        heading: "External Providers",
        text: "EcoCycle may rely on third-party services to provide certain features. These providers may process information under their own privacy policies and service terms.",
      },
      {
        heading: "External Websites",
        text: "Our platform may contain links to external websites. EcoCycle is not responsible for the privacy practices, content, or security of websites operated by other organizations.",
      },
    ],
  },
  {
    id: "children",
    number: "12",
    title: "Children's Privacy",
    icon: ShieldCheck,
    content: [
      {
        heading: "Age and Account Use",
        text: "EcoCycle is not designed to knowingly collect personal information from children without appropriate authorization. If you believe a child has provided personal information without appropriate consent, please contact us so we can review the matter.",
      },
    ],
  },
  {
    id: "changes",
    number: "13",
    title: "Changes to This Privacy Policy",
    icon: ShieldCheck,
    content: [
      {
        heading: "Policy Updates",
        text: "We may update this Privacy Policy when our services, technology, or applicable legal requirements change. Updated versions will be published on this page with a revised effective date.",
      },
      {
        heading: "Your Continued Use",
        text: "We encourage you to review this page periodically to remain informed about how EcoCycle handles information.",
      },
    ],
  },
];

export const metadata = {
  title: "Privacy Policy | EcoCycle",
  description:
    "Learn how EcoCycle collects, uses, stores, and protects your personal information when you use our waste collection and recycling platform.",
};

export default function PrivacyPolicyPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#FAF9F4] text-[#1B1C19]">
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-[#284615] text-white">
        <div className="pointer-events-none absolute -left-28 -top-36 h-80 w-80 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-40 right-[12%] h-96 w-96 rounded-full bg-[#3F5E2A]/50 blur-3xl" />

        <div className="container-main relative py-16 sm:py-20 lg:py-24">
       

          <div className="flex max-w-3xl items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-[#D9E8C8]">
              <ShieldCheck size={23} />
            </div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#D9E8C8]">
              Your privacy matters
            </p>
          </div>

          <h1 className="mt-6 max-w-3xl font-heading text-4xl font-semibold leading-[1.1] tracking-[-0.045em] sm:text-5xl lg:text-6xl">
            Privacy Policy
            <span className="block font-normal italic text-[#D9E8C8]">
              Your information. Our responsibility.
            </span>
          </h1>

          <p className="mt-6 max-w-2xl text-sm leading-7 text-white/70 sm:text-base">
            This Privacy Policy explains how EcoCycle collects, uses,
            stores, and protects information when you access our waste
            collection and recycling platform.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs text-white/55">
            <span>Effective date: December 24, 2026</span>
            <span className="hidden h-1 w-1 rounded-full bg-white/40 sm:block" />
            <span>Bangladesh-focused service</span>
          </div>
        </div>
      </section>

      {/* Policy content */}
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
                  <Mail size={18} />
                </div>
                <h3 className="mt-4 font-heading text-lg font-semibold">
                  Have a question?
                </h3>
                <p className="mt-2 text-xs leading-6 text-white/65">
                  Contact our team if you have questions about your
                  personal information or this policy.
                </p>
                <a
                  href="mailto:hello@ecocycle.com"
                  className="mt-4 inline-flex text-xs font-semibold text-[#D9E8C8] transition hover:text-white"
                >
                  hello@ecocycle.com
                </a>
              </div>
            </aside>

            {/* Main policy */}
            <div className="min-w-0">
              <div className="mb-9 rounded-2xl border border-[#D8DACE] bg-white p-6 sm:p-8">
                <div className="flex items-center gap-2 text-[#556349]">
                  <LockKeyhole size={18} />
                  <p className="text-[10px] font-bold uppercase tracking-[0.17em]">
                    Our privacy commitment
                  </p>
                </div>
                <p className="mt-4 text-sm leading-7 text-[#74796D]">
                  EcoCycle is committed to handling personal information
                  responsibly. This policy is intended to explain our
                  information practices in clear language and should be
                  read together with our Terms &amp; Conditions.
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

              {/* Contact */}
              <div className="mt-8 overflow-hidden rounded-2xl bg-[#284615] p-7 text-white sm:p-9">
                <div className="flex items-center gap-2 text-[#D9E8C8]">
                  <Leaf size={17} />
                  <span className="text-[10px] font-bold uppercase tracking-[0.18em]">
                    Contact EcoCycle
                  </span>
                </div>

                <h2 className="mt-4 font-heading text-2xl font-semibold">
                  We're here to help.
                </h2>

                <p className="mt-3 max-w-xl text-sm leading-7 text-white/65">
                  For privacy questions, information requests, or
                  concerns about how your information is handled,
                  please contact our team.
                </p>

                <div className="mt-6 flex flex-col gap-3 text-sm sm:flex-row sm:flex-wrap sm:gap-6">
                  <a
                    href="mailto:hello@ecocycle.com"
                    className="inline-flex items-center gap-2 font-medium text-[#D9E8C8] transition hover:text-white"
                  >
                    <Mail size={16} />
                    hello@ecocycle.com
                  </a>
                  <a
                    href="tel:+8801700000000"
                    className="inline-flex items-center gap-2 font-medium text-[#D9E8C8] transition hover:text-white"
                  >
                    +880 1700-000000
                  </a>
                </div>

                <p className="mt-5 text-xs text-white/45">
                  Chattogram, Bangladesh
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#D8DACE] pt-6">
                <p className="text-xs text-[#74796D]">
                  Thank you for trusting EcoCycle.
                </p>
                <Link
                  href="/terms"
                  className="inline-flex items-center gap-2 text-xs font-semibold text-[#284615] transition hover:text-[#B45309]"
                >
                  Read Terms &amp; Conditions
                  <ArrowLeft className="rotate-180" size={14} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
