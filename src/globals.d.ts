/* Three.js is loaded from a script tag, so it is declared here rather than imported */
declare const THREE: typeof import('three');
interface Window { claude?: any; webkitAudioContext?: typeof AudioContext; __f?: FrameRequestCallback; go?: (n: number, dt: number) => void }
declare const webkitAudioContext: typeof AudioContext;
/* meshes written by tools/gen_models.py */
declare const MESH: Record<string, { s: number; v: string; i: string }>;
