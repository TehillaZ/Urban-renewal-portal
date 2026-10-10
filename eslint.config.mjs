import nextVitals from "eslint-config-next/core-web-vitals";
import nextTypescript from "eslint-config-next/typescript";

const eslintConfig = [
  // public/draco: three.js's Draco decoder, copied as-is (third-party code).
  { ignores: [".next/**", "node_modules/**", "next-env.d.ts", "public/draco/**"] },
  ...nextVitals,
  ...nextTypescript,
];

export default eslintConfig;
