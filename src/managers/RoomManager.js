// src/managers/RoomManager.js
const OthelloGame = require("../game/OthelloGame");
const { GAME_CONFIG } = require("../config/config");

class RoomManager {
  constructor() {
    this.rooms = new Map();
    this.players = new Map(); // socketId -> player info
  }

  generateRoomId() {
    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    let result = "";
    for (let i = 0; i < GAME_CONFIG.ROOM_ID_LENGTH; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  }

  createRoom(playerName, socketId) {
    const roomId = this.generateRoomId();
    const player = {
      id: socketId,
      name: playerName,
      socketId: socketId,
    };

    const room = {
      id: roomId,
      players: [player],
      game: new OthelloGame(),
      gameStarted: false,
      createdAt: new Date(),
    };

    this.rooms.set(roomId, room);
    this.players.set(socketId, { ...player, roomId });

    return { room, player };
  }

  joinRoom(roomId, playerName, socketId) {
    const room = this.rooms.get(roomId);

    if (!room) {
      throw new Error("Room not found");
    }

    if (room.players.length >= GAME_CONFIG.MAX_PLAYERS_PER_ROOM) {
      throw new Error("Room is full");
    }

    // Check if player with same name already exists
    if (room.players.some((p) => p.name === playerName)) {
      throw new Error("Player name already taken in this room");
    }

    const player = {
      id: socketId,
      name: playerName,
      socketId: socketId,
    };

    room.players.push(player);
    this.players.set(socketId, { ...player, roomId });

    // Start game if we have enough players
    if (room.players.length === GAME_CONFIG.MAX_PLAYERS_PER_ROOM) {
      room.gameStarted = true;
      room.game.calculateValidMoves();
    }

    return { room, player };
  }

  leaveRoom(socketId) {
    const player = this.players.get(socketId);
    if (!player) {
      return null;
    }

    const room = this.rooms.get(player.roomId);
    if (!room) {
      return null;
    }

    // Remove player from room
    room.players = room.players.filter((p) => p.id !== socketId);
    this.players.delete(socketId);

    // Delete room if empty
    if (room.players.length === 0) {
      this.rooms.delete(player.roomId);
      return { room: null, player, roomDeleted: true };
    }

    return { room, player, roomDeleted: false };
  }

  getRoom(roomId) {
    return this.rooms.get(roomId);
  }

  getPlayerRoom(socketId) {
    const player = this.players.get(socketId);
    if (!player) return null;

    return this.rooms.get(player.roomId);
  }

  getPlayer(socketId) {
    return this.players.get(socketId);
  }

  getPlayerNumber(socketId, roomId) {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    return room.players.findIndex((p) => p.id === socketId) + 1;
  }

  makeMove(socketId, row, col) {
    const player = this.players.get(socketId);
    if (!player) {
      throw new Error("Player not found");
    }

    const room = this.rooms.get(player.roomId);
    if (!room || !room.gameStarted) {
      throw new Error("Game not started");
    }

    // Check if it's the player's turn
    const playerNumber = this.getPlayerNumber(socketId, player.roomId);
    if (playerNumber !== room.game.currentPlayer) {
      throw new Error("Not your turn");
    }

    // Make the move
    const success = room.game.makeMove(row, col);
    if (!success) {
      throw new Error("Invalid move");
    }

    return room.game.getGameState();
  }

  resetGame(socketId) {
    const player = this.players.get(socketId);
    if (!player) {
      throw new Error("Player not found");
    }

    const room = this.rooms.get(player.roomId);
    if (!room) {
      throw new Error("Room not found");
    }

    room.game.reset();
    return room.game.getGameState();
  }

  getRoomList() {
    return Array.from(this.rooms.values())
      .filter((room) => room.players.length < GAME_CONFIG.MAX_PLAYERS_PER_ROOM)
      .map((room) => ({
        id: room.id,
        host: room.players[0]?.name,
        players: room.players.map((p) => ({ id: p.id, name: p.name })),
        playerCount: room.players.length,
        maxPlayers: GAME_CONFIG.MAX_PLAYERS_PER_ROOM,
        gameStarted: room.gameStarted,
        createdAt: room.createdAt,
      }));
  }

  // Cleanup methods
  cleanupDisconnectedPlayer(socketId) {
    const result = this.leaveRoom(socketId);
    if (result) {
      console.log(
        `Player ${result.player.name} disconnected and removed from room ${result.player.roomId}`
      );
    }
    return result;
  }

  // Get room statistics
  getStats() {
    const totalRooms = this.rooms.size;
    const totalPlayers = this.players.size;
    const activeGames = Array.from(this.rooms.values()).filter(
      (room) => room.gameStarted
    ).length;

    return {
      totalRooms,
      totalPlayers,
      activeGames,
      availableRooms: totalRooms - activeGames,
    };
  }
}

module.exports = RoomManager;
