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
      question: "Which file formats are supported for document ingestion?",
      answer: `${siteConfig.name} supports PDF files, Markdown (.md), plaintext (.txt), and Word documents (.docx). Additionally, we provide an automatic URL web crawler that scraps, cleans, and segments content directly from public documentation links.`,
    },
    {
      question: "Can I customize the look and feel of the widget?",
      answer:
        "Yes! On our Pro and Enterprise plans, you can fully match the chatbot widget with your brand. Customize the accent color, launcher icon, header text, welcome prompt, and avatar to make the assistant blend seamlessly into your product.",
    },
    {
      question: "How does the 'human-in-the-loop' handoff work?",
      answer:
        "If the AI widget encounters a question it cannot answer with high confidence (or if the user requests human support), it displays a contact form. This triggers a ticket that goes straight to your team dashboard or hooks into your support email address.",
    },
    {
      question: "Is my customer data secure?",
      answer: `Absolutely. Security is central to ${siteConfig.name}. All document contents are stored inside isolated Supabase databases with Row Level Security (RLS) policies. We do not use your proprietary documents to train public foundational LLM models.`,
    },
    {
      question: "What happens if I exceed my monthly message limits?",
      answer:
        "If you approach your limit, we'll notify you. We offer soft limits so your service isn't abruptly cut off, giving you a grace period to upgrade. Additional message packages can also be purchased on demand.",
    },
  ] satisfies MarketingFaqItem[],
};
