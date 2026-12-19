# Subnet-Tutor

An interactive IPv4 Subnet Calculator, 32-Bit Binary Walkthrough, and Beginner's Networking Glossary built with **HTML**, **CSS**, **Bootstrap 5**, and **vanilla JavaScript**.

## Features
- **Instant IPv4 Subnet Calculator (`/1`–`/32`):** Supports standard IPv4 input or pasted `IP/CIDR` notation (e.g., `192.168.1.99/28`), calculating Network ID, Usable Host Range, Broadcast Address (or RFC 3021 `/31` Second Endpoint / `/32` Host Address), Subnet Mask, Wildcard Mask, Total/Usable Hosts, and IANA IPv4 Class & Scope.
- **Multi-Range IANA Special-Purpose Classification:** Evaluates both the entered IP and all IANA Special-Purpose ranges intersecting or containing the calculated subnet (`0.0.0.0/32`, `0.0.0.0/8`, Loopback `127.0.0.0/8`, Link-Local `169.254.0.0/16` with RFC 3927 APIPA `65,024` dynamic pool rules, Anycast allocations, Documentation `RFC 5737`, Benchmarking `RFC 2544`, IETF `RFC 6890`, Multicast `224.0.0.0/4`, Reserved `240.0.0.0/4`, and Limited Broadcast `255.255.255.255/32`).
- **Glowing 32-Bit Binary Visualizer (2×2 Grid):** Displays decimal place values (`128` to `1`) aligned above all four octets with color coding, non-color border/boundary cues (solid Network, dashed Borrowed, dotted Host), and Left/Right/Up/Down arrow-key navigation.
- **Contextual `?` Modal Explainers & Concepts Glossary:** Click any `?` button next to any label to open a centered modal whose title, definition, and live example adapt to the active subnet's IANA classification, or browse the searchable **Concepts & Glossary** tab.
- **Step-by-Step Binary Walkthrough:** Explains each calculation in plain English using pure binary math (`1 AND 1 = 1` and $2^h - 2$).
- **Possible Networks Table:** Automatically centers the active subnet within a 128-row window for large Class A/B/C networks—click any row or move with Up/Down arrow keys and press Enter to load it into the visualizer.
- **Practice Quiz Mode:** Generates random host IPv4 subnetting problems, validates each answer with binary hints without penalizing incomplete forms, and lets you inspect the full solution in the tutor.

## Running Locally & Testing
1. Open `index.html` directly in any modern browser (requires an internet connection to load Bootstrap 5.3.3 and Bootstrap Icons from jsDelivr, or serve locally via Apache/XAMPP / `npx serve .`).
2. Run the automated calculation & classification test suite with Node.js:
   ```bash
   node tests/test_subnet_math.js
   ```
