import { useState, useEffect } from "react";
import { ethers } from "ethers";

interface Web3State {
  provider: ethers.BrowserProvider | null;
  signer: ethers.JsonRpcSigner | null;
  account: string | null;
}

export const useWeb3 = () => {
  const [web3State, setWeb3State] = useState<Web3State>({
    provider: null,
    signer: null,
    account: null,
  });

  const connectWallet = async () => {
    if (window.ethereum) {
      try {
        const provider = new ethers.BrowserProvider(window.ethereum);
        const accounts = await provider.send("eth_requestAccounts", []);
        const signer = await provider.getSigner();

        // console.log("Accounts:", accounts);

        setWeb3State({
          provider,
          signer,
          account: accounts[0],
        });
      } catch (error) {
        console.error("Error connecting wallet:", error);
      }
    } else {
      alert("Please install MetaMask.");
    }
  };

  useEffect(() => {
    const handleAccountsChanged = (accounts: string[]) => {
      if (accounts.length > 0) {
        connectWallet();
      } else {
        setWeb3State({ provider: null, signer: null, account: null });
      }
    };

    window.ethereum?.on("accountsChanged", handleAccountsChanged);
    return () =>
      window.ethereum?.removeListener(
        "accountsChanged",
        handleAccountsChanged
      ) as never;
  }, []);

  return { ...web3State, connectWallet };
};
