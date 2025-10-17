import React, { useState } from "react";
import { ethers } from "ethers";
import RPS_ARTIFACT from "../contracts/RPS.json";
import { MOVES } from "../types";
import { downloadJson } from "../utils";

interface CreateGameProps {
  signer: ethers.JsonRpcSigner;
  onSuccess?: (gameAddress: string) => void;
}

export const CreateGame: React.FC<CreateGameProps> = ({
  signer,
  onSuccess,
}) => {
  const [j2Address, setJ2Address] = useState<string>("");
  const [stake, setStake] = useState<string>("0.00001");
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [newGameAddress, setNewGameAddress] = useState<string>("");

  const handleCreateGame = async (moveName: string) => {
    if (!ethers.isAddress(j2Address)) {
      alert("Invalid Player 2 address.");
      return;
    }
    setIsLoading(true);

    try {
      const salt = ethers.randomBytes(32);
      const moveAsInt = MOVES[moveName];

      const c1Hash = ethers.solidityPackedKeccak256(
        ["uint8", "bytes32"],
        [moveAsInt, salt]
      );

      const secretData = {
        move: moveAsInt,
        salt: ethers.hexlify(salt),
      };
      const filename = `rps-secret-${c1Hash.slice(0, 10)}.json`;
      downloadJson(secretData, filename);

      const factory = new ethers.ContractFactory(
        RPS_ARTIFACT.abi,
        RPS_ARTIFACT.bytecode,
        signer
      );
      const stakeInWei = ethers.parseEther(stake);

      console.log("Signer address:", await signer.getAddress());

      const contract = await factory.deploy(c1Hash, j2Address, {
        value: stakeInWei,
      });
      await contract.waitForDeployment();

      const deployedAddress = await contract.getAddress();
      setNewGameAddress(deployedAddress);
      alert(
        `Game created! Share this game code: ${deployedAddress}.\n\nIMPORTANT: Your secret file "${filename}" has been downloaded. You MUST use this file to solve the game. Do not lose or share it!`
      );
      onSuccess?.(deployedAddress);
    } catch (error) {
      console.error("Failed to create game:", error);
      alert(`Failed to create game. ${(error as Error).message}`);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div>
      <h2>Create New Game</h2>
      <input
        type="text"
        value={j2Address}
        onChange={(e) => setJ2Address(e.target.value)}
        placeholder="Player 2 Address"
        style={{ marginRight: "1rem" }}
      />
      <input
        type="text"
        value={stake}
        onChange={(e) => setStake(e.target.value)}
        placeholder="Stake (ETH)"
      />
      <div
        style={{
          display: "flex",
          gap: "1rem",
          justifyContent: "center",
          flexWrap: "wrap",
          marginTop: "2rem",
        }}
      >
        {Object.keys(MOVES)
          .filter((m) => m !== "Null")
          .map((move) => (
            <button
              key={move}
              onClick={() => handleCreateGame(move)}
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
                {isLoading ? "Deploying..." : move}
              </div>
            </button>
          ))}
      </div>
      {newGameAddress && <p>Game is live at: {newGameAddress}</p>}
    </div>
  );
};
