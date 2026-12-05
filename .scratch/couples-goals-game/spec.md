Status: ready-for-agent

# Couples Goals Game

## Problem Statement

Two partners want a simple way to help each other progress on personal life goals, recognize effort, and stay accountable. The project is also a way for its creator to learn backend development, OOP, system design, and the Matt Pocock workflow.

## Solution

Build a private web app in Brazilian Portuguese. Each partner can create objectives and tasks, confirm the other’s task completions, earn points, and compare weekly scores. Shared activity templates make repeated activities quick to add while keeping each session separately confirmable and scorable.

## User Stories

1. As a partner, I want to create an account and sign in, so that my game data is private.
2. As a partner, I want to invite my girlfriend with a one-time code, so that we can join a private shared space.
3. As a partner, I want to create personal objectives, so that I can describe the life goals I’m working toward.
4. As a partner, I want to create tasks under an objective, so that I can break a goal into actionable work.
5. As a partner, I want either of us to be able to manage objectives and tasks, so that we can support each other.
6. As a task owner, I want to choose a point value for my task, so that effort counts toward the objective and weekly score.
7. As a task owner, I want to submit a task for confirmation, so that my partner can acknowledge its completion.
8. As a partner, I want to confirm or reject a submitted task, so that points are awarded only after mutual confirmation.
9. As a task owner, I want rejected tasks to remain open, so that I can correct or complete them and submit again.
10. As a partner, I want an objective’s value to reflect the sum of its task values, so that I can see progress from its component tasks.
11. As a partner, I want an objective to complete when all its tasks are complete, so that finished goals remain recognizable.
12. As a partner, I want to see current and archived weekly scores, so that our friendly competition has a current round and history.
13. As a partner, I want to save shared activity templates with a name and point value, so that repeated tasks are quick to create.
14. As a partner, I want each template use to create a separate task under an objective, so that each session can be confirmed and scored independently.
15. As a partner, I want template edits to affect future tasks only, so that existing tasks preserve their original details.
16. As a partner, I want the interface and messages in Brazilian Portuguese, so that the app feels natural to use.

## Implementation Decisions

- Use Django for the backend/API and React for the browser interface.
- Use SQLite locally and PostgreSQL in production.
- Connect two accounts in one private couple space using a one-time invite code.
- Either partner can create and edit objectives, tasks, and shared activity templates.
- Tasks have an owner, point value, and completion state. The owner submits; the other partner confirms or rejects. Confirmed tasks credit points to their owner.
- Objectives have no separate target: their value is the sum of their tasks’ values, and they complete when all their tasks are complete.
- Templates have a name and point value. Each use creates a fresh task with those values; later edits do not alter existing tasks.
- Archive weekly scores and start a new week Monday at midnight in the couple’s local timezone, initially `America/Bahia`.
- All user-facing text is in Brazilian Portuguese.

## Testing Decisions

Tests verify behavior through public interfaces rather than implementation details. There is no existing test suite or test seam in the current sketch.

- Django HTTP API behavior tests use two authenticated partners and cover pairing, data isolation, objectives, tasks, confirmation, templates, and score calculations.
- Browser acceptance tests cover the key React user flows and Brazilian Portuguese text.

## Out of Scope

Notifications, prizes, social features, multiple couple spaces per account, external sign-in providers, automatic recurring schedules, and public discovery.

## Further Notes

Explain meaningful implementation decisions and tradeoffs as work proceeds. Record durable domain terms and architectural decisions in project docs where useful for learning and later writing.
