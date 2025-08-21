const socket = io();
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

let player = { x: 100, y: 300, velX: 0, velY: 0, jumping: false, health: 100, attacking: false };
let opponent = { x: 700, y: 300, velX: 0, velY: 0, jumping: false, health: 100, attacking: false };
let keys = {};
let gameStarted = false;

// 키 입력 처리
window.addEventListener('keydown', (e) => { keys[e.key] = true; });
window.addEventListener('keyup', (e) => { keys[e.key] = false; });

// 소켓 이벤트
socket.on('waiting', (msg) => { status.textContent = msg; });
socket.on('gameStart', () => {
  gameStarted = true;
  status.textContent = '게임 시작! (이동: A/D, 점프: W, 공격: Space)';
  gameLoop();
});
socket.on('opponentInput', (data) => {
  opponent.velX = data.velX;
  opponent.velY = data.velY;
  opponent.jumping = data.jumping;
  opponent.attacking = data.attacking;
});
socket.on('opponentState', (state) => {
  opponent.health = state.health;
  checkWin();
});

// 게임 루프
function gameLoop() {
  update();
  draw();
  requestAnimationFrame(gameLoop);
}

// 업데이트 로직
function update() {
  if (!gameStarted) return;

  // 플레이어 입력
  player.velX = 0;
  if (keys['a'] || keys['A']) player.velX = -5;
  if (keys['d'] || keys['D']) player.velX = 5;
  if (keys['w'] || keys['W'] && !player.jumping) { player.velY = -15; player.jumping = true; }
  if (keys[' ']) player.attacking = true; else player.attacking = false;

  // 중력 및 이동
  player.velY += 1;  // 중력
  player.x += player.velX;
  player.y += player.velY;
  if (player.y >= 300) { player.y = 300; player.velY = 0; player.jumping = false; }

  // 상대와 충돌 (공격 판정)
  if (player.attacking && Math.abs(player.x - opponent.x) < 50 && Math.abs(player.y - opponent.y) < 50) {
    opponent.health -= 1;
    socket.emit('updateState', { health: player.health });  // 상태 동기화
  }

  // 입력 전송
  socket.emit('playerInput', { velX: player.velX, velY: player.velY, jumping: player.jumping, attacking: player.attacking });

  // 경계 제한
  if (player.x < 0) player.x = 0;
  if (player.x > 750) player.x = 750;
}

// 그리기
function draw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // 바닥
  ctx.fillStyle = 'green';
  ctx.fillRect(0, 350, 800, 50);

  // 플레이어 스틱맨 (파랑)
  drawStickman(player.x, player.y, 'blue', player.attacking);

  // 상대 스틱맨 (빨강)
  drawStickman(opponent.x, opponent.y, 'red', opponent.attacking);

  // 체력 바
  ctx.fillStyle = 'blue';
  ctx.fillRect(10, 10, player.health * 2, 20);
  ctx.fillStyle = 'red';
  ctx.fillRect(590, 10, opponent.health * 2, 20);
}

function drawStickman(x, y, color, attacking) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  // 머리
  ctx.beginPath();
  ctx.arc(x, y - 40, 10, 0, Math.PI * 2);
  ctx.stroke();
  // 몸통
  ctx.beginPath();
  ctx.moveTo(x, y - 30);
  ctx.lineTo(x, y);
  ctx.stroke();
  // 다리
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x - 10, y + 30);
  ctx.moveTo(x, y);
  ctx.lineTo(x + 10, y + 30);
  ctx.stroke();
  // 팔 (공격 시 앞으로)
  ctx.beginPath();
  ctx.moveTo(x, y - 20);
  ctx.lineTo(x - 10, y - 10);
  ctx.moveTo(x, y - 20);
  if (attacking) {
    ctx.lineTo(x + 20, y - 20);  // 펀치
  } else {
    ctx.lineTo(x + 10, y - 10);
  }
  ctx.stroke();
}

// 승패 체크
function checkWin() {
  if (player.health <= 0) {
    status.textContent = '패배했습니다!';
    gameStarted = false;
  } else if (opponent.health <= 0) {
    status.textContent = '승리했습니다!';
    gameStarted = false;
  }
}