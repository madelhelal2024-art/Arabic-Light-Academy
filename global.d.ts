declare module "*.css"
// Set by public/install.js.
interface Window {
  alaInstall?: { state(): "" | "prompt" | "ios"; run(lang?: string): Promise<void> | void };
}
