# Kleros RPSLS

A decentralized Rock Paper Scissors Lizard Spock game built on Ethereum (Sepolia testnet).
The frontend is in React. You need the following to run and play the game locally:
- Node.js
- npm
- MetaMask with an account connected to Sepolia (and some sepETH to make txns)


## How to run

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   ```

2. **Install dependencies**
   ```bash
   cd frontend
   npm install
   ```

3. **Start the dapp**
   ```bash
   npm run dev
   ```

4. **Open the app in your web browser**
   ```bash
   Navigate to `http://localhost:5173` and connect your MetaMask wallet (Sepoila network)
   ```

5. **Play the game**
   For the 2nd player, You may need to open the game in a different browser and with a different Metamask wallet, also connected to the Sepoila network
   - Player 1 makes the first move and commits
   - Player 2 makes his move and commit
   - Player 1 then reveals his move and the game is solved (funds are distributed)
