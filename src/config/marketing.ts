import { siteConfig } from "@/config/site";

export interface MarketingFaqItem {
  question: string;
  answer: string;
}

/**
 * Editable marketing copy used when marketing mode is enabled
 * (NEXT_PUBLIC_APP_MODE=saas or NEXT_PUBLIC_ENABLE_MARKETING=true).
 *
 * Anyone running their own SaaS can customize FAQs here in one place for both
 * the landing page accordion and Schema.org FAQ structured data.
 */
export const marketingConfig = {
  faqs: [
    {
      question: "Which file formats and sources are supported?",
      answer: `${siteConfig.name} supports PDF, Word (.docx), Markdown (.md), and plaintext (.txt) files up to 10 MB per file. You can also paste any public documentation URL to extract, chunk, and index its content into your knowledge base on demand.`,
    },
    {
      question: "Can I self-host FTChat instead of using the hosted cloud?",
      answer: `Yes. ${siteConfig.name} is open source on GitHub and supports two deployment modes: use our managed Cloud SaaS to sign up and create widgets instantly with zero server setup, or self-host the codebase on your own infrastructure with full data control and unlimited self-hosted quotas. If you want self-hosted privacy without managing deployment yourself, ${siteConfig.company.name || siteConfig.name} also offers a self-hosting setup service.`,
    },
    {
      question: "How can I customize the chat widget?",
      answer:
        "From your dashboard you can customize the bot name, welcome message, input placeholder, primary color, light or dark theme, screen position, and custom system prompt. You can also scope each widget to all documents or specific files, restrict which domains can embed it, and remove the \"Powered by\" badge on Pro and Business plans.",
    },
    {
      question: "How does the AI stay grounded in my documentation?",
      answer:
        "Every document and ingested URL is split into semantic chunks and stored as vector embeddings using pgvector. When a visitor asks a question, relevant passages are retrieved and cited directly alongside the answer so you can verify sources in both the widget and your chat history inbox.",
    },
    {
      question: "Is my data isolated and secure?",
      answer: `Yes. In Cloud SaaS mode, workspaces run on multi-tenant Supabase Postgres with Row Level Security (RLS), optional two-factor authentication (2FA), role-based team permissions, and widget domain allowlists. For strict privacy or compliance needs, you can self-host ${siteConfig.name} inside your own environment.`,
    },
    {
      question: "How do plans and billing work?",
      answer:
        "On Cloud SaaS, you can start on the Free Trial with no credit card required and upgrade, switch billing intervals, or manage your subscription anytime via FastSpring. When you self-host in self_hosted mode, billing is disabled and all features and quotas are unlocked.",
    },
  ] satisfies MarketingFaqItem[],
};
