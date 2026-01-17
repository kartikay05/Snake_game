const blockHeight = 50;
const blockWidth = 50;
const moveDelay = 180;

let board;
let blocks = [];
let rows = 0;
let cols = 0;

let snake = [];
let direction = "right";
let nextDirection = "right";
let food = null;

let moveIntervalId = null;
let timeIntervalId = null;
let startTimestamp = null;

let score = 0;
let highScore = 0;

let scoreElement;
let highScoreElement;
let timeElement;
let modalElement;
let startButton;
let restartButton;
let finalScoreElement;

function safeQuery(selector) {
    const element = document.querySelector(selector);
    if (!element) {
        throw new Error("Missing element for selector: " + selector);
    }
    return element;
}

function loadHighScore() {
    try {
        const stored = localStorage.getItem("snake_high_score");
        if (!stored) {
            highScore = 0;
            return;
        }
        const parsed = Number.parseInt(stored, 10);
        if (Number.isNaN(parsed) || parsed < 0) {
            highScore = 0;
            return;
        }
        highScore = parsed;
    } catch (error) {
        highScore = 0;
    }
}

function saveHighScore() {
    try {
        localStorage.setItem("snake_high_score", String(highScore));
    } catch (error) {
    }
}

function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60)
        .toString()
        .padStart(2, "0");
    const seconds = (totalSeconds % 60).toString().padStart(2, "0");
    return minutes + ":" + seconds;
}

function updateScoreDisplay() {
    scoreElement.textContent = String(score);
    highScoreElement.textContent = String(highScore);
}

function updateTimeDisplay() {
    if (!startTimestamp) {
        timeElement.textContent = "00:00";
        return;
    }
    const now = Date.now();
    const diffSeconds = Math.floor((now - startTimestamp) / 1000);
    timeElement.textContent = formatTime(diffSeconds);
}

function clearBoard() {
    blocks.forEach((block) => {
        if (block) {
            block.classList.remove("fill");
            block.classList.remove("food");
        }
    });
}

function createBoard() {
    board.innerHTML = "";
    blocks = [];

    const width = board.clientWidth;
    const height = board.clientHeight;

    if (!width || !height) {
        rows = 10;
        cols = 10;
    } else {
        cols = Math.floor(width / blockWidth);
        rows = Math.floor(height / blockHeight);
    }

    for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
        for (let colIndex = 0; colIndex < cols; colIndex += 1) {
            const block = document.createElement("div");
            block.classList.add("block");
            board.appendChild(block);
            blocks[rowIndex * cols + colIndex] = block;
        }
    }
}

function getBlock(rowIndex, colIndex) {
    return blocks[rowIndex * cols + colIndex];
}

function randomEmptyCell() {
    const occupied = new Set();
    snake.forEach((segment) => {
        occupied.add(segment.x + "-" + segment.y);
    });

    const freeCells = [];
    for (let rowIndex = 0; rowIndex < rows; rowIndex += 1) {
        for (let colIndex = 0; colIndex < cols; colIndex += 1) {
            const key = rowIndex + "-" + colIndex;
            if (!occupied.has(key)) {
                freeCells.push({ x: rowIndex, y: colIndex });
            }
        }
    }

    if (freeCells.length === 0) {
        return null;
    }

    const index = Math.floor(Math.random() * freeCells.length);
    return freeCells[index];
}

function placeFood() {
    if (food) {
        const previousBlock = getBlock(food.x, food.y);
        if (previousBlock) {
            previousBlock.classList.remove("food");
        }
    }

    const cell = randomEmptyCell();
    if (!cell) {
        return;
    }
    food = cell;
    const foodBlock = getBlock(food.x, food.y);
    if (foodBlock) {
        foodBlock.classList.add("food");
    }
}

function resetSnake() {
    const startRow = Math.floor(rows / 2);
    const startCol = Math.floor(cols / 2);

    snake = [
        { x: startRow, y: startCol + 1 }, // HEAD
        { x: startRow, y: startCol },
        { x: startRow, y: startCol - 1 },
    ];

    direction = "right";
    nextDirection = "right";
}

function drawSnake() {
    clearBoard();
    snake.forEach((segment, idx) => {
        const block = getBlock(segment.x, segment.y);
        if (block) {
            block.classList.add("fill");
        }
    });
    if (food) {
        const foodBlock = getBlock(food.x, food.y);
        if (foodBlock) {
            foodBlock.classList.add("food");
        }
    }
}

function isOppositeDirection(current, candidate) {
    if (current === "left" && candidate === "right") {
        return true;
    }
    if (current === "right" && candidate === "left") {
        return true;
    }
    if (current === "up" && candidate === "down") {
        return true;
    }
    if (current === "down" && candidate === "up") {
        return true;
    }
    return false;
}

function advanceSnake() {
    direction = nextDirection;

    const head = snake[0];
    let newHead = { x: head.x, y: head.y };

    if (direction === "left") {
        newHead = { x: head.x, y: head.y - 1 };
    } else if (direction === "right") {
        newHead = { x: head.x, y: head.y + 1 };
    } else if (direction === "up") {
        newHead = { x: head.x - 1, y: head.y };
    } else if (direction === "down") {
        newHead = { x: head.x + 1, y: head.y };
    }

    if (
        newHead.x < 0 ||
        newHead.x >= rows ||
        newHead.y < 0 ||
        newHead.y >= cols
    ) {
        endGame();
        return;
    }

    const ateFood = food && newHead.x === food.x && newHead.y === food.y;

    const nextSnake = [newHead, ...snake];
    if (!ateFood) {
        nextSnake.pop();
    }

    const selfCollision = nextSnake.slice(1).some((segment) => {
        return segment.x === newHead.x && segment.y === newHead.y;
    });
    if (selfCollision) {
        endGame();
        return;
    }

    snake = nextSnake;

    if (ateFood) {
        score += 5;
        if (score > highScore) {
            highScore = score;
            saveHighScore();
        }
        updateScoreDisplay();
        placeFood();
    }

    drawSnake();
}

function startTimers() {
    startTimestamp = Date.now();
    updateTimeDisplay();
    if (timeIntervalId) {
        clearInterval(timeIntervalId);
    }
    timeIntervalId = setInterval(updateTimeDisplay, 1000);
}

function stopTimers() {
    if (timeIntervalId) {
        clearInterval(timeIntervalId);
        timeIntervalId = null;
    }
    if (moveIntervalId) {
        clearInterval(moveIntervalId);
        moveIntervalId = null;
    }
}

function startLoop() {
    stopTimers();
    startTimers();
    moveIntervalId = setInterval(advanceSnake, moveDelay);
}

function showStartModal() {
    modalElement.classList.remove("hidden");
    modalElement.classList.remove("show-game-over");
}

function showGameOverModal() {
    finalScoreElement.textContent = String(score);
    modalElement.classList.remove("hidden");
    modalElement.classList.add("show-game-over");
}

function hideModal() {
    modalElement.classList.add("hidden");
}

function resetGameState() {
    score = 0;
    updateScoreDisplay();
    clearBoard();
    resetSnake();
    placeFood();
    drawSnake();
    updateTimeDisplay();
}

function startGame() {
    resetGameState();
    hideModal();
    startLoop();
}

function endGame() {
    stopTimers();
    showGameOverModal();
}

function handleKeyDown(event) {
    const key = event.key;
    if (
        key === "ArrowLeft" ||
        key === "ArrowRight" ||
        key === "ArrowUp" ||
        key === "ArrowDown"
    ) {
        event.preventDefault();
    }

    let candidateDirection = nextDirection;
    if (key === "ArrowLeft") {
        candidateDirection = "left";
    } else if (key === "ArrowRight") {
        candidateDirection = "right";
    } else if (key === "ArrowUp") {
        candidateDirection = "up";
    } else if (key === "ArrowDown") {
        candidateDirection = "down";
    } else {
        return;
    }

    if (isOppositeDirection(direction, candidateDirection)) {
        return;
    }
    nextDirection = candidateDirection;
}

function attachEventListeners() {
    window.addEventListener("keydown", handleKeyDown);
    startButton.addEventListener("click", startGame);
    restartButton.addEventListener("click", startGame);
}

function initializeGame() {
    board = safeQuery(".board");
    scoreElement = safeQuery("#score");
    highScoreElement = safeQuery("#high-score");
    timeElement = safeQuery("#time");
    modalElement = safeQuery(".modal");
    startButton = safeQuery("#start-btn");
    restartButton = safeQuery("#restart-btn");
    finalScoreElement = safeQuery("#final-score");

    loadHighScore();
    updateScoreDisplay();
    updateTimeDisplay();

    createBoard();
    resetSnake();
    placeFood();
    drawSnake();
    showStartModal();
    attachEventListeners();
}

function bootstrap() {
    try {
        initializeGame();
    } catch (error) {
        alert("Unable to start the game. Please reload the page.");
        console.error(error);
    }
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootstrap);
} else {
    bootstrap();
}
