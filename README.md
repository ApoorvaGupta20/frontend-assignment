# All work screen redesign

Live link: https://apoorvagupta20.github.io/frontend-assignment/

I designed this for a producer who opens the screen at 10 am.

## My 3 questions

1. What's already on fire?
2. Whose move is it, ours or the client's?
3. Who needs a hand?

## What I changed

Added
- 3 cards at the top, one for each question
- filters for person, client and search
- a light and dark theme button

Grouped
- Late, Blocked, Due today, Waiting on client, Coming up, Done
- Late is first because the deadline is already missed
- Each job shows only once

Moved
- Brand, type, priority and job ID now sit under the job name
- Jobs in each group are ordered by priority, then due date

Hidden
- Coming up and Done are closed at first
- You can open them with one click

Removed
- The long flat list. No job details were removed.

Why
- A producer needs the answers first, so the cards are on top
- Extra details sit under the job name, so the columns are easy to scan
- Finished and future work is closed, so it does not distract from urgent work

## Test the states

- Normal: open the live link
- No data: add `?state=empty` to the link
- 5x data: add `?state=5x` to the link

## Run it

`npx serve .` and open the link it shows.

## How I used AI

My part
- I picked the questions and decided the group order
- I asked for jobs to be sorted by urgency
- I chose the table layout
- I pushed for a clearer, easier to scan page
- I decided where the theme button should go
- I tested each step and reported what broke

AI's part
- I used Claude to write most of the code
- It also suggested options for grouping and design, and I chose from them