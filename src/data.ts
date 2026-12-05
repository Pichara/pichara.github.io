import diagramStudio from "./assets/project-diagram-studio.svg";
import vidaViva from "./assets/project-vida-viva.svg";
import autoHighlights from "./assets/project-autohighlights.svg";
import lanMessaging from "./assets/project-lan.svg";
import lockText from "./assets/project-locktext.svg";
import conhacks from "./assets/project-conhacks.svg";
import librarySystem from "./assets/project-library.svg";

export const profile = {
  name: "Rodrigo Pichara Gomes",
  shortName: "Rodrigo \"Pichara\" Gomes",
  role: "Software Engineer | Backend, Python, AI, Cybersecurity",
  location: "Waterloo, Ontario, Canada",
  email: "rodrigopichara7@gmail.com",
  github: "https://github.com/Pichara",
  linkedin: "https://www.linkedin.com/in/rodrigo-pichara-a6202a27b/",
  tagline:
    "Software engineer focused on secure backend systems, Python tooling, and AI-driven products.",
  summaryShort:
    "I'm a Software Engineering Technology student at Conestoga College, graduating in 2028. I also work on production software as an IS Programmer / Full-Stack Developer at Delta Elevator in Kitchener.",
  summaryLong:
    "I've been building software since my early teens. Today I combine Software Engineering Technology studies at Conestoga College with hands-on application development at Delta Elevator. My interests span C#, Python, full-stack engineering, security research, AI, and projects that make everyday work easier."
};

export const skills = {
  languages: ["Python", "C", "C#", "SQL", "HTML/CSS"],
  frameworks: [
    ".NET Core",
    "Django",
    "NumPy",
    "Pandas",
    "PyTorch",
    "Kivy",
    "SQLAlchemy"
  ],
  tools: [
    "Docker",
    "Kubernetes",
    "AWS",
    "Git",
    "CI/CD pipelines",
    "SQL Server",
    "MongoDB",
    "Firebase",
    "Linux"
  ],
  interests: [
    "Backend development",
    "Python development",
    "Cybersecurity",
    "Artificial intelligence",
    "Ethical hacking"
  ]
};

export const timeline = [
  {
    title: "IS Programmer · Full-Stack Developer (Co-op)",
    org: "Delta Elevator Co Ltd",
    location: "Kitchener, Ontario",
    period: "May 2026 – Present",
    description:
      "Develop and maintain internal business applications with C# and WPF, collaborating with users to turn operational needs into working software and supporting backend, source-control, and AI-related improvements.",
    type: "work"
  },
  {
    title: "Executive Team Lead",
    org: "Google Developer Group",
    location: "Waterloo, ON",
    period: "Oct 2025 – Present",
    description:
      "Create and coordinate workshops and hackathons focused on Google technologies, including capture-the-flag competitions on offensive cybersecurity. Co-organized a DevFest event with 100+ attendees.",
    type: "leadership"
  },
  {
    title: "Python Developer",
    org: "Vida Viva",
    location: "Brazil",
    period: "Jan 2023 – Jun 2023",
    description:
      "Built a patient and materials registration system using Python. Replaced paper-based workflows, improved data reliability, and delivered an app that supports 400+ users.",
    type: "work"
  },
  {
    title: "Software Engineering Technology",
    org: "Conestoga College",
    location: "Ontario, Canada",
    period: "Sep 2024 – Apr 2028",
    description:
      "Three-year Ontario College Advanced Diploma focused on web development, databases, and cybersecurity. Coursework includes application security, SQL, operating systems, OOP, and C. Expected graduation April 2028. GPA 3.6+.",
    type: "education"
  },
  {
    title: "PentesterLab Recon Badge",
    org: "PentesterLab",
    location: "Credential ID PTLR2906",
    period: "2025",
    description:
      "Earned the Recon badge for completing offensive security exercises.",
    type: "certification"
  },
  {
    title: "ConHacks 2025 – 2nd Place",
    org: "ConHacks",
    location: "Waterloo, ON",
    period: "2025",
    description:
      "Placed 2nd for an AI lab report analyzer that combines OCR, OpenAI API analysis, and YouTube recommendations.",
    type: "award"
  }
];

export type Project = {
  name: string;
  description: string;
  stack: string[];
  link: string;
  image: string;
  /** True when `link` is an internal app route (same tab, no target _blank). */
  internal?: boolean;
};

export type Tool = {
  name: string;
  description: string;
  stack: string[];
  link: string;
  /** True when `link` is an internal app route (same tab, no target _blank). */
  internal?: boolean;
  /** Shown as a badge when present. */
  status?: "Live";
  /** Overrides the default card action, Open {name}. */
  actionLabel?: string;
};

/**
 * Live apps that run entirely in the browser. Adding a tool here adds a card
 * to the Tools section — no other change needed.
 */
export const tools: Tool[] = [
  {
    name: "Pichara Diagram Studio",
    description:
      "Browser-based diagram editor in the Lucidchart / draw.io style. Flowcharts, architecture and UML diagrams that run 100% in the browser — no backend, no account.",
    stack: ["React", "TypeScript", "React Flow"],
    link: "/diagram",
    internal: true,
    actionLabel: "Open Studio",
    status: "Live"
  },
  {
    name: "JWT Inspector",
    description:
      "Decode JWT headers and claims, check expiry, and verify HS256 signatures in your browser.",
    stack: ["JWT", "Web Crypto"],
    link: "/tools/jwt",
    internal: true,
    status: "Live"
  }
];

export const projects: Project[] = [
  {
    name: "Pichara Diagram Studio",
    description:
      "Browser-based diagram editor in the Lucidchart / draw.io style. Flowcharts, architecture and UML diagrams that run 100% in the browser — no backend, no account.",
    stack: ["React", "TypeScript", "React Flow"],
    link: "/diagram",
    image: diagramStudio,
    internal: true
  },
  {
    name: "Sistema VidaViva",
    description:
      "Desktop platform for patient, supplementation, and materials registration. Built for offline resilience and fast daily operations.",
    stack: ["Python", "Kivy", "Local storage"],
    link: "https://github.com/Pichara/Sistema-VidaViva",
    image: vidaViva
  },
  {
    name: "AutoHighlights",
    description:
      "Automated Twitch highlights pipeline that detects hype spikes, records clips, and streamlines review and upload.",
    stack: ["Python", "Playwright", "Selenium", "MoviePy"],
    link: "https://github.com/Pichara/AutoHighlights",
    image: autoHighlights
  },
  {
    name: "OOP-Project (LAN Messaging)",
    description:
      "LAN-based messaging system demonstrating TCP/IP communication with a WPF desktop UI.",
    stack: ["C#", "WPF", "TCP/IP"],
    link: "https://github.com/Pichara/OOP-Project",
    image: lanMessaging
  },
  {
    name: "LockText",
    description:
      "Caesar cipher utility with encrypt, decrypt, and brute-force capabilities in a Kivy UI.",
    stack: ["Python", "Kivy"],
    link: "https://github.com/Pichara/LockText",
    image: lockText
  },
  {
    name: "Library System",
    description:
      "Data structures project implementing a library management system with linked lists, hash tables, and BSTs.",
    stack: ["C", "Data Structures"],
    link: "https://github.com/Pichara",
    image: librarySystem
  },
  {
    name: "ConHacks 2025 – AI Lab Report Analyzer",
    description:
      "Hackathon web app that analyzes lab report images and delivers structured HTML insights with OCR + AI.",
    stack: ["C#", "Blazor", "OpenAI"],
    link: "https://github.com/Pichara/ConHacks-2025",
    image: conhacks
  }
];
