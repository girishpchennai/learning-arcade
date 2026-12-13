# Learning Arcade — Project Tracker & Expansion Roadmap

## 1. Project Overview
**Learning Arcade** is a browser-based gamified learning platform designed for young learners. It tracks multiple user profiles locally (`localStorage`) and adapts future exercises based on each learner's completed milestones.

### Current Source Files
- `PROJECT_ROADMAP.md` — Living specification, input log, data schema, and future expansion guide.
- `index.html` — Entry HTML shell with typography and metadata.
- `src/types/arcade.ts` — Shared TypeScript types for profiles, Math modules, and EVS studio.
- `src/utils/storage.ts` — Multi-user profile CRUD & `localStorage` persistence (`learning_arcade_v3`).
- `src/utils/sfx.ts` — Web Audio API synthesizer for tactile audio feedback.
- `src/utils/mathEngine.ts` — Skip Counting generator & Progress-Driven Adaptive Factors engine.
- `src/utils/evsEngine.ts` — EVS sentence parser & distractor generator.
- `src/utils/googleAuth.ts` — Firebase Auth Google Sign-In and in-memory Drive access token manager.
- `src/utils/driveSync.ts` — Google Drive shared folder discovery, per-learner JSON sync, and progress merging.
- `src/components/` — Modular UI screens (`HomeScreen`, `MathHubScreen`, `ChapterSelectScreen`, `MathGameScreen`, `EvsStudioScreen`, `NumericKeypad`, `ProfileModal`, `DriveSyncModal`, `ResultsModal`, `Header`).

---

## 2. Inputs & Iteration Log

| Iteration | User Inputs & Requirements | Implemented Features |
| :--- | :--- | :--- |
| **v1.0 (Base Import)** | Existing HTML module: *Skip Counting: Fill the Series* for tables `3`, `6`, `7` with 4 progressive rounds, non-QWERTY keypad, and Web Audio SFX. | Imported intact with 4 rounds (`Warm-Up`, `Middle`, `Challenge`, `Full Series`), 10th-multiple cap, star ratings, and tactile keypad. |
| **v2.0 (Chapters & Subjects)** | Expand Math with *Factors of a Number* for worked tables; auto-scale when new tables are added; add Home placeholder for *EVS* built from text input (Stage 1: Multiple Choice, Stage 2: Word Fill). | Added Home Subjects Hub, Math Hub with extensible table registry (`+ Add Table`), 4-round Factors module, and EVS Text-to-Exercise 2-stage studio. |
| **v3.0 (Multi-User & Adaptive Progress)** | Add tracking file alongside source; explain future continuation; support multiple user profiles; use each user's progress to build future exercises (e.g., completing `8`s table unlocks bigger numbers with `8` as a factor). | Added Multi-User Profiles (create, switch, delete, per-user persistence), per-user table completion tracking, and an Adaptive Factor Pool that unlocks extended multiples (`11×`–`20×`) for completed tables. |
| **v3.1 (Modular React & TypeScript Architecture)** | Keep `PROJECT_ROADMAP.md` alongside modular source files in Vite + React + TypeScript + Tailwind CSS. | Structured into typed modules (`types/`, `utils/`, `components/`) while preserving `learning_arcade_v3` `localStorage` compatibility and all adaptive gameplay flows. |
| **v3.2 (Shared Google Drive Folder Sync)** | Save and share learner progress across family members via a shared Google Drive folder. | Added Google Sign-In (`drive` scope), shared folder browser/link/creator, per-learner JSON files (`learning-arcade-profile-<id>.json`), smart progress merging, and explicit save/delete confirmations. |

---

## 3. Adaptive Progression Rules (User Progress → Exercises)

Each user profile independently stores its own active tables, completed tables, stars, points, and EVS text history.

1. **Skip Counting Completion**:
   - Completing all 4 rounds of a multiplication table `T` (e.g., `T = 8`) records `completedTables[T]` on the active user's profile.
2. **Factors Unlocking Rule**:
   - **Standard Pool** (before completing `T` in Skip Counting): Factors exercises pull from `T × 1` up to `T × 10` (e.g., `8` to `80`).
   - **Extended Bigger-Number Pool** (unlocked once `completedTables[T]` exists for that user): Factors exercises unlock `T × 11` through `T × 20` (e.g., for `8`: `88, 96, 104, 112, 120, 128, 136, 144, 152, 160`).
   - **Mixed Challenge**: Combines multiples across the user's active tables, automatically injecting bigger numbers from every table that user has mastered.

---

## 4. Per-User Data Schema (`localStorage` Key: `learning_arcade_v3`)

```json
{
  "activeProfileId": "prof_1",
  "profiles": [
    {
      "id": "prof_1",
      "name": "Player 1",
      "avatar": "🦊",
      "activeTables": [3, 6, 7],
      "totalPoints": 120,
      "totalStars": 12,
      "completedTables": {
        "8": {
          "bestStars": 12,
          "bestScore": 250,
          "completions": 1,
          "lastCompletedAt": 1765620000000
        }
      },
      "completedFactors": {
        "8": { "bestStars": 11, "bestScore": 220 }
      },
      "evsLastText": "...",
      "evsBestScore": 80
    }
  ]
}
```

---

## 5. Objectives for Future Expansion

### Mathematics Roadmap
- [ ] **Chapter 3: Common Factors & HCF** — Compare two numbers from completed tables (e.g., `24` and `40` when `3` & `8` are mastered) to find common factors and HCF.
- [ ] **Chapter 4: Multiples & LCM** — Sequence matching and LCM finder using completed tables.
- [ ] **Chapter 5: Division Facts** — Inverse multiplication challenges (`96 ÷ 8 = __`) unlocked per completed table.
- [ ] **Tier 3 Mastery**: Completing both Skip Counting *and* Factors for a table unlocks `21×`–`30×` challenge numbers or prime factorization trees.

### EVS & Other Subjects Roadmap
- [ ] **EVS Word Bank Customizer**: Allow teachers/parents to click words in a preview to choose exact blanks before starting.
- [ ] **Saved EVS Lesson Library**: Save multiple named EVS passages per profile (e.g., *Plants*, *Water Cycle*, *Our Solar System*).
- [ ] **New Subjects** (replace the *More Subjects* placeholder):
  - **English Grammar**: Parts of speech, synonyms/antonyms, sentence jumbles.
  - **Science / GK**: Diagram labeling & true/false rapid fire.

---

## 6. How to Continue This Project in the Future

1. Keep `PROJECT_ROADMAP.md` alongside the `src/` modules.
2. When starting a new session, reference the exact checklist item from Section 5 (e.g., *"Implement Chapter 3: Common Factors & HCF using `completedTables` from `PROJECT_ROADMAP.md`"*).
3. Add new math modules in `src/utils/` and screen components in `src/components/`, then update Sections 2, 4, and 5 of `PROJECT_ROADMAP.md`.
