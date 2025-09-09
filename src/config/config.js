// src/config/config.js
module.exports = {
  PORT: process.env.PORT || 9000,
  CLIENT_URL: process.env.CLIENT_URL || "http://localhost:5174",

  // Game configuration
  GAME_CONFIG: {
    BOARD_SIZE: 8,
    MAX_PLAYERS_PER_ROOM: 2,
    ROOM_ID_LENGTH: 12,
  },

  // Socket events
  SOCKET_EVENTS: {
    // Client to server
    CREATE_ROOM: "create-room",
    JOIN_ROOM: "join-room",
    LEAVE_ROOM: "leave-room",
    MAKE_MOVE: "make-move",
    RESET_GAME: "reset-game",

    // Server to client
    ROOM_CREATED: "room-created",
    ROOM_JOINED: "room-joined",
    PLAYER_JOINED: "player-joined",
    PLAYER_LEFT: "player-left",
    GAME_STATE_UPDATE: "game-state-update",
    GAME_RESET: "game-reset",
    ROOM_LIST: "room-list",
    ERROR: "error",
  },
};
