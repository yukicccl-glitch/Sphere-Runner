
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CHARACTERS, DEFAULT_CANVAS_WIDTH, DEFAULT_CANVAS_HEIGHT, SPHERE_RADIUS_RATIO, GRAVITY, JUMP_FORCE, COLORS, CharacterConfig } from '../game/constants';
import { RotateCcw } from 'lucide-react';

interface GameState {
  status: 'selecting' | 'playing' | 'gameover';
  selectedId: string | null;
  score: number;
  highScore: number;
}

interface Planet {
  id: string;
  name: string;
  skyColors: [string, string];
  sphereColor: string;
  gridColor: string;
  gravity: number;
  jumpForce: number;
  baseSpeed: number;
  accentColor: string;
}

const PLANETS: Planet[] = [
  {
    id: 'alpha',
    name: 'Alpha Prime',
    skyColors: ['#1a1a2e', '#2f3542'],
    sphereColor: '#1e272e',
    gridColor: '#48dbfb',
    gravity: 0.8,
    jumpForce: 14,
    baseSpeed: 0.015,
    accentColor: '#48dbfb',
  },
  {
    id: 'vulcan',
    name: 'Vulcan IV',
    skyColors: ['#1e0000', '#4a0000'],
    sphereColor: '#2b0000',
    gridColor: '#ff4d4d',
    gravity: 1.2,
    jumpForce: 16, // Higher jump to compensate for high gravity but still feels heavy
    baseSpeed: 0.012,
    accentColor: '#ff9f43',
  },
  {
    id: 'glacier',
    name: 'Glacier Point',
    skyColors: ['#a5f3fc', '#0e7490'],
    sphereColor: '#e0f2fe',
    gridColor: '#38bdf8',
    gravity: 0.5,
    jumpForce: 10, // Floatier jump
    baseSpeed: 0.018,
    accentColor: '#0ea5e9',
  },
  {
    id: 'neon',
    name: 'Neon District',
    skyColors: ['#0f172a', '#312e81'],
    sphereColor: '#020617',
    gridColor: '#f472b6',
    gravity: 0.8,
    jumpForce: 14,
    baseSpeed: 0.025, // Very fast
    accentColor: '#fb7185',
  }
];

interface Obstacle {
  angle: number;
  type: 'bush' | 'pit' | 'bump' | 'deco' | 'wormhole';
  width: number;
  height: number;
  color?: string;
}

export const PixelGame: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState({ width: DEFAULT_CANVAS_WIDTH, height: DEFAULT_CANVAS_HEIGHT });
  
  const [isWarning, setIsWarning] = useState(false);
  const [currentPlanet, setCurrentPlanet] = useState<Planet>(PLANETS[0]);
  const [difficultyLevel, setDifficultyLevel] = useState(0);
  const [diffUpActive, setDiffUpActive] = useState(false);
  
  const [game, setGame] = useState<GameState>({
    status: 'selecting',
    selectedId: null,
    score: 0,
    highScore: 0,
  });

  // Game state refs
  const stateRef = useRef({
    rotation: 0,
    speed: 0.015,
    direction: 1,
    targetDirection: 1,
    switchWarning: 0,
    playerY: 0,
    playerVelY: 0,
    isJumping: false,
    obstacles: [] as Obstacle[],
    playerJumpBuffer: [] as { y: number; isJumping: boolean }[],
    frame: 0,
    score: 0,
    attachedFollowers: [] as string[],
    lostFollowers: [] as string[],
    currentPlanet: PLANETS[0],
    isWarping: false,
    sphereRadius: DEFAULT_CANVAS_HEIGHT * SPHERE_RADIUS_RATIO,
    centerX: DEFAULT_CANVAS_WIDTH / 2,
    centerY: DEFAULT_CANVAS_HEIGHT / 2 + (DEFAULT_CANVAS_HEIGHT * 0.25),
  });

  const requestRef = useRef<number>(null);

  // Resize handling
  useEffect(() => {
    if (!containerRef.current) return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        const { width, height } = entry.contentRect;
        if (width === 0 || height === 0) return;
        
        setDimensions({ width, height });
        
        // Update game constants based on new dimensions
        stateRef.current.sphereRadius = height * SPHERE_RADIUS_RATIO;
        stateRef.current.centerX = width / 2;
        stateRef.current.centerY = height / 2 + (height * 0.25);
      }
    });

    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  const spawnObstacle = () => {
    const roll = Math.random();
    const currentDifficulty = Math.floor(stateRef.current.score / 100);
    const sizeScale = 1 + Math.min(0.25, currentDifficulty * 0.03);

    let type: Obstacle['type'] = 'bush';
    let width = 0.16 * sizeScale;
    let height = 28 * sizeScale;
    let color = undefined;

    if (roll < 0.2) {
      type = 'pit';
      width = 0.35 * sizeScale;
    } else if (roll < 0.42) {
      type = 'bump';
      width = 0.22 * sizeScale;
      height = 24 * sizeScale;
      color = '#ff4757'; // Plasma red
    } else if (roll < 0.65) {
      type = 'bush';
      width = 0.25 * sizeScale;
      height = 32 * sizeScale;
    } else if (roll < 0.8) {
      type = 'deco';
      width = 0.15 * sizeScale;
      height = 15 * sizeScale;
      color = Math.random() > 0.5 ? '#70a1ff' : '#eccc68';
    } else if (roll < 0.94) {
      type = 'wormhole';
      width = 0.4 * sizeScale; // Larger hitbox for visual clarity
      height = 50 * sizeScale;
    } else {
      type = 'deco';
      width = 0.1 * sizeScale;
    }

    const spawnDirection = stateRef.current.targetDirection;
    stateRef.current.obstacles.push({
      angle: stateRef.current.rotation + (1.2 * spawnDirection) + (Math.random() * 0.8 * spawnDirection), 
      type,
      width,
      height,
      color
    });
  };

  const drawPixelArt = (ctx: CanvasRenderingContext2D, char: CharacterConfig, x: number, y: number, scale = 3, flip = false) => {
    const pixels = char.pixels;
    const size = scale;
    const startX = x - (pixels[0].length * size) / 2;
    const startY = y - (pixels.length * size);

    pixels.forEach((row, ri) => {
      row.forEach((pixel, ci) => {
        if (pixel === ' ') return;
        let color = COLORS[pixel as keyof typeof COLORS] || pixel;
        if (pixel === 'H') color = char.hairColor;
        if (pixel === 'C') color = char.clothingColor;

        ctx.fillStyle = color;
        const drawCi = flip ? row.length - 1 - ci : ci;
        ctx.fillRect(startX + drawCi * size, startY + ri * size, size, size);
      });
    });
  };

  const drawSphere = (ctx: CanvasRenderingContext2D, centerX: number, centerY: number, sphereRadius: number) => {
    const planet = stateRef.current.currentPlanet;
    // 1. Draw the sphere body first
    ctx.beginPath();
    ctx.arc(centerX, centerY, sphereRadius, 0, Math.PI * 2);
    ctx.fillStyle = planet.sphereColor;
    ctx.fill();
    ctx.strokeStyle = planet.gridColor + '33'; // 20% opacity
    ctx.lineWidth = 12;
    ctx.stroke();

    // 2. Draw rotating grid
    ctx.save();
    ctx.translate(centerX, centerY);
    ctx.rotate(stateRef.current.rotation);
    
    ctx.beginPath();
    for (let i = 0; i < 20; i++) {
        const x = (i / 20) * sphereRadius * 2 - sphereRadius;
        ctx.moveTo(x, -sphereRadius);
        ctx.lineTo(x, sphereRadius);
    }
    ctx.strokeStyle = planet.gridColor + '11';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    for (let i = 0; i < 12; i++) {
      ctx.rotate(Math.PI / 6);
      ctx.beginPath();
      ctx.moveTo(0, -sphereRadius);
      ctx.lineTo(0, -sphereRadius + 15);
      ctx.strokeStyle = planet.gridColor;
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore(); 

    // 3. Draw obstacles 
    stateRef.current.obstacles.forEach((obs) => {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(obs.angle - stateRef.current.rotation);
      
      if (obs.type === 'bush') {
        // Meteorite
        ctx.fillStyle = '#7f8c8d';
        ctx.beginPath();
        ctx.moveTo(-obs.width * 50, -sphereRadius);
        ctx.lineTo(-obs.width * 40, -sphereRadius - obs.height * 0.8);
        ctx.lineTo(0, -sphereRadius - obs.height);
        ctx.lineTo(obs.width * 40, -sphereRadius - obs.height * 0.7);
        ctx.lineTo(obs.width * 50, -sphereRadius);
        ctx.fill();
        // Texture
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fillRect(-10, -sphereRadius - obs.height + 5, 8, 8);
      } else if (obs.type === 'bump') {
        // Plasma Spike
        ctx.fillStyle = planet.accentColor;
        ctx.beginPath();
        ctx.moveTo(-obs.width * 60, -sphereRadius);
        ctx.lineTo(0, -sphereRadius - obs.height - 10);
        ctx.lineTo(obs.width * 60, -sphereRadius);
        ctx.fill();
        // Glow effect
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = planet.accentColor;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();
      } else if (obs.type === 'pit') {
        // Void Rift
        ctx.fillStyle = '#0a0a0f';
        ctx.beginPath();
        ctx.arc(0, -sphereRadius, obs.width * 60, 0, Math.PI, false);
        ctx.fill();
        ctx.strokeStyle = planet.gridColor;
        ctx.lineWidth = 3;
        ctx.stroke();
      } else if (obs.type === 'deco') {
        // Space Satellite or floating tech
        const orbit = Math.sin(stateRef.current.frame * 0.04 + obs.angle) * 15;
        const orbitSelf = stateRef.current.frame * 0.05;
        ctx.save();
        ctx.translate(orbit, -sphereRadius - obs.height - 45);
        ctx.rotate(orbitSelf);
        
        ctx.fillStyle = planet.accentColor;
        ctx.fillRect(-6, -6, 12, 12);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.strokeRect(-6, -6, 12, 12);
        
        // Panels
        ctx.fillStyle = '#2e86de';
        ctx.fillRect(-15, -2, 9, 4);
        ctx.fillRect(6, -2, 9, 4);
        ctx.restore();
      } else if (obs.type === 'wormhole') {
        ctx.save();
        const spin = stateRef.current.frame * 0.1; // Slower spin
        ctx.translate(0, -sphereRadius - 35);
        ctx.rotate(spin);
        const radius = 35 + Math.sin(stateRef.current.frame * 0.1) * 5;
        
        // Layered glow
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.2, planet.accentColor);
        grad.addColorStop(0.5, '#7158e2');
        grad.addColorStop(1, 'transparent');
        
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.ellipse(0, 0, radius, radius * 0.7, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner particles
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        for(let i=0; i<4; i++) {
            const angle = (i * Math.PI / 2) + stateRef.current.frame * 0.05;
            ctx.fillRect(Math.cos(angle) * 15, Math.sin(angle) * 10, 4, 4);
        }
        ctx.restore();
      }
      ctx.restore();
    });
  };

  // Stable Game Loop
  useEffect(() => {
    let lastTime = 0;
    const tick = (time: number) => {
      if (game.status === 'playing') {
        update();
      }
      draw();
      requestRef.current = requestAnimationFrame(tick);
    };

    requestRef.current = requestAnimationFrame(tick);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [game.status, dimensions]);

  const update = () => {
    // Difficulty: Direction switching every 100 points
    if (stateRef.current.score > 0 && stateRef.current.score % 100 === 0 && stateRef.current.switchWarning === 0) {
        stateRef.current.switchWarning = 80; // ~1.3 seconds of warning
        setIsWarning(true);
    }

    if (stateRef.current.switchWarning > 0) {
        stateRef.current.switchWarning--;
        if (stateRef.current.switchWarning === 1) {
            stateRef.current.targetDirection *= -1;
            setIsWarning(false);
        }
    }

    // Smooth direction transition
    if (Math.abs(stateRef.current.direction - stateRef.current.targetDirection) > 0.001) {
        stateRef.current.direction += (stateRef.current.targetDirection - stateRef.current.direction) * 0.04;
    } else {
        stateRef.current.direction = stateRef.current.targetDirection;
    }

    const currentDifficulty = Math.floor(stateRef.current.score / 100);
    const difficultyMultiplier = 1 + currentDifficulty * 0.08;

    stateRef.current.rotation += (stateRef.current.speed * difficultyMultiplier) * stateRef.current.direction;
    stateRef.current.speed += 0.000008 * (1 + currentDifficulty * 0.1);

    // Weight penalty for attached followers
    const weightFactor = 1 + stateRef.current.attachedFollowers.length * 0.2;

    // Player Physics
    if (stateRef.current.playerY > 0 || stateRef.current.playerVelY !== 0) {
      const gravityVal = stateRef.current.currentPlanet.gravity || GRAVITY;
      stateRef.current.playerY += stateRef.current.playerVelY;
      stateRef.current.playerVelY -= gravityVal * (1 + stateRef.current.attachedFollowers.length * 0.1);
      
      if (stateRef.current.playerY < 0) {
        stateRef.current.playerY = 0;
        stateRef.current.playerVelY = 0;
        stateRef.current.isJumping = false;
      }
    }

    // Buffer: Store state for followers
    stateRef.current.playerJumpBuffer.unshift({ 
      y: stateRef.current.playerY, 
      isJumping: stateRef.current.isJumping 
    });
    if (stateRef.current.playerJumpBuffer.length > 100) {
      stateRef.current.playerJumpBuffer.pop();
    }

    // Dynamic spawn rate based on difficulty level (more dense every 100 points)
    const spawnInterval = Math.max(30, 85 - currentDifficulty * 5);
    if (stateRef.current.frame % spawnInterval === 0) {
      spawnObstacle();
    }

    // Obstacle Management & Collision
    const currentRotation = stateRef.current.rotation;
    const renderingDirection = stateRef.current.targetDirection; // Use target direction for filtering to avoid popping during switch

    stateRef.current.obstacles = stateRef.current.obstacles.filter(obs => {
      // Relative angle relative to current rotation
      let diff = obs.angle - currentRotation;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;

      // Obstacles behind are removed
      if (renderingDirection === 1 && diff < -1.8) return false;
      if (renderingDirection === -1 && diff > 1.8) return false;

      if (obs.type === 'deco') return true;

      const followerIds = CHARACTERS.map(c => c.id).filter(id => id !== game.selectedId);
      const peopleInLine = followerIds.filter(id => !stateRef.current.lostFollowers.includes(id) && !stateRef.current.attachedFollowers.includes(id));
      
      const peopleToCheck = [game.selectedId, ...peopleInLine.slice(0, 2)];
      const offsets = [0, -0.15, -0.3];
      
      let obstacleIsUsed = false;

      peopleToCheck.forEach((charId, index) => {
        if (obstacleIsUsed || !charId) return;

        const charOffset = offsets[index] * stateRef.current.direction;
        const charAngle = currentRotation + charOffset;
        
        let charDiff = obs.angle - charAngle;
        while (charDiff > Math.PI) charDiff -= Math.PI * 2;
        while (charDiff < -Math.PI) charDiff += Math.PI * 2;

        const dist = Math.abs(charDiff);
        
        const charWidthRad = 0.08;
        const obsWidthRad = (obs.width * 45) / stateRef.current.sphereRadius;
        const collisionThreshold = charWidthRad + obsWidthRad;

        if (dist < collisionThreshold) {
            const delay = index * 12;
            const charData = index === 0 ? { y: stateRef.current.playerY } : (stateRef.current.playerJumpBuffer[delay] || { y: 0 });
            
            if (obs.type === 'bush' || obs.type === 'bump') {
                if (charData.y < obs.height - 4) {
                    if (index === 0) {
                        handleGameOver();
                    } else {
                        // Jump to head
                        if (!stateRef.current.attachedFollowers.includes(charId as string)) {
                            stateRef.current.attachedFollowers.push(charId as string);
                            obstacleIsUsed = true;
                        }
                    }
                }
            } else if (obs.type === 'pit') {
                if (charData.y < 12) {
                    if (index === 0) {
                        handleGameOver();
                    } else {
                        // Lost to pit
                        stateRef.current.lostFollowers.push(charId as string);
                        obstacleIsUsed = true; 
                    }
                }
            } else if (obs.type === 'wormhole' && index === 0) {
                if (!stateRef.current.isWarping && charData.y < 35) {
                    // Trigger Planet Switch
                    const otherPlanets = PLANETS.filter(p => p.id !== stateRef.current.currentPlanet.id);
                    const newPlanet = otherPlanets[Math.floor(Math.random() * otherPlanets.length)];
                    
                    stateRef.current.isWarping = true;
                    stateRef.current.currentPlanet = newPlanet;
                    stateRef.current.speed = Math.max(newPlanet.baseSpeed, stateRef.current.speed * 0.85);
                    
                    setCurrentPlanet(newPlanet);
                    setTimeout(() => {
                        stateRef.current.isWarping = false;
                    }, 200);
                    
                    obstacleIsUsed = true;
                }
            }
        }
      });

      return !obstacleIsUsed;
    });

    if (stateRef.current.frame % 10 === 0) {
        stateRef.current.score++;
        const currentScore = stateRef.current.score;
        setGame(prev => ({ ...prev, score: currentScore }));
        
        if (currentScore > 0 && currentScore % 100 === 0) {
            const nextLvl = Math.floor(currentScore / 100);
            setDifficultyLevel(nextLvl);
            setDiffUpActive(true);
            setTimeout(() => {
                setDiffUpActive(false);
            }, 1500);
        }
    }

    stateRef.current.frame++;
  };

  const handleGameOver = () => {
    setGame(prev => ({
        ...prev,
        status: 'gameover',
        highScore: Math.max(prev.highScore, prev.score),
    }));
  };

  const draw = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { width, height } = dimensions;
    ctx.clearRect(0, 0, width, height);

    // Sky Background
    const planet = stateRef.current.currentPlanet;
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, planet.skyColors[0]);
    grad.addColorStop(1, planet.skyColors[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Star Background
    ctx.fillStyle = planet.id === 'glacier' ? 'rgba(255,255,255,0.4)' : '#FFF';
    for (let i = 0; i < 60; i++) {
        const x = (Math.sin(i * 123.456) * 0.5 + 0.5) * width;
        const y = (Math.cos(i * 456.789) * 0.5 + 0.5) * height;
        const size = (Math.sin(i + stateRef.current.frame * 0.05) * 0.5 + 0.5) * 2;
        ctx.fillRect(x, y, size, size);
    }

    const { centerX, centerY, sphereRadius } = stateRef.current;
    if (sphereRadius > 0) {
      drawSphere(ctx, centerX, centerY, sphereRadius);
    }

    if (game.status !== 'selecting') {
      const baseR = sphereRadius;
      const followerIds = CHARACTERS.map(c => c.id).filter(id => id !== game.selectedId);
      const peopleInLine = followerIds.filter(id => !stateRef.current.lostFollowers.includes(id) && !stateRef.current.attachedFollowers.includes(id));

      peopleInLine.forEach((id, i) => {
        const char = CHARACTERS.find(c => c.id === id)!;
        const delay = (i+1) * 12;
        const data = (stateRef.current.playerJumpBuffer[delay] || { y: 0, isJumping: false });
        const angularOffset = -(i+1) * 0.15 * stateRef.current.direction; 
        const flip = stateRef.current.direction < 0;

        ctx.save();
        ctx.translate(centerX, centerY);
        ctx.rotate(angularOffset);
        drawPixelArt(ctx, char, 0, -baseR - data.y, 3, flip);
        ctx.restore();
      });

      const playerChar = CHARACTERS.find(c => c.id === game.selectedId)!;
      const flipPlayer = stateRef.current.direction < 0;
      ctx.save();
      ctx.translate(centerX, centerY);
      drawPixelArt(ctx, playerChar, 0, -baseR - stateRef.current.playerY, 3, flipPlayer);
      
      // Render attached stack
      stateRef.current.attachedFollowers.forEach((id, i) => {
          const char = CHARACTERS.find(c => c.id === id)!;
          const stackY = -baseR - stateRef.current.playerY - 26 - (i * 22);
          drawPixelArt(ctx, char, 0, stackY, 2.5, flipPlayer); 
      });
      ctx.restore();
    }
  };

  const handleJump = () => {
    if (game.status === 'playing' && !stateRef.current.isJumping) {
      const weightFactor = 1 + stateRef.current.attachedFollowers.length * 0.25;
      const jumpVal = stateRef.current.currentPlanet.jumpForce;
      stateRef.current.playerVelY = jumpVal / Math.sqrt(weightFactor);
      stateRef.current.isJumping = true;
    } else if (game.status === 'gameover') {
        startGame(game.selectedId!);
    }
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp') {
        handleJump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [game.status, game.selectedId]);

  const startGame = (id: string) => {
    stateRef.current = {
      ...stateRef.current,
      rotation: 0,
      speed: 0.015,
      direction: 1,
      targetDirection: 1,
      switchWarning: 0,
      playerY: 0,
      playerVelY: 0,
      isJumping: false,
      obstacles: [],
      playerJumpBuffer: [],
      frame: 0,
      score: 0,
      attachedFollowers: [],
      lostFollowers: [],
      currentPlanet: PLANETS[0],
      isWarping: false,
    };
    setCurrentPlanet(PLANETS[0]);
    setIsWarning(false);
    setDifficultyLevel(0);
    setDiffUpActive(false);
    setGame({
      ...game,
      status: 'playing',
      selectedId: id,
      score: 0,
    });
  };

  return (
    <div ref={containerRef} className="relative flex flex-col items-center justify-center w-full h-full bg-[#1a1a2e] font-mono overflow-hidden select-none">
      <div 
        className="relative border-[8px] sm:border-[12px] border-[#0f0f1a] shadow-[0_0_50px_rgba(0,0,0,0.5)] overflow-hidden bg-[#1a1a2e] w-full h-full max-w-[500px]"
      >
        {/* Header Overlay */}
        {game.status !== 'selecting' && (
          <div className="absolute top-0 left-0 w-full h-16 sm:h-20 bg-[#0f0f1a]/80 border-b-4 border-[#30336b] flex items-center justify-between px-4 sm:px-8 z-20 backdrop-blur-sm">
            <div className="flex flex-col">
              <span className="text-[#ff9ff3] text-[8px] sm:text-[10px] uppercase tracking-widest font-bold">目前分数</span>
              <span className="text-xl sm:text-2xl font-black text-white lining-nums tabular-nums">
                {game.score.toString().padStart(7, '0')}
              </span>
            </div>
            <div className="text-center hidden xs:block">
              <h1 className="text-sm sm:text-xl font-black italic tracking-tighter text-[#48dbfb] uppercase">{currentPlanet.name}</h1>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-[#1dd1a1] text-[8px] sm:text-[10px] uppercase tracking-widest font-bold">最高纪录</span>
              <span className="text-xl sm:text-2xl font-black text-white">{game.highScore.toString().padStart(7, '0')}</span>
            </div>
          </div>
        )}

        <canvas
          ref={canvasRef}
          width={dimensions.width}
          height={dimensions.height}
          onClick={handleJump}
          className="cursor-pointer block w-full h-full"
        />

        {/* UI Overlay */}
        <AnimatePresence>
          {game.status === 'selecting' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-[#0f0f1a]/90 flex flex-col items-center justify-center p-4 sm:p-8 text-white z-30"
            >
              <div className="text-center mb-8 sm:mb-12">
                <h1 className="text-4xl sm:text-6xl font-black italic mb-2 tracking-tighter text-[#48dbfb] uppercase">星球跑酷</h1>
                <div className="flex gap-2 justify-center">
                  <div className="w-3 h-3 bg-[#ff9f43]"></div>
                  <div className="w-3 h-3 bg-[#ff9ff3]"></div>
                  <div className="w-3 h-3 bg-[#1dd1a1]"></div>
                </div>
              </div>
              
              <div className="flex flex-col xs:flex-row gap-4 sm:gap-8 mb-10 sm:mb-16 items-center">
                {CHARACTERS.map((char) => (
                  <motion.div
                    key={char.id}
                    whileHover={{ scale: 1.05, y: -5 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => startGame(char.id)}
                    className="flex flex-col items-center cursor-pointer group"
                  >
                    <div className="w-24 h-32 sm:w-32 sm:h-48 bg-[#1a1a2e] border-4 border-[#30336b] flex items-center justify-center mb-3 sm:mb-6 transition-all group-hover:border-[#ff9ff3] group-hover:shadow-[0_0_20px_rgba(255,159,243,0.5)] relative overflow-hidden">
                        <div style={{ transform: 'scale(1.8)' }} className="sm:scale-[2.2]">
                             <CharacterSprite char={char} />
                        </div>
                        {/* Decorative corners */}
                        <div className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-[#ff9ff3] opacity-0 group-hover:opacity-100" />
                        <div className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-[#ff9ff3] opacity-0 group-hover:opacity-100" />
                    </div>
                    <span className="font-black text-sm sm:text-xl group-hover:text-[#ff9ff3] transition-colors uppercase tracking-[0.15em]">{char.name}</span>
                  </motion.div>
                ))}
              </div>

              <div className="flex flex-col items-center gap-4">
                <div className="bg-black/40 px-4 py-2 sm:px-6 sm:py-3 rounded-none border-2 border-[#30336b] flex items-center gap-3 sm:gap-4">
                  <span className="text-[#ff9f43] text-[8px] sm:text-xs font-bold uppercase tracking-widest">点击屏幕或空格键进行跳跃</span>
                </div>
              </div>
            </motion.div>
          )}

          {game.status === 'gameover' && (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute inset-0 bg-[#0f0f1a]/95 flex flex-col items-center justify-center p-4 text-white z-40"
            >
              <div className="mb-8 sm:mb-12 text-center">
                <h2 className="text-5xl sm:text-7xl font-black mb-2 text-[#ee5253] uppercase italic tracking-tighter">挑战失败</h2>
                <div className="h-1 w-full bg-[#ee5253] opacity-30"></div>
              </div>
              
              <div className="flex gap-8 sm:gap-16 mb-10 sm:mb-16">
                <div className="text-center group">
                    <p className="text-[#ff9ff3] text-[8px] sm:text-[10px] uppercase tracking-widest mb-1 sm:mb-2 font-bold">最终得分</p>
                    <p className="text-3xl sm:text-5xl font-black italic">{game.score}</p>
                </div>
                <div className="text-center group">
                    <p className="text-[#1dd1a1] text-[8px] sm:text-[10px] uppercase tracking-widest mb-1 sm:mb-2 font-bold">最高纪录</p>
                    <p className="text-3xl sm:text-5xl font-black italic">{game.highScore}</p>
                </div>
              </div>

              <button
                onClick={() => startGame(game.selectedId!)}
                className="group relative px-8 py-3 sm:px-12 sm:py-5 bg-[#ff9ff3] text-black font-black uppercase tracking-[0.2em] transition-all hover:bg-[#48dbfb] hover:scale-105 active:scale-95"
              >
                <div className="flex items-center gap-3 text-sm sm:text-base">
                  <RotateCcw className="w-5 h-5 sm:w-6 h-6" />
                  重新开始
                </div>
                {/* Pixel corners */}
                <div className="absolute -top-2 -left-2 w-4 h-4 border-t-4 border-l-4 border-white" />
                <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-4 border-r-4 border-white" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Direction Switch Warning Overlay */}
        <AnimatePresence>
          {isWarning && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute inset-x-0 bottom-6 flex items-center justify-center pointer-events-none z-50 px-4"
            >
              <div className="bg-[#ee5253] text-white font-bold text-[10px] sm:text-xs px-3 py-1.5 border-2 border-white shadow-[4px_4px_0px_rgba(0,0,0,0.4)] flex items-center gap-1.5">
                <RotateCcw className="w-3.5 h-3.5 animate-spin text-white" />
                <span className="tracking-wide font-black">警告：行星即将逆行换向！</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Difficulty Level Up banner */}
        <AnimatePresence>
          {diffUpActive && (
            <motion.div
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              className="absolute inset-x-0 bottom-16 flex items-center justify-center pointer-events-none z-50 px-4"
            >
              <div className="bg-[#fb7185] text-black font-extrabold text-[10px] sm:text-xs px-3 py-1.5 border-2 border-white shadow-[4px_4px_0px_rgba(0,0,0,0.4)] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-white animate-pulse" />
                <span className="tracking-wide">难度提升：进入 LEVEL {difficultyLevel} (速度加快)</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="mt-4 sm:mt-8 flex flex-col items-center gap-2 px-4 text-center">
        <div className="flex flex-wrap justify-center gap-4 sm:gap-6 uppercase tracking-[0.15em] text-[8px] sm:text-[10px] font-bold">
          <span className="text-[#ff9f43]">Planet: {currentPlanet.id.toUpperCase()}</span>
          <span className="text-[#48dbfb]">Gravity: {currentPlanet.gravity}g</span>
          <span className="text-[#fb7185]">LEVEL: {difficultyLevel}</span>
          <span className="text-[#1dd1a1]">Sync: OK</span>
        </div>
        <div className="h-1 w-48 sm:w-64 bg-[#0f0f1a] relative">
            <motion.div 
                className="absolute inset-y-0 left-0 bg-[#ff9ff3]"
                animate={{ width: ['0%', '100%'] }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            />
        </div>
      </div>
    </div>
  );
};

const CharacterSprite: React.FC<{ char: CharacterConfig }> = ({ char }) => {
    return (
        <div 
            className="grid" 
            style={{ 
                gridTemplateColumns: `repeat(${char.pixels[0].length}, 4px)`,
                gridTemplateRows: `repeat(${char.pixels.length}, 4px)` 
            }}
        >
            {char.pixels.flat().map((pixel, i) => {
                 if (pixel === ' ') return <div key={i} />;
                 let color = COLORS[pixel as keyof typeof COLORS] || pixel;
                 if (pixel === 'H') color = char.hairColor;
                 if (pixel === 'C') color = char.clothingColor;
                 return <div key={i} style={{ backgroundColor: color }} />;
            })}
        </div>
    )
}
