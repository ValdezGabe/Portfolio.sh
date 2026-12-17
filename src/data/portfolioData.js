import awsLogo from '../assets/icons8-aws-logo-48.png';
import powershellLogo from '../assets/Powershell.svg';

export const personalInfo = {
  name: "Gabe Valdez",
  title: "Computer Science Student | Cybersecurity Focus",
  email: "gabemakanavaldez@gmail.com",
  phone: "(808) 446-6022",
  linkedin: "https://www.linkedin.com/in/gabemvaldez/",
  github: "https://github.com/ValdezGabe",
  quote: '"If it\'s flipping hamburgers at McDonald\'s, be the best hamburger flipper in the world. Whatever it is you do you have to master your craft." - Snoop Dogg'
};

export const about = `Hi, my name is Gabe Valdez. I'm a Computer Science major with a minor in Business Information Systems, focused on cybersecurity at Oregon State University.

I work across cybersecurity, DevOps/SecOps, and cloud engineering — building detection logic, automating infrastructure with Terraform/Ansible, and migrating workloads to Azure/AWS. Most recently an Information Security Engineer Intern at Concora Credit and a Cybersecurity Analyst at ORTSOC; currently an IT Technician and System Administration Learning Assistant at OSU.`;

export const education = {
  school: "Oregon State University",
  degree: "B.S. Computer Science",
  minor: "Minor in Business Information Systems",
  focus: "Cybersecurity",
  graduation: "June 2027",
  gpa: "3.45",
  coursework: [
    "Data Structures",
    "Algorithms",
    "Operating Systems",
    "Databases",
    "Computer Architecture",
    "Computer Networks",
    "System Administration",
    "Project Management",
    "Parallel Programming",
    "Web Development",
    "Usability Engineering",
    "Database Management",
    "Software Engineering",
    "Network Security",
    "Digital Forensics"
  ]
};

export const experience = [
  {
    title: "Information Security Engineer Intern",
    company: "Concora Credit",
    location: "Beaverton, OR",
    period: "Jun 2026 -- Aug 2026",
    bullets: [
      "Built PCI DSS compliant Azure and PowerShell automation for identity lifecycle management, writing 8 Conditional Access policies and enforcing MFA and Entra ID SSO",
      "Automated Joiner-Mover-Leaver for 800 groups with Azure Automation and Hybrid Worker runbooks, bridging on-prem AD with Entra ID and cutting onboarding/offboarding from 30 min to under 5"
    ]
  },
  {
    title: "Cybersecurity Analyst",
    company: "ORTSOC — The Nation's First Cybersecurity Teaching Hospital™",
    location: "Corvallis, OR",
    period: "Sep 2025 -- Jun 2026",
    bullets: [
      "Expanded sensor and log ingestion to 5+ sensors with Zeek, Logstash, and the ELK Stack",
      "Triaged 10,000+ weekly Elastic SIEM alerts with KQL, mapped to MITRE ATT&CK; wrote 2 IR playbooks and a client threat profile",
      "Ran a pen test documenting 5 vulnerabilities and a GRC gap analysis against NIST CSF 2.0 and 800-53 using OpenVAS"
    ]
  },
  {
    title: "IT Technician",
    company: "Oregon State University",
    location: "Corvallis, OR",
    period: "Jul 2025 -- Present",
    bullets: [
      "Resolve 97% of Tier 1 tickets directly; reduced queue 60%",
      "Automate AD and Entra ID account management with PowerShell, cutting resolution time 40%",
      "Provision 200+ Windows, Linux, and macOS endpoints with MECM, Jamf, Bash, and Intune"
    ]
  },
  {
    title: "Undergraduate Learning Assistant — System Administration",
    company: "Oregon State University",
    location: "Corvallis, OR",
    period: "Mar 2026 -- Present",
    bullets: [
      "Support 100+ students in AWS labs (EC2, IAM, VPC), troubleshooting Linux permissions, scripts, and services"
    ]
  },
  {
    title: "Leadership — CCDC & DoE CyberForce",
    company: "DAMSEC",
    location: "Corvallis, OR",
    period: "Sep 2023 -- Present",
    bullets: [
      "Lead detection and response with Wazuh, Sysmon, auditd, and custom ATT&CK-mapped rules",
      "Harden mixed Windows/Linux networks (least-privilege GPOs, default-deny firewalls), validated with Wazuh, Nessus, and red team results",
      "Write documentation and deliver C-suite security briefings"
    ]
  }
];

// Primary visual skill cards — icon slugs use simpleicons.org CDN.
export const coreSkills = [
  { name: "Python",     years: 4, icon: "python",             color: "3776AB" },
  { name: "Bash",       years: 4, icon: "gnubash",            color: "4EAA25" },
  { name: "PowerShell", years: 4, icon: "powershell",          color: "5391FE", iconSrc: powershellLogo  },
  { name: "Wireshark",  years: 3, icon: "wireshark",          color: "1679A7" },
  { name: "Linux",      years: 3, icon: "linux",              color: "FCC624" },
  { name: "Git",        years: 3, icon: "git",                color: "F05032" },
  { name: "C",          years: 3, icon: "c",                  color: "A8B9CC" },
  { name: "React",      years: 3, icon: "react",              color: "61DAFB" },
  { name: "AWS",        years: 2, icon: "amazonwebservices",  color: "FF9900", iconSrc: awsLogo },
  { name: "Docker",     years: 2, icon: "docker",             color: "2496ED" },
  { name: "Terraform",  years: 2, icon: "terraform",          color: "7B42BC" },
  { name: "C++",        years: 2, icon: "cplusplus",          color: "00599C" },
  { name: "SQL",        years: 2, icon: "mysql",              color: "4479A1" }
];

export const additionalSkills = {
  "Languages": [
    "Python", "PowerShell", "Bash", "SQL", "C", "C++", "Rust", "Go", "x86 Assembly"
  ],
  "Security": [
    "Elastic / ELK", "Microsoft Sentinel", "Splunk", "Wazuh", "Zeek", "Suricata",
    "Sysmon", "OpenVAS", "Nessus", "Nmap", "Metasploit"
  ],
  "Cloud & Systems": [
    "AWS (EC2, IAM, VPC)", "Azure (Entra ID, Automation)", "Active Directory", "Intune",
    "Jamf", "MECM", "VMware Workstation", "Terraform", "Ansible", "Docker",
    "GitHub Actions", "Linux", "Git"
  ]
};

// Git-graph layout: 3 branches converge into CISM, then capstone CISSP.
// col = branch lane (0=Cyber, 1=Cloud, 2=DevOps), row = vertical position.
// spine nodes (CISM, CISSP) sit on the center lane after all branches merge.
export const certGraph = {
  branches: [
    { id: 'cyber',  label: 'Cybersecurity',   col: 0 },
    { id: 'cloud',  label: 'Cloud',           col: 1 },
    { id: 'devops', label: 'DevOps / SecOps', col: 2 }
  ],
  nodes: [
    { id: 'aplus',   name: 'CompTIA A+',          status: 'completed',   col: 0, row: 0 },
    { id: 'secplus', name: 'CompTIA Security+',   status: 'completed',   col: 0, row: 1, note: 'Nov 2026' },
    { id: 'sc200',   name: 'Microsoft SC-200',    status: 'planned',     col: 0, row: 2 },

    { id: 'az900',   name: 'Azure AZ-900',        status: 'completed',   col: 1, row: 0 },
    { id: 'az104',   name: 'Azure AZ-104',        status: 'in-progress', col: 1, row: 1, note: 'exp. Feb 2027' },
    { id: 'az500',   name: 'Azure AZ-500',        status: 'planned',     col: 1, row: 2 },

    { id: 'tf',      name: 'Terraform Associate', status: 'planned',     col: 2, row: 0 },
    { id: 'cka',     name: 'CKA',                 status: 'planned',     col: 2, row: 1 },

    { id: 'cism',    name: 'CISM',                status: 'planned',     col: 1, row: 4, spine: true },
    { id: 'cissp',   name: 'CISSP',               status: 'planned',     col: 1, row: 5, spine: true, capstone: true }
  ],
  edges: [
    { from: 'aplus',   to: 'secplus' },
    { from: 'secplus', to: 'sc200' },

    { from: 'az900',   to: 'az104' },
    { from: 'az104',   to: 'az500' },

    { from: 'tf',      to: 'cka' },

    { from: 'sc200',   to: 'cism' },
    { from: 'az500',   to: 'cism' },
    { from: 'cka',     to: 'cism' },

    { from: 'cism',    to: 'cissp' }
  ]
};

export const projects = [
  {
    title: "Detection Engineering Homelab",
    description: "Isolated Windows/Linux lab with Active Directory for detection engineering. Ran 25 MITRE ATT&CK techniques with Atomic Red Team, wrote 18 Sigma rules that raised coverage from 40% to 82% and cut false positives 43%, and automated alert enrichment with Shuffle SOAR, VirusTotal, and AbuseIPDB.",
    tech: ["VMware Workstation", "Wazuh", "Splunk", "Sysmon", "Sigma", "Shuffle SOAR"],
    highlights: ["Coverage: 40% → 82%", "False positives −43%", "Automated SOAR enrichment"]
  },
  {
    title: "Computa",
    hackathon: "BeaverHacks 2026",
    repo: "https://github.com/IvanW5X/Computa",
    description: "Three-tier agentic AI pipeline on Discord (Nemotron Swarm Agent). Routes user prompts through a classifier that decides between local inference via Ollama + Nemotron-mini and escalation to NVIDIA NIM cloud models. Persists conversation memory in SQLite with a demo_cache fallback when cloud credits are low, and exposes an Express dashboard for routing telemetry.",
    tech: ["Node.js", "Python", "Discord.js", "Ollama", "NVIDIA NIM", "SQLite", "Express"],
    highlights: ["Local + cloud LLM routing", "Agentic task classification", "Persistent SQLite memory"]
  },
  {
    title: "SecureFlow",
    hackathon: "GitLab AI Hackathon",
    repo: "https://gitlab.com/gitlab-ai-hackathon/participants/34936136",
    description: "An autonomous security remediation pipeline built on GitLab's Duo Agent Platform that orchestrates three AI agents to triage, fix, and verify vulnerabilities end-to-end. A Triage agent performs MITRE ATT&CK mapping and contextual scoring to filter false positives, a Remediate agent generates tested code fixes and OWASP-guided merge requests, and a Gate agent reviews for security regressions with A–F scoring. Cut mean time to remediation from ~3 days to ~12 minutes across the OWASP Top 10.",
    tech: ["GitLab Duo", "Claude AI", "BigQuery", "MITRE ATT&CK", "YAML"],
    highlights: ["3-agent remediation pipeline", "MTTR: 3 days → 12 min", "OWASP Top 10 coverage"]
  },
  {
    title: "ML-Based Network Intrusion Detection System",
    repo: "https://github.com/ValdezGabe/ML-IDS",
    description: "Architected a Deep Learning Network Intrusion Detection System (NIDS) using LSTM neural networks to classify 9 cybersecurity threat categories with 95%+ accuracy across 100K+ network traffic samples from UNSW-NB15 dataset. Implemented MLOps monitoring via Tableau Cloud to visualize inference confidence and detect concept drift, enabling proactive model retraining.",
    tech: ["Python", "TensorFlow", "Keras", "Scikit-learn", "Pandas", "Tableau"],
    highlights: ["95%+ accuracy", "LSTM neural networks", "Real-time threat detection"]
  },
  {
    title: "DubBetter Ring",
    hackathon: "DubHacks 2025",
    description: "An intelligent doorbell and security camera system built for DubHacks 2025 that combines real-time video streaming with AI-powered object detection. The platform streams live 1080p HD video from a Raspberry Pi camera to a web dashboard, where users can monitor their front door with automatic motion detection and person recognition.",
    tech: ["React", "TensorFlow", "OpenCV", "Raspberry Pi", "Socket.io", "TailwindCSS"],
    highlights: ["Real-time 1080p streaming", "AI object detection", "Instant notifications"]
  },
  {
    title: "Game Server Automation",
    repo: "https://github.com/ValdezGabe/Game-Server-Automation",
    description: "Designed and implemented a fully automated infrastructure-as-code solution for deploying a containerized Minecraft server on AWS. The system automatically configures complete AWS networking architecture including VPC, security groups, and EC2 instances.",
    tech: ["AWS EC2", "Docker", "Terraform"],
    highlights: ["Single-command deployment", "Infrastructure as Code", "Persistent storage"]
  },
  {
    title: "BrainBurst",
    hackathon: "BeaverHacks 2025",
    repo: "https://github.com/raymondcen/brainburst",
    description: "Built a full-stack flashcard learning platform featuring end-to-end encryption and JWT authentication to protect user study data. Engineered interactive study modes with spaced repetition algorithms and responsive design.",
    tech: ["React", "JavaScript", "Tailwind CSS", "Supabase"],
    highlights: ["E2E encryption", "Spaced repetition", "JWT auth"]
  },
  {
    title: "Terminal Portfolio",
    repo: "https://github.com/ValdezGabe/Portfolio.sh",
    description: "An interactive terminal-style portfolio website that showcases my skills and projects through a command-line interface experience.",
    tech: ["React", "JavaScript", "CSS"],
    highlights: ["Interactive CLI", "Command history", "Tab autocomplete"]
  }
];

export const seeking = [
  "Cybersecurity",
  "Cloud Engineering & Security",
  "DevOps / SecOps",
  "Network Engineering",
  "Governance, Risk & Compliance"
];
