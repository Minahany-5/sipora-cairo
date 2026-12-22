import type { SVGProps } from "react";

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.2-1.400A9.9 9.9 0 1 0 12.040 2zm0 1.800a8.1 8.1 0 1 1-4.2 15l-.3-.2-3 .8.8-2.9-.2-.3a8.1 8.1 0 0 1 6.9-12.400zM8.6 7.300c-.2 0-.5 0-.7.3-.3.3-1 1-1 2.300s1 2.7 1.1 2.900c.1.2 1.9 3 4.7 4.1 2.3.9 2.8.7 3.3.7.5-.1 1.6-.7 1.8-1.3.2-.6.2-1.2.2-1.3-.1-.1-.3-.2-.5-.300l-1.9-.900c-.3-.1-.4-.1-.6.100l-.8 1c-.2.2-.3.2-.6.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.5-1.4-1.8-.2-.3 0-.4.1-.500l.4-.500c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.500l-.8-2c-.2-.5-.4-.5-.6-.500z" />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
    </svg>
  );
}
