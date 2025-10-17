import { BrowserProvider, Eip1193Provider } from "ethers/providers";

declare global {
  interface Window {
    ethereum?: Eip1193Provider & BrowserProvider;
  }
}
