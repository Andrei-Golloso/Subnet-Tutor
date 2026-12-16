# Subnet-Tutor

An interactive IPv4 Subnet Calculator, 32-Bit Binary Walkthrough, and Beginner's Networking Glossary built with **HTML**, **CSS**, **Bootstrap 5**, and **vanilla JavaScript**.

## Features
- **Instant IPv4 Subnet Calculator:** Supports standard IPv4 input or pasted `IP/CIDR` notation (e.g., `192.168.1.99/28`), calculating Network ID, Usable Host Range, Broadcast Address (or RFC 3021 `/31` endpoint), Subnet Mask, Wildcard Mask, Total/Usable Hosts, and IP Class/Scope.
- **Glowing 32-Bit Binary Visualizer (2×2 Grid):** Displays decimal place values (`128` to `1`) aligned above all four octets across desktop, laptop, and mobile screens. Hovering, tapping, or focusing any bit lights up the entire vertical bitwise `AND` column with color-coded glow rings.
- **Interactive `?` Modal Explainers & Concepts Glossary:** Click any `?` badge next to any label to open a centered modal with a plain-English definition and live example, or browse the searchable **Concepts & Glossary** tab.
- **Step-by-Step Binary Walkthrough:** Explains each calculation in plain English using pure binary math (`1 AND 1 = 1` and $2^h - 2$).
- **Click-to-Load All Possible Networks Table:** Automatically centers the active subnet within a 512-row window for large networks—click or press `Enter` on any row to load it directly into the visualizer.
- **Practice Quiz Mode:** Generates random host IPv4 subnetting problems, validates each answer with binary hints, and lets you inspect the full solution in the tutor.
