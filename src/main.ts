import { Game } from './game/Game';

/**
 * Main entry point for Deathclock.io
 */
function main() {
  console.log('Initializing Deathclock.io...');
  
  const canvasElement = document.getElementById('renderCanvas');
  if (!canvasElement || !(canvasElement instanceof HTMLCanvasElement)) {
    console.error('Canvas element not found!');
    return;
  }
  const canvas = canvasElement;

  console.log('Canvas found, creating game...');

  try {
    const game = new Game(canvas);
    console.log('Deathclock.io initialized successfully!');
    
    // Handle cleanup on page unload
    window.addEventListener('beforeunload', () => {
      game.dispose();
    });
  } catch (error) {
    console.error('Failed to initialize game:', error);
    if (error instanceof Error) {
      console.error('Error stack:', error.stack);
    }
  }
}

// Start the game when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', main);
} else {
  main();
}
