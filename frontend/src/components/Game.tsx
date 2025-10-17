import React, { useState, useEffect, useCallback, useRef } from "react";
import { ethers } from "ethers";
import RPS_ARTIFACT from "../contracts/RPS.json";
import { type GameState, MOVES } from "../types";

interface GameProps {
  signer: ethers.JsonRpcSigner;
  account: string;
  newGameAddress?: string;
}

export const Game: React.FC<GameProps> = ({
  signer,
  account,
  newGameAddress,
}) => {
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [gameAddress, setGameAddress] = useState<string>(newGameAddress || "");
  const gameAddressInputRef = useRef<HTMLInputElement>(null);
  const secretFileInputRef = useRef<HTMLInputElement>(null);

  const fetchGameState = useCallback(async () => {
    try {
      if (!ethers.isAddress(gameAddress) || !signer) return;

      const contractInstance = new ethers.Contract(
        gameAddress,
        RPS_ARTIFACT.abi,
        signer
      );
      setContract(contractInstance);

      console.log("Polling for game state...");
      const j1 = await contractInstance.j1({ blockTag: "latest" });
      const j2 = await contractInstance.j2({ blockTag: "latest" });
      const c2Move = Number(await contractInstance.c2({ blockTag: "latest" }));
      const stakeWei = await contractInstance.stake({ blockTag: "latest" });
      const lastAction = Number(
        await contractInstance.lastAction({ blockTag: "latest" })
      );

      setGameState({
        j1,
        j2,
        c2Move,
        stake: ethers.formatEther(stakeWei),
        lastAction,
        isGameOver: stakeWei === 0n,
      });
      return true;
    } catch (error) {
      console.error("Failed to fetch game state:", error);
      return false;
    }
  }, [gameAddress, signer]);

  useEffect(() => {
    fetchGameState();
    const intervalId = setInterval(() => fetchGameState(), 5000);
    return () => clearInterval(intervalId);
  }, [gameAddress, signer, fetchGameState]);

  const handlePlay = async (moveName: string) => {
    if (!contract || !gameState) return;
    setIsLoading(true);
    try {
      const stakeInWei = ethers.parseEther(gameState.stake);
      const tx = await contract.play(MOVES[moveName], { value: stakeInWei });
      await tx.wait();
      await fetchGameState();
    } catch (error) {
      console.error(error);
      alert(`Failed to play move. ${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSolve = async () => {
    if (!contract || !gameState) return;
    if (!secretFileInputRef.current?.files?.length) {
      alert("Please select your secret file to solve the game.");
      return;
    }
    setIsLoading(true);

    try {
      const file = secretFileInputRef.current.files[0];
      const reader = new FileReader();

      reader.onload = async (event) => {
        try {
          const secretData = JSON.parse(event.target?.result as string);
          if (!secretData.move || !secretData.salt) {
            throw new Error("Invalid secret file format.");
          }

          const recomputedHash = ethers.solidityPackedKeccak256(
            ["uint8", "bytes32"],
            [secretData.move, secretData.salt]
          );
          const contractHash = await contract.c1Hash({ blockTag: "latest" });

          if (recomputedHash !== contractHash) {
            alert(
              "Error: The move and salt in this file do not match the commitment made on-chain. Check the secret file."
            );
            setIsLoading(false);
            return;
          }

          const c1Move = secretData.move;
          const c2Move = gameState.c2Move;

          const c1Wins = await contract.win(c1Move, c2Move, {
            blockTag: "latest",
          });
          const c2Wins = await contract.win(c2Move, c1Move, {
            blockTag: "latest",
          });

          let resultMessage = "Game solved! ";
          if (c1Wins) {
            resultMessage += "Player 1 wins!";
          } else if (c2Wins) {
            resultMessage += "Player 2 wins!";
          } else {
            resultMessage += "It's a tie! Stakes returned.";
          }

          const tx = await contract.solve(secretData.move, secretData.salt);
          await tx.wait();

          alert(`Game solved! ${resultMessage}`);
          await fetchGameState();
        } catch (err) {
          console.error("Error during solve:", err);
          alert(
            `Failed to process secret file/solve game: ${
              (err as Error).message
            }`
          );
          setIsLoading(false);
        }
      };

      reader.readAsText(file);
    } catch (error) {
      console.error("Error during solve: ", error);
      alert(`Failed to solve game. ${(error as Error).message}`);
      setIsLoading(false);
    }
  };

  if (!gameAddress) {
    return (
      <>
        <h3>Enter game code (CA):</h3>
        <div className="game-details-bar">
          <input
            ref={gameAddressInputRef}
            type="text"
            placeholder="Enter Game Contract Address"
            style={{ flex: 3 }}
          />
          <button
            onClick={() =>
              setGameAddress(gameAddressInputRef.current?.value ?? "")
            }
          >
            Join Game
          </button>
        </div>
      </>
    );
  }

  if (!gameState) return <p>Loading game at {gameAddress}...</p>;

  const isPlayer1 = account.toLowerCase() === gameState.j1.toLowerCase();
  const isPlayer2 = account.toLowerCase() === gameState.j2.toLowerCase();
  const player2HasMoved = gameState.c2Move !== MOVES.Null;

  const handleTimeout = async () => {
    if (!contract || !gameState) return;
    setIsLoading(true);
    try {
      const timeoutPeriod = Number(
        await contract.TIMEOUT({ blockTag: "latest" })
      );
      const currentTime = Math.floor(Date.now() / 1000);
      const timeSinceLastAction = currentTime - gameState.lastAction;

      if (timeSinceLastAction < timeoutPeriod) {
        alert(
          `Timeout not reached yet. Wait ${Math.ceil(
            (timeoutPeriod - timeSinceLastAction) / 60
          )} more minutes.`
        );
        return;
      }

      let tx;
      if (player2HasMoved) {
        if (!isPlayer2) {
          alert("Only Player 2 can call timeout in this situation.");
          return;
        }
        tx = await contract.j1Timeout();
      } else {
        if (!isPlayer1) {
          alert("Only Player 1 can call timeout in this situation.");
          return;
        }
        tx = await contract.j2Timeout();
      }

      await tx.wait();
      alert("Timeout claimed successfully! Funds distributed.");
      await fetchGameState();
    } catch (error: unknown) {
      console.error("Error calling timeout:", error);
      alert(`Error: ${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isPlayer1 && !isPlayer2) {
    return (
      <p>You are not a player in this game. Create a new game to participate</p>
    );
  }

  if (gameState.isGameOver) return <h3>Game Over!</h3>;

  return (
    <div className="game">
      <h2>Game: {gameAddress}</h2>
      <p>Stake: {gameState.stake} ETH</p>
      <div style={{ marginBottom: "2.5rem" }}>
        Last Action: {new Date(gameState.lastAction * 1000).toLocaleString()}
        <button
          onClick={handleTimeout}
          className="timeout-button"
          disabled={isLoading}
        >
          Call Timeout
        </button>
      </div>

      {isPlayer2 && !player2HasMoved && (
        <div>
          <h3>Your move, Player 2:</h3>
          <div
            style={{
              display: "flex",
              gap: "1rem",
              justifyContent: "center",
              flexWrap: "wrap",
            }}
          >
            {Object.keys(MOVES)
              .filter((m) => m !== "Null")
              .map((move) => (
                <button
                  key={move}
                  onClick={() => handlePlay(move)}
                  disabled={isLoading}
                  style={{
                    background: "none",
                    border: "2px solid #646cff",
                    borderRadius: "8px",
                    padding: "1rem",
                    cursor: isLoading ? "not-allowed" : "pointer",
                    transition: "all 0.2s",
                    opacity: isLoading ? 0.5 : 1,
                  }}
                  onMouseEnter={(e) => {
                    if (!isLoading) {
                      e.currentTarget.style.borderColor = "#747bff";
                      e.currentTarget.style.transform = "scale(1.1)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.borderColor = "#646cff";
                    e.currentTarget.style.transform = "scale(1)";
                  }}
                >
                  <img
                    src={`/src/assets/icon-${move.toLowerCase()}.svg`}
                    alt={move}
                    style={{ width: "80px", height: "80px", display: "block" }}
                  />
                  <div style={{ marginTop: "0.5rem", fontWeight: "bold" }}>
                    {move}
                  </div>
                </button>
              ))}
          </div>
        </div>
      )}
      {isPlayer2 && player2HasMoved && (
        <h3>Waiting for Player 1 to reveal move</h3>
      )}

      {isPlayer1 && player2HasMoved && (
        <div>
          <h3>Solve the Game</h3>
          <p>Upload your secret file to reveal your move.</p>
          <input type="file" accept=".json" ref={secretFileInputRef} />
          <button onClick={handleSolve} disabled={isLoading}>
            {isLoading ? "Solving..." : "Solve Game"}
          </button>
        </div>
      )}
      {isPlayer1 && !player2HasMoved && <h3>Waiting for Player 2</h3>}
    </div>
  );
};
