const io = require('socket.io-client');

const socket = io('http://localhost:3006/events', {
  auth: { token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImVtYWlsIjoidGVzdEB0ZXN0LmNvbSIsImlhdCI6MTc4Nzc2MjI4NSwiZXhwIjoxNzg4MzY3MDg1fQ.CoudFi2-pX3r5nKPTfjLZhJrasyRf2SsDn6JuOMQluE' }
});

socket.on('connect_error', (err) => {
  console.log('Error/Ошибка:', err.message);
});

socket.on('connect', () => {
  console.log('Connected/Подключено');
  socket.emit('getOnlineUsers');
});

socket.on('getOnlineUsers', (data) => {
  console.log('Online/Онлайн:', data);
});

socket.on('userOnline', (data) => {
  console.log('Status/Статус:', data);
});

socket.on('disconnect', () => {
  console.log('Disconnected/Отключено');
});