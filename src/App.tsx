/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, RotateCcw, Play, Timer, Info, X, ChevronRight } from 'lucide-react';
import { GameMode, Block, GRID_ROWS, GRID_COLS, INITIAL_ROWS, MAX_VALUE, TIME_LIMIT } from './types';
import { COLORS, TARGET_RANGE } from './constants';

const generateId = () => Math.random().toString(36).substr(2, 9);

const createRow = (rowIndex: number): Block[] => {
  return Array.from({ length: GRID_COLS }, (_, colIndex) => ({
    id: generateId(),
    value: Math.floor(Math.random() * MAX_VALUE) + 1,
    row: rowIndex,
    col: colIndex,
    isNew: true,
  }));
};

export default function App() {
  const [mode, setMode] = useState<GameMode | null>(null);
  const [user, setUser] = useState<{ name: string } | null>(null);
  const [loginInput, setLoginInput] = useState('');
  const [grid, setGrid] = useState<Block[][]>([]);
  const [target, setTarget] = useState(0);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('sumstack_highscore');
    return saved ? parseInt(saved) : 0;
  });
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [timeLeft, setTimeLeft] = useState(TIME_LIMIT);
  const [showTutorial, setShowTutorial] = useState(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (loginInput.trim()) {
      setUser({ name: loginInput.trim() });
    }
  };

  const handleGuestLogin = () => {
    setUser({ name: '访客' });
  };

  const generateTarget = useCallback(() => {
    const min = TARGET_RANGE[0];
    const max = TARGET_RANGE[1];
    setTarget(Math.floor(Math.random() * (max - min + 1)) + min);
  }, []);

  const initGame = useCallback((selectedMode: GameMode) => {
    const initialGrid: Block[][] = [];
    // Fill from bottom up
    for (let r = 0; r < INITIAL_ROWS; r++) {
      initialGrid.unshift(createRow(GRID_ROWS - 1 - r));
    }
    // Pad top with empty rows
    while (initialGrid.length < GRID_ROWS) {
      initialGrid.unshift([]);
    }
    
    setGrid(initialGrid);
    setMode(selectedMode);
    setScore(0);
    setGameOver(false);
    setSelectedIds([]);
    setTimeLeft(TIME_LIMIT);
    generateTarget();
  }, [generateTarget]);

  const addNewRow = useCallback(() => {
    setGrid(prev => {
      // Check if top row is occupied
      if (prev[0].length > 0) {
        setGameOver(true);
        return prev;
      }

      const newGrid = [...prev];
      // Shift everything up
      newGrid.shift();
      newGrid.push(createRow(GRID_ROWS - 1));
      
      // Update row indices for existing blocks
      return newGrid.map((row, r) => row.map(b => ({ ...b, row: r, isNew: false })));
    });
    setTimeLeft(TIME_LIMIT);
  }, []);

  // Timer logic for Time Mode
  useEffect(() => {
    if (mode === 'time' && !gameOver) {
      timerRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            addNewRow();
            return TIME_LIMIT;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [mode, gameOver, addNewRow]);

  const handleBlockClick = (block: Block) => {
    if (gameOver) return;

    setSelectedIds(prev => {
      if (prev.includes(block.id)) {
        return prev.filter(id => id !== block.id);
      }
      return [...prev, block.id];
    });
  };

  // Check sum
  useEffect(() => {
    const selectedBlocks = grid.flat().filter(b => selectedIds.includes(b.id));
    const currentSum = selectedBlocks.reduce((acc, b) => acc + b.value, 0);

    if (currentSum === target) {
      // Success!
      setScore(prev => prev + selectedIds.length * 10);
      
      setGrid(prev => {
        const newGrid = prev.map(row => row.filter(b => !selectedIds.includes(b.id)));
        
        // Apply gravity: blocks fall down within their columns
        const columns: Block[][] = Array.from({ length: GRID_COLS }, () => []);
        newGrid.flat().forEach(b => {
          columns[b.col].push(b);
        });

        const finalGrid: Block[][] = Array.from({ length: GRID_ROWS }, () => []);
        columns.forEach((colBlocks, colIndex) => {
          // Sort blocks by their current row to maintain relative order
          colBlocks.sort((a, b) => a.row - b.row);
          colBlocks.forEach((b, i) => {
            const newRow = GRID_ROWS - colBlocks.length + i;
            finalGrid[newRow].push({ ...b, row: newRow });
          });
        });

        return finalGrid;
      });

      setSelectedIds([]);
      generateTarget();
      
      if (mode === 'classic') {
        addNewRow();
      } else if (mode === 'time') {
        setTimeLeft(TIME_LIMIT);
      }
    } else if (currentSum > target) {
      // Failed - clear selection
      setSelectedIds([]);
    }
  }, [selectedIds, target, grid, generateTarget, mode, addNewRow]);

  // High score
  useEffect(() => {
    if (score > highScore) {
      setHighScore(score);
      localStorage.setItem('sumstack_highscore', score.toString());
    }
  }, [score, highScore]);

  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex flex-col items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl p-10 border border-black/5 relative overflow-hidden"
        >
          {/* Decorative elements */}
          <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-50 rounded-full blur-3xl opacity-50" />
          <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-blue-50 rounded-full blur-3xl opacity-50" />

          <div className="relative z-10">
            <div className="flex justify-center mb-8">
              <motion.div 
                animate={{ rotate: [0, 10, -10, 0] }}
                transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                className="w-24 h-24 bg-emerald-500 rounded-3xl flex items-center justify-center shadow-xl shadow-emerald-200"
              >
                <Trophy className="text-white w-12 h-12" />
              </motion.div>
            </div>
            
            <h1 className="text-4xl font-black text-center text-zinc-900 mb-2 tracking-tight">数字求和消除</h1>
            <p className="text-zinc-500 text-center mb-10">开启你的数学冒险之旅</p>
            
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-xs font-bold uppercase tracking-widest text-zinc-400 mb-2 ml-1">玩家昵称</label>
                <input 
                  type="text" 
                  value={loginInput}
                  onChange={(e) => setLoginInput(e.target.value)}
                  placeholder="输入你的名字..."
                  className="w-full px-6 py-4 bg-zinc-50 border-2 border-transparent focus:border-emerald-500 focus:bg-white rounded-2xl outline-none transition-all text-zinc-900 font-medium"
                />
              </div>

              <button 
                type="submit"
                disabled={!loginInput.trim()}
                className="w-full py-4 bg-zinc-900 text-white rounded-2xl font-bold text-lg hover:bg-zinc-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-lg shadow-zinc-200 flex items-center justify-center gap-2"
              >
                开始游戏
                <ChevronRight className="w-5 h-5" />
              </button>

              <div className="relative flex items-center py-2">
                <div className="flex-grow border-t border-zinc-100"></div>
                <span className="flex-shrink mx-4 text-zinc-300 text-xs font-bold uppercase tracking-widest">或者</span>
                <div className="flex-grow border-t border-zinc-100"></div>
              </div>

              <button 
                type="button"
                onClick={handleGuestLogin}
                className="w-full py-4 bg-white border-2 border-zinc-100 text-zinc-500 rounded-2xl font-bold hover:bg-zinc-50 hover:border-zinc-200 transition-all"
              >
                以访客身份继续
              </button>
            </form>
          </div>
        </motion.div>
        
        <p className="mt-8 text-zinc-400 text-xs font-medium tracking-widest uppercase">© 2024 SumStack Puzzle</p>
      </div>
    );
  }

  if (!mode) {
    return (
      <div className="min-h-screen bg-[#F5F5F4] flex flex-col items-center justify-center p-6 font-sans">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-md w-full bg-white rounded-3xl shadow-xl p-8 border border-black/5"
        >
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <Trophy className="text-emerald-600 w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold text-zinc-400 uppercase tracking-widest">欢迎回来</div>
                <div className="text-lg font-bold text-zinc-900">{user.name}</div>
              </div>
            </div>
            <button 
              onClick={() => setUser(null)}
              className="text-xs font-bold text-zinc-400 hover:text-rose-500 transition-colors uppercase tracking-widest"
            >
              退出
            </button>
          </div>
          
          <h1 className="text-4xl font-bold text-center text-zinc-900 mb-2 tracking-tight">数字求和消除</h1>
          <p className="text-zinc-500 text-center mb-8">掌握心算的艺术</p>
          
          <div className="space-y-4">
            <button 
              onClick={() => initGame('classic')}
              className="w-full group relative flex items-center justify-between p-4 bg-zinc-900 text-white rounded-2xl hover:bg-zinc-800 transition-all overflow-hidden"
            >
              <div className="flex flex-col items-start">
                <span className="font-semibold text-lg">经典模式</span>
                <span className="text-zinc-400 text-sm">每次成功匹配后新增一行</span>
              </div>
              <ChevronRight className="w-6 h-6 group-hover:translate-x-1 transition-transform" />
            </button>

            <button 
              onClick={() => initGame('time')}
              className="w-full group relative flex items-center justify-between p-4 bg-white border-2 border-zinc-900 text-zinc-900 rounded-2xl hover:bg-zinc-50 transition-all"
            >
              <div className="flex flex-col items-start">
                <span className="font-semibold text-lg">计时模式</span>
                <span className="text-zinc-400 text-sm">在时间耗尽前生存下去</span>
              </div>
              <Timer className="w-6 h-6 group-hover:rotate-12 transition-transform" />
            </button>
          </div>

          <div className="mt-8 pt-8 border-t border-zinc-100 flex justify-between items-center">
            <div className="flex items-center gap-2 text-zinc-500">
              <Trophy className="w-4 h-4" />
              <span className="text-sm font-medium">最高分: {highScore}</span>
            </div>
            <button 
              onClick={() => setShowTutorial(true)}
              className="text-zinc-400 hover:text-zinc-600 transition-colors"
            >
              <Info className="w-6 h-6" />
            </button>
          </div>
        </motion.div>

        {showTutorial && (
          <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center p-6 z-50">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="bg-white rounded-3xl p-8 max-w-sm w-full relative"
            >
              <button 
                onClick={() => setShowTutorial(false)}
                className="absolute top-4 right-4 text-zinc-400 hover:text-zinc-600"
              >
                <X className="w-6 h-6" />
              </button>
              <h2 className="text-2xl font-bold mb-4">游戏玩法</h2>
              <ul className="space-y-4 text-zinc-600">
                <li className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-sm font-bold">1</div>
                  <p>点击方块选择它们，它们的数值会相加。</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-sm font-bold">2</div>
                  <p>使总和正好等于<strong>目标数字</strong>来消除方块。</p>
                </li>
                <li className="flex gap-3">
                  <div className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center flex-shrink-0 text-sm font-bold">3</div>
                  <p>不要让方块堆叠到屏幕顶部！</p>
                </li>
              </ul>
              <button 
                onClick={() => setShowTutorial(false)}
                className="w-full mt-8 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors"
              >
                明白了！
              </button>
            </motion.div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F5F4] flex flex-col items-center p-4 md:p-8 font-sans overflow-hidden">
      {/* Header */}
      <div className="w-full max-w-md flex justify-between items-center mb-6">
        <div className="flex flex-col">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">目标数字</span>
          <div className="text-4xl font-black text-zinc-900 tabular-nums">{target}</div>
        </div>
        
        <div className="flex flex-col items-center">
          <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">得分</span>
          <div className="text-2xl font-bold text-emerald-600 tabular-nums">{score}</div>
        </div>

        <div className="flex gap-2">
          <button 
            onClick={() => setMode(null)}
            className="p-2 bg-white rounded-xl shadow-sm border border-black/5 hover:bg-zinc-50 transition-colors"
          >
            <RotateCcw className="w-5 h-5 text-zinc-600" />
          </button>
        </div>
      </div>

      {/* Game Board Container */}
      <div className="relative w-full max-w-md aspect-[6/10] bg-white rounded-[2rem] shadow-2xl border-4 border-white overflow-hidden">
        {/* Grid Background */}
        <div className="absolute inset-0 grid grid-cols-6 grid-rows-10 opacity-[0.03] pointer-events-none">
          {Array.from({ length: 60 }).map((_, i) => (
            <div key={i} className="border border-black" />
          ))}
        </div>

        {/* Blocks */}
        <div className="absolute inset-0 grid grid-cols-6 grid-rows-10 p-1 gap-1">
          <AnimatePresence mode="popLayout">
            {grid.flat().map((block) => (
              <motion.button
                key={block.id}
                layoutId={block.id}
                initial={block.isNew ? { scale: 0, opacity: 0 } : false}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 25 }}
                onClick={() => handleBlockClick(block)}
                style={{
                  gridColumn: block.col + 1,
                  gridRow: block.row + 1,
                }}
                className={`
                  w-full h-full rounded-lg md:rounded-xl border-b-4 flex items-center justify-center text-xl md:text-2xl font-black transition-all
                  ${selectedIds.includes(block.id) 
                    ? 'bg-zinc-900 text-white border-zinc-700 -translate-y-1 shadow-lg' 
                    : `${COLORS[block.value as keyof typeof COLORS]} hover:-translate-y-0.5 shadow-sm`
                  }
                `}
              >
                {block.value}
              </motion.button>
            ))}
          </AnimatePresence>
        </div>

        {/* Time Progress Bar */}
        {mode === 'time' && (
          <div className="absolute top-0 left-0 w-full h-1 bg-zinc-100">
            <motion.div 
              className="h-full bg-rose-500"
              initial={{ width: '100%' }}
              animate={{ width: `${(timeLeft / TIME_LIMIT) * 100}%` }}
              transition={{ duration: 1, ease: 'linear' }}
            />
          </div>
        )}

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute inset-0 bg-zinc-900/90 backdrop-blur-md flex flex-col items-center justify-center p-8 z-40"
            >
              <motion.div
                initial={{ scale: 0.9, y: 20 }}
                animate={{ scale: 1, y: 0 }}
                className="text-center"
              >
                <h2 className="text-4xl font-black text-white mb-2">游戏结束</h2>
                <p className="text-zinc-400 mb-8">方块堆叠到了顶部！</p>
                
                <div className="bg-white/10 rounded-2xl p-6 mb-8">
                  <div className="text-zinc-400 text-sm uppercase tracking-widest font-bold mb-1">最终得分</div>
                  <div className="text-5xl font-black text-white">{score}</div>
                </div>

                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => initGame(mode)}
                    className="w-full py-4 bg-emerald-500 text-white rounded-2xl font-bold text-lg hover:bg-emerald-600 transition-colors flex items-center justify-center gap-2"
                  >
                    <Play className="w-5 h-5 fill-current" />
                    再试一次
                  </button>
                  <button 
                    onClick={() => setMode(null)}
                    className="w-full py-4 bg-white/10 text-white rounded-2xl font-bold hover:bg-white/20 transition-colors"
                  >
                    返回主菜单
                  </button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Footer Info */}
      <div className="mt-6 text-zinc-400 text-sm font-medium flex items-center gap-4">
        <div className="flex items-center gap-1">
          <div className="w-3 h-3 rounded-full bg-emerald-500" />
          <span>{mode === 'classic' ? '经典' : '计时'}模式</span>
        </div>
        {mode === 'time' && (
          <div className="flex items-center gap-1">
            <Timer className="w-4 h-4" />
            <span className="tabular-nums">{timeLeft}秒</span>
          </div>
        )}
      </div>
    </div>
  );
}
