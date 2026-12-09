import type { Appearance } from "@clerk/ui";

/** Identidade visual do CVpackage aplicada aos componentes prontos do Clerk. */
export const clerkAppearance: Appearance = {
  variables: {
    colorPrimary: "#2a5bff",
    colorForeground: "#12264a",
    colorMutedForeground: "#5b6b86",
    colorDanger: "#c0362c",
    borderRadius: "0.5rem",
    fontFamily: "var(--font-figtree), system-ui, sans-serif",
  },
  elements: {
    rootBox: "w-full",
    cardBox: "w-full shadow-none border border-[#d8deea] rounded-xl",
    headerTitle: "font-semibold",
  },
};
