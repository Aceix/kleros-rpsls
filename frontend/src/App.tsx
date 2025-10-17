import React, { useState } from "react";
import "./App.css";
import { useWeb3 } from "./hooks/useWeb3";
import { CreateGame } from "./components/CreateGame";
import { Game } from "./components/Game";

const App: React.FC = () => {
  const { signer, account, connectWallet } = useWeb3();
  const isWalletConnected = !!signer && !!account;

  const [mode, setMode] = useState<"" | "create" | "join">("");
  const [gameAddress, setGameAddress] = useState<string>("");

  const handleGameCreated = (newGameAddress: string) => {
    setGameAddress(newGameAddress);
    setMode("join");
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>Kleros: RPSLS</h1>
        {!account ? (
          <button onClick={connectWallet}>Connect Wallet to begin...</button>
        ) : (
          <>
            <p>Connected: {account}</p>
            <div className="game-mode-bar">
              <button onClick={() => setMode("create")}>
                Create a new game
              </button>
              <button
                onClick={() => {
                  setGameAddress("");
                  setMode("join");
                }}
              >
                Join an existing game
              </button>
            </div>
          </>
        )}
      </header>
      <main>
        {isWalletConnected && (
          <>
            {mode === "join" && (
              <Game
                signer={signer}
                account={account}
                newGameAddress={gameAddress}
              />
            )}
            {mode === "create" && (
              <CreateGame signer={signer} onSuccess={handleGameCreated} />
            )}
          </>
        )}
      </main>
    </div>
  );
};

export default App;
