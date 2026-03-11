import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  LayoutDashboard, 
  Play, 
  Settings, 
  BarChart3, 
  Map as MapIcon, 
  Drone, 
  Target, 
  AlertTriangle,
  RefreshCw,
  ChevronRight,
  Info
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts';
import { cn } from './lib/utils';

// --- Types ---
interface Point {
  x: number;
  y: number;
}

interface Environment {
  gridSize: number;
  start: Point;
  target: Point;
  obstacles: Point[];
}

interface Metric {
  episode: number;
  reward: number;
  successRate: number;
  steps: number;
}

// --- Components ---

const Card = ({ children, className, title }: { children: React.ReactNode; className?: string; title?: string }) => (
  <div className={cn("bg-zinc-900/50 border border-zinc-800 rounded-2xl p-6 overflow-hidden", className)}>
    {title && <h3 className="text-zinc-400 text-sm font-medium mb-4 uppercase tracking-wider">{title}</h3>}
    {children}
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className,
  icon: Icon,
  disabled
}: { 
  children: React.ReactNode; 
  onClick?: () => void; 
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  className?: string;
  icon?: any;
  disabled?: boolean;
}) => {
  const variants = {
    primary: "bg-emerald-500 hover:bg-emerald-600 text-white",
    secondary: "bg-zinc-800 hover:bg-zinc-700 text-white",
    outline: "border border-zinc-700 hover:bg-zinc-800 text-zinc-300",
    danger: "bg-red-500/10 border border-red-500/50 text-red-500 hover:bg-red-500/20"
  };

  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-medium transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
    >
      {Icon && <Icon size={18} />}
      {children}
    </button>
  );
};

// --- Main App ---

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'simulation' | 'environment' | 'metrics'>('dashboard');
  const [env, setEnv] = useState<Environment | null>(null);
  const [metrics, setMetrics] = useState<Metric[]>([]);
  const [simulationPath, setSimulationPath] = useState<Point[]>([]);
  const [isSimulating, setIsSimulating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [isTraining, setIsTraining] = useState(false);

  useEffect(() => {
    fetchEnv();
    fetchMetrics();
  }, []);

  const fetchEnv = async () => {
    const res = await fetch('/api/environment');
    const data = await res.json();
    setEnv(data);
  };

  const fetchMetrics = async () => {
    const res = await fetch('/api/metrics');
    const data = await res.json();
    setMetrics(data);
  };

  const startTraining = async () => {
    setIsTraining(true);
    await fetch('/api/train', { method: 'POST' });
    setTimeout(() => {
      setIsTraining(false);
      fetchMetrics();
    }, 3000);
  };

  const runSimulation = async () => {
    setIsSimulating(true);
    setCurrentStep(0);
    const res = await fetch('/api/simulate', { method: 'POST' });
    const data = await res.json();
    setSimulationPath(data.path);
    
    let step = 0;
    const interval = setInterval(() => {
      if (step < data.path.length - 1) {
        step++;
        setCurrentStep(step);
      } else {
        clearInterval(interval);
        setIsSimulating(false);
      }
    }, 200);
  };

  const resetEnv = async () => {
    const defaultEnv = {
      gridSize: 10,
      start: { x: 0, y: 0 },
      target: { x: 9, y: 9 },
      obstacles: [{ x: 2, y: 2 }, { x: 5, y: 5 }, { x: 8, y: 4 }]
    };
    await fetch('/api/environment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(defaultEnv)
    });
    fetchEnv();
  };

  const toggleObstacle = async (x: number, y: number) => {
    if (!env) return;
    const isObstacle = env.obstacles.some(o => o.x === x && o.y === y);
    const isStart = env.start.x === x && env.start.y === y;
    const isTarget = env.target.x === x && env.target.y === y;
    
    if (isStart || isTarget) return;

    const newObstacles = isObstacle 
      ? env.obstacles.filter(o => !(o.x === x && o.y === y))
      : [...env.obstacles, { x, y }];

    const newEnv = { ...env, obstacles: newObstacles };
    setEnv(newEnv);
    await fetch('/api/environment', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newEnv)
    });
  };

  const renderDashboard = () => (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight text-white">Autonomous Drone Navigator</h1>
        <p className="text-zinc-400 max-w-2xl">
          A reinforcement learning platform for training drones to navigate complex grid environments while avoiding obstacles and optimizing paths.
        </p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 md:col-span-2" title="System Overview">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-emerald-500/10 rounded-xl">
              <Drone className="text-emerald-500" size={32} />
            </div>
            <div>
              <h4 className="text-white font-semibold text-lg">RL Model: Q-Learning</h4>
              <p className="text-zinc-400 text-sm mt-1">
                The current agent uses a discrete state-space Q-Learning algorithm with an epsilon-greedy exploration strategy.
              </p>
              <div className="flex gap-4 mt-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">10x10</div>
                  <div className="text-xs text-zinc-500 uppercase">Grid Size</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">500+</div>
                  <div className="text-xs text-zinc-500 uppercase">Episodes</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-white">94%</div>
                  <div className="text-xs text-zinc-500 uppercase">Success Rate</div>
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card title="Quick Actions" className="flex flex-col gap-3">
          <Button onClick={() => setActiveTab('simulation')} icon={Play} className="w-full">Start Simulation</Button>
          <Button onClick={() => setActiveTab('metrics')} variant="secondary" icon={BarChart3} className="w-full">View Metrics</Button>
          <Button onClick={() => setActiveTab('environment')} variant="outline" icon={MapIcon} className="w-full">Edit Environment</Button>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Recent Performance">
          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.slice(-20)}>
                <defs>
                  <linearGradient id="colorReward" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="episode" hide />
                <YAxis hide />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                  itemStyle={{ color: '#10b981' }}
                />
                <Area type="monotone" dataKey="reward" stroke="#10b981" fillOpacity={1} fill="url(#colorReward)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card title="Environment Status">
          <div className="flex flex-col justify-center h-48 space-y-4">
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Obstacles Detected</span>
              <span className="text-white font-mono">{env?.obstacles.length || 0}</span>
            </div>
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Target Distance</span>
              <span className="text-white font-mono">12.4 units</span>
            </div>
            <div className="flex justify-between items-center border-b border-zinc-800 pb-2">
              <span className="text-zinc-400">Battery Level</span>
              <span className="text-emerald-500 font-mono">88%</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  const renderSimulation = () => (
    <div className="space-y-6">
      <div className="flex justify-between items-end">
        <header className="space-y-1">
          <h2 className="text-3xl font-bold text-white">Flight Simulation</h2>
          <p className="text-zinc-400">Visualizing the learned optimal path in the current environment.</p>
        </header>
        <div className="flex gap-3">
          <Button 
            onClick={runSimulation} 
            disabled={isSimulating} 
            icon={isSimulating ? RefreshCw : Play}
            className={isSimulating ? "animate-pulse" : ""}
          >
            {isSimulating ? "Simulating..." : "Run Simulation"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex justify-center items-center p-8 bg-black/40">
          <div 
            className="grid gap-1"
            style={{ 
              gridTemplateColumns: `repeat(${env?.gridSize || 10}, 1fr)`,
              width: 'min(100%, 500px)',
              aspectRatio: '1/1'
            }}
          >
            {Array.from({ length: (env?.gridSize || 10) * (env?.gridSize || 10) }).map((_, i) => {
              const x = i % (env?.gridSize || 10);
              const y = Math.floor(i / (env?.gridSize || 10));
              const isStart = env?.start.x === x && env?.start.y === y;
              const isTarget = env?.target.x === x && env?.target.y === y;
              const isObstacle = env?.obstacles.some(o => o.x === x && o.y === y);
              const isDrone = simulationPath[currentStep]?.x === x && simulationPath[currentStep]?.y === y;
              const isPath = simulationPath.slice(0, currentStep).some(p => p.x === x && p.y === y);

              return (
                <div 
                  key={i}
                  className={cn(
                    "aspect-square rounded-sm transition-all duration-300 flex items-center justify-center relative",
                    "bg-zinc-800/30 border border-zinc-700/20",
                    isObstacle && "bg-red-500/20 border-red-500/40",
                    isStart && "bg-blue-500/20 border-blue-500/40",
                    isTarget && "bg-emerald-500/20 border-emerald-500/40",
                    isPath && "bg-emerald-500/10"
                  )}
                >
                  {isStart && <div className="text-[10px] font-bold text-blue-400">START</div>}
                  {isTarget && <Target className="text-emerald-500" size={16} />}
                  {isObstacle && <AlertTriangle className="text-red-500/50" size={14} />}
                  {isDrone && (
                    <motion.div 
                      layoutId="drone"
                      className="absolute inset-0 flex items-center justify-center z-10"
                    >
                      <div className="bg-white p-1 rounded-full shadow-lg shadow-white/20">
                        <Drone className="text-black" size={16} />
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>

        <div className="space-y-6">
          <Card title="Telemetry Data">
            <div className="space-y-4">
              <div className="flex justify-between">
                <span className="text-zinc-500">Current Step</span>
                <span className="text-white font-mono">{currentStep}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Position</span>
                <span className="text-white font-mono">({simulationPath[currentStep]?.x || 0}, {simulationPath[currentStep]?.y || 0})</span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-500">Status</span>
                <span className={cn(
                  "font-medium",
                  isSimulating ? "text-blue-400" : "text-zinc-400"
                )}>
                  {isSimulating ? "In Flight" : "Grounded"}
                </span>
              </div>
            </div>
          </Card>

          <Card title="Control Panel">
            <div className="space-y-3">
              <Button 
                variant="danger" 
                onClick={resetEnv} 
                icon={RefreshCw} 
                className="w-full"
              >
                Reset Environment
              </Button>
              <div className="p-4 bg-zinc-800/50 rounded-xl border border-zinc-700">
                <div className="flex items-center gap-2 text-zinc-300 text-sm mb-2">
                  <Info size={14} />
                  <span>Simulation Info</span>
                </div>
                <p className="text-xs text-zinc-500 leading-relaxed">
                  The drone uses the pre-trained Q-table to determine the next best action at each step.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderEnvironment = () => (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-3xl font-bold text-white">Environment Editor</h2>
        <p className="text-zinc-400">Customize the grid, place obstacles, and define mission parameters.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 flex flex-col items-center p-8">
          <div className="mb-6 flex gap-6 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-blue-500 rounded-sm"></div>
              <span className="text-zinc-400">Start</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-emerald-500 rounded-sm"></div>
              <span className="text-zinc-400">Target</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-red-500 rounded-sm"></div>
              <span className="text-zinc-400">Obstacle</span>
            </div>
          </div>
          <div 
            className="grid gap-1"
            style={{ 
              gridTemplateColumns: `repeat(${env?.gridSize || 10}, 1fr)`,
              width: 'min(100%, 500px)',
              aspectRatio: '1/1'
            }}
          >
            {Array.from({ length: (env?.gridSize || 10) * (env?.gridSize || 10) }).map((_, i) => {
              const x = i % (env?.gridSize || 10);
              const y = Math.floor(i / (env?.gridSize || 10));
              const isStart = env?.start.x === x && env?.start.y === y;
              const isTarget = env?.target.x === x && env?.target.y === y;
              const isObstacle = env?.obstacles.some(o => o.x === x && o.y === y);

              return (
                <button 
                  key={i}
                  onClick={() => toggleObstacle(x, y)}
                  className={cn(
                    "aspect-square rounded-sm transition-all hover:scale-105 active:scale-90",
                    "bg-zinc-800/30 border border-zinc-700/20",
                    isObstacle && "bg-red-500/40 border-red-500",
                    isStart && "bg-blue-500/40 border-blue-500",
                    isTarget && "bg-emerald-500/40 border-emerald-500",
                    !isObstacle && !isStart && !isTarget && "hover:bg-zinc-700/50"
                  )}
                />
              );
            })}
          </div>
          <p className="mt-6 text-zinc-500 text-sm italic">Click on a cell to add or remove an obstacle.</p>
        </Card>

        <div className="space-y-6">
          <Card title="Grid Configuration">
            <div className="space-y-4">
              <div>
                <label className="text-xs text-zinc-500 uppercase font-bold mb-2 block">Grid Size</label>
                <select className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-white outline-none focus:border-emerald-500">
                  <option>10 x 10</option>
                  <option>15 x 15</option>
                  <option>20 x 20</option>
                </select>
              </div>
              <Button onClick={startTraining} disabled={isTraining} className="w-full" icon={RefreshCw}>
                {isTraining ? "Training..." : "Retrain Agent"}
              </Button>
            </div>
          </Card>

          <Card title="Obstacle Density">
            <div className="space-y-4">
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-red-500 transition-all duration-500" 
                  style={{ width: `${((env?.obstacles.length || 0) / 100) * 100}%` }}
                ></div>
              </div>
              <div className="flex justify-between text-xs text-zinc-500">
                <span>Low</span>
                <span>{env?.obstacles.length} Obstacles</span>
                <span>High</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );

  const renderMetrics = () => (
    <div className="space-y-6">
      <header className="space-y-1">
        <h2 className="text-3xl font-bold text-white">Training Metrics</h2>
        <p className="text-zinc-400">Analyzing the performance and learning progress of the RL agent.</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Card title="Reward vs Episodes">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="episode" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="reward" stroke="#10b981" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Success Rate (%)">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="episode" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                />
                <Area type="monotone" dataKey="successRate" stroke="#3b82f6" fill="#3b82f633" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Steps per Episode">
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="episode" stroke="#71717a" fontSize={12} />
                <YAxis stroke="#71717a" fontSize={12} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', border: '1px solid #3f3f46', borderRadius: '8px' }}
                />
                <Line type="monotone" dataKey="steps" stroke="#f59e0b" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card title="Learning Summary">
          <div className="space-y-4 pt-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-500 font-bold">98</div>
              <div>
                <div className="text-white font-medium">Convergence Score</div>
                <div className="text-zinc-500 text-sm">The model has stabilized after 85 episodes.</div>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center text-blue-500 font-bold">12</div>
              <div>
                <div className="text-white font-medium">Avg. Path Length</div>
                <div className="text-zinc-500 text-sm">Optimal path is 12% more efficient than baseline.</div>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-zinc-100 font-sans selection:bg-emerald-500/30">
      {/* Sidebar Navigation */}
      <nav className="fixed left-0 top-0 bottom-0 w-20 md:w-64 bg-zinc-950 border-r border-zinc-800 z-50 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-500 rounded-xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Drone className="text-white" size={24} />
          </div>
          <span className="hidden md:block font-bold text-lg tracking-tight">AD Navigator</span>
        </div>

        <div className="flex-1 px-3 py-6 space-y-2">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
            { id: 'simulation', label: 'Simulation', icon: Play },
            { id: 'environment', label: 'Environment', icon: MapIcon },
            { id: 'metrics', label: 'Metrics', icon: BarChart3 },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id as any)}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all group",
                activeTab === item.id 
                  ? "bg-emerald-500/10 text-emerald-500" 
                  : "text-zinc-500 hover:bg-zinc-900 hover:text-zinc-300"
              )}
            >
              <item.icon size={20} className={cn(activeTab === item.id ? "text-emerald-500" : "group-hover:text-zinc-300")} />
              <span className="hidden md:block font-medium">{item.label}</span>
              {activeTab === item.id && <div className="hidden md:block ml-auto w-1.5 h-1.5 rounded-full bg-emerald-500"></div>}
            </button>
          ))}
        </div>

        <div className="p-4 border-t border-zinc-800">
          <div className="hidden md:flex items-center gap-3 p-3 bg-zinc-900/50 rounded-xl border border-zinc-800">
            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center overflow-hidden">
              <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Felix" alt="User" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-bold text-white truncate">Senior AI Dev</div>
              <div className="text-[10px] text-zinc-500 truncate">Online</div>
            </div>
            <Settings size={14} className="text-zinc-500 cursor-pointer hover:text-white" />
          </div>
          <div className="md:hidden flex justify-center">
             <Settings size={20} className="text-zinc-500" />
          </div>
        </div>
      </nav>

      {/* Main Content Area */}
      <main className="pl-20 md:pl-64 min-h-screen">
        <div className="max-w-6xl mx-auto p-6 md:p-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === 'dashboard' && renderDashboard()}
              {activeTab === 'simulation' && renderSimulation()}
              {activeTab === 'environment' && renderEnvironment()}
              {activeTab === 'metrics' && renderMetrics()}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Training Overlay */}
      <AnimatePresence>
        {isTraining && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6"
          >
            <div className="bg-zinc-900 border border-zinc-800 p-8 rounded-3xl max-w-md w-full text-center space-y-6 shadow-2xl">
              <div className="relative w-20 h-20 mx-auto">
                <div className="absolute inset-0 border-4 border-emerald-500/20 rounded-full"></div>
                <div className="absolute inset-0 border-4 border-emerald-500 rounded-full border-t-transparent animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Drone className="text-emerald-500" size={32} />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold text-white">Training Agent...</h3>
                <p className="text-zinc-400">The drone is currently exploring the environment and updating its Q-table. This may take a few seconds.</p>
              </div>
              <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 3 }}
                  className="h-full bg-emerald-500"
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
