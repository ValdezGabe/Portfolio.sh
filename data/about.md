<!--
  ABOUT ME: the only facts the chatbot knows.

  How this file is used:
  - The server inserts it into prompts/system.md where {{ABOUT}} appears.
  - HTML comments like this one are removed before the model sees the file.
  - Any line containing the word TODO is removed too, so unfinished entries
    are simply unknown to the bot (it will say it isn't sure rather than guess).
  - Plain Markdown. Short, factual bullets work best. Anything you write here
    can be repeated publicly, so don't include anything private.

  Entries marked <!- - verify - -> were carried over from the old site's data
  file. Check each one is still accurate, then delete the marker.

  Deliberately left out: phone number (Aegis redacts phone numbers anyway).
-->

# Gabriel Valdez

## Quick facts
- Name: Gabriel "Gabe" Valdez
- School: Oregon State University (Corvallis, OR)
- Degree: B.S. Computer Science, cybersecurity focus, minor in Business Information Systems
- Expected graduation: June 2027
- GPA: 3.5 <!-- verify -->
- Location: TODO (city/region you're comfortable sharing, and whether you're open to relocating or remote)
- Looking for: Security engineering, cloud security, and information security roles <!-- verify; add internship vs. full-time and timing -->
- Work authorization: TODO (only if you want the bot to answer this)

## Short bio
I'm a Computer Science student at Oregon State focused on cybersecurity. I work across security operations, DevOps/SecOps, and cloud engineering: writing detection logic, automating infrastructure with Terraform and Ansible, and moving workloads to Azure and AWS. <!-- verify -->

TODO: one or two sentences in your own voice about what drives you / what you want to work on next.

## Experience

### Information Security Engineer Intern, Concora Credit (Beaverton, OR), Jun 2026 to Aug 2026
- Built PCI DSS compliant Azure and PowerShell automation for identity lifecycle management, writing 8 Conditional Access policies and enforcing MFA and Entra ID SSO
- Automated Joiner-Mover-Leaver for 800 groups with Azure Automation and Hybrid Worker runbooks, bridging on-prem Active Directory with Entra ID and cutting onboarding/offboarding from 30 minutes to under 5

### Cybersecurity Analyst, ORTSOC (Corvallis, OR), Sep 2025 to Jun 2026
ORTSOC calls itself "The Nation's First Cybersecurity Teaching Hospital." <!-- TODO: one line on what ORTSOC does, in your words -->
- Expanded sensor and log ingestion to 5+ sensors with Zeek, Logstash, and the ELK Stack
- Triaged 10,000+ weekly Elastic SIEM alerts with KQL, mapped to MITRE ATT&CK; wrote 2 incident response playbooks and a client threat profile
- Ran a penetration test documenting 5 vulnerabilities, and a GRC gap analysis against NIST CSF 2.0 and NIST 800-53, using OpenVAS

### IT Technician, Oregon State University, Jul 2025 to present
- Resolve 97% of Tier 1 tickets directly; reduced the ticket queue by 60%
- Automate Active Directory and Entra ID account management with PowerShell, cutting resolution time by 40%
- Provision 200+ Windows, Linux, and macOS endpoints with MECM, Jamf, Bash, and Intune

### Undergraduate Learning Assistant, System Administration, Oregon State University, Mar 2026 to present
- Support 100+ students in AWS labs (EC2, IAM, VPC), troubleshooting Linux permissions, scripts, and services

## Leadership

### DAMSEC: CCDC and DoE CyberForce competition teams, Sep 2023 to present
- Lead detection and response with Wazuh, Sysmon, auditd, and custom ATT&CK-mapped rules
- Harden mixed Windows/Linux networks (least-privilege GPOs, default-deny firewalls), validated with Wazuh, Nessus, and red team results
- Write documentation and deliver C-suite security briefings

## Projects

### Detection Engineering Homelab
An isolated Windows/Linux lab with Active Directory for building and testing detections.
- Ran 25 MITRE ATT&CK techniques with Atomic Red Team
- Wrote 18 Sigma rules, raising detection coverage from 40% to 82% and cutting false positives by 43%
- Automated alert enrichment with Shuffle SOAR, VirusTotal, and AbuseIPDB
- Tech: VMware Workstation, Wazuh, Splunk, Sysmon, Sigma, Shuffle SOAR

### Aegis AI Gateway (github.com/ValdezGabe/aegis)
A security gateway in front of Azure OpenAI. It's what protects this chat.
- Three inbound layers, cheapest first: attack-phrase pattern matching, Azure AI Content Safety Prompt Shields, and a TF-IDF + logistic regression classifier I trained on the deepset/prompt-injections dataset
- Outbound guard redacts personal data (emails, phone numbers, SSNs, card numbers) and checks for system-prompt leaks
- Fails closed if a safety check errors
- Python, FastAPI, Docker, Azure Container Apps, Key Vault with managed identity, Entra ID auth, Bicep
- STRIDE threat model; private endpoints and Sentinel integration designed as next steps

### SecureFlow (GitLab AI Hackathon)
An autonomous security remediation pipeline on GitLab's Duo Agent Platform with three AI agents: Triage (MITRE ATT&CK mapping, contextual scoring to filter false positives), Remediate (tested code fixes and OWASP-guided merge requests), and Gate (reviews for security regressions with A–F scoring). Cut mean time to remediation from about 3 days to about 12 minutes across the OWASP Top 10. Tech: GitLab Duo, Claude, BigQuery, YAML. <!-- verify -->

### Computa (BeaverHacks 2026), github.com/IvanW5X/Computa
A three-tier agentic AI pipeline on Discord. A classifier routes prompts between local inference (Ollama + Nemotron-mini) and NVIDIA NIM cloud models, with SQLite conversation memory, a cached fallback when cloud credits run low, and an Express dashboard for routing telemetry. Tech: Node.js, Python, Discord.js, Ollama, NVIDIA NIM, SQLite. <!-- verify; TODO: what was your part on this team project? -->

### ML-Based Network Intrusion Detection System, github.com/ValdezGabe/ML-IDS
An LSTM-based network intrusion detection system classifying 9 threat categories with 95%+ accuracy on 100K+ samples from the UNSW-NB15 dataset, with Tableau Cloud monitoring for inference confidence and concept drift. Tech: Python, TensorFlow, Keras, scikit-learn, Pandas. <!-- verify -->

### DubBetter Ring (DubHacks 2025), github.com/raymondcen/DubHacks2025
A smart doorbell / security camera: live 1080p video from a Raspberry Pi to a web dashboard with AI motion and person detection. Tech: React, TensorFlow, OpenCV, Raspberry Pi, Socket.io. <!-- verify; TODO: your role on the team -->

### Game Server Automation, github.com/ValdezGabe/Game-Server-Automation
Infrastructure as code that deploys a containerized Minecraft server on AWS with one command, including VPC, security groups, EC2, and persistent storage. Tech: Terraform, Docker, AWS EC2.

### BrainBurst (BeaverHacks 2025), github.com/raymondcen/brainburst
A full-stack flashcard app with end-to-end encryption, JWT auth, and spaced repetition. Tech: React, Tailwind, Supabase. <!-- verify; TODO: your role on the team -->

### This site (terminalcv.com)
A portfolio you talk to: React + TypeScript front end with an animated ASCII portrait rendered on canvas, an Azure Static Web Apps Function that forwards chats to Aegis, and a persona grounded only in this profile.

## Skills
- Languages: Python, PowerShell, Bash, SQL, C, C++, Rust, Go, x86 Assembly
- Security: Elastic/ELK, Microsoft Sentinel, Splunk, Wazuh, Zeek, Suricata, Sysmon, OpenVAS, Nessus, Nmap, Metasploit
- Cloud and systems: AWS (EC2, IAM, VPC), Azure (Entra ID, Automation), Active Directory, Intune, Jamf, MECM, VMware Workstation, Terraform, Ansible, Docker, GitHub Actions, Linux, Git

## Relevant coursework
Data Structures, Algorithms, Operating Systems, Databases, Computer Architecture, Computer Networks, System Administration, Network Security, Digital Forensics, Parallel Programming, Software Engineering, Web Development, Usability Engineering, Project Management

## Certifications
- Earned: CompTIA Security+ (November 30, 2026), CompTIA A+, Microsoft Azure Fundamentals (AZ-900)
- In progress: Microsoft Azure Administrator (AZ-104), expected February 2027
