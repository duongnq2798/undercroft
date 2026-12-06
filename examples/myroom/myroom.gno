// Package myroom is the smallest living room: copy it, change the words and
// the coordinates, and deploy it. Your room appears in the Undercroft the
// moment the transaction lands.
package myroom

import (
	"strconv"

	"gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"
)

type room struct{}

var knocks int

// Look is called every time someone enters. Return markdown.
func (room) Look(v *undercroft.Visit) string {
	if v.First() {
		return "A small room that smells of new paint. Welcome, " + v.Handle() + "."
	}
	return "Back again? You have been here " + strconv.Itoa(v.Visits()) + " times."
}

// Act is optional: it answers verbs typed with Do (here, "knock").
func (room) Act(v *undercroft.Visit, verb, arg string) string {
	if verb == "knock" {
		knocks++
		return "Knock knock. (" + strconv.Itoa(knocks) + " knocks so far.)"
	}
	return "Nothing happens."
}

func (room) Verbs() []string { return []string{"knock"} }

// init digs the room. Pick an empty cell that touches an existing room:
// the frontier is listed at /r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft:dig
func init(cur realm) {
	undercroft.Dig(cross(cur), -2, 0, "My Room", "A fresh room. Say hello.", room{})
}
