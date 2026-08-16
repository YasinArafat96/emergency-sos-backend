const socketIO = require('socket.io');

let io;

const getAllowedOrigins = () => {
  return [
    process.env.CLIENT_URL,
    'http://localhost:3000',
    'http://localhost:3001',
    'http://localhost:5173',
  ].filter(Boolean);
};

const initializeSocket = (server) => {
  const allowedOrigins =
    getAllowedOrigins();

  io = socketIO(server, {
    cors: {
      origin: (origin, callback) => {
        // Allow requests without Origin
        // header such as Postman/curl.
        if (!origin) {
          return callback(null, true);
        }

        // Allow configured frontend URLs.
        if (
          allowedOrigins.includes(origin)
        ) {
          return callback(null, true);
        }

        // Allow localhost ports during development.
        if (
          process.env.NODE_ENV !==
            'production' &&
          /^http:\/\/localhost:\d+$/.test(
            origin
          )
        ) {
          return callback(null, true);
        }

        return callback(
          new Error(
            `Socket CORS blocked origin: ${origin}`
          ),
          false
        );
      },

      methods: [
        'GET',
        'POST',
      ],

      credentials: true,
    },
  });

  io.on(
    'connection',
    (socket) => {
      console.log(
        'New client connected:',
        socket.id
      );

      // ==========================================
      // JOIN USER ROOM
      // ==========================================

      socket.on(
        'join-room',
        (userId) => {
          if (!userId) return;

          socket.join(
            `user-${userId}`
          );

          console.log(
            `User ${userId} joined room user-${userId}`
          );
        }
      );

      // ==========================================
      // SEND MESSAGE
      // ==========================================

      socket.on(
        'send-message',
        (data) => {
          if (
            !data?.receiverId
          ) {
            return;
          }

          io.to(
            `user-${data.receiverId}`
          ).emit(
            'receive-message',
            data
          );
        }
      );

      // ==========================================
      // EMERGENCY ALERT
      // ==========================================

      socket.on(
        'emergency-alert',
        (data) => {
          io.to(
            'emergency-channel'
          ).emit(
            'new-emergency',
            data
          );
        }
      );

      // ==========================================
      // WEBRTC CALL SIGNALING
      // ==========================================

      socket.on('call-offer', (data) => {
        if (!data?.to) return;
        io.to(`user-${data.to}`).emit('call-offer', {
          ...data,
          from: data.from,
        });
      });

      socket.on('call-answer', (data) => {
        if (!data?.to) return;
        io.to(`user-${data.to}`).emit('call-answer', {
          ...data,
          from: data.from,
        });
      });

      socket.on('ice-candidate', (data) => {
        if (!data?.to) return;
        io.to(`user-${data.to}`).emit('ice-candidate', {
          candidate: data.candidate,
          from: data.from,
        });
      });

      socket.on('call-reject', (data) => {
        if (!data?.to) return;
        io.to(`user-${data.to}`).emit('call-reject', { from: data.from });
      });

      socket.on('call-end', (data) => {
        if (!data?.to) return;
        io.to(`user-${data.to}`).emit('call-end', { from: data.from });
      });

      // ==========================================
      // DISCONNECT
      // ==========================================

      socket.on(
        'disconnect',
        (reason) => {
          console.log(
            'Client disconnected:',
            socket.id,
            reason
          );
        }
      );
    }
  );

  return io;
};

// ==========================================
// GET SOCKET INSTANCE
// ==========================================

const getIO = () => {
  if (!io) {
    throw new Error(
      'Socket.io not initialized'
    );
  }

  return io;
};

module.exports = {
  initializeSocket,
  getIO,
};