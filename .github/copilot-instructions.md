# Project: Aja Doshanirvarana 2.5D game

The owner is a beginner with no coding knowledge. Explain every change in simple words. Make small changes, one at a time, and say how to test each one.

## What we are building
A 2.5D isometric puzzle-adventure game. The player enters a birth chart, the game finds active Doshas (Mangal, Shani, Kaal Sarp), and each Dosha becomes a temple chamber. In each chamber the player picks up Samagri (ritual items), places them in the Havan Kund (fire altar), and unlocks an exit portal.

## Tech stack
Vanilla JavaScript, Three.js (OrthographicCamera, isometric), Vite, astronomy-engine, Vitest. Hosting: GitHub Pages through GitHub Actions. Progress is saved in AWS DynamoDB through Lambda and API Gateway.

## Folder structure
- src/astro/ birth chart and Dosha calculations
- src/engine/ Three.js scene, player, levels
- src/ui/ birth form and inventory display
- src/services/awsSync.js calls to the AWS API
- src/main.js entry file only, keep it short
- public/models/ .glb 3D models

## Rules
- Never put AWS keys, passwords or secrets in any file. Never commit .env files.
- Do not add new libraries without asking first.
- Keep each file focused on one job. Do not put everything in main.js.
- Add a short comment above each function saying what it does.
- Work on the current feature branch only. Do not touch other parts of the game.
- After every change, tell me exactly what to click or type to test it.