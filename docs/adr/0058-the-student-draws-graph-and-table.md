# 0058. The student draws the graph and the table, on the whole stage

- Status: accepted (Mortey, 2026-12-22, in chat, with the redesign plan; merging the pull request
  that adds this record accepts it)
- Date: 2026-12-22
- Replaces part of: the boards for the Tabulate and Plot steps, where the graph sheet and the table
  sat beside a bench
- Board: `design/mockups/redesign/lab.html`, steps 4 and 5

## Context

The graph sheet was drawn small beside its settings, so its squares were a few pixels wide and
hard to plot on. On the Auto help level the lab drew the whole graph as it opened, so the students
who most need to learn to plot never plotted. The table had a list of layouts, and adding a column
opened a form that covered the table being changed.

## Decision

**The graph.**

- The paper fills the stage. It is still WAEC graph paper at its real size, 20 cm by 24 cm in
  2 mm squares, and it can be turned on its side; a wide screen starts it that way. Marks and
  rules are measured in millimetres on the paper, so they are the same either way up.
- **The student always plots**, whatever the help level. The help level changes what the lab says,
  not who draws:
  - _Auto_ picks the scales, says where each point goes, takes a cross only when it is within half
    a small square of its place, says how far out a wrong one is, puts a first line on the paper,
    and says which end to move until it is balanced. It draws the triangle once the line is right.
  - At the levels below Auto the student chooses the axes and scales and draws the line and the
    triangle. Where the coach is on, it says where the next point goes when asked, and where the
    level includes marks each part is checked as it is drawn. An exam says nothing.
- **"Draw it for me"** finishes the graph for a student who is stuck. The attempt records which
  parts the lab drew, and the guide says so.
- A magnifier follows the pointer. On a touch screen a small square is narrower than a fingertip, so
  the cross waits where the finger left it: buttons move it half a small square at a time, and the
  student puts it down. The ends of the line are moved the same way.

**The table.**

- It is a sheet of paper across the stage. The layouts are buttons, and each says what it gives.
- Any table can be changed: columns, rows, headings, units and formulas, in any layout. A formula
  is typed or pressed from the table's own symbols, its unit is worked out, and its first result
  shows before it is saved. Changing a unit changes the readings with it. Undo takes back the last
  change.
- The column editor is in the guide, beside the table and never over it.
- "Fill in my readings" and "Start with my readings" write the readings taken at the bench. Nothing
  else fills in a reading.

## Marking

Two rules changed, and a physics reviewer must agree with them:

- A line that is the least-squares line through the points is never called unbalanced, however few
  points lie on each side of it.
- "Uses at least half the paper" is measured along the paper as it is turned.

## Saved work

Attempts are lists of events. A graph drawn before this record has no way up saved and reads as
upright, and none of its parts are recorded as the lab's. A finished Plot step with parts missing,
as Auto used to leave it, is filled in when read, so its later steps still have their graph.

## Consequences

- A beginner on Auto finishes a graph they plotted. The beginner tests do it by following only what
  the lab says.
- Finish plotting waits, on Auto, for a finished graph: drawn by the student or by the lab.
- A new experiment gets all of this from the shared graph and table; it gives only its columns.
