const express = require('express');
const app = express();
const http = require('http').createServer(app);
const io = require('socket.io')(http, {
  cors: { origin: '*' }  // Vercel 배포 시 CORS 허용
});

app.use(express.static('public'));

let rooms = {};  // 방 관리 (간단한 2인 매치)

io.on('connection', (socket) => {
  console.log('A user connected:', socket.id);

  // 플레이어가 접속하면 빈 방 찾기 또는 새 방 생성
  let roomId = Object.keys(rooms).find(id => rooms[id].length < 2);
  if (!roomId) {
    roomId = Date.now().toString();
    rooms[roomId] = [];
  }
  rooms[roomId].push(socket.id);
  socket.join(roomId);

  // 방에 2명이 모이면 게임 시작 알림
  if (rooms[roomId].length === 2) {
    io.to(roomId).emit('gameStart', { players: rooms[roomId] });
  } else {
    socket.emit('waiting', '상대 플레이어를 기다리는 중...');
  }

  // 플레이어 입력 수신 및 상대에게 전달
  socket.on('playerInput', (data) => {
    socket.to(roomId).emit('opponentInput', data);
  });

  // 상태 업데이트 (체력 등)
  socket.on('updateState', (state) => {
    socket.to(roomId).emit('opponentState', state);
  });

  // 연결 끊김 처리
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    for (let id in rooms) {
      rooms[id] = rooms[id].filter(player => player !== socket.id);
      if (rooms[id].length === 0) delete rooms[id];
    }
  });
});

// Vercel 배포를 위한 포트 설정
const PORT = process.env.PORT || 3000;
http.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});