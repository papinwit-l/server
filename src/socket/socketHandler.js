// src/socket/socketHandler.js
const RoomManager = require("../managers/RoomManager");
const { SOCKET_EVENTS } = require("../config/config");

const roomManager = new RoomManager();

function socketHandler(io) {
  io.on("connection", (socket) => {
    console.log(`🔌 Player connected: ${socket.id}`);

    // Send current room list to new player
    socket.emit(SOCKET_EVENTS.ROOM_LIST, {
      rooms: roomManager.getRoomList(),
    });

    // Create room event
    socket.on(SOCKET_EVENTS.CREATE_ROOM, ({ playerName }) => {
      try {
        if (!playerName || !playerName.trim()) {
          socket.emit(SOCKET_EVENTS.ERROR, {
            message: "Player name is required",
          });
          return;
        }

        const { room, player } = roomManager.createRoom(
          playerName.trim(),
          socket.id
        );

        socket.join(room.id);
        socket.emit(SOCKET_EVENTS.ROOM_CREATED, {
          roomId: room.id,
          player,
        });

        // Broadcast updated room list
        broadcastRoomList(io);

        console.log(`🏠 Room ${room.id} created by ${playerName}`);
      } catch (error) {
        console.error("Error creating room:", error);
        socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
      }
    });

    // Join room event
    socket.on(SOCKET_EVENTS.JOIN_ROOM, ({ roomId, playerName }) => {
      try {
        if (!playerName || !playerName.trim()) {
          socket.emit(SOCKET_EVENTS.ERROR, {
            message: "Player name is required",
          });
          return;
        }

        if (!roomId) {
          socket.emit(SOCKET_EVENTS.ERROR, { message: "Room ID is required" });
          return;
        }

        const { room, player } = roomManager.joinRoom(
          roomId,
          playerName.trim(),
          socket.id
        );
        const myPlayerNumber = roomManager.getPlayerNumber(socket.id, roomId);

        socket.join(roomId);

        socket.emit(SOCKET_EVENTS.ROOM_JOINED, {
          roomId: room.id,
          players: room.players,
          myPlayerId: socket.id,
          myPlayerNumber,
          gameStarted: room.gameStarted,
          gameState: room.gameStarted ? room.game.getGameState() : null,
        });

        // Notify other players in the room
        socket.to(roomId).emit(SOCKET_EVENTS.PLAYER_JOINED, {
          players: room.players,
          gameStarted: room.gameStarted,
          newPlayer: player,
        });

        // If game started, send game state to all players
        if (room.gameStarted) {
          io.to(roomId).emit(
            SOCKET_EVENTS.GAME_STATE_UPDATE,
            room.game.getGameState()
          );
        }

        // Broadcast updated room list
        broadcastRoomList(io);

        console.log(
          `🎮 ${playerName} joined room ${roomId} (${
            room.players.length
          }/${2} players)`
        );
      } catch (error) {
        console.error("Error joining room:", error);
        socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
      }
    });

    // Leave room event
    socket.on(SOCKET_EVENTS.LEAVE_ROOM, () => {
      try {
        const result = roomManager.leaveRoom(socket.id);
        if (!result) return;

        const { room, player, roomDeleted } = result;

        socket.leave(player.roomId);

        if (!roomDeleted && room) {
          // Notify remaining players
          socket.to(player.roomId).emit(SOCKET_EVENTS.PLAYER_LEFT, {
            players: room.players,
            leftPlayer: player,
          });
        }

        // Broadcast updated room list
        broadcastRoomList(io);

        console.log(`👋 ${player.name} left room ${player.roomId}`);
      } catch (error) {
        console.error("Error leaving room:", error);
        socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
      }
    });

    // Make move event
    socket.on(SOCKET_EVENTS.MAKE_MOVE, ({ row, col }) => {
      try {
        const gameState = roomManager.makeMove(socket.id, row, col);
        const player = roomManager.getPlayer(socket.id);

        if (player) {
          // Broadcast updated game state to all players in the room
          io.to(player.roomId).emit(SOCKET_EVENTS.GAME_STATE_UPDATE, gameState);

          console.log(
            `🎯 Move made in room ${player.roomId}: (${row}, ${col})`
          );
        }
      } catch (error) {
        console.error("Error making move:", error);
        socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
      }
    });

    // Reset game event
    socket.on(SOCKET_EVENTS.RESET_GAME, () => {
      try {
        const gameState = roomManager.resetGame(socket.id);
        const player = roomManager.getPlayer(socket.id);

        if (player) {
          // Broadcast reset game state to all players in the room
          io.to(player.roomId).emit(SOCKET_EVENTS.GAME_RESET, gameState);

          console.log(`🔄 Game reset in room ${player.roomId}`);
        }
      } catch (error) {
        console.error("Error resetting game:", error);
        socket.emit(SOCKET_EVENTS.ERROR, { message: error.message });
      }
    });

    // Handle disconnection
    socket.on("disconnect", () => {
      const result = roomManager.cleanupDisconnectedPlayer(socket.id);

      if (result && !result.roomDeleted && result.room) {
        // Notify remaining players
        socket.to(result.player.roomId).emit(SOCKET_EVENTS.PLAYER_LEFT, {
          players: result.room.players,
          leftPlayer: result.player,
        });
      }

      // Broadcast updated room list
      broadcastRoomList(io);

      console.log(`🔌 Player disconnected: ${socket.id}`);
    });

    // Get room stats (for debugging/monitoring)
    socket.on("get-stats", () => {
      const stats = roomManager.getStats();
      socket.emit("stats", stats);
    });
  });

  // Broadcast room list to all connected clients
  function broadcastRoomList(io) {
    const roomList = roomManager.getRoomList();
    io.emit(SOCKET_EVENTS.ROOM_LIST, { rooms: roomList });
  }

  // Periodic cleanup of empty rooms (optional)
  setInterval(() => {
    const stats = roomManager.getStats();
    console.log(
      `📊 Server stats: ${stats.totalRooms} rooms, ${stats.totalPlayers} players, ${stats.activeGames} active games`
    );
  }, 60000); // Log stats every minute
}

module.exports = socketHandler;
