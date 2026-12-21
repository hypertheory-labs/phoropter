---
head: e18c32e
---

# As built: the workshop's status line, the nav bar gone, and tabs that say which repository they are

Mostly as planned, in one work commit. Jeff used it on phoropter's workshop the same evening:
"this looks fantastic", and nothing found broken. Go's and the client's tests pass; the gear is
a magenta square, on purpose (below).

## Changed: The faces, the theme and the gear have no keys yet
- where: `ui/src/app/modes.tsx`
- quote: `export function StatusLine({ libraryOpen, focus }: { libraryOpen: boolean; focus: string | null | undefined }) {`

**Because (Claude, found doing the work):** the plan said the leader numbers every button on the
screen, so the faces would need no key of their own. It numbers only the current stop's buttons
(`stopButtons` in `keys.tsx`), and the status line isn't a stop. Everything that moved there was
reachable only by the mouse in the old bar too, so nothing was lost, but the keyboard view's rule
(every button has a key) isn't met for the status line. Jeff's palette work, later, is the natural
place to give them keys.

## Changed: The golden test compares page titles, so it reads the old ones the new way
- where: `internal/site/golden_test.go`
- quote: `func titleRestated(golden []string) []string {`

**Because (Claude, found doing the work):** the plan said the golden test compares microdata,
so titles could change freely. It compares each page's title too. The golden sites' titles are
rewritten in the new order before comparing, as earlier deliberate changes were.

## Chose: The gear is the icon set's hole, drawn loud
- where: `ui/src/app/Icon.tsx`

**Because (the icons view):** NoviAir has no gear in what we borrowed, and a name with no file
draws as a magenta square so the hole is found by looking. Jeff: "it should be annoying". Filling
it from the same set, and adding it to the credit's list of changes, is for the instance that
takes visual changes.

## Chose: Every passing message goes to the status line, the palette's too
- where: `ui/src/app/status.ts`

**Because (Claude):** the plan named "copied"; the palette had its own line for "brought into"
and its copies, which stayed until the filter changed. One place for all of them, as planned in
spirit.

## Chose: The server titles the workshop's tab before the client runs
- where: `internal/workshop/app.go`
- quote: `index = strings.Replace(index, "<title>phoropter workshop</title>", "<title>"+html.EscapeString(w.LocalTitle)+" · workshop</title>", 1)`

**Because (Claude):** the client sets "repository · where you are" once it's loaded; the server
puts the repository in the title of the page it sends, so even a tab that hasn't run anything
says which it is.
