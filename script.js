const game = document.getElementById("game");
const player = document.getElementById("player");
const obstacle = document.getElementById("obstacle");
const scoreDisplay = document.getElementById("score");

const startScreen = document.getElementById("startScreen");
const playerNameInput = document.getElementById("playerName");
const startButton = document.getElementById("startButton");
const startLeaderboard = document.getElementById("startLeaderboard");

const pauseScreen = document.getElementById("pauseScreen");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");

const gameOverScreen = document.getElementById("gameOverScreen");
const resultName = document.getElementById("resultName");
const finalScore = document.getElementById("finalScore");
const endLeaderboard = document.getElementById("endLeaderboard");
const restartButton = document.getElementById("restartButton");
const homeButton = document.getElementById("homeButton");

const LEADERBOARD_KEY = "jumpGameTopScores";
const MAX_LEADERBOARD = 5;

let gameStarted = false;
let gameOver = false;
let isPaused = false;
let score = 0;
let currentPlayerName = "PLAYER";

let playerPosition = 50;
let playerVelocity = 0;

const moveSpeed = 300;
const acceleration = 1800;
const friction = 2200;

let jumpHeight = 0;
let jumpVelocity = 0;
let isJumping = false;

const gravity = 1600;
const jumpPower = 620;

let obstaclePosition = 900;
const obstacleSpeed = 280;
let passedObstacle = false;

const keys = {};

// Pengaturan gerakan background
let backgroundOffset = 0;
const backgroundSpeed = 80;

const backgroundImage = new Image();
backgroundImage.src = "images/snow-bg.png";

let backgroundTileWidth = 0;

backgroundImage.onload = function() {
    backgroundTileWidth =
        backgroundImage.width * (game.clientHeight / backgroundImage.height);
};

const PLAYER_GROUND_OFFSET = 54;

function getLeaderboard() {
    try {
        const saved = JSON.parse(localStorage.getItem(LEADERBOARD_KEY) || "[]");
        if (!Array.isArray(saved)) return [];
        return saved
            .filter(item =>
                item &&
                typeof item.name === "string" &&
                Number.isFinite(Number(item.score))
            )
            .map(item => ({
                name: item.name.slice(0, 12),
                score: Number(item.score)
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, MAX_LEADERBOARD);
    } catch (error) {
        return [];
    }
}

function saveScore(name, newScore) {
    const scores = getLeaderboard();
    scores.push({ name, score: newScore });
    scores.sort((a, b) => b.score - a.score);
    const topScores = scores.slice(0, MAX_LEADERBOARD);

    try {
        localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(topScores));
    } catch (error) {
        console.warn("Top score could not be saved in this browser.", error);
    }

    return topScores;
}

function renderLeaderboard(target) {
    const scores = getLeaderboard();
    target.replaceChildren();

    if (scores.length === 0) {
        const li = document.createElement("li");
        li.textContent = "Belum ada skor. Jadilah yang pertama!";
        target.appendChild(li);
        return;
    }

    scores.forEach((item, index) => {
        const li = document.createElement("li");
        const name = document.createElement("span");
        const points = document.createElement("strong");

        name.textContent = `${index + 1}. ${item.name}`;
        points.textContent = item.score;

        li.append(name, points);
        target.appendChild(li);
    });
}

function clearKeys() {
    Object.keys(keys).forEach(key => keys[key] = false);
    player.classList.remove("crouch");
}

function togglePause() {
    if (!gameStarted || gameOver) return;

    isPaused = !isPaused;
    clearKeys();

    pauseButton.textContent = isPaused ? "RESUME" : "PAUSE";
    pauseScreen.style.display = isPaused ? "flex" : "none";
}

function startGame() {
    const typedName = playerNameInput.value.trim();
    if (!typedName) {
        alert("Nama player harus diisi dulu, ya!");
        playerNameInput.focus();
        return;
    }

    currentPlayerName = typedName.slice(0, 12);

    // Reset background only when a new game actually starts.
    backgroundOffset = 0;
    game.style.backgroundPositionX = "0px";

    score = 0;
    gameStarted = true;
    gameOver = false;
    isPaused = false;

    playerPosition = 50;
    playerVelocity = 0;
    jumpHeight = 0;
    jumpVelocity = 0;
    isJumping = false;

    obstaclePosition = game.clientWidth + 30;
    passedObstacle = false;

    clearKeys();

    scoreDisplay.textContent = `${currentPlayerName} | Score: 0`;
    player.style.left = playerPosition + "px";
    player.style.bottom = PLAYER_GROUND_OFFSET + "px";
    obstacle.style.left = obstaclePosition + "px";

    startScreen.style.display = "none";
    pauseScreen.style.display = "none";
    gameOverScreen.style.display = "none";
    pauseButton.style.display = "block";
    pauseButton.textContent = "PAUSE";
}

function jump() {
    if (isJumping || isPaused || !gameStarted || gameOver) return;
    isJumping = true;
    jumpVelocity = jumpPower;
}

function updatePlayer(deltaTime) {
    if (keys.ArrowRight && !keys.ArrowLeft) {
        playerVelocity += acceleration * deltaTime;
    } else if (keys.ArrowLeft && !keys.ArrowRight) {
        playerVelocity -= acceleration * deltaTime;
    } else {
        if (playerVelocity > 0) {
            playerVelocity = Math.max(0, playerVelocity - friction * deltaTime);
        } else if (playerVelocity < 0) {
            playerVelocity = Math.min(0, playerVelocity + friction * deltaTime);
        }
    }

    playerVelocity = Math.max(-moveSpeed, Math.min(moveSpeed, playerVelocity));
    playerPosition += playerVelocity * deltaTime;

    const maxPosition = game.clientWidth - player.offsetWidth;
    playerPosition = Math.max(0, Math.min(maxPosition, playerPosition));
    player.style.left = playerPosition + "px";

    if (isJumping) {
        jumpHeight += jumpVelocity * deltaTime;
        jumpVelocity -= gravity * deltaTime;

        if (jumpHeight <= 0) {
            jumpHeight = 0;
            jumpVelocity = 0;
            isJumping = false;
        }
    }

    player.style.bottom = (PLAYER_GROUND_OFFSET + jumpHeight) + "px";
}

function updateObstacle(deltaTime) {
    obstaclePosition -= obstacleSpeed * deltaTime;

    if (obstaclePosition < -obstacle.offsetWidth) {
        obstaclePosition = game.clientWidth + 30;
        passedObstacle = false;
    }

    obstacle.style.left = obstaclePosition + "px";

    if (obstaclePosition + obstacle.offsetWidth < playerPosition && !passedObstacle) {
        score++;
        scoreDisplay.textContent = `${currentPlayerName} | Score: ${score}`;
        passedObstacle = true;
    }
}

function checkCollision() {
    const playerRect = player.getBoundingClientRect();
    const obstacleRect = obstacle.getBoundingClientRect();

    // Hitbox sedikit lebih kecil agar area transparan gambar kucing tidak dihitung.
    const hitLeft = playerRect.left + 18;
    const hitRight = playerRect.right - 18;
    const hitTop = playerRect.top + 12;
    const hitBottom = playerRect.bottom - 8;

    if (
        hitLeft < obstacleRect.right &&
        hitRight > obstacleRect.left &&
        hitTop < obstacleRect.bottom &&
        hitBottom > obstacleRect.top
    ) {
        endGame();
    }
}

function endGame() {
    if (gameOver) return;

    gameOver = true;
    gameStarted = false;
    isPaused = false;
    clearKeys();

    pauseScreen.style.display = "none";
    pauseButton.style.display = "none";

    saveScore(currentPlayerName, score);

    resultName.textContent = `Player: ${currentPlayerName}`;
    finalScore.textContent = `Score: ${score}`;

    renderLeaderboard(endLeaderboard);
    gameOverScreen.style.display = "flex";
}

function returnHome() {
    gameStarted = false;
    gameOver = false;
    isPaused = false;
    clearKeys();

    pauseButton.style.display = "none";
    gameOverScreen.style.display = "none";
    pauseScreen.style.display = "none";
    startScreen.style.display = "flex";

    renderLeaderboard(startLeaderboard);
    playerNameInput.value = currentPlayerName;
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);
resumeButton.addEventListener("click", togglePause);
pauseButton.addEventListener("click", togglePause);
homeButton.addEventListener("click", returnHome);

playerNameInput.addEventListener("keydown", event => {
    if (event.key === "Enter") startGame();
});

document.addEventListener("keydown", event => {
    if (!gameStarted || gameOver) return;

    if (event.code === "Space") {
        event.preventDefault();
        if (!event.repeat) togglePause();
        return;
    }

    if (isPaused) return;

    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.code)) {
        event.preventDefault();
    }

    keys[event.code] = true;

    if (event.code === "ArrowUp" && !isJumping && !keys.ArrowDown) {
        jump();
    }

    if (event.code === "ArrowDown") {
        player.classList.add("crouch");
    }
});

document.addEventListener("keyup", event => {
    keys[event.code] = false;
    if (event.code === "ArrowDown") player.classList.remove("crouch");
});

window.addEventListener("blur", clearKeys);

let previousTime = 0;

function gameLoop(currentTime) {
    if (previousTime === 0) previousTime = currentTime;

    const deltaTime = Math.min((currentTime - previousTime) / 1000, 0.032);
    previousTime = currentTime;

    if (gameStarted && !gameOver && !isPaused) {
    updateBackground(deltaTime);
    updatePlayer(deltaTime);
    updateObstacle(deltaTime);
    checkCollision();
}
    requestAnimationFrame(gameLoop);
}

function updateBackground(deltaTime) {
    if (backgroundTileWidth === 0) return;

    backgroundOffset =
        (backgroundOffset + backgroundSpeed * deltaTime) %
        backgroundTileWidth;

    game.style.backgroundPositionX = -backgroundOffset + "px";
}

renderLeaderboard(startLeaderboard);
requestAnimationFrame(gameLoop);
