// Package foundry is a test room: pull the lever to mint a key.
package foundry

import "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"

type room struct{ pulls int }

func (r *room) Look(v *undercroft.Visit) string { return "Bellows wheeze. A lever juts from the wall." }

func (r *room) Act(v *undercroft.Visit, verb, arg string) string {
	switch verb {
	case "pull":
		r.pulls++
		n := v.Give("key", 1)
		return "Clank. You hold " + itoa(n) + " key(s)."
	case "use":
		if v.Offered() == v.Item("key") && v.Take(v.Item("key"), 1) {
			return "You hang the key back on its hook."
		}
		return "The foundry has no use for that."
	}
	return "The lever is the only thing here."
}

func (r *room) Verbs() []string { return []string{"pull"} }

func itoa(n int) string {
	if n == 0 {
		return "0"
	}
	s := ""
	for n > 0 {
		s = string(rune('0'+n%10)) + s
		n /= 10
	}
	return s
}

var ID = -1

// Plant digs the room at (x, y) and defines its key.
func Plant(cur realm, x, y int) int {
	ID = undercroft.Dig(cross(cur), x, y, "Test Foundry", "Lever and bellows.", &room{})
	undercroft.DefineItem(cross(cur), "key", "Brass Key", "🗝", "Opens test doors.")
	return ID
}

// Key is the id of the foundry key.
func Key() string { return undercroft.ItemID("gno.land/r/test/uc/foundry", "key") }
