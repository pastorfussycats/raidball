import Phaser from 'phaser';
import MainMenu from './scenes/MainMenu.js';
import RaidLobby from './scenes/RaidLobby.js';
import LiveRaid from './scenes/LiveRaid.js';
import RaidResults from './scenes/RaidResults.js';

const config = {
  type: Phaser.AUTO,
  width: 1280,
  height: 720,
  parent: 'game-container',
  backgroundColor: '#0a0a0f',
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [MainMenu, RaidLobby, LiveRaid, RaidResults],
};

const game = new Phaser.Game(config);

export default game;
