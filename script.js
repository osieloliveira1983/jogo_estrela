// Variáveis globais
let score = 0;
let player;
let gameContainer;
let stars = [];
let enemies = [];
let gameActive = true;
const playerSpeed = 8;

// Sistema de áudio
let audioContext;
let backgroundMusic;
let musicSource;

// Estado das teclas para movimento contínuo
let keys = {
    ArrowLeft: false,
    ArrowRight: false
};

// Posição do player
let playerX = 0;

// Inicializa o jogo
window.onload = function() {
    player = document.getElementById('player');
    gameContainer = document.getElementById('game-container');
    
    // Inicializa a posição do player
    playerX = (gameContainer.clientWidth / 2) - 30;
    player.style.left = playerX + 'px';
    
    // Inicializa o contexto de áudio
    initAudio();
    
    // Configura controles
    setupControls();

    // Inicia o loop do jogo com requestAnimationFrame
    gameLoop();

    // Cria estrelas a cada 1.5 segundos
    setInterval(createStar, 1500);
    
    // Cria inimigos a cada 2 segundos
    setInterval(createEnemy, 2000);
    
    // Tocar som de início e iniciar música
    playStartSound();
    loadBackgroundMusic();
};

function initAudio() {
    try {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
        console.log("Web Audio API não suportada neste navegador");
    }
}

function loadBackgroundMusic() {
    // Cria elemento de áudio para o MP3
    backgroundMusic = new Audio();
    backgroundMusic.src = 'buccaneer.mp3'; // Arquivo específico
    backgroundMusic.loop = true; // Faz a música repetir
    backgroundMusic.volume = 0.3; // Volume inicial
    
    // Cria um MediaElementSource para conectar ao AudioContext
    if (audioContext) {
        musicSource = audioContext.createMediaElementSource(backgroundMusic);
        const gainNode = audioContext.createGain();
        gainNode.gain.value = 0.3;
        
        musicSource.connect(gainNode);
        gainNode.connect(audioContext.destination);
    }
    
    // Configura o controle de volume
    const volumeSlider = document.getElementById('music-volume');
    if (volumeSlider) {
        volumeSlider.value = 30; // Valor inicial do slider
        volumeSlider.addEventListener('input', function() {
            const volume = this.value / 100;
            backgroundMusic.volume = volume;
        });
    }
    
    // Tenta tocar a música (pode precisar de interação do usuário)
    backgroundMusic.load();
}

function startBackgroundMusic() {
    if (!backgroundMusic) return;
    
    try {
        backgroundMusic.currentTime = 0; // Reinicia do início
        const playPromise = backgroundMusic.play();
        
        if (playPromise !== undefined) {
            playPromise.catch(error => {
                console.log("Reprodução automática bloqueada. Clique para tocar.");
            });
        }
    } catch (e) {
        console.log("Erro ao tocar música:", e);
    }
}

function stopBackgroundMusic() {
    if (!backgroundMusic) return;
    
    try {
        backgroundMusic.pause();
        backgroundMusic.currentTime = 0;
        console.log("Música parada - Game Over");
    } catch (e) {
        console.log("Erro ao parar música:", e);
    }
}

function playStartSound() {
    playBeep(523.25, 0.3, 0.1);
}

function playStarSound() {
    playBeep(659.25, 0.2, 0.3);
}

function playEnemySound() {
    playBeep(220, 0.3, 0.3);
}

function playGameOverSound() {
    playBeep(220, 0.2, 0.3);
    setTimeout(() => playBeep(196, 0.4, 0.4), 200);
}

function playBeep(frequency, duration, volume) {
    if (!audioContext) return;
    
    try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        oscillator.frequency.value = frequency;
        oscillator.type = 'triangle';
        
        gainNode.gain.setValueAtTime(0, audioContext.currentTime);
        gainNode.gain.linearRampToValueAtTime(volume, audioContext.currentTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
        
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + duration);
    } catch (e) {
        console.log("Erro ao reproduzir som:", e);
    }
}

function setupControls() {
    // Detecta quando as teclas são pressionadas
    document.addEventListener('keydown', function(e) {
        if (!gameActive) return;
        
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            keys[e.key] = true;
            e.preventDefault();
        }
    });
    
    // Detecta quando as teclas são soltas
    document.addEventListener('keyup', function(e) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            keys[e.key] = false;
            e.preventDefault();
        }
    });
}

function movePlayer() {
    if (!gameActive) return;
    
    const containerWidth = gameContainer.clientWidth;
    const playerWidth = 60;
    
    // Move para esquerda
    if (keys.ArrowLeft) {
        playerX -= playerSpeed;
        if (playerX < 0) playerX = 0;
    }
    
    // Move para direita
    if (keys.ArrowRight) {
        playerX += playerSpeed;
        if (playerX + playerWidth > containerWidth) {
            playerX = containerWidth - playerWidth;
        }
    }
    
    // Aplica a nova posição diretamente
    player.style.left = playerX + 'px';
}

function createStar() {
    if (!gameActive) return;
    
    const star = document.createElement('div');
    star.classList.add('star');
    
    const randomX = Math.random() * (window.innerWidth - 30);
    star.style.left = randomX + 'px';
    
    gameContainer.appendChild(star);
    stars.push(star);
}

function createEnemy() {
    if (!gameActive) return;
    
    const enemy = document.createElement('div');
    enemy.classList.add('enemy');
    
    const randomX = Math.random() * (window.innerWidth - 30);
    enemy.style.left = randomX + 'px';
    
    const fallSpeed = 2 + Math.random() * 2;
    enemy.style.animation = `fall ${fallSpeed}s linear forwards`;
    
    gameContainer.appendChild(enemy);
    enemies.push(enemy);
}

function checkCollisions() {
    const playerRect = player.getBoundingClientRect();

    // Verifica colisões com estrelas
    for (let i = stars.length - 1; i >= 0; i--) {
        const star = stars[i];
        const starRect = star.getBoundingClientRect();

        if (starRect.top > window.innerHeight) {
            star.remove();
            stars.splice(i, 1);
            continue;
        }

        if (isColliding(playerRect, starRect)) {
            star.remove();
            stars.splice(i, 1);
            score++;
            document.getElementById('score').innerText = `Pontos: ${score}`;
            playStarSound();
        }
    }
    
    // Verifica colisões com inimigos
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        const enemyRect = enemy.getBoundingClientRect();

        if (enemyRect.top > window.innerHeight) {
            enemy.remove();
            enemies.splice(i, 1);
            continue;
        }

        if (isColliding(playerRect, enemyRect)) {
            enemy.remove();
            enemies.splice(i, 1);
            score = Math.max(0, score - 1);
            document.getElementById('score').innerText = `Pontos: ${score}`;
            playEnemySound();
            
            if (score === 0) {
                gameOver();
            }
        }
    }
}

function isColliding(rect1, rect2) {
    return (
        rect1.left < rect2.right &&
        rect1.right > rect2.left &&
        rect1.top < rect2.bottom &&
        rect1.bottom > rect2.top
    );
}

function gameLoop() {
    if (!gameActive) return;
    
    movePlayer();
    checkCollisions();
    
    // Continua o loop
    requestAnimationFrame(gameLoop);
}

function gameOver() {
    gameActive = false;
    
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
    
    // 🔽 DESLIGA A MÚSICA QUANDO DER GAME OVER
    stopBackgroundMusic();
    
    playGameOverSound();
    
    const gameOverScreen = document.createElement('div');
    gameOverScreen.id = 'game-over';
    gameOverScreen.innerHTML = `
        <h2>Game Over</h2>
        <p>Sua pontuação chegou a zero!</p>
        <p>Pontuação final: ${score}</p>
        <button id="restart-button">Jogar Novamente</button>
    `;
    
    gameContainer.appendChild(gameOverScreen);
    
    document.getElementById('restart-button').addEventListener('click', restartGame);
}

function restartGame() {
    playStartSound();
    
    const gameOverScreen = document.getElementById('game-over');
    if (gameOverScreen) {
        gameOverScreen.remove();
    }
    
    stars.forEach(star => star.remove());
    enemies.forEach(enemy => enemy.remove());
    
    stars = [];
    enemies = [];
    score = 0;
    gameActive = true;
    
    keys.ArrowLeft = false;
    keys.ArrowRight = false;
    
    playerX = (gameContainer.clientWidth / 2) - 30;
    player.style.left = playerX + 'px';
    
    document.getElementById('score').innerText = `Pontos: ${score}`;
    
    // 🔽 REINICIA A MÚSICA AO RECOMEÇAR
    startBackgroundMusic();
    
    // Reinicia o game loop
    gameLoop();
}

// Ativar áudio quando o usuário interagir
document.addEventListener('click', function() {
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    // Tenta tocar a música após o primeiro clique
    if (backgroundMusic && backgroundMusic.paused && gameActive) {
        startBackgroundMusic();
    }
});

document.addEventListener('keydown', function() {
    if (audioContext && audioContext.state === 'suspended') {
        audioContext.resume();
    }
    
    // Tenta tocar a música após a primeira tecla pressionada
    if (backgroundMusic && backgroundMusic.paused && gameActive) {
        startBackgroundMusic();
    }
});