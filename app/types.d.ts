declare module "*.glsl" {
  const value: string;
  export default value;
}

declare module "react-syntax-highlighter" {
  import type { ComponentType } from "react";
  export const Prism: ComponentType<Record<string, unknown>>;
}

declare module "react-syntax-highlighter/dist/esm/styles/prism" {
  export const vscDarkPlus: unknown;
  export const oneDark: unknown;
}