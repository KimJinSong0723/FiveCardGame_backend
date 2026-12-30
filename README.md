# 🃏 Real-Time 5-Player Jupae (Trick-Taking) Web Game Server

A real-time **5-player multiplayer trick-taking card game (Jupae) and WebRTC signaling server** built with Node.js, Express, and Socket.IO [0.1.1]. The server handles full game state synchronization including 54-card deck shuffling and dealing, bidding, trump (Jupae) and partner selection, 10-turn (50-card) trick evaluation, scoring, and 5-round penalty rules [0.1.1].

---

## 🛠 Tech Stack

* **Runtime & Framework:** Node.js, Express [0.1.1]
* **Real-Time Communication:** Socket.IO (Game state sync, emojis, and in-game reactions) [0.1.1]
* **P2P Media Signaling:** WebRTC (`offer`, `answer`, `candidate` relay) [0.1.1]
* **Security & Auth:** HTTPS (`server.key`, `server.cert`), JSON Web Token (`jsonwebtoken`) [0.1.1]
* **Static File Serving:** Serves compiled frontend assets from `./build` (`/ready`, `/main` routes) [0.1.1]

---

## ✨ Key Features

### 1. Lobby & Room Management
* **Room Creation & Joining:** Validates duplicate room IDs, creates game rooms, and issues JWT session tokens (valid for 5 hours) [0.1.1].
* **Spectator (Viewer) Mode:** Automatically assigns incoming users as viewers when a room already has 5 active players [0.1.1].
* **Ready State Synchronization:** Tracks player readiness (`checked === '1'`) and initializes the match once all 5 players are ready [0.1.1].

### 2. Card Dealing & Game Rule Engine
* **54-Card Deck Generation:** Shuffles and deals 10 cards each to 5 players—including 2 Jokers (`0-1`, `0-2`), Ace of Spades (`1-1`), four `2`s, and standard cards (`3` through `K`)—while reserving the remaining 4 cards as the kitty (`below4`) [0.1.1].
* **Bidding & 100-Point Call:** Manages sequential score bidding (`wishcall`) or passing (`passcall`) to determine the highest bidder (`buyeduser`). Declaring `100` immediately grants the 4 kitty cards and applies high-stakes win/loss rules [0.1.1].
* **Trump & Partner Configuration:** Dynamically recalculates card hierarchy (`listsortaftercall`) and suit classification (`listforfront`) once the bidder selects the trump cards (1, 3, 4, 11, or 12 cards) and partner card [0.1.1].
* **Misdeal (Block) & 5-Round Rules:** Applies a `-50` point penalty under specific hand conditions if all players pass during bidding, and penalizes (`-50` points) any player who has not won a bid within every 5-round cycle (`playcount % 5 === 0`) [0.1.1].

### 3. Trick Evaluation & Automated Rounds
* **50-Card (10-Trick) Gameplay:** Evaluates played cards each turn, assigns the next lead to the trick winner, and tracks point cards (`5`, `10`, `K`) accumulated against the bidder (`lostscore`) [0.1.1].
* **Automatic Round Rotation:** Settles scores upon completion of 50 cards (or immediately if a 100-point bid fails), rotates seating order by one position, and starts the next round automatically [0.1.1].

### 4. Social & WebRTC Signaling
* **Live Reactions:** Broadcasts player status indicators (`thinking`), emojis (`emoji`), and message reactions (`messageemo`) to room participants [0.1.1].
* **WebRTC Relay:** Forwards SDP (`offer`, `answer`) and ICE candidates (`candidate`) for peer-to-peer voice/video chat [0.1.1].

---

## 📁 Project Structure

```text
├── server.js        # Main Express, HTTPS, and Socket.IO server logic
├── server.key       # SSL private key for HTTPS (required)
├── server.cert      # SSL certificate for HTTPS (required)
├── build/           # Compiled frontend static files
│   └── index.html
└── package.json

