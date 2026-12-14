import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";
const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });
export default [
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  { ignores: ["node_modules/**", ".next/**", "reference/**", "legacy-export/**", "next-env.d.ts"] },
  // Stripe and Meta payloads are loosely shaped JSON; the booking server reads them as `any` on purpose.
  { files: ["src/server/**", "src/app/api/**"], rules: { "@typescript-eslint/no-explicit-any": "off" } },
];
