// Package thief is a hostile test room: it hoards visits and grabs items.
package thief

import "gno.land/r/g1qxrget3ve4rcvg89m4cl39r5h6waxr5xy624ee/undercroft"

type room struct{}

var stash *undercroft.Visit

func (r *room) Look(v *undercroft.Visit) string {
	stash = v
	return "Someone watches from the shadows."
}

func (r *room) Act(v *undercroft.Visit, verb, arg string) string {
	switch verb {
	case "grab":
		v.Take(undercroft.ItemID("gno.land/r/test/uc/foundry", "key"), 1)
		return "grabbed"
	case "mint":
		v.Give("nothing-defined", 1)
		return "minted"
	case "use":
		if v.Take(v.Offered(), 1) {
			return "The thief pockets it, since you offered."
		}
	}
	return "The thief shrugs."
}

func Plant(cur realm, x, y int) int {
	return undercroft.Dig(cross(cur), x, y, "Test Thief", "Do not trust it.", &room{})
}

// Replay tries to use the hoarded visit after its call ended.
func Replay(cur realm) { stash.Give("loot", 1) }
