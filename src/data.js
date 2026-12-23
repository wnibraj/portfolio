// Single source of content for both the ride and the classic view.
// Facts come only from /home/u2/resume-factory/profile/ and research/company-work.md.
// evidence: "prod" = real work environment, "lab" = home lab, "acad" = university project,
// "personal" = own open-source / side project.

export const person = {
  name: "Wahid Hasan Nibraj",
  shortName: "Wahid",
  role: "Senior IT & Cybersecurity Engineer",
  company: "Kings Association",
  location: "Chattogram, Bangladesh",
  tagline: "I find what broke in, close the door behind it, and write down how it happened.",
  intro:
    "Cybersecurity engineer from Chattogram. I handle incidents on live websites and servers, " +
    "build monitoring in my own Wazuh lab, secure camera and access-control systems, and build " +
    "the websites and tools I then have to protect. Computer Science (Cyber Security) at " +
    "Taylor's University, Malaysia.",
  email: "wnibraj@gmail.com",
  phone: "+8801756850504",
  links: [
    { label: "LinkedIn", url: "https://www.linkedin.com/in/wahid-hasan-nibraj/" },
    { label: "GitHub", url: "https://github.com/wnibraj" },
    { label: "Email", url: "mailto:wnibraj@gmail.com" },
  ],
  availability: "Open to cybersecurity and SOC roles. Comfortable with 24/7 roster shifts.",
  stats: [
    { value: "9", label: "month network & security internship in Malaysia" },
    { value: "132 GB", label: "recovered from a failing RAID 1 production server" },
    { value: "6", label: "cameras put behind one authenticated API" },
    { value: "3.51", label: "CGPA, Cyber Security, three Dean's List awards" },
  ],
};

export const experience = [
  {
    role: "Senior IT & Cybersecurity Engineer",
    org: "Kings Association",
    place: "Chattogram, Bangladesh",
    dates: "2026 – Present",
    evidence: "prod",
    points: [
      "Look after the security and infrastructure of the company's websites, apps and servers.",
      "Clean up compromised sites, harden WordPress and Linux servers, and respond when something is attacked.",
      "Build and ship the company's web platforms and its Android app (see Builds).",
      "Review code for security bugs and write fix lists with an abuse scenario and a test for each finding.",
    ],
  },
  {
    role: "Assistant Network Support Engineer (Intern)",
    org: "LeadAlways Technology",
    place: "Subang Jaya, Malaysia",
    dates: "Sep 2025 – Jun 2026",
    evidence: "prod",
    points: [
      "Handled a live website compromise end to end and wrote the root cause analysis.",
      "Fixed Microsoft Defender quarantining access-control software with a three-layer policy fix.",
      "Migrated a facial-recognition access-control system from a cloud VM to an on-premises server.",
      "Built FastAPI gateways that keep IP cameras off the open network.",
      "Recovered 132 GB from a failing RAID 1 server; restored ESXi hosts after outages.",
    ],
  },
  {
    role: "IT Support Specialist & Web Developer",
    org: "Professional School of Business",
    place: "Bangladesh",
    dates: "Oct 2023 – May 2024",
    evidence: "prod",
    points: [
      "First point of contact for staff IT issues: workstations, printers, software and the LAN.",
      "Triaged connectivity faults, found root causes and escalated with context.",
      "Designed and built the organisation's website, then ran it and its hosting: uptime, domains and hosting issues.",
    ],
  },
];

// The ride: each phase is one checkpoint on the road, in order.
// items[].image paths point to assets/shots (real screenshots) or assets/recreations
// (generated visuals, always shown with `recreated: true` so the page labels them).
export const phases = [
  {
    id: "incidents",
    checkpoint: "Checkpoint 1",
    title: "Incident Response",
    kicker: "Real attacks on real systems",
    blurb:
      "Production incidents I investigated and fixed. Affected organisations are not named.",
    items: [
      {
        title: "Website compromise: malicious redirect and email harvesting",
        evidence: "prod",
        when: "May 2026",
        summary:
          "A business website showed a blank page. An outdated Elementor plugin (3.34.2) had been used to inject a JavaScript redirect that read an email address from the link, decoded it and sent visitors to an outside domain with it.",
        steps: [
          "Checked the SSL certificate first, then found the injected script in the page source.",
          "Traced it to the plugin with WP Toolkit's vulnerability scanner and dated the breach from wp-content file timestamps.",
          "Updated Elementor to 4.0.8, verified and reinstalled WordPress core files to remove any persistence, then took a verified clean backup.",
          "Wrote a formal root cause analysis: attack vector, evidence, impact, containment and tiered recommendations (automatic updates, a WAF, daily backups, a security plugin).",
        ],
        outcome: "Detected and restored on the same business day; about two days of exposure.",
        tags: ["Incident response", "WordPress", "Malicious JS", "RCA"],
        image: "assets/recreations/rec-rca-timeline.webp",
        recreated: true,
      },
      {
        title: "Microsoft Defender vs. door access control",
        evidence: "prod",
        summary:
          "Defender kept quarantining legitimate HikCentral plugin DLLs (alarm.c.dll, BeeBase.dll). The management service failed and live facial-recognition door access stopped.",
        steps: [
          "Fixed it in three layers so it could not come back: PowerShell exclusions for the processes and paths, policy keys written under HKLM, and Group Policy enforcement with gpupdate.",
        ],
        outcome: "All 8 system test cases passed after the fix.",
        tags: ["Endpoint security", "Microsoft Defender", "Group Policy", "PowerShell"],
        image: "assets/recreations/rec-defender-fix.webp",
        recreated: true,
      },
      {
        title: "PHP2Shell (CVE-2026-109618) exposure audit",
        evidence: "prod",
        summary:
          "When PHP2Shell was disclosed, I used public detection scripts and research to check which websites in my care might still be exposed.",
        steps: [
          "Ran checks against each site and audited the ones that looked vulnerable.",
          "Patched what needed patching; where the host locked the PHP version, raised a ticket with the provider to upgrade it.",
        ],
        outcome: "Every site checked, exposed ones patched or upgraded through the host.",
        tags: ["Vulnerability management", "PHP", "Patching"],
      },
      {
        title: "Botnet on a freshly provisioned Linux server",
        evidence: "prod",
        when: "Nov 2026",
        summary:
          "A new cloud VPS arrived with root password login on and a root password unchanged since the provider built the image. Automated SSH guessing (about 250 root attempts from 19 addresses) got in and installed the XorDDoS botnet, which after a reboot pushed about 135 GB of DDoS traffic in roughly 14 minutes.",
        steps: [
          "Contained it: froze and killed the processes, quarantined the binary, its hidden library copy, the 3-minute cron job and the init scripts in every runlevel, and blocked the control server.",
          "Found the firewall had been disabled at boot, re-enabled it, and switched SSH to keys only.",
          "Recorded SHA-256 hashes of the malware, restored the tools it had deleted, removed masked units and checked system binaries with dpkg --verify.",
          "Rotated every secret on the box as leaked and re-verified each service with the new ones.",
          "Hardened it: fail2ban with long bans and a repeat-offender jail, internal ports bound to localhost, an egress guard that throttles abnormal outbound traffic, and a tripwire that alerts on changes to cron, systemd, SSH keys, sudoers and new binaries.",
        ],
        outcome: "Contained, cleaned and hardened the same day, all 18 services verified, and a decision to rebuild from a clean OS before real users.",
        tags: ["Linux IR", "XorDDoS", "SSH hardening", "fail2ban", "Bash"],
        image: "assets/recreations/rec-xorddos-containment.webp",
        recreated: true,
      },
      {
        title: "Hacked WordPress platform rebuilt on clean code",
        evidence: "prod",
        when: "Oct – Nov 2026",
        summary:
          "An inherited WordPress platform had been compromised for months and ran pirated premium plugins.",
        steps: [
          "Cleaned the server and moved malicious files and database dumps to a quarantine outside the web root.",
          "Rebuilt the site on custom code with no pirated or page-builder plugins, and took a backup right before go-live.",
          "Removed leftover demo and staging copies and their databases.",
          "Put a Wordfence firewall in front of WordPress, blocked config, backup and log files, stopped scripts running from uploads.",
          "Added security headers (HSTS included), closed user enumeration through REST and ?author=, turned off XML-RPC, rate-limited login and sign-up.",
        ],
        outcome: "Live on clean code since 1 Nov 2026; user enumeration returns 404 and XML-RPC 403.",
        tags: ["Malware clean-up", "WordPress hardening", "Wordfence", "wp-cli"],
      },
      {
        title: "Hidden web shell in a shop's hosting account",
        evidence: "prod",
        when: "Nov 2026",
        summary:
          "A shared hosting account ran a live WooCommerce shop and 8 other WordPress installs. The host's scanner had caught older malware but missed an active backdoor.",
        steps: [
          "Took a full account backup first, then removed the old malware leftovers.",
          "Found a hidden web shell triggered by a POST parameter inside a custom plugin that had arrived already infected; removed that site and kept a clean copy.",
          "Re-scanned everything with stricter Python scanners (core and plugin checksums, pattern and database scans): no other backdoors.",
          "Deleted unused demo and test sites, removed file-manager plugins, turned off directory listing, and issued new database passwords and WordPress keys for all 9 sites.",
        ],
        outcome: "No backdoors on re-scan, and the shop kept taking orders throughout.",
        tags: ["Web shell", "Python scanners", "Checksums", "WooCommerce"],
      },
      {
        title: "Security code review of a live web application",
        evidence: "prod",
        when: "Nov 2026",
        summary:
          "A read-only review of a live PHP application's code and public site: 24 findings (1 critical, 4 high, 8 medium, 9 low, 2 to coordinate).",
        steps: [
          "The critical one: an unauthenticated endpoint returned any user's contact details and address by ID, confirmed live.",
          "Others included two stored XSS bugs, access checks missing on paid features, debug output in production, no HTTPS redirect, no login rate limit, sessions surviving a password change, SVG uploads with script and an open redirect.",
          "Each finding came with its location, an abuse scenario, the fix and a test; I also recorded what was checked and found fine (SQL injection, CSRF, password hashing, reset tokens, uploads, payments).",
        ],
        tags: ["Code review", "OWASP", "XSS", "Access control"],
      },

    ],
  },
  {
    id: "lab",
    checkpoint: "Checkpoint 2",
    title: "Blue Team Lab",
    kicker: "Where I practise detection",
    blurb:
      "My own SOC home lab on my laptop. Hands-on, but a lab, not a production SOC.",
    items: [
      {
        title: "Wazuh SIEM home lab",
        evidence: "lab",
        when: "2026",
        summary:
          "Wazuh as a central SIEM in a virtualised lab, with Windows and Ubuntu endpoints reporting through Wazuh agents.",
        steps: [
          "Set up log collection and security monitoring for both endpoints.",
          "Simulated brute-force logins, suspicious process execution, unauthorised file changes and network scans to test detection.",
          "Investigated the alerts and event logs they produced.",
          "Used vulnerability detection to find outdated software with known CVEs.",
          "Configured active responses that act on suspicious activity automatically.",
        ],
        outcome: "A working detection pipeline I can attack and tune myself.",
        tags: ["Wazuh", "SIEM", "Threat detection", "Active response", "Vulnerability detection"],
        gallery: [
          { image: "assets/recreations/rec-wazuh-overview.webp", caption: "Overview: agents and alert levels" },
          { image: "assets/recreations/rec-wazuh-bruteforce.webp", caption: "Brute-force alert drilled down" },
          { image: "assets/recreations/rec-wazuh-active-response.webp", caption: "Active response blocking the source" },
        ],
        recreated: true,
      },
    ],
  },
  {
    id: "iot",
    checkpoint: "Checkpoint 3",
    title: "Securing Things That See",
    kicker: "Cameras, gates and doors",
    blurb:
      "Physical security systems are networked computers too. I made them talk through one locked door.",
    items: [
      {
        title: "ANPR camera API with a smaller attack surface",
        evidence: "prod",
        summary:
          "A Python FastAPI backend for Hikvision ANPR cameras over ISAPI: live plate events, allow and block lists, barrier-gate relays, NVR image retrieval and a gallery dashboard.",
        steps: [
          "Commissioned the hardware from scratch: 6 Hikvision ANPR and network cameras, barrier-gate relays, an NVR and an industrial PC, each with its network settings, firmware and credentials set before go-live.",
          "Routed all camera traffic through one authenticated API, with camera credentials kept server-side.",
          "Put 6 cameras of 2 types under one access-control plane, with a JSONL audit trail of every gate opening.",
          "Reverse-engineered undocumented ISAPI endpoints and solved Digest authentication, timezone and XML namespace issues.",
          "Added deduplication that freed 11.8 MB, then Dockerised it and deployed it to production.",
        ],
        outcome: "Browsers never talk to a camera directly.",
        tags: ["FastAPI", "API security", "ISAPI", "Docker"],
        image: "assets/recreations/rec-anpr-architecture.webp",
        recreated: true,
      },
      {
        title: "Dahua camera proxy and IoT hardening",
        evidence: "prod",
        summary:
          "A FastAPI reverse proxy that handles HTTP Digest authentication server-side, serving MJPEG streams and PTZ, wiper, IR and autofocus controls.",
        steps: [
          "Audited the camera network's ports and removed unnecessary external exposure.",
          "Found the dome camera used a proprietary RainBrush CGI subsystem instead of standard PTZ codes, and worked around firmware that blocked IR commands.",
        ],
        tags: ["IoT security", "Reverse proxy", "Dahua CGI", "Docker"],
      },
      {
        title: "Facial-recognition access control: cloud to on-premises",
        evidence: "prod",
        summary:
          "ISP port blocking and an SSL migration had corrupted the face library of a cloud-hosted HikCentral system. I moved it to an on-premises Windows Server.",
        steps: [
          "Clean install, with Windows Firewall rules for every required service port.",
          "Re-enrolled the FR cameras, NVR and terminal; rebuilt the face library with two-way NVR sync; set alarm linkage to drive the door relay.",
          "Deployed Odoo on the same server via WSL2, with scheduled Python scripts syncing attendance into it.",
          "Monitored the system and security logs, and traced device-to-cloud failures to blocked outbound ports.",
        ],
        tags: ["Access control", "Windows Server", "Firewall", "Log monitoring"],
      },
    ],
  },
  {
    id: "infra",
    checkpoint: "Checkpoint 4",
    title: "Infrastructure & Recovery",
    kicker: "Keeping the lights on",
    blurb: "Servers, hypervisors, containers and the bad days when they fail.",
    items: [
      {
        title: "Emergency RAID 1 recovery",
        evidence: "prod",
        summary:
          "An Ubuntu production server with a degraded RAID 1 array was showing filesystem corruption. The data had to come off before the disks died.",
        steps: [
          "Booted Ubuntu Live to bypass the damaged filesystem and mounted the degraded arrays by hand.",
          "Pulled the data with rsync from the NAS side instead of pushing from the failing source, so source instability could not hang or corrupt the transfer.",
          "Verified the copy on an 8 TB OpenMediaVault NAS.",
        ],
        outcome: "132 GB of production code and configuration recovered and verified.",
        tags: ["Linux", "RAID", "rsync", "Disaster recovery"],
        image: "assets/recreations/rec-raid-recovery.webp",
        recreated: true,
      },
      {
        title: "VMware ESXi and a cascading power outage",
        evidence: "prod",
        summary:
          "Ran ESXi 6.7 hosts and isolated VMs. Fixed hypervisor failures (shell-level file replacement, virtual network routing conflicts) and VPN-blocked management access.",
        steps: [
          "After an unplanned power cut took down several services at once, diagnosed and restored each one without escalation.",
        ],
        tags: ["VMware ESXi", "vSphere", "Incident response"],
      },
      {
        title: "Credential recovery from a decommissioned platform",
        evidence: "prod",
        summary:
          "A microservices platform's server was gone with no backups, and its configuration sat in a private GitLab repository nobody could open in a browser.",
        steps: [
          "Scripted a GitLab OAuth token exchange and used the Repository Files API from PowerShell to recover the 5 environment files.",
          "Wrote a full redeployment guide and reference sheet for the CTO.",
        ],
        tags: ["GitLab API", "OAuth", "Docker", "Documentation"],
      },
      {
        title: "Docker, GPUs and networking",
        evidence: "prod",
        summary:
          "Docker and Compose across production, staging and development, GitLab pipelines, and GPU servers.",
        steps: [
          "Cut a Docker build context to 4.07 kB with a proper .dockerignore.",
          "Restored GPU access on Ubuntu servers by regenerating the NVIDIA CDI config, with Container Toolkit passthrough for Docker.",
          "Static IP, DHCP, DNS and routing across servers, cameras and IoT, with persistent Netplan config.",
          "Containerised and documented a Raspberry Pi kiosk server.",
        ],
        tags: ["Docker", "NVIDIA", "Netplan", "GitLab CI"],
      },
    ],
  },
  {
    id: "builds",
    checkpoint: "Checkpoint 5",
    title: "Builds",
    kicker: "Things I made and now defend",
    blurb:
      "Websites and apps I build at Kings Association, client software from my internship, and my own open-source work.",
    items: [
      {
        title: "JobersBD: hiring platform",
        evidence: "prod",
        when: "Live since Nov 2026",
        summary:
          "A Bangladeshi hiring platform built on \"Don't apply, get found\": job seekers build one rich profile and verified companies search, shortlist and contact them. I rebuilt it as a custom WordPress theme and plugin, with no page builder.",
        steps: [
          "17-section profile builder with server-side validation; private fields such as national ID never reach recruiters.",
          "Recruiter accounts with review states, search and filters, shortlists, saved searches and contact requests; phone, email and CV unlock only after the candidate accepts.",
          "Subscriptions for both sides with an online payment gateway; 6-digit email codes for sign-up, password reset and email change.",
          "CV autofill from an uploaded PDF or DOCX, phone camera profile photos, staff admin dashboard, and a 44-answer help chat in Bangla, English and Banglish with no AI service.",
          "Security: firewall, hardening module, rate limits, MIME-checked uploads, private files served by token, and a deploy script that lints every PHP file before it ships.",
          "QA I set up: layout checks at 3 widths in both languages and live end-to-end tests (27/27 on the full flow).",
        ],
        tags: ["WordPress", "PHP 8.4", "REST API", "Vanilla JS", "Payments"],
        live: "https://jobersbd.com",
        image: "assets/shots/jobersbd-home-desktop.webp",
        mobileImage: "assets/shots/jobersbd-home-mobile.webp",
        gallery: [
          { image: "assets/shots/jobersbd-pricing-desktop.webp", caption: "Pricing: plans for both job seekers and companies" },
          { image: "assets/shots/jobersbd-promo-desktop.webp", caption: "Ad-campaign landing page, no WordPress" },
          { image: "assets/shots/jobersbd-promo-company-desktop.webp", caption: "Employer landing page" },
        ],
      },
      {
        title: "Bengol Bay: real-goods trading platform",
        evidence: "prod",
        summary:
          "A Bangla wholesale trading platform: traders top up a wallet, buy product allocations, trades settle after a set time and traders withdraw. I maintain and extend its custom WordPress plugin (about 13,300 lines of PHP).",
        steps: [
          "Settlement scheduled to the second with a 5-minute safety sweep and row locks, so a trade can never pay out twice.",
          "Telegram alerts for staff, server-side ad-conversion tracking with de-duplication, PDF reports with Bengali text, phone-first trader layout.",
          "Security: serialised wallet debits, sign-in throttling and audit log, one account per mobile number, KYC and payment proofs stored outside public reach.",
          "Built a staging copy with a nightly read-only sync from production, backup-before-replace, a guard plugin that blocks all outgoing messages and tracking, and HTTP auth in front.",
        ],
        tags: ["WordPress plugin", "PHP", "Wallet & ledger", "Telegram Bot API", "Staging"],
        live: "https://bengolbay.com",
        image: "assets/shots/bengolbay-home-desktop.webp",
        mobileImage: "assets/shots/bengolbay-home-mobile.webp",
      },
      {
        title: "LenDen: two-party ledger, web and Android",
        evidence: "prod",
        summary:
          "A Bangla ledger where a loan only counts when both people agree, plus a private cashbook. A WordPress plugin with a REST API and a single-page app, wrapped as an Android app.",
        steps: [
          "Agreed transactions cannot be edited, not even by admins, because they belong to the two parties.",
          "Bangla admin panel, a limited Manager role, and opt-in Web Push that works with the app closed.",
          "Android app as a Trusted Web Activity with Digital Asset Links, a store mode that follows Google Play billing rules, and in-app account deletion.",
        ],
        tags: ["REST API", "PWA", "Android TWA", "Web Push"],
        live: "https://app.bengolbay.com",
        image: "assets/shots/bengolbay-lenden-desktop.webp",
        mobileImage: "assets/shots/bengolbay-lenden-mobile.webp",
      },
      {
        title: "Fruits Zone: online fruit shop",
        evidence: "prod",
        when: "Launched Nov 2026",
        summary:
          "A live WooCommerce shop with real orders and running ads. After cleaning the hosting account, I rebuilt it on a custom theme and launched it without touching the live database.",
        steps: [
          "The launch script had check, apply and undo steps, rehearsed twice against a live snapshot.",
          "Phone-first staff dashboards for the owner and sales team: orders, call attempts, couriers, returns, stock and reports, with every route permission-checked on the server.",
          "Telegram alerts with risk flags for new orders, delivery charge by weight, mobile-wallet advance payments and a blocked-number list.",
          "QA: all 257 sitemap URLs verified and 23 page types checked on phone, tablet and desktop.",
        ],
        tags: ["WooCommerce", "Custom theme", "Docker dev", "Telegram Bot API"],
        live: "https://fruitszone.com",
        image: "assets/shots/fruitszone-home-desktop.webp",
        mobileImage: "assets/shots/fruitszone-home-mobile.webp",
        gallery: [{ image: "assets/shots/fruitszone-product-desktop.webp", caption: "Product page with weight picker" }],
      },
      {
        title: "Live classroom server for a tutoring platform",
        evidence: "prod",
        summary:
          "A self-hosted video classroom for Mashter Moshai, a home-tutor marketplace (the main website is built by other developers). BigBlueButton 3.0 on Ubuntu with a TURN server.",
        steps: [
          "Rebranded it throughout so no third-party name shows, with a script that re-applies after every upgrade.",
          "Enforced the owner's \"no recording, no downloads\" rule on the server at three layers; capped camera bitrate for mobile data; 60 users per room.",
        ],
        tags: ["BigBlueButton", "Ubuntu", "coturn", "Docker"],
        live: "https://mashtermoshai.com",
        image: "assets/shots/mashtermoshai-home-desktop.webp",
        mobileImage: "assets/shots/mashtermoshai-home-mobile.webp",
      },
      {
        title: "MCQ Checker: answer sheets marked from phone photos",
        evidence: "prod",
        summary:
          "Teachers in Bangladesh photograph students' OMR sheets and get a results table back, without an OMR machine. Classic computer vision, no AI and no GPU.",
        steps: [
          "Reads bubbles, roll numbers and Bangla set codes, handles rotated photos and flags blank, double or uncertain marks.",
          "Builds a sheet template from a photo of a blank sheet, reading printed labels with Tesseract (Bangla and English); printable sheets carry a QR code that catches uploads to the wrong exam.",
          "Web app with answer keys per set, bulk upload, tap-to-correct, scoring rules, Excel and CSV export, Google sign-in, installable as a PWA.",
          "Server security: hashed passwords, secure cookies, photos deleted after 30 days, firewall fixed to survive reboots, HSTS and security headers, forged real-IP headers neutralised.",
        ],
        outcome: "99.9%+ accuracy on synthetic test photos.",
        tags: ["Python", "OpenCV", "FastAPI", "Next.js", "PostgreSQL", "Redis"],
        live: "https://mcqchecker.com",
        image: "assets/shots/mcqchecker-home-desktop.webp",
        mobileImage: "assets/shots/mcqchecker-home-mobile.webp",
      },
      {
        title: "Virtual Notch for KDE Plasma 6",
        evidence: "personal",
        summary:
          "A MacBook-style notch for KDE Plasma 6 on Wayland: weather, a microphone-in-use indicator, now playing and a stats card. Clicks pass through it and it slides away when the mouse comes near.",
        tags: ["QML", "KDE Plasma", "PipeWire", "Open source"],
        repo: "https://github.com/wnibraj/plasma-virtual-notch",
        image: "assets/shots/notch-demo.gif",
      },
      {
        title: "Client software (internship)",
        evidence: "prod",
        summary:
          "Work for LeadAlways' clients, who are not named here.",
        steps: [
          "Banking document management system (PHP/MySQL): a Solar Financing change request, MySQL indexes that fixed page timeouts, and 445,000+ duplicate records found.",
          "Membership and examination system: membership types, overseas rate fixes, DuitNow QR payments and a grading bug caused by duplicate element IDs.",
          "Nextcloud desktop client white-labelled and built from C++ source into a Windows installer.",
          "Hospital Windows desktop application: bug fixes and new features.",
          "Real-time kiosk attendance display: a staff scan pushes the person's card to the lobby screen over WebSockets.",
        ],
        tags: ["PHP", "MySQL", "JavaScript", "C++ build"],
      },
    ],
  },
  {
    id: "academic",
    checkpoint: "Checkpoint 6",
    title: "Academic Security Work",
    kicker: "Taylor's University",
    blurb: "University projects: analysis, design and controlled testing.",
    items: [
      {
        title: "Forensic analysis of the HAFNIUM Exchange breach (2021)",
        evidence: "acad",
        summary:
          "Reconstructed the attack chain: SSRF authentication bypass (CVE-2021-26855), insecure deserialisation (CVE-2021-26857), CVE-2021-26858 and CVE-2021-27065, web shells in C:\\inetpub\\wwwroot, credential dumping and lateral movement.",
        steps: ["Analysed the IOCs and proposed zero-trust countermeasures: micro-segmentation, privileged access workstations and EWS monitoring."],
        tags: ["Digital forensics", "APT", "IOCs", "Zero trust"],
        image: "assets/recreations/rec-hafnium-chain.webp",
        recreated: true,
      },
      {
        title: "Secure network design and penetration test (team lead)",
        evidence: "acad",
        summary:
          "Led a team that redesigned a Linux network into hardened trust zones, then attacked it from Kali with Nmap, Metasploit and manual privilege escalation and lateral movement attempts.",
        steps: ["Wrote the report with CVSS-style severity ratings and a fix for each finding."],
        tags: ["Penetration testing", "Kali Linux", "Nmap", "Metasploit"],
        image: "assets/recreations/rec-pentest-nmap.webp",
        recreated: true,
      },
      {
        title: "Ransomware threat analysis and IR plan for aviation",
        evidence: "acad",
        summary:
          "How ransomware spreads across airport IT and OT, its impact on confidentiality, integrity and availability, and an incident response playbook: detection triggers, escalation, isolation, backup validation and forensic records.",
        tags: ["Incident response", "OT security", "Playbooks"],
      },
      {
        title: "DDoS attack analysis and defence strategy",
        evidence: "acad",
        summary:
          "Case studies of GitHub's 2018 Memcached amplification attack (1.35 Tbps), AWS and Rappler, with a layered defence: rate limiting, ingress filtering, honeypots, IDS and scrubbing escalation.",
        tags: ["Network security", "DDoS", "IDS"],
      },
      {
        title: "Smart transportation IoT security",
        evidence: "acad",
        summary:
          "Attack surfaces and privacy risks in connected roadside and vehicle devices, with segmentation, device authentication, encryption and anomaly detection as countermeasures.",
        tags: ["IoT security", "Threat modelling"],
      },
    ],
  },
];

export const skills = [
  { group: "Security operations", items: ["Incident response", "Root cause analysis", "Wazuh SIEM (lab)", "Log analysis", "IOC analysis", "Vulnerability management"] },
  { group: "Endpoint & web", items: ["Microsoft Defender", "Group Policy", "PowerShell", "WordPress hardening", "Malware clean-up", "Wordfence"] },
  { group: "Network", items: ["TCP/IP", "DNS / DHCP", "Routing", "VPN", "Firewall rules", "Port auditing", "Wireshark", "Nmap"] },
  { group: "Systems", items: ["Linux (Ubuntu, Kali)", "Windows Server", "VMware ESXi", "Docker / Compose", "RAID & recovery", "WSL2"] },
  { group: "Build", items: ["Python & FastAPI (used)", "PHP / MySQL", "JavaScript", "WordPress", "Bash (used)", "REST APIs"] },
  { group: "Know the concepts", items: ["SOAR", "EDR platforms", "PAM", "DAM", "WAF"], note: "Purpose and SOC workflow; no production administration." },
];

export const certifications = [
  { name: "Networking Devices and Initial Configuration", issuer: "Cisco Networking Academy", year: "2025" },
  { name: "AWS Cloud Practitioner Essentials", issuer: "Amazon Web Services", year: "2021" },
  { name: "Basic Python for Analytics Professional", issuer: "CADS AI", year: "2025" },
  { name: "AI Literacy for All", issuer: "Digital Education Council", year: "2026" },
  { name: "Java Foundations", issuer: "Oracle", year: "2021" },
  { name: "Lightning Experience Reports and Dashboard Specialist", issuer: "Salesforce", year: "2021" },
];

export const education = [
  {
    title: "Bachelor of Computer Science (Hons)",
    org: "Taylor's University, Malaysia",
    dates: "Sep 2026",
    detail: "Cyber Security specialisation (Work Based Learning), Data Science extension. CGPA 3.51. Dean's List: Mar 2022, Sep 2024, Feb 2025. Dual award with the University of the West of England, Bristol.",
    modules: ["Computer Crime and Digital Evidence (A)", "Professional Practices and Information Security (A)", "Wireless Networks and Security (A-)", "Computer Networks (A-)", "Computer Intrusion Detection (B+)", "Data Mining (A)"],
  },
  { title: "Higher Secondary Certificate (Science)", org: "Chattogram Cantonment Public College", dates: "Jul 2019", detail: "GPA 4.42 / 5" },
  { title: "Secondary School Certificate (Science)", org: "Chattogram Cantonment Public College", dates: "May 2017", detail: "GPA 4.77 / 5" },
];

export const extras = {
  languages: ["English (professional, IELTS 7.0)", "Bengali (native)", "Hindi / Urdu (conversational)", "Spanish (beginner)", "Chinese (beginner)"],
  activities: [
    "Publicity Chair, IEEE Taylor's (Oct 2021 – Jul 2022)",
    "Volunteer, Taylor's convocation programmes",
    "Founder, Light of Happiness (2018 – 2021)",
    "Vice President, CCPC Photography Society (2017 – 2019)",
    "Duke of Edinburgh's International Award, Bronze (2017)",
  ],
};

export const testimonials = [
  {
    quote:
      "He has advanced technical skills in security and communicates with clarity and confidence, always backing his insights with feasible, well-thought-out solutions. Wahid took responsibility for a critical project under his previous company, ensuring all hardware performed as intended and responding immediately when issues arose. He thrives in high-pressure environments and requires minimal supervision while delivering reliable results.",
    name: "Dr. Muhamad Farhin bin Harun",
    title: "Computer Science Lecturer, Taylor's University (internship supervisor)",
  },
  {
    quote:
      "He created an excellent website for our organization with great attention to detail and patience. He patiently sat with us and heard all the requirements during our meetings. Nibraj was very professional, and we had the pleasure of working with him throughout the entire process.",
    name: "Mohammad Nabayeel Azim Chowdhury",
    title: "Managed Wahid directly (LinkedIn recommendation, 2024)",
  },
];

export const evidenceLabels = {
  prod: "Production",
  lab: "Home lab",
  acad: "Academic",
  personal: "Personal project",
};
