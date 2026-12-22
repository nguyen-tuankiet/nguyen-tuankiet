// Name, role and skills shown in every 3D scene. Edit here, then run: npm run render
export const NAME = "Nguyen Tuan Kiet", ROLE = "Software Engineer";

// Departures board: each row flips through its skills forever (12 letters max per skill)
export const BOARD = [
  ["A", "AI", "Agents, prompts, offline models", ["CLAUDE CODE", "AI AGENTS", "WHISPER", "PROMPTING", "OCR"]],
  ["B", "Backend", "APIs, data and messaging", ["SPRING BOOT", "NODE.JS", "POSTGRESQL", "KAFKA", "DJANGO"]],
  ["C", "Frontend", "Interfaces that feel quick", ["REACT", "TYPESCRIPT", "TAILWIND", "ANT DESIGN", "VITE"]],
  ["D", "DevOps", "Build it, ship it, keep it up", ["DOCKER", "CI/CD", "GH ACTIONS", "VERCEL", "RENDER"]],
];

// Baggage claim: [icon, label, colour]. Icon is a simple-icons slug or a key of OWN_ICONS.
export const BAGS = [
  [{ title: "Backend", x: 24, w: 516, cols: 4, shell: "#22665F", rib: "#1A524C", items: [
      ["openjdk", "Java", "#D9482B"], ["springboot", "Spring Boot", "#4F9A2C"], ["nodedotjs", "Node.js", "#3F8438"], ["express", "Express", "#1B1D21"],
      ["python", "Python", "#2F6C9E"], ["django", "Django", "#0F5A3C"], ["postgresql", "PostgreSQL", "#33628F"], ["mysql", "MySQL", "#2F6E8E"],
      ["mongodb", "MongoDB", "#2E8B45"], ["redis", "Redis", "#D3341F"], ["apachekafka", "Kafka", "#1B1D21"], ["hono", "Hono", "#E0561B"]] },
   { title: "AI", x: 564, w: 312, cols: 2, shell: "#3A3E47", rib: "#30333B", items: [
      ["claude", "Claude Code", "#C15F3C"], ["agents", "AI agents", "#1B1D21"], ["openai", "Whisper", "#0F7F68"],
      ["prompt", "Prompting", "#2F6FBD"], ["ocr", "OCR", "#B83A5E"], ["route", "LLM routing", "#4F7A1E"]] }],
  [{ title: "DevOps", x: 24, w: 380, cols: 3, shell: "#2B4C7E", rib: "#233F69", items: [
      ["docker", "Docker", "#1D7FD1"], ["githubactions", "Actions", "#1F6FE0"], ["git", "Git", "#E24E2B"],
      ["vercel", "Vercel", "#1B1D21"], ["render", "Render", "#1B1D21"], ["apachemaven", "Maven", "#B4304A"]] },
   { title: "Frontend", x: 428, w: 448, cols: 4, shell: "#C9502F", rib: "#AE4225", items: [
      ["react", "React", "#0B7EA3"], ["typescript", "TypeScript", "#2F6FBD"], ["javascript", "JavaScript", "#1B1D21"], ["tailwindcss", "Tailwind", "#0793AE"],
      ["antdesign", "Ant Design", "#1668DC"], ["vite", "Vite", "#7A4BE0"], ["html5", "HTML", "#C23F1C"], ["css3", "CSS", "#1B66B5"]] }],
];
export const OWN_ICONS = { // 24 x 24
  agents: "M11 1h2v3h5a3 3 0 0 1 3 3v9a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h5zM8 9a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7 21h10v2H7z",
  prompt: "M4 3h16a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H4a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3zm1.500 5.500L9 12l-3.500 3.500L7 17l5-5-5-5zM12 15v2h7v-2z",
  ocr: "M1 1h7v3H4v4H1zM16 1h7v7h-3V4h-4zM1 16h3v4h4v3H1zM20 16h3v7h-7v-3h4zM6 7h12v3.500h-4.200V18h-3.600v-7.500H6z",
  route: "M5 9a3 3 0 1 1 2.830 4H7.800A3 3 0 1 1 5 9zM19 1a3.500 3.500 0 1 1-3.300 4.700L8.500 10.200 7.400 8.400l7.900-4.700A3.500 3.500 0 0 1 19 1zM19 16a3.500 3.500 0 1 1-3.500 3.500L7.400 15.600l1.100-1.800 7.500 4A3.500 3.500 0 0 1 19 16z",
};

